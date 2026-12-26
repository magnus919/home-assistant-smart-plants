"""Rain sensors, the log they fill, and what happens to it over time."""

from __future__ import annotations

import json
import threading
from collections.abc import Callable
from dataclasses import replace
from datetime import UTC, datetime, timedelta
from pathlib import Path
from typing import Any
from unittest.mock import patch

import pytest
from custom_components.smart_plants.care import parse_timeline_cursor
from custom_components.smart_plants.const import (
    CONF_PRESERVE_INVENTORY_ON_REMOVAL,
    DOMAIN,
    EVENT_ARCHIVE_UPDATED,
    WATER_LOG_STORAGE_KEY,
    WATER_SOURCES_STORAGE_KEY,
)
from custom_components.smart_plants.diagnostics import (
    async_get_config_entry_diagnostics,
)
from custom_components.smart_plants.manager import SmartPlantsManager
from custom_components.smart_plants.models import (
    PlantPlacement,
    PlantRecord,
    SensorSource,
)
from custom_components.smart_plants.rain_reader import RainStep, read_history
from custom_components.smart_plants.storage import SmartPlantsStorageError
from custom_components.smart_plants.water import (
    PlantWater,
    WaterRecord,
    WaterSource,
)
from custom_components.smart_plants.water_effect import explain
from custom_components.smart_plants.water_history import (
    last_irrigation,
    last_rain,
    water_days,
)
from custom_components.smart_plants.water_log import WaterLog
from custom_components.smart_plants.water_rules import WATER_LOG_RETENTION
from custom_components.smart_plants.water_store import StoredWaterLog
from custom_components.smart_plants.water_tracker import (
    UnsuitableSensorError,
    WaterTracker,
)
from freezegun.api import FrozenDateTimeFactory
from homeassistant.const import EVENT_HOMEASSISTANT_STOP, STATE_UNAVAILABLE
from homeassistant.core import HomeAssistant, State
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_capture_events,
    async_fire_time_changed,
)
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

from .test_websocket_api import _connect, _setup

RAIN = "sensor.mock_rain"
NOW = datetime(2026, 6, 10, 10, 0, tzinfo=UTC)
MINUTE = timedelta(minutes=1)
HOUR = timedelta(hours=1)
COUNTER = {
    "device_class": "precipitation",
    "state_class": "total_increasing",
    "unit_of_measurement": "mm",
}
OUTDOOR = PlantPlacement("outdoor", None, None, None)
COVERED = PlantPlacement("outdoor", None, "none", None)
INDOOR = PlantPlacement("indoor", None, None, None)

Rain = Callable[..., Any]


@pytest.fixture(autouse=True)
async def _clock(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to(NOW)


@pytest.fixture
def rain(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> Rain:
    """Let time pass, then report a value."""

    async def _report(
        value: object,
        after: timedelta = 5 * MINUTE,
        attributes: dict[str, Any] | None = None,
        entity_id: str = RAIN,
    ) -> None:
        freezer.tick(after)
        async_fire_time_changed(hass)
        hass.states.async_set(entity_id, str(value), attributes or COUNTER)
        await hass.async_block_till_done()

    return _report


async def _plant(
    manager: SmartPlantsManager, name: str, placement: PlantPlacement | None = OUTDOOR
) -> PlantRecord:
    return await manager.async_create_plant(name=name, placement=placement)


def _seen(water: WaterTracker, plant_id: str) -> list[tuple[str, float | None]]:
    """Return start (UTC) and amount of a plant's records."""
    return [
        (record.start.strftime("%d. %H:%M"), record.amount_mm)
        for record in water.log.for_plant(plant_id)
    ]


def _payload(log: WaterLog) -> dict[str, Any]:
    return log.writer.payload(log.snapshot())


async def _reload(hass: HomeAssistant, entry: MockConfigEntry) -> WaterTracker:
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    water: WaterTracker = entry.runtime_data.manager.water
    return water


async def test_nobody_without_a_sensor_notices(
    hass: HomeAssistant, hass_storage: dict[str, Any], rain: Rain
) -> None:
    before = hass.bus.async_listeners()
    entry = await _setup(hass)
    manager = entry.runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    states = set(hass.states.async_entity_ids())
    await rain(0)
    await rain(9)
    assert manager.water.sources == ()
    assert manager.water.log.records == ()
    assert set(hass.states.async_entity_ids()) == states | {RAIN}
    assert manager.get_plant(aloe.id) == aloe
    await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    assert WATER_LOG_STORAGE_KEY not in hass_storage
    assert WATER_SOURCES_STORAGE_KEY not in hass_storage
    # Nothing keeps listening after the unload either.
    assert before.get("state_changed", 0) == hass.bus.async_listeners().get(
        "state_changed", 0
    )


async def test_rain_reaches_only_plants_in_the_open(
    hass: HomeAssistant, rain: Rain
) -> None:
    await rain(3)
    manager = (await _setup(hass)).runtime_data.manager
    placements = {
        "open": OUTDOOR,
        "covered": COVERED,
        "indoor": INDOOR,
        "balcony": PlantPlacement("balcony", None, None, None),
        "nowhere": None,
        "left out": OUTDOOR,
    }
    plants = {
        name: await _plant(manager, name, place) for name, place in placements.items()
    }
    await manager.water.async_set_rain_source(
        RAIN, excluded_plant_ids=[plants["left out"].id, "gone"]
    )
    await rain(4)
    await rain(6.5)
    assert _seen(manager.water, plants["open"].id) == [("10. 10:10", 3.5)]
    for name in placements.keys() - {"open"}:
        assert _seen(manager.water, plants[name].id) == []
    assert manager.water.sources[0].plant_ids == (plants["left out"].id,)
    # Rain is not care: the plant itself is untouched.
    assert manager.get_plant(plants["open"].id) == plants["open"]


async def test_showers_pauses_and_days(hass: HomeAssistant, rain: Rain) -> None:
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    await rain(1)
    await rain(2, 59 * MINUTE)
    await rain(3, 60 * MINUTE)
    # 23:50 and 00:10 in Berlin are two days, however short the pause.
    await rain(4, timedelta(hours=9, minutes=36))
    await rain(0, 11 * MINUTE)
    await rain(0.5, 9 * MINUTE)
    assert _seen(manager.water, aloe.id) == [
        ("10. 10:10", 2),
        ("10. 12:09", 1),
        ("10. 21:45", 1),
        ("10. 22:05", 0.5),
    ]


async def test_moving_a_plant_while_it_rains(hass: HomeAssistant, rain: Rain) -> None:
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    basil = await _plant(manager, "Basil", INDOOR)
    await manager.water.async_set_rain_source(RAIN)
    await rain(1)
    await manager.async_update_plant(
        basil.id, expected_revision=basil.revision, placement=OUTDOOR
    )
    await rain(3)
    assert _seen(manager.water, aloe.id) == [("10. 10:10", 1), ("10. 10:15", 2)]
    assert _seen(manager.water, basil.id) == [("10. 10:15", 2)]
    await manager.async_disable_plant(aloe.id, expected_revision=aloe.revision)
    await rain(6)
    assert _seen(manager.water, aloe.id)[-1] == ("10. 10:15", 2)
    assert _seen(manager.water, basil.id)[-1] == ("10. 10:20", 3)


async def test_moisture_before_the_rain_is_kept(
    hass: HomeAssistant, rain: Rain
) -> None:
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    soil = {"device_class": "moisture", "unit_of_measurement": "%"}
    hass.states.async_set("sensor.mock_soil", "22", soil)
    await manager.async_set_role_sources(
        aloe.id,
        role="moisture",
        expected_revision=aloe.revision,
        sources=[{"entity_id": "sensor.mock_soil"}],
    )
    await manager.water.async_set_rain_source(RAIN)
    await rain(1)
    hass.states.async_set("sensor.mock_soil", "48", soil)
    await rain(2)
    (record,) = manager.water.log.for_plant(aloe.id)
    assert record.plants[aloe.id].moisture_before == 22


async def test_restart_during_rain(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, rain: Rain
) -> None:
    await rain(0)
    entry = await _setup(hass)
    aloe = await _plant(entry.runtime_data.manager, "Aloe")
    await entry.runtime_data.manager.water.async_set_rain_source(RAIN)
    await rain(1)
    # Home Assistant is off for 30 minutes and it goes on raining.
    freezer.tick(MINUTE)
    assert await hass.config_entries.async_unload(entry.entry_id)
    hass.states.async_set(RAIN, STATE_UNAVAILABLE, COUNTER)
    freezer.tick(30 * MINUTE)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    water = entry.runtime_data.manager.water
    assert not water.has_data(water.sources[0].id)
    assert _seen(water, aloe.id) == [("10. 10:10", 1)]
    await rain(4)
    assert water.has_data(water.sources[0].id)
    (record,) = water.log.for_plant(aloe.id)
    assert (record.amount_mm, record.late) == (4, False)
    # The counter saw it all, so nothing is unknown.
    assert water.log.gaps == ()


async def test_a_quick_restart_does_not_make_a_shower_late(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, rain: Rain
) -> None:
    await rain(0)
    entry = await _setup(hass)
    aloe = await _plant(entry.runtime_data.manager, "Aloe")
    await entry.runtime_data.manager.water.async_set_rain_source(RAIN)
    await rain(1)
    assert await hass.config_entries.async_unload(entry.entry_id)
    hass.states.async_set(RAIN, "1.5", COUNTER)
    freezer.tick(MINUTE)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    await rain(3)
    (record,) = entry.runtime_data.manager.water.log.for_plant(aloe.id)
    assert (record.amount_mm, record.late) == (3, False)


async def test_late_rain_and_a_watched_shower(hass: HomeAssistant, rain: Rain) -> None:
    """A long gap is a late record of its own; a watched shower stays exact."""
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    await rain(1)
    # Away for 20 minutes in the middle of the shower: still one shower.
    await rain(STATE_UNAVAILABLE)
    await rain(4, 20 * MINUTE)
    await rain(5)
    # Away for three hours: nobody knows when these 6 mm fell.
    await rain(STATE_UNAVAILABLE)
    await rain(11, 3 * HOUR)
    # And from here on it is watched again.
    await rain(12)
    records = manager.water.log.for_plant(aloe.id)
    assert [(record.amount_mm, record.late) for record in records] == [
        (5, False),
        (6, True),
        (1, False),
    ]


async def test_home_assistant_stopping_saves_how_far_it_read(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    hass_storage: dict[str, Any],
    rain: Rain,
) -> None:
    await rain(0)
    entry = await _setup(hass)
    await _plant(entry.runtime_data.manager, "Aloe")
    await entry.runtime_data.manager.water.async_set_rain_source(RAIN)
    freezer.tick(7 * MINUTE)
    hass.bus.async_fire(EVENT_HOMEASSISTANT_STOP)
    await hass.async_block_till_done()
    hass.bus.async_fire("homeassistant_final_write")
    await hass.async_block_till_done()
    (reading,) = hass_storage[WATER_LOG_STORAGE_KEY]["data"]["readings"].values()
    assert reading["at"] == "2026-06-10T10:12:00Z"


async def test_outage_is_a_gap_and_not_dry(hass: HomeAssistant, rain: Rain) -> None:
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    source = await manager.water.async_set_rain_source(RAIN)
    await rain(STATE_UNAVAILABLE)
    assert not manager.water.has_data(source.id)
    await rain("unknown")
    await rain("not a number")
    await rain(0, 2 * MINUTE)
    # The counter goes on where it was, so it is known that no rain fell.
    assert manager.water.log.gaps == ()
    await rain(2)
    await rain(STATE_UNAVAILABLE)
    # It started over meanwhile, so what fell before that is unknown.
    await rain(0, 7 * MINUTE)
    (gap,) = manager.water.log.gaps
    assert gap.end - gap.start == 7 * MINUTE
    assert _seen(manager.water, aloe.id) == [("10. 10:27", 2)]
    # A blink of an outage isn't worth noting, but its rain still arrives.
    await rain(STATE_UNAVAILABLE)
    await rain(0.8, MINUTE)
    assert len(manager.water.log.gaps) == 1
    assert _seen(manager.water, aloe.id) == [("10. 10:27", 2.8)]


async def test_removed_state_is_an_outage(hass: HomeAssistant, rain: Rain) -> None:
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    source = await manager.water.async_set_rain_source(RAIN)
    hass.states.async_remove(RAIN)
    await hass.async_block_till_done()
    assert not manager.water.has_data(source.id)


async def test_wet_sensor_runs_until_it_is_dry(hass: HomeAssistant, rain: Rain) -> None:
    wet = "binary_sensor.mock_rain"
    attributes = {"device_class": "moisture"}
    await rain("off", attributes=attributes, entity_id=wet)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(wet)
    await rain("on", attributes=attributes, entity_id=wet)
    async_fire_time_changed(hass)
    (record,) = manager.water.log.for_plant(aloe.id)
    assert (record.running, record.amount_mm) == (True, None)
    await rain("off", 40 * MINUTE, attributes, wet)
    (record,) = manager.water.log.for_plant(aloe.id)
    assert not record.running
    assert record.end - record.start == 40 * MINUTE


async def test_wet_sensor_over_midnight(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, rain: Rain
) -> None:
    wet = "binary_sensor.mock_rain"
    attributes = {"device_class": "moisture"}
    freezer.move_to(datetime(2026, 6, 10, 21, 0, tzinfo=UTC))
    await rain("off", attributes=attributes, entity_id=wet)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(wet)
    await rain("on", attributes=attributes, entity_id=wet)
    await rain("on", 2 * HOUR, {**attributes, "battery": 1}, wet)
    first, second = manager.water.log.for_plant(aloe.id)
    assert first.end == second.start == datetime(2026, 6, 10, 22, 0, tzinfo=UTC)
    assert (first.running, second.running) == (False, True)


async def test_repeated_reports_count(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory
) -> None:
    attributes = {**COUNTER, "state_class": "measurement"}
    hass.states.async_set(RAIN, "0", attributes)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    with pytest.raises(UnsuitableSensorError) as error:
        await manager.water.async_set_rain_source(RAIN)
    assert error.value.reason == "needs_answer"
    await manager.water.async_set_rain_source(RAIN, answer="report")
    for _ in range(3):
        freezer.tick(MINUTE)
        hass.states.async_set(RAIN, "0.2", attributes)
        await hass.async_block_till_done()
    assert _seen(manager.water, aloe.id) == [("10. 10:01", 0.6)]


@pytest.mark.parametrize(
    ("unit", "first", "second", "expected"),
    [("in", 1, 1.5, 12.7), ("cm", 1, 1.25, 2.5), ("mm", 1, 1.25, 0.25)],
)
async def test_amounts_are_kept_in_millimetres(  # noqa: PLR0913, PLR0917
    hass: HomeAssistant,
    rain: Rain,
    unit: str,
    first: float,
    second: float,
    expected: float,
) -> None:
    attributes = {**COUNTER, "unit_of_measurement": unit}
    await rain(first, attributes=attributes)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    await rain(second, attributes=attributes)
    assert _seen(manager.water, aloe.id) == [("10. 10:10", expected)]


async def test_changing_the_unit_is_not_rain(hass: HomeAssistant, rain: Rain) -> None:
    await rain(25.4)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    await rain(1, attributes={**COUNTER, "unit_of_measurement": "in"})
    assert _seen(manager.water, aloe.id) == []


async def test_intensity_in_inches_per_hour(hass: HomeAssistant, rain: Rain) -> None:
    attributes = {
        "device_class": "precipitation_intensity",
        "unit_of_measurement": "in/h",
    }
    await rain(0, attributes=attributes)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    await rain(1, attributes=attributes)
    await rain(0, 30 * MINUTE, attributes)
    (record,) = manager.water.log.for_plant(aloe.id)
    assert (record.amount_mm, record.estimated) == (pytest.approx(12.7), True)


@pytest.mark.parametrize(
    ("entity_id", "attributes", "reason"),
    [
        ("sensor.mock_none", None, "not_found"),
        ("weather.mock_home", {}, "weather_forecast"),
        ("sensor.mock_t", {"device_class": "temperature"}, "not_a_rain_sensor"),
        ("sensor.mock_plain", {}, "not_a_rain_sensor"),
        ("switch.mock_rain", {}, "not_a_rain_sensor"),
        ("binary_sensor.mock_door", {"device_class": "door"}, "not_a_rain_sensor"),
        ("sensor.mock_l", {**COUNTER, "unit_of_measurement": "L"}, "wrong_unit"),
        (
            "sensor.mock_rate",
            {"device_class": "precipitation_intensity", "unit_of_measurement": "mm"},
            "wrong_unit",
        ),
    ],
)
async def test_unsuitable_entities_are_refused(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    entity_id: str,
    attributes: dict[str, Any] | None,
    reason: str,
) -> None:
    client = await _connect(hass, hass_ws_client)
    entry = await _setup(hass)
    if attributes is not None:
        hass.states.async_set(entity_id, "1", attributes)
    await client.send_json_auto_id(
        {"type": "smart_plants/water/check_rain_sensor", "entity_id": entity_id}
    )
    reply = await client.receive_json()
    assert reply["result"]["error"] == reason
    await client.send_json_auto_id(
        {
            "type": "smart_plants/water/set_rain_sensor",
            "entity_id": entity_id,
            "excluded_plant_ids": [],
        }
    )
    reply = await client.receive_json()
    assert reply["error"]["code"] == "unsuitable_sensor"
    assert entry.runtime_data.manager.water.sources == ()


async def test_own_entities_are_refused(hass: HomeAssistant) -> None:
    manager = (await _setup(hass)).runtime_data.manager
    er.async_get(hass).async_get_or_create(
        "sensor", DOMAIN, "own", suggested_object_id="mock_own"
    )
    hass.states.async_set("sensor.mock_own", "1", COUNTER)
    with pytest.raises(UnsuitableSensorError) as error:
        await manager.water.async_check_rain_sensor("sensor.mock_own")
    assert error.value.reason == "own_entity"


def _history(
    *values: tuple[timedelta, object], attributes: dict[str, Any] | None = None
) -> list[State]:
    """Return recorded states, each some time before now."""
    return [
        State(RAIN, str(value), attributes or COUNTER, last_updated=NOW - ago)
        for ago, value in values
    ]


async def _with_history(
    hass: HomeAssistant, water: WaterTracker, states: list[State], **kwargs: Any
) -> Any:
    """Check the sensor as if the recorder held ``states``."""

    class _Recorder:
        async def async_add_executor_job(self, job: Callable[[], Any]) -> Any:
            return job()

    hass.config.components.add("recorder")
    hass.states.async_set(RAIN, states[-1].state, states[-1].attributes)
    with (
        patch("homeassistant.helpers.recorder.get_instance", return_value=_Recorder()),
        patch(
            "homeassistant.components.recorder.history.state_changes_during_period",
            return_value={RAIN: states},
        ),
    ):
        return await getattr(water, kwargs.pop("method", "async_check_rain_sensor"))(
            RAIN, **kwargs
        )


MEASUREMENT = {**COUNTER, "state_class": "measurement"}


async def test_check_tells_a_counter_from_a_rolling_sum(hass: HomeAssistant) -> None:
    water = (await _setup(hass)).runtime_data.manager.water
    day = 24 * HOUR
    daily = [(3 * day, 0), (50 * HOUR, 1), (49 * HOUR, 3), (48 * HOUR, 8), (day, 0)]
    rolling = [(9 * HOUR, 0), (8 * HOUR, 6), (6 * HOUR, 4), (4 * HOUR, 2), (HOUR, 1)]
    check = await _with_history(hass, water, _history(*daily, attributes=MEASUREMENT))
    assert check.reading == "counter"
    assert [(day.day.isoformat(), day.amount_mm) for day in check.days] == [
        ("2026-06-08", 8)
    ]
    # Called a total by its integration, but it goes down bit by bit.
    with pytest.raises(UnsuitableSensorError, match="sum over"):
        await _with_history(hass, water, _history(*rolling))
    # Not clear: only the user can say it, and a wrong answer is caught.
    check = await _with_history(hass, water, _history(*rolling, attributes=MEASUREMENT))
    assert check.reading is None
    for answer in ("counter", "rolling_sum"):
        with pytest.raises(UnsuitableSensorError, match="sum over"):
            await _with_history(
                hass,
                water,
                _history(*rolling, attributes=MEASUREMENT),
                answer=answer,
            )


async def test_setup_takes_over_the_previewed_days(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, rain: Rain
) -> None:
    manager = (await _setup(hass)).runtime_data.manager
    freezer.move_to(NOW - 26 * HOUR)
    aloe = await _plant(manager, "Aloe")
    freezer.move_to(NOW - 2 * HOUR)
    young = await _plant(manager, "Young Aloe")
    freezer.move_to(NOW)
    states = _history(
        (60 * HOUR, 0), (59 * HOUR, 4), (24 * HOUR, 9), (10 * HOUR, 0), (HOUR, 2)
    )
    await _with_history(hass, manager.water, states, method="async_set_rain_source")
    # Rain from before a plant existed isn't its rain.
    assert _seen(manager.water, aloe.id) == [("09. 10:00", 5), ("10. 09:00", 2)]
    assert _seen(manager.water, young.id) == [("10. 09:00", 2)]
    # The value now was already counted; more than an hour later it is new rain.
    await rain(2.5)
    assert _seen(manager.water, aloe.id)[-1] == ("10. 10:05", 0.5)


@pytest.mark.parametrize("same_sensor", [True, False])
async def test_setting_the_sensor_up_again_adds_no_rain_twice(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    same_sensor: bool,  # noqa: FBT001
) -> None:
    manager = (await _setup(hass)).runtime_data.manager
    freezer.move_to(NOW - 72 * HOUR)
    aloe = await _plant(manager, "Aloe")
    freezer.move_to(NOW)
    water = manager.water
    first = _history((60 * HOUR, 0), (59 * HOUR, 4), (24 * HOUR, 9))
    source = await _with_history(hass, water, first, method="async_set_rain_source")
    before = _seen(water, aloe.id)
    assert [amount for _, amount in before] == [4, 5]
    await water.async_remove_source(source.id)

    # The other sensor saw the same rain a little differently, and an hour ago
    # another 2 mm that nobody watched.
    again = [*first, *_history((HOUR, 11))]
    if not same_sensor:
        again = _history((60 * HOUR, 100), (58.9 * HOUR, 104), (HOUR, 106))
    await _with_history(hass, water, again, method="async_set_rain_source")
    assert _seen(water, aloe.id) == [*before, ("10. 09:00", 2)]


async def test_change_and_remove_the_sensor(hass: HomeAssistant, rain: Rain) -> None:
    await rain(1)
    other = "sensor.mock_other_rain"
    hass.states.async_set(other, "500", COUNTER)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    basil = await _plant(manager, "Basil")
    water = manager.water
    source = await water.async_set_rain_source(RAIN)
    with pytest.raises(UnsuitableSensorError, match="already"):
        await water.async_set_rain_source(other)
    await rain(2)
    # Only the plants change: the sensor is read on without a break.
    await water.async_set_rain_source(
        RAIN, source_id=source.id, excluded_plant_ids=[basil.id]
    )
    await rain(3)
    assert _seen(water, aloe.id) == [("10. 10:10", 1), ("10. 10:15", 1)]
    assert _seen(water, basil.id) == [("10. 10:10", 1)]
    # Another sensor: its first value is no rain, and the old one is ignored.
    changed = await water.async_set_rain_source(other, source_id=source.id)
    assert changed.id == source.id
    await rain(9)
    await rain(501, entity_id=other)
    assert _seen(water, aloe.id)[-1] == ("10. 10:25", 1)
    await water.async_remove_source(source.id)
    await rain(505, entity_id=other)
    assert water.sources == ()
    assert len(_seen(water, aloe.id)) == 3
    with pytest.raises(LookupError):
        await water.async_remove_source(source.id)


async def test_retired_restored_and_deleted_plants(
    hass: HomeAssistant, rain: Rain
) -> None:
    await rain(0)
    entry = await _setup(hass)
    manager = entry.runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    basil = await _plant(manager, "Basil")
    hidden = await _plant(manager, "Hidden")
    source = await manager.water.async_set_rain_source(
        RAIN, excluded_plant_ids=[hidden.id]
    )
    await rain(1)
    for plant in (aloe, hidden):
        await manager.async_archive_plant(plant.id, expected_revision=plant.revision)
    await rain(3)
    assert _seen(manager.water, aloe.id) == [("10. 10:10", 1)]
    # The list on the page has no retired plants; saving it keeps their choice.
    await manager.water.async_set_rain_source(RAIN, source_id=source.id)
    assert manager.water.sources[0].plant_ids == (hidden.id,)

    water = await _reload(hass, entry)
    manager = entry.runtime_data.manager
    assert _seen(water, aloe.id) == [("10. 10:10", 1)]
    check = manager.restore_check(aloe.id)
    await manager.async_restore_plant(
        aloe.id,
        expected_revision=manager.get_archived(aloe.id).revision,
        name="Aloe",
        include_sources_in_use=False,
        expected_name_taken=check["name_taken"],
        expected_sources_in_use=[],
    )
    await rain(4)
    assert _seen(water, aloe.id) == [("10. 10:10", 1), ("10. 10:20", 1)]

    basil = manager.get_plant(basil.id)
    await manager.async_delete_plant(basil.id, expected_revision=basil.revision)
    assert water.log.for_plant(basil.id) == []
    assert _seen(water, aloe.id) == [("10. 10:10", 1), ("10. 10:20", 1)]
    archived = manager.get_archived(hidden.id)
    await manager.async_delete_archived(hidden.id, expected_revision=archived.revision)
    assert water.sources[0].plant_ids == ()


async def test_deleting_the_last_plant_of_a_record_removes_it(
    hass: HomeAssistant, rain: Rain
) -> None:
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    await rain(1)
    await manager.async_archive_plant(aloe.id, expected_revision=aloe.revision)
    archived = manager.get_archived(aloe.id)
    await manager.async_delete_archived(aloe.id, expected_revision=archived.revision)
    assert manager.water.log.records == ()


async def test_renamed_and_missing_sensor(hass: HomeAssistant, rain: Rain) -> None:
    registry = er.async_get(hass)
    registered = registry.async_get_or_create(
        "sensor", "mock", "rain", suggested_object_id="mock_rain"
    )
    await rain(0)
    entry = await _setup(hass)
    manager = entry.runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    source = await manager.water.async_set_rain_source(RAIN)
    renamed = "sensor.mock_garden_rain"
    registry.async_update_entity(RAIN, new_entity_id=renamed)
    hass.states.async_remove(RAIN)
    await hass.async_block_till_done()
    assert manager.water.sources[0].entity == SensorSource(renamed, registered.id)
    assert not manager.water.has_data(source.id)
    # The old name went away for a moment, so the start is the last known time.
    await rain(2, entity_id=renamed)
    assert _seen(manager.water, aloe.id) == [("10. 10:05", 2)]

    issue_id = f"rain_sensor_missing::{source.id}"
    issues = ir.async_get(hass)
    assert issues.async_get_issue(DOMAIN, issue_id) is None
    registry.async_remove(renamed)
    await hass.async_block_till_done()
    issue = issues.async_get_issue(DOMAIN, issue_id)
    assert issue is not None
    assert issue.translation_placeholders == {"entity_id": renamed, "name": ""}
    await _reload(hass, entry)
    assert issues.async_get_issue(DOMAIN, issue_id) is not None
    await entry.runtime_data.manager.water.async_remove_source(source.id)
    assert issues.async_get_issue(DOMAIN, issue_id) is None


async def test_value_under_the_new_name_is_read_at_once(
    hass: HomeAssistant, rain: Rain
) -> None:
    registry = er.async_get(hass)
    registry.async_get_or_create(
        "sensor", "mock", "rain", suggested_object_id="mock_rain"
    )
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    source = await manager.water.async_set_rain_source(RAIN)
    hass.states.async_remove(RAIN)
    await hass.async_block_till_done()
    assert not manager.water.has_data(source.id)
    registry.async_update_entity(RAIN, new_entity_id="sensor.mock_garden_rain")
    hass.states.async_set("sensor.mock_garden_rain", "0", COUNTER)
    await hass.async_block_till_done()
    assert manager.water.has_data(source.id)


async def test_rename_while_not_loaded_is_followed(
    hass: HomeAssistant, rain: Rain
) -> None:
    registry = er.async_get(hass)
    registry.async_get_or_create(
        "sensor", "mock", "rain", suggested_object_id="mock_rain"
    )
    await rain(0)
    entry = await _setup(hass)
    await entry.runtime_data.manager.water.async_set_rain_source(RAIN)
    await hass.config_entries.async_unload(entry.entry_id)
    registry.async_update_entity(RAIN, new_entity_id="sensor.mock_new")
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    (source,) = entry.runtime_data.manager.water.sources
    assert source.entity.entity_id == "sensor.mock_new"


@pytest.mark.parametrize("preserve", [True, False])
async def test_removing_the_integration(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    rain: Rain,
    preserve: bool,  # noqa: FBT001
) -> None:
    await rain(0)
    entry = await _setup(hass)
    hass.config_entries.async_update_entry(
        entry, options={CONF_PRESERVE_INVENTORY_ON_REMOVAL: preserve}
    )
    manager = entry.runtime_data.manager
    await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    await rain(1)
    await hass.config_entries.async_remove(entry.entry_id)
    await hass.async_block_till_done()
    # A write that was still waiting must not bring the files back.
    hass.bus.async_fire("homeassistant_final_write")
    await hass.async_block_till_done()
    assert (WATER_SOURCES_STORAGE_KEY in hass_storage) is preserve
    assert (WATER_LOG_STORAGE_KEY in hass_storage) is preserve


def _file(hass: HomeAssistant, key: str) -> Path:
    path = Path(hass.config.path(".storage", key))
    path.parent.mkdir(exist_ok=True)
    return path


@pytest.mark.parametrize("key", [WATER_SOURCES_STORAGE_KEY, WATER_LOG_STORAGE_KEY])
@pytest.mark.parametrize("content", ["{not json", "[]", '{"data": 1}'])
async def test_damaged_file_never_stops_the_plants(
    hass: HomeAssistant, key: str, content: str
) -> None:
    _file(hass, key).write_text(content, encoding="utf-8")
    entry = await _setup(hass)
    manager = entry.runtime_data.manager
    assert manager.available
    assert manager.water.sources == ()
    assert manager.water.log.records == ()
    await _plant(manager, "Aloe")


@pytest.mark.parametrize("step", ["_async_load", "_start", "_add_reader"])
async def test_an_unexpected_error_never_stops_the_plants(
    hass: HomeAssistant, hass_storage: dict[str, Any], rain: Rain, step: str
) -> None:
    await rain(0)
    entry = await _setup(hass)
    manager = entry.runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    await rain(1)
    await hass.config_entries.async_unload(entry.entry_id)
    keys = (WATER_SOURCES_STORAGE_KEY, WATER_LOG_STORAGE_KEY)
    stored = json.dumps([hass_storage[key] for key in keys])

    with patch.object(WaterTracker, step, side_effect=RuntimeError("boom")):
        assert await hass.config_entries.async_setup(entry.entry_id)
        await hass.async_block_till_done()
    manager = entry.runtime_data.manager
    assert manager.get_plant(aloe.id).name == "Aloe"
    assert manager.water.sources == ()
    await rain(5)
    with pytest.raises(SmartPlantsStorageError):
        await manager.water.async_set_rain_source(RAIN)
    diagnostics = await async_get_config_entry_diagnostics(hass, entry)
    assert diagnostics["water"]["sources"] == []
    await hass.config_entries.async_unload(entry.entry_id)
    # Nothing was overwritten, so the next start has it all again.
    assert json.dumps([hass_storage[key] for key in keys]) == stored
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert len(_seen(entry.runtime_data.manager.water, aloe.id)) == 1


async def test_damaged_entries_are_left_out(
    hass: HomeAssistant, hass_storage: dict[str, Any], rain: Rain
) -> None:
    await rain(0)
    entry = await _setup(hass)
    aloe = await _plant(entry.runtime_data.manager, "Aloe")
    await entry.runtime_data.manager.water.async_set_rain_source(RAIN)
    await rain(1)
    await hass.config_entries.async_unload(entry.entry_id)
    log = hass_storage[WATER_LOG_STORAGE_KEY]["data"]
    log["records"] += [{"id": 1}, None]
    log["gaps"] = ["?"]
    log["readings"]["other"] = {"value": "x"}
    hass_storage[WATER_SOURCES_STORAGE_KEY]["data"]["sources"].append({"kind": "tea"})
    await hass.config_entries.async_setup(entry.entry_id)
    water = entry.runtime_data.manager.water
    assert len(water.sources) == 1
    assert _seen(water, aloe.id) == [("10. 10:10", 1)]


async def test_file_of_a_newer_version_is_never_overwritten(
    hass: HomeAssistant, hass_storage: dict[str, Any], rain: Rain
) -> None:
    await rain(0)
    entry = await _setup(hass)
    aloe = await _plant(entry.runtime_data.manager, "Aloe")
    await entry.runtime_data.manager.water.async_set_rain_source(RAIN)
    await rain(1)
    await hass.config_entries.async_unload(entry.entry_id)
    for key in (WATER_SOURCES_STORAGE_KEY, WATER_LOG_STORAGE_KEY):
        hass_storage[key]["version"] = 2
        hass_storage[key]["data"]["later"] = True
    stored = json.dumps([hass_storage[WATER_LOG_STORAGE_KEY]])
    await hass.config_entries.async_setup(entry.entry_id)
    water = entry.runtime_data.manager.water
    await rain(2)
    assert _seen(water, aloe.id) == [("10. 10:10", 2)]
    with pytest.raises(SmartPlantsStorageError):
        await water.async_remove_source(water.sources[0].id)
    await hass.config_entries.async_unload(entry.entry_id)
    assert json.dumps([hass_storage[WATER_LOG_STORAGE_KEY]]) == stored
    assert hass_storage[WATER_SOURCES_STORAGE_KEY]["version"] == 2


async def test_log_keeps_thirteen_months(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, rain: Rain
) -> None:
    await rain(0)
    entry = await _setup(hass)
    aloe = await _plant(entry.runtime_data.manager, "Aloe")
    await entry.runtime_data.manager.water.async_set_rain_source(RAIN)
    await rain(1)
    freezer.tick(WATER_LOG_RETENTION - HOUR)
    assert len(_seen(await _reload(hass, entry), aloe.id)) == 1
    freezer.tick(2 * HOUR)
    assert _seen(await _reload(hass, entry), aloe.id) == []


async def test_diagnostics_say_nothing_private(hass: HomeAssistant, rain: Rain) -> None:
    await rain(0)
    entry = await _setup(hass)
    aloe = await _plant(entry.runtime_data.manager, "Aloe")
    basil = await _plant(entry.runtime_data.manager, "Basil")
    source = await entry.runtime_data.manager.water.async_set_rain_source(
        RAIN, excluded_plant_ids=[basil.id]
    )
    await rain(7.25)
    diagnostics = await async_get_config_entry_diagnostics(hass, entry)
    assert diagnostics["water"] == {
        "sources": [
            {
                "kind": "rain",
                "reading": "counter",
                "domain": "sensor",
                "long_run": False,
                "has_data": True,
                "missing": False,
                "plant_mode": "except",
                "listed_plant_count": 1,
            }
        ],
        "record_counts": {"rain": 1},
        "gap_count": 0,
    }
    for private in (RAIN, "7.25", source.id, aloe.id, basil.id):
        assert private not in repr(diagnostics["water"])


async def test_websocket_round_trip(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, rain: Rain
) -> None:
    client = await _connect(hass, hass_ws_client)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await rain(0)

    async def _call(command: str, **fields: Any) -> dict[str, Any]:
        await client.send_json_auto_id(
            {"type": f"smart_plants/water/{command}", **fields}
        )
        reply: dict[str, Any] = await client.receive_json()
        return reply

    check = await _call("check_rain_sensor", entity_id=RAIN)
    assert check["result"] == {
        "error": None,
        "reading": "counter",
        "question": None,
        "days": None,
    }
    hass.states.async_set("sensor.mock_other", "0", MEASUREMENT)
    check = await _call("check_rain_sensor", entity_id="sensor.mock_other")
    assert check["result"]["question"] == ["counter", "report", "rolling_sum"]
    source = (
        await _call("set_rain_sensor", entity_id=RAIN, excluded_plant_ids=[aloe.id])
    )["result"]["source"]
    assert source == {
        "id": source["id"],
        "kind": "rain",
        "name": None,
        "reading": "counter",
        "entity_id": RAIN,
        "plant_mode": "except",
        "plant_ids": [aloe.id],
        "has_data": True,
        "no_data_since": None,
        "missing": False,
        "last_rain": None,
        "irrigation": None,
    }
    assert (await _call("sources"))["result"] == {"sources": [source]}
    again = await _call("set_rain_sensor", entity_id=RAIN, excluded_plant_ids=[])
    assert again["error"]["code"] == "already_set_up"
    missing = await _call("remove_source", source_id="nope")
    assert missing["error"]["code"] == "not_found"
    assert (await _call("remove_source", source_id=source["id"]))["success"]
    assert (await _call("sources"))["result"] == {"sources": []}


async def test_the_page_shows_the_last_rain_and_outages(
    hass: HomeAssistant, rain: Rain
) -> None:
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    await _plant(manager, "Aloe")
    source = await manager.water.async_set_rain_source(RAIN)
    records = manager.water.log
    assert last_rain(records.records) is None
    await rain(2)
    await rain(5, 3 * HOUR)
    assert last_rain(records.records) == {
        "date": "2026-06-10",
        "amount_mm": 5,
    }
    assert manager.water.no_data_since(source.id) is None
    await rain(STATE_UNAVAILABLE)
    since = manager.water.no_data_since(source.id)
    await rain("unknown")
    assert manager.water.no_data_since(source.id) == since == "2026-06-10T13:15:00Z"
    # The rain so far stays when the sensor is chosen again.
    known = last_rain(records.records)
    assert known is not None
    await manager.water.async_remove_source(source.id)
    await rain(0)
    await manager.water.async_set_rain_source(RAIN)
    assert last_rain(records.records) == known


def test_hidden_entries_stay_out_of_one_plants_history() -> None:
    record = WaterRecord(
        id="a" * 32,
        kind="rain",
        start=NOW,
        end=NOW,
        plants={"p1": PlantWater(hidden=True), "p2": PlantWater()},
    )
    log = WaterLog(StoredWaterLog(records=[record]))
    assert log.for_plant("p1") == []
    assert log.for_plant("p2") == [record]


def test_format_has_room_for_irrigation() -> None:
    """A run with a flow meter and an unexplained rise survive a round trip."""
    source = WaterSource(
        id="a" * 32,
        kind="irrigation",
        reading="running",
        entity=SensorSource("valve.mock_drip"),
        created_at=NOW,
        name="Drip line",
        plant_mode="only",
        plant_ids=("p1",),
    )
    run = WaterRecord(
        id="b" * 32,
        kind="irrigation",
        start=NOW,
        end=NOW + 20 * MINUTE,
        source_id=source.id,
        source_name="Drip line",
        running=True,
        at_least_mm=1.5,
        plants={
            "p1": PlantWater(
                22, 48, NOW + HOUR, NOW - MINUTE, NOW + 24 * HOUR, "irrigation"
            ),
            "p2": PlantWater(hidden=True),
            "p3": PlantWater(30.5, None, None, NOW + timedelta(microseconds=123456)),
            "p4": PlantWater(),
        },
    )
    rise = WaterRecord(
        id="c" * 32,
        kind="unclear",
        start=NOW,
        end=NOW,
        reason="no_data",
        plants={
            "p3": PlantWater(
                answer="watering", care_event_id="e1", entry_was_logged=True
            )
        },
    )
    stored = json.loads(json.dumps([source.as_storage()]))
    assert WaterSource.from_storage(stored[0]) == source
    log = json.loads(json.dumps(_payload(WaterLog(StoredWaterLog([run, rise])))))
    # A plant is named once, and what isn't known is left out.
    assert log["plant_ids"] == ["p1", "p2", "p3", "p4"]
    assert log["records"][0]["plants"]["2"] == "30.5,,,0.123456"
    assert log["records"][0]["plants"]["3"] == {}
    assert [
        WaterRecord.from_storage(item, log["plant_ids"]) for item in log["records"]
    ] == [run, rise]


async def test_a_counter_over_several_days_with_everything(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory, rain: Rain
) -> None:
    """Three days of a daily counter: showers, midnight, outage, restart."""
    freezer.move_to(datetime(2026, 10, 24, 18, 0, tzinfo=UTC))
    await rain(0)
    entry = await _setup(hass)
    aloe = await _plant(entry.runtime_data.manager, "Aloe")
    await entry.runtime_data.manager.water.async_set_rain_source(RAIN)
    await rain(1.2, HOUR)
    await rain(2.0, 10 * MINUTE)
    # Midnight at 22:00 UTC, then the night the clocks go back.
    await rain(0, timedelta(hours=2, minutes=45))
    await rain(0.6, 3 * HOUR)
    await rain(0.6, 2 * HOUR)
    water = await _reload(hass, entry)
    await rain(STATE_UNAVAILABLE, HOUR)
    await rain(3.6, 3 * HOUR)
    # The 25th ends at 23:00 UTC, an hour later than the day before.
    await rain(3.8, timedelta(hours=15, minutes=50))
    await rain(0, 20 * MINUTE)
    await rain(0.4, 10 * MINUTE)
    days: dict[str, float] = {}
    for record in water.log.for_plant(aloe.id):
        day = dt_util.as_local(record.start).date()
        # Every record stays within one local day.
        assert dt_util.as_local(record.end - timedelta(microseconds=1)).date() <= day
        days[day.isoformat()] = days.get(day.isoformat(), 0) + (record.amount_mm or 0)
    assert days == {
        "2026-10-24": 2.0,
        "2026-10-25": pytest.approx(3.8),
        "2026-10-26": 0.4,
    }


async def test_rain_after_a_shower_was_removed(hass: HomeAssistant, rain: Rain) -> None:
    await rain(0)
    entry = await _setup(hass)
    manager = entry.runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    basil = await _plant(manager, "Basil")
    water = manager.water
    await water.async_set_rain_source(RAIN)
    await rain(1)
    [first] = water.log.for_plant(aloe.id)
    water.set_hidden(aloe.id, [first.id], hidden=True)
    await rain(3)
    assert _seen(water, aloe.id) == [("10. 10:15", 2)]
    assert _seen(water, basil.id) == [("10. 10:10", 3)]
    # The page and the timeline count no rain twice.
    rained = last_rain(water.log.records)
    assert rained is not None
    assert rained["amount_mm"] == 3
    [day] = water.days(None)
    assert (day.amount_mm, sorted(day.plant_ids)) == (3, sorted([aloe.id, basil.id]))

    water = await _reload(hass, entry)
    await rain(4)
    assert _seen(water, aloe.id) == [("10. 10:15", 3)]
    assert _seen(water, basil.id) == [("10. 10:10", 4)]
    # The removed part can still come back.
    water.set_hidden(aloe.id, [first.id], hidden=False)
    assert _seen(water, aloe.id) == [("10. 10:10", 1), ("10. 10:15", 3)]


async def test_a_plant_added_while_the_rain_sensor_has_no_data(
    hass: HomeAssistant, rain: Rain
) -> None:
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    await rain(1)
    await rain(STATE_UNAVAILABLE)
    await rain(STATE_UNAVAILABLE, HOUR)
    basil = await _plant(manager, "Basil")
    await rain(6, HOUR)
    assert sum(amount or 0 for _, amount in _seen(manager.water, aloe.id)) == 6
    # Nobody knows whether it fell before the plant was there.
    assert _seen(manager.water, basil.id) == []
    await rain(7)
    assert [amount for _, amount in _seen(manager.water, basil.id)] == [1]


@pytest.mark.parametrize("retired", [True, False])
async def test_deleting_a_plant_while_the_settings_are_read_only(
    hass: HomeAssistant, caplog: pytest.LogCaptureFixture, rain: Rain, *, retired: bool
) -> None:
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN, excluded_plant_ids=[aloe.id])
    manager.water._source_store.keep_file()
    if retired:
        await manager.async_archive_plant(aloe.id, expected_revision=aloe.revision)
        events = async_capture_events(hass, EVENT_ARCHIVE_UPDATED)
        archived = manager.get_archived(aloe.id)
        await manager.async_delete_archived(
            aloe.id, expected_revision=archived.revision
        )
        await hass.async_block_till_done()
        assert [event.data for event in events] == [{"plant_id": aloe.id}]
    else:
        await manager.async_delete_plant(aloe.id, expected_revision=aloe.revision)
    assert manager.water.sources[0].plant_ids == ()
    assert "Could not remove a deleted plant" in caplog.text


# --- A log of thirteen months ------------------------------------------------


def _year() -> tuple[WaterLog, list[str]]:
    """Return 30 plants that got rain and irrigation three times a day each."""
    plant_ids = [f"{number:032x}" for number in range(30)]
    records = []
    for day in range(397, 0, -1):
        for part in range(6):
            start = NOW - timedelta(days=day) + 3 * part * HOUR
            end = start + 20 * MINUTE
            water = PlantWater(
                moisture_before=31,
                moisture_after=48,
                moisture_after_at=end + 7 * MINUTE,
                rose_at=end + 7 * MINUTE,
                quiet_until=end + 24 * HOUR,
            )
            records.append(
                WaterRecord(
                    id=f"{day:016x}{part:016x}",
                    kind="irrigation" if part % 2 else "rain",
                    start=start,
                    end=end,
                    source_id="ab"[part % 2] * 32,
                    plants=dict.fromkeys(plant_ids, water),
                )
            )
    return WaterLog(StoredWaterLog(records)), plant_ids


def test_a_long_log_is_small_and_only_changes_are_written_again() -> None:
    log, plant_ids = _year()
    log.prune(NOW)
    payload = _payload(log)
    assert len(payload["records"]) == 397 * 6
    # As Home Assistant writes it.
    size = len(json.dumps(payload, indent=2))
    assert size < 5_000_000
    log.update_plant(log.records[-1].id, plant_ids[0], moisture_after=50)
    again = _payload(log)
    changed = [
        new is not old
        for new, old in zip(again["records"], payload["records"], strict=True)
    ]
    assert changed == [False] * (397 * 6 - 1) + [True]
    # Nothing is lost.
    stored = json.loads(json.dumps(again))
    assert log.records == tuple(
        WaterRecord.from_storage(item, stored["plant_ids"])
        for item in stored["records"]
    )


def test_the_last_run_is_found_without_reading_the_log() -> None:
    log, plant_ids = _year()
    records = log.last_runs(plant_ids[0])
    assert len(records) < 15
    assert last_irrigation(plant_ids[0], records, (), {}) == (
        last_irrigation(plant_ids[0], log.records, (), {})
    )


def test_a_plant_without_records_leaves_no_trace_either() -> None:
    log = WaterLog(StoredWaterLog())
    log.put(WaterRecord("a" * 32, "unclear", NOW, NOW, plants={"p1": PlantWater()}))
    assert _payload(log)["plant_ids"] == ["p1"]
    log.remove("a" * 32)
    # Worth saving: the file still names the plant.
    assert log.forget_plants({"p1"})
    assert _payload(log)["plant_ids"] == []
    assert not log.forget_plants({"p1"})


def test_deleted_plants_leave_no_trace() -> None:
    log, plant_ids = _year()
    _payload(log)
    log.forget_plants(plant_ids[:29])
    assert plant_ids[0] not in json.dumps(_payload(log))
    assert len(log.for_plant(plant_ids[29])) == 397 * 6
    assert log.forget_plants({plant_ids[29]})
    assert log.records == ()


# --- Rain from before the sensor was set up --------------------------------------


@pytest.mark.parametrize(
    ("amounts", "taken_back"),
    [((0.1,), False), ((0.4, 0.4), False), ((0.6, 0.6), True)],
)
async def test_past_reports_take_back_only_what_they_surely_explain(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    amounts: tuple[float, ...],
    *,
    taken_back: bool,
) -> None:
    manager = (await _setup(hass)).runtime_data.manager
    freezer.move_to(NOW - 50 * HOUR)
    aloe = await _plant(manager, "Aloe")
    freezer.move_to(NOW - 24 * HOUR)
    await manager.async_add_care_event(
        aloe.id,
        expected_revision=None,
        kind="watering",
        occurred_at=dt_util.now().isoformat(),
        payload={"note": None},
        provenance="sensor",
    )
    freezer.move_to(NOW)
    states = _history(
        (48 * HOUR, 0),
        *(
            (24 * HOUR + (index + 1) * MINUTE, amount)
            for index, amount in reversed(list(enumerate(amounts)))
        ),
        (HOUR, 0),
        attributes=MEASUREMENT,
    )
    await _with_history(
        hass, manager.water, states, method="async_set_rain_source", answer="report"
    )
    await hass.async_block_till_done()
    events = manager.get_plant(aloe.id).care_events
    assert len(events) == (0 if taken_back else 1)
    # The day is there either way, without an amount.
    [day] = manager.water.history(aloe.id)["rain"]
    assert day["amount_mm"] is None
    # New rain is looked at with what is known about the old.
    hass.states.async_set(RAIN, "0.3", MEASUREMENT)
    await hass.async_block_till_done()
    assert manager.get_plant(aloe.id).care_events == events


def test_a_past_wet_sensor_takes_nothing_back() -> None:
    now = NOW
    steps = read_history(
        "wet", [(now - 3 * HOUR, 0.0), (now - 2 * HOUR, 1.0), (now - HOUR, 0.0)], now
    )
    assert [(step.amount_mm, step.known_mm) for step in steps] == [(None, 0.0)] * len(
        steps
    )
    assert steps
    log = WaterLog(StoredWaterLog())
    source = WaterSource(
        id="a" * 32,
        kind="rain",
        reading="wet",
        entity=SensorSource("binary_sensor.mock_rain"),
        created_at=NOW,
    )
    log.add_step(source, steps[-1], {"p1": PlantWater()})
    [past] = log.records
    assert explain([past], (), past.end, past.end).reason == "light_rain"
    # What the sensor sees itself may well be enough, also in the same shower.
    log.add_step(
        source, RainStep(past.end, past.end + MINUTE, None), {"p1": PlantWater()}
    )
    [shower] = log.records
    assert explain([shower], (), past.end, past.end).kind == "rain"
    stored = json.loads(json.dumps(past.as_storage({})))
    assert WaterRecord.from_storage(stored, ["p1"]) == past


# --- A long log never holds up Home Assistant -------------------------------------


async def test_the_log_is_read_and_written_in_threads(
    hass: HomeAssistant, rain: Rain
) -> None:
    await rain(0)
    entry = await _setup(hass)
    manager = entry.runtime_data.manager
    await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    await rain(3)
    await rain(3)
    loop_thread = threading.get_ident()
    seen: dict[str, set[bool]] = {"read": set(), "write": set()}
    read, write = WaterRecord.from_storage.__func__, WaterRecord.as_storage  # type: ignore[attr-defined]

    def _read(*args: Any) -> WaterRecord:
        seen["read"].add(threading.get_ident() == loop_thread)
        record: WaterRecord = read(*args)
        return record

    def _write(*args: Any) -> dict[str, Any]:
        seen["write"].add(threading.get_ident() == loop_thread)
        return write(*args)

    with (
        patch.object(WaterRecord, "from_storage", classmethod(_read)),
        patch.object(WaterRecord, "as_storage", _write),
    ):
        await rain(4)
        await _reload(hass, entry)
    assert seen == {"read": {False}, "write": {False}}
    # The test stand-in for Home Assistant's store has no thread for batched saves.
    store = entry.runtime_data.manager.water._log_store._store
    assert store._serialize_in_event_loop is False


def test_a_save_holds_what_was_there_when_it_was_asked_for() -> None:
    log, plant_ids = _year()
    before = log.snapshot()
    count = len(log.records)
    log.remove(log.records[0].id)
    log.forget_plants(plant_ids[:1])
    # A later save can also overtake an earlier one that still waits.
    after = log.writer.payload(log.snapshot())
    payload = log.writer.payload(before)
    assert (len(payload["records"]), len(after["records"])) == (count, count - 1)
    assert plant_ids[0] in payload["plant_ids"]
    assert plant_ids[0] not in after["plant_ids"]
    for saved, records in ((payload, before.records), (after, log.records)):
        assert records == tuple(
            WaterRecord.from_storage(item, saved["plant_ids"])
            for item in json.loads(json.dumps(saved["records"]))
        )


async def test_a_page_adds_up_only_the_days_it_shows(hass: HomeAssistant) -> None:
    manager = (await _setup(hass)).runtime_data.manager
    log, plant_ids = _year()
    names = [await _plant(manager, f"Plant {number}") for number in range(2)]
    known = dict(zip(plant_ids, (plant.id for plant in names), strict=False))
    for record in log.records:
        plants = {known[key]: record.plants[key] for key in known}
        manager.water.log.put(replace(record, plants=plants, amount_mm=2.0))
    looked_at: list[int] = []

    def _days(records: Any, *args: Any) -> Any:
        looked_at.append(len(records))
        return water_days(records, *args)

    with patch("custom_components.smart_plants.water_tracker.water_days", _days):
        page = manager.care_timeline()
        assert (looked_at, page["facets"]["water"]) == ([], ["rain", "irrigation"])
        seen: list[str] = []
        after = None
        while True:
            page = manager.care_timeline(water=["rain", "irrigation"], after=after)
            seen += [day["id"] for day in page["water"]]
            if page["next_cursor"] is None:
                break
            after = parse_timeline_cursor(page["next_cursor"])
    # Page by page exactly the same days as all at once.
    whole = sorted(manager.water.days(None), key=lambda day: day.id)
    whole.sort(key=lambda day: day.at, reverse=True)
    assert seen == [day.id for day in whole]
    assert len(seen) == len(whole) > 2 * 397
    assert looked_at[0] < 400
    rain_only = manager.care_timeline(water=["rain"])["water"]
    assert {day["kind"] for day in rain_only} == {"rain"}


@pytest.mark.parametrize(
    ("amounts", "expected"), [([0.4], []), ([0.6, 0.6], ["rain"]), ([1.2], ["rain"])]
)
async def test_the_filter_for_rain_needs_a_day_with_rain(
    hass: HomeAssistant, rain: Rain, amounts: list[float], expected: list[str]
) -> None:
    await rain(0)
    manager = (await _setup(hass)).runtime_data.manager
    aloe = await _plant(manager, "Aloe")
    await manager.water.async_set_rain_source(RAIN)
    total = 0.0
    for amount in amounts:
        total += amount
        await rain(total, 2 * HOUR)
    for plant_id in (None, aloe.id):
        page = manager.care_timeline(plant_id=plant_id)
        assert page["facets"]["water"] == expected
        assert sorted({day.kind for day in manager.water.days(plant_id)}) == expected
