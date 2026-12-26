"""What a rise of the soil moisture came from, and what follows from it."""

from __future__ import annotations

import asyncio
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, replace
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from custom_components.smart_plants.care import CareEvent
from custom_components.smart_plants.const import DOMAIN
from custom_components.smart_plants.manager import SmartPlantsManager
from custom_components.smart_plants.models import PlantPlacement, PlantRecord
from custom_components.smart_plants.overview import plant_overview
from custom_components.smart_plants.water import (
    PlantWater,
    WaterGap,
    WaterRecord,
)
from custom_components.smart_plants.water_effect import (
    explain,
    is_untouched_detection,
)
from freezegun.api import FrozenDateTimeFactory
from homeassistant.const import STATE_UNAVAILABLE
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    async_fire_time_changed,
)
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

from .test_websocket_api import _connect, _setup

RAIN = "sensor.mock_rain"
SOIL = "sensor.mock_soil"
PERCENT = {"unit_of_measurement": "%"}
COUNTER = {
    "device_class": "precipitation",
    "state_class": "total_increasing",
    "unit_of_measurement": "mm",
}
NOW = datetime(2026, 6, 10, 8, 0, tzinfo=UTC)
MINUTE = timedelta(minutes=1)
HOUR = timedelta(hours=1)
OUTDOOR = PlantPlacement("outdoor", None, None, None)
COVERED = PlantPlacement("covered_outdoor", None, None, None)


# --- The rules ---------------------------------------------------------------


def _rain(
    start: datetime, end: datetime, amount: float | None = 8, **more: Any
) -> WaterRecord:
    return WaterRecord(
        id=start.strftime("%d%H%M"),
        kind="rain",
        start=start,
        end=end,
        amount_mm=amount,
        plants={"p": PlantWater()},
        **more,
    )


SHOWER = _rain(NOW, NOW + HOUR)


@pytest.mark.parametrize(
    ("low", "high", "expected"),
    [
        # Minutes from the start of an hour of rain.
        (-30, -16, ("none", None)),
        (-30, -15, ("rain", None)),
        (10, 20, ("rain", None)),
        (175, 180, ("rain", None)),
        (181, 185, ("unclear", "after_rain")),
        (420, 425, ("unclear", "after_rain")),
        (421, 425, ("none", None)),
        # A sensor that was silent for a day: the rain is within that time.
        (-600, 800, ("rain", None)),
        (100, 800, ("rain", None)),
    ],
)
def test_time_between_rain_and_rise(
    low: int, high: int, expected: tuple[str, str | None]
) -> None:
    cause = explain([SHOWER], (), NOW + low * MINUTE, NOW + high * MINUTE)
    assert (cause.kind, cause.reason) == expected


@pytest.mark.parametrize(
    ("amounts", "expected"),
    [
        ([0.9], ("unclear", "light_rain")),
        ([1.0], ("rain", None)),
        # Two short showers together are enough.
        ([0.6, 0.6], ("rain", None)),
        # A sensor that only knows wet and dry can't say how much.
        ([None], ("rain", None)),
    ],
)
def test_little_rain_explains_nothing(
    amounts: list[float | None], expected: tuple[str, str | None]
) -> None:
    records = [
        _rain(NOW + index * MINUTE, NOW + index * MINUTE, amount)
        for index, amount in enumerate(amounts)
    ]
    cause = explain(records, (), NOW, NOW + 10 * MINUTE)
    assert (cause.kind, cause.reason) == expected


def test_drizzle_hours_ago_raises_no_question() -> None:
    drizzle = _rain(NOW, NOW, 0.4)
    assert explain([drizzle], (), NOW + 4 * HOUR, NOW + 4 * HOUR).kind == "none"


def test_no_data_is_not_dry() -> None:
    gap = WaterGap("s", NOW, NOW + HOUR)
    at = NOW + 30 * MINUTE
    assert explain([], [gap], at, at).reason == "no_data"
    assert explain([], [gap], at + HOUR, at + HOUR).kind == "none"
    # Known rain wins over a sensor that was away for a while.
    assert explain([SHOWER], [gap], at, at).kind == "rain"


def test_rain_that_may_have_begun_earlier() -> None:
    shower = _rain(NOW, NOW)
    at = NOW - 40 * MINUTE
    assert explain([shower], (), at, at).kind == "none"
    began = (shower.id, NOW - 50 * MINUTE)
    assert explain([shower], (), at, at, began=began).kind == "rain"


@pytest.fixture(autouse=True)
async def _clock(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to(NOW)


# --- A garden over some days ---------------------------------------------------


@dataclass
class Garden:
    """One plant with a soil sensor next to a rain gauge."""

    hass: HomeAssistant
    freezer: FrozenDateTimeFactory
    entry: MockConfigEntry
    plant_id: str
    attributes: dict[str, Any]

    @property
    def manager(self) -> SmartPlantsManager:
        manager: SmartPlantsManager = self.entry.runtime_data.manager
        return manager

    @property
    def plant(self) -> PlantRecord:
        return self.manager.get_plant(self.plant_id)

    async def wait(self, time: timedelta) -> None:
        self.freezer.tick(time)
        async_fire_time_changed(self.hass)
        await self.hass.async_block_till_done()

    async def rain(self, total: float | str, after: timedelta = MINUTE) -> None:
        await self.wait(after)
        self.hass.states.async_set(RAIN, str(total), self.attributes, force_update=True)
        await self.hass.async_block_till_done()

    async def soil(self, percent: float, after: timedelta = MINUTE) -> None:
        await self.wait(after)
        self.hass.states.async_set(SOIL, str(percent), PERCENT, force_update=True)
        await self.hass.async_block_till_done()

    async def reload(self) -> None:
        assert await self.hass.config_entries.async_reload(self.entry.entry_id)
        await self.hass.async_block_till_done()

    def waterings(self) -> list[str]:
        return [
            dt_util.as_utc(datetime.fromisoformat(event.occurred_at)).strftime(
                "%d. %H:%M"
            )
            for event in self.plant.care_events
            if event.kind == "watering"
        ]

    def days(self) -> list[tuple[Any, ...]]:
        return [
            (
                day["date"][-2:],
                day["amount_mm"],
                day["moisture_before"],
                day["moisture_after"],
            )
            for day in self.manager.water.history(self.plant_id)["rain"]
        ]

    def questions(self) -> list[tuple[Any, ...]]:
        return [
            (rise["reason"], rise["moisture_before"], rise["moisture_after"])
            for rise in self.manager.water.history(self.plant_id)["unclear"]
        ]

    def alert(self) -> str:
        controller = self.manager.get_moisture_controller(self.plant_id)
        assert controller is not None
        result = controller.current_evaluation
        return "wet" if result.too_wet else "dry" if result.needs_water else "ok"


Plant = Callable[..., Awaitable[Garden]]


@pytest.fixture
async def plant(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> Plant:
    async def _create(
        placement: PlantPlacement = OUTDOOR,
        *,
        detection: bool | None = True,
        unit: str = "mm",
    ) -> Garden:
        entry = await _setup(hass)
        manager = entry.runtime_data.manager
        attributes = {**COUNTER, "unit_of_measurement": unit}
        hass.states.async_set(RAIN, "0", attributes)
        hass.states.async_set(SOIL, "30", PERCENT)
        record = await manager.async_create_plant(name="Aloe", placement=placement)
        record = await manager.async_update_plant(
            record.id, expected_revision=record.revision, watering_detection=detection
        )
        record = await manager.async_set_moisture_sources(
            record.id, expected_revision=record.revision, sources=[{"entity_id": SOIL}]
        )
        await manager.water.async_set_rain_source(RAIN)
        await hass.async_block_till_done()
        return Garden(hass, freezer, entry, record.id, attributes)

    return _create


async def test_a_shower_is_no_watering(plant: Plant) -> None:
    garden = await plant()
    before = garden.plant
    await garden.rain(3, 20 * MINUTE)
    await garden.soil(48)
    await garden.rain(8, 10 * MINUTE)
    await garden.soil(52, 5 * MINUTE)
    await garden.wait(HOUR)
    assert garden.days() == [("10", 8, 30, 52)]
    assert not garden.waterings()
    assert not garden.questions()
    # Nothing at all was written to the plant.
    assert garden.plant == before


async def test_a_rise_seen_before_its_rain_waits(plant: Plant) -> None:
    garden = await plant()
    await garden.soil(48, 20 * MINUTE)
    await garden.wait(10 * MINUTE)
    assert not garden.waterings()
    assert not garden.questions()
    await garden.rain(4, 2 * MINUTE)
    await garden.wait(HOUR)
    assert not garden.waterings()
    assert not garden.questions()
    # The soil from before the rise, although it was reported before the rain.
    assert garden.days() == [("10", 4, 30, None)]


async def test_a_watering_without_rain_is_logged_with_its_own_time(
    plant: Plant,
) -> None:
    garden = await plant()
    await garden.soil(48, 20 * MINUTE)
    await garden.wait(14 * MINUTE)
    assert garden.waterings() == []
    await garden.wait(MINUTE)
    assert garden.waterings() == ["10. 08:20"]
    assert garden.manager.water.log.records == ()


async def test_a_watering_right_after_rain_is_still_seen(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(4)
    await garden.soil(46)
    await garden.soil(35, 3 * HOUR)
    await garden.soil(34, 4 * HOUR)
    await garden.soil(60, HOUR)
    await garden.wait(15 * MINUTE)
    assert garden.waterings() == ["10. 16:02"]
    assert garden.days() == [("10", 4, 30, 46)]


async def test_logged_by_hand_while_it_waits(plant: Plant) -> None:
    garden = await plant()
    await garden.soil(48, 20 * MINUTE)
    await garden.manager.async_add_care_event(
        garden.plant_id,
        expected_revision=None,
        kind="watering",
        occurred_at=dt_util.now().isoformat(),
        payload={"note": None},
    )
    await garden.wait(20 * MINUTE)
    assert garden.waterings() == ["10. 08:20"]


async def test_without_detection_only_rain_is_noted(plant: Plant) -> None:
    garden = await plant(detection=False)
    await garden.soil(48, 20 * MINUTE)
    await garden.wait(HOUR)
    assert not garden.waterings()
    assert not garden.questions()
    assert garden.manager.water.log.records == ()
    await garden.soil(30, 5 * HOUR)
    await garden.rain(3)
    # Five points are enough when it rained.
    await garden.soil(35)
    assert garden.days() == [("10", 3, 30, 35)]


async def test_a_plant_under_a_roof_is_watched_as_before(plant: Plant) -> None:
    garden = await plant(COVERED)
    await garden.rain(9)
    await garden.soil(48)
    # At once, without waiting for rain that can't reach it.
    assert garden.waterings() == ["10. 08:02"]
    assert garden.days() == []


async def test_a_dry_pot_in_spite_of_rain(plant: Plant) -> None:
    garden = await plant()
    await garden.soil(12)
    assert garden.alert() == "dry"
    await garden.rain(6)
    await garden.soil(13, 30 * MINUTE)
    assert garden.days() == [("10", 6, 12, 13)]
    assert garden.alert() == "dry"
    assert garden.plant.care_summary()["last_watered_at"] is None


async def test_the_value_after_rain_is_from_after_its_last_drop(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(4)
    await garden.soil(52)
    await garden.rain(8, 20 * MINUTE)
    assert garden.days() == [("10", 8, 30, None)]
    await garden.soil(49)
    assert garden.days() == [("10", 8, 30, 49)]


async def test_a_watering_hides_what_the_rain_did(plant: Plant) -> None:
    garden = await plant(detection=False)
    await garden.rain(4)
    await garden.manager.async_add_care_event(
        garden.plant_id,
        expected_revision=None,
        kind="watering",
        occurred_at=dt_util.now().isoformat(),
        payload={"note": None},
    )
    await garden.soil(40)
    assert garden.days() == [("10", 4, 30, None)]


async def test_question_after_rain(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(4)
    await garden.soil(30, 3 * HOUR)
    await garden.soil(48)
    assert garden.questions() == []
    await garden.wait(15 * MINUTE)
    assert garden.questions() == [("after_rain", 30, 48)]
    assert garden.waterings() == []
    # Water soaks in in steps: another rise within the hour is the same question.
    await garden.soil(40, 20 * MINUTE)
    await garden.soil(60)
    await garden.wait(15 * MINUTE)
    assert garden.questions() == [("after_rain", 30, 60)]


async def test_question_in_an_outage_answers_itself(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(STATE_UNAVAILABLE)
    await garden.soil(48, 10 * MINUTE)
    await garden.wait(15 * MINUTE)
    assert garden.questions() == [("no_data", 30, 48)]
    # The counter comes back and saw no rain: it was a watering.
    await garden.rain(0, HOUR)
    assert garden.questions() == []
    assert garden.waterings() == ["10. 08:11"]


async def test_a_counter_from_the_next_day_answers_nothing(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(STATE_UNAVAILABLE, 13 * HOUR)  # 23:00 in Berlin
    await garden.soil(48, 10 * MINUTE)
    await garden.wait(15 * MINUTE)
    # It starts at zero every day, so rain from before midnight is lost.
    await garden.rain(0, 9 * HOUR)
    assert garden.questions() == [("no_data", 30, 48)]
    assert garden.waterings() == []


async def test_rain_after_an_outage_answers_the_question(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(STATE_UNAVAILABLE)
    await garden.soil(48, 10 * MINUTE)
    await garden.wait(15 * MINUTE)
    await garden.rain(7, 2 * HOUR)
    assert not garden.questions()
    assert not garden.waterings()
    (day,) = garden.manager.water.history(garden.plant_id)["rain"]
    assert (day["amount_mm"], day["late"], day["moisture_before"]) == (7, True, 30)


async def test_rain_from_the_day_before_an_outage_ended(plant: Plant) -> None:
    garden = await plant()
    await garden.soil(30, 12 * HOUR)
    await garden.rain(STATE_UNAVAILABLE, HOUR)
    await garden.soil(48, 10 * MINUTE)  # 23:10 in Berlin
    await garden.wait(15 * MINUTE)
    assert garden.questions() == [("no_data", 30, 48)]
    await garden.rain(9, 9 * HOUR)
    assert not garden.questions()
    assert not garden.waterings()
    # It counts for the day it arrived.
    assert [day[:2] for day in garden.days()] == [("11", 9)]


# --- Late rain and detected waterings ------------------------------------------


async def _polled_shower(garden: Garden) -> None:
    """Report rain 50 minutes after it wetted the soil and was taken for water."""
    await garden.rain(0)
    await garden.soil(48, 10 * MINUTE)
    await garden.wait(20 * MINUTE)
    assert garden.waterings() == ["10. 08:11"]


async def test_late_rain_replaces_a_detected_watering(plant: Plant) -> None:
    garden = await plant()
    await _polled_shower(garden)
    await garden.rain(5, 20 * MINUTE)
    assert garden.waterings() == []
    assert [day[:2] for day in garden.days()] == [("10", 5)]


@pytest.mark.parametrize("change", ["note", "time", "manual"])
async def test_late_rain_keeps_what_someone_knows(plant: Plant, change: str) -> None:
    garden = await plant()
    await _polled_shower(garden)
    (event,) = garden.plant.care_events
    await garden.wait(MINUTE)
    if change == "note":
        await garden.manager.async_edit_care_event(
            garden.plant_id,
            expected_revision=garden.plant.revision,
            event_id=event.id,
            kind="watering",
            occurred_at=event.occurred_at,
            payload={"note": "With the can"},
        )
    elif change == "time":
        await garden.manager.async_edit_care_event(
            garden.plant_id,
            expected_revision=garden.plant.revision,
            event_id=event.id,
            kind="watering",
            occurred_at="2026-06-10T10:05:00+02:00",
            payload={"note": None},
        )
    else:
        await garden.manager.async_add_care_event(
            garden.plant_id,
            expected_revision=None,
            kind="watering",
            occurred_at=event.occurred_at,
            payload={"note": None},
        )
    await garden.rain(5, 19 * MINUTE)
    assert garden.waterings() == ["10. 08:05" if change == "time" else "10. 08:11"]
    assert [day[:2] for day in garden.days()] == [("10", 5)]


async def test_little_late_rain_keeps_the_watering(plant: Plant) -> None:
    garden = await plant()
    await _polled_shower(garden)
    await garden.rain(0.5, 20 * MINUTE)
    assert garden.waterings() == ["10. 08:11"]


# --- Too wet and Needs water ---------------------------------------------------


async def test_too_wet_waits_a_day_after_rain(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(9)
    await garden.soil(85)
    assert garden.alert() == "ok"
    await garden.soil(84, 23 * HOUR)
    assert garden.alert() == "ok"
    await garden.wait(HOUR)
    # By itself, without a new reading.
    assert garden.alert() == "wet"


async def test_rain_every_day_does_not_keep_too_wet_off(plant: Plant) -> None:
    garden = await plant()
    alerts = []
    total = 0
    for _day in range(4):
        # 11:00 in Berlin, and rain every six hours.
        for _shower in range(4):
            total += 4
            await garden.rain(total, 3 * HOUR)
            await garden.soil(88, HOUR)
            await garden.soil(80, 2 * HOUR)
        alerts.append(garden.alert())
    assert alerts == ["ok", "wet", "wet", "wet"]


async def test_a_running_alert_stays_on_when_it_rains(plant: Plant) -> None:
    garden = await plant(detection=False)
    await garden.soil(62)
    await garden.soil(78, 2 * HOUR)
    await garden.wait(HOUR)
    assert garden.alert() == "wet"
    await garden.rain(9)
    await garden.soil(95)
    assert garden.alert() == "wet"


async def test_an_alert_that_is_about_to_end_stays_on_when_it_rains(
    plant: Plant,
) -> None:
    garden = await plant(detection=False)
    await garden.soil(62)
    # Below the maximum of 55, but not yet below where the alert ends.
    await garden.soil(54, 2 * HOUR)
    assert garden.alert() == "wet"
    await garden.rain(9)
    await garden.soil(75)
    assert garden.alert() == "wet"


async def test_a_dip_between_showers_starts_no_new_day(plant: Plant) -> None:
    garden = await plant()
    alerts = []
    for shower in range(1, 11):
        # Every four hours the soil gets too wet and nearly dries again.
        await garden.rain(4 * shower, 2 * HOUR)
        await garden.soil(80)
        alerts.append(garden.alert())
        await garden.soil(50, 2 * HOUR)
    assert alerts == ["ok"] * 6 + ["wet"] * 4


async def test_rain_after_dry_days_waits_again(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(9)
    await garden.soil(80)
    await garden.soil(50, 10 * HOUR)
    await garden.soil(40, 48 * HOUR)
    await garden.rain(18)
    await garden.soil(80)
    await garden.soil(79, 20 * HOUR)
    assert garden.alert() == "ok"


async def test_soil_that_was_too_wet_before_the_rain_is_no_reason_to_wait(
    plant: Plant,
) -> None:
    garden = await plant(detection=False)
    await garden.soil(70)
    await garden.soil(70, 2 * HOUR)
    await garden.rain(9)
    await garden.soil(80)
    # A restart forgets the alert that was on, but not the soil from before.
    await garden.reload()
    await garden.soil(80)
    assert garden.alert() == "wet"


async def test_a_small_rise_is_reason_enough_to_wait(plant: Plant) -> None:
    garden = await plant()
    await garden.soil(44, 3 * HOUR)
    await garden.soil(52, 3 * HOUR)
    await garden.rain(9)
    await garden.soil(58)
    assert garden.waterings() == []
    await garden.soil(58, 10 * HOUR)
    assert garden.alert() == "ok"


async def test_quiet_time_survives_a_restart(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(9)
    await garden.soil(85)
    await garden.wait(HOUR)
    await garden.reload()
    assert garden.alert() == "ok"
    await garden.soil(85, 24 * HOUR)
    assert garden.alert() == "wet"


async def test_a_rise_is_judged_after_a_restart(plant: Plant) -> None:
    garden = await plant()
    await garden.soil(48, 20 * MINUTE)
    await garden.reload()
    await garden.rain(0)
    await garden.wait(16 * MINUTE)
    assert garden.waterings() == ["10. 08:20"]


async def test_a_wet_rise_without_rain_never_flashes_too_wet(
    hass: HomeAssistant, plant: Plant
) -> None:
    garden = await plant()
    seen: list[str] = []
    controller = garden.manager.get_moisture_controller(garden.plant_id)
    assert controller is not None
    controller.add_listener(lambda: seen.append(garden.alert()))
    await garden.soil(90, 20 * MINUTE)
    await garden.wait(15 * MINUTE)
    await garden.wait(MINUTE)
    await garden.wait(MINUTE)
    assert garden.waterings() == ["10. 08:20"]
    assert set(seen) == {"ok"}


async def test_overview_says_when_the_alerts_return(plant: Plant) -> None:
    garden = await plant()

    def _rest() -> dict[str, Any]:
        rest: dict[str, Any] = plant_overview(garden.manager, garden.plant)[
            "moisture_rest"
        ]
        return rest

    def _sensor(role: str) -> str | None:
        entity_id = er.async_get(garden.hass).async_get_entity_id(
            "binary_sensor", DOMAIN, f"{DOMAIN}:{garden.plant_id}:{role}"
        )
        state = garden.hass.states.get(entity_id or "")
        assert state is not None
        until: str | None = state.attributes.get("resting_until", "absent")
        return until

    assert _rest() == {"needs_water_until": None, "too_wet_until": None}
    assert (_sensor("needs_water"), _sensor("too_wet")) == ("absent", "absent")
    await garden.rain(9)
    await garden.soil(85)
    assert _rest() == {
        "needs_water_until": None,
        "too_wet_until": "2026-06-11T08:02:00+00:00",
    }
    assert _sensor("needs_water") == "absent"
    assert _sensor("too_wet") == "2026-06-11T08:02:00+00:00"
    await garden.manager.async_add_care_event(
        garden.plant_id,
        expected_revision=None,
        kind="watering",
        occurred_at="2026-06-10T10:00:00+02:00",
        payload={"note": None},
    )
    assert _rest() == {
        "needs_water_until": "2026-06-11T10:00:00+02:00",
        "too_wet_until": "2026-06-11T08:02:00+00:00",
    }
    assert _sensor("needs_water") == "2026-06-11T10:00:00+02:00"
    assert _sensor("too_wet") == "2026-06-11T08:02:00+00:00"


# --- Days ----------------------------------------------------------------------


async def test_days_at_midnight_and_the_clock_change(
    plant: Plant, freezer: FrozenDateTimeFactory
) -> None:
    garden = await plant()
    # The night in which Berlin goes back from summer to winter time.
    freezer.move_to(datetime(2026, 10, 24, 21, 50, tzinfo=UTC))
    await garden.rain(2, timedelta(0))  # 23:50
    await garden.rain(5, 20 * MINUTE)  # 00:10
    await garden.rain(6, 24 * HOUR)  # 23:10, still the 25th
    await garden.rain(8, HOUR)  # 00:10
    assert [day[:2] for day in garden.days()] == [("26", 2), ("25", 4), ("24", 2)]


async def test_drizzle_has_no_line_but_counts_in_the_sum(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(0.5)
    assert garden.days() == []
    await garden.rain(0.9, 4 * HOUR)
    assert garden.days() == []
    await garden.rain(1.3, 4 * HOUR)
    assert garden.days()[0][:2] == ("10", 1.3)


async def test_inches(plant: Plant) -> None:
    garden = await plant(unit="in")
    await garden.rain(0.25)
    await garden.soil(48)
    assert garden.days()[0][1] == pytest.approx(6.35)
    assert garden.waterings() == []


# --- Answers -------------------------------------------------------------------


async def _question(garden: Garden) -> str:
    await garden.rain(4)
    await garden.soil(30, 3 * HOUR)
    await garden.soil(48)
    await garden.wait(15 * MINUTE)
    (rise,) = garden.manager.water.history(garden.plant_id)["unclear"]
    record_id: str = rise["id"]
    return record_id


async def test_answers(
    hass: HomeAssistant, plant: Plant, hass_ws_client: WebSocketGenerator
) -> None:
    garden = await plant()
    record_id = "b" * 32
    for record in (
        _rain(NOW - 4 * HOUR, NOW - 4 * HOUR, 4),
        WaterRecord(record_id, "unclear", NOW, NOW, reason="after_rain"),
    ):
        water = PlantWater(30, None if record.kind == "rain" else 48)
        garden.manager.water.log.put(replace(record, plants={garden.plant_id: water}))
    client = await _connect(hass, hass_ws_client)

    async def _send(command: str, **data: Any) -> dict[str, Any]:
        await client.send_json_auto_id(
            {"type": f"smart_plants/water/{command}", "plant_id": garden.plant_id}
            | data
        )
        response: dict[str, Any] = await client.receive_json()
        return response

    async def _answer(answer: str | None) -> None:
        response = await _send("answer", record_id=record_id, answer=answer)
        assert response["success"], response

    await _answer("watering")
    assert garden.waterings() == ["10. 08:00"]
    assert garden.questions() == []
    await _answer("watering")
    assert len(garden.waterings()) == 1
    # Taking it back removes the entry and asks again.
    await _answer(None)
    assert garden.waterings() == []
    assert len(garden.questions()) == 1
    await _answer("other")
    assert garden.questions() == []
    assert garden.days() == [("10", 4, 30, None)]
    await _answer("rain")
    assert garden.days() == [("10", 4, 30, 48)]

    response = await _send("hide", record_ids=[record_id], hidden=True)
    assert response["success"]
    assert garden.days() == [("10", 4, 30, None)]
    await _send("hide", record_ids=[record_id], hidden=False)
    result = (await _send("history"))["result"]
    assert result["rain"][0]["moisture_after"] == 48
    assert result["unclear"] == []

    for command in (
        _send("answer", record_id="nope", answer="rain"),
        _send("hide", record_ids=[record_id, "nope"], hidden=True),
        _send("answer", record_id=result["rain"][0]["record_ids"][0], answer="other"),
    ):
        assert (await command)["error"]["code"] == "not_found"
    # Nothing was hidden by the command that failed.
    assert garden.days() == [("10", 4, 30, 48)]


async def test_deleting_the_watering_asks_again(plant: Plant) -> None:
    garden = await plant()
    record_id = await _question(garden)
    await garden.manager.water.async_answer(garden.plant_id, record_id, "watering")
    (event,) = garden.plant.care_events
    await garden.manager.async_delete_care_event(
        garden.plant_id, expected_revision=garden.plant.revision, event_id=event.id
    )
    assert garden.questions() == [("after_rain", 30, 48)]


async def test_taking_back_an_answer_keeps_a_note(plant: Plant) -> None:
    garden = await plant()
    record_id = await _question(garden)
    await garden.manager.water.async_answer(garden.plant_id, record_id, "watering")
    (event,) = garden.plant.care_events
    await garden.manager.async_edit_care_event(
        garden.plant_id,
        expected_revision=garden.plant.revision,
        event_id=event.id,
        kind="watering",
        occurred_at=event.occurred_at,
        payload={"note": "With the can"},
    )
    await garden.manager.water.async_answer(garden.plant_id, record_id, "rain")
    assert garden.waterings() == ["10. 11:02"]


async def test_rain_that_was_a_watering(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(4)
    await garden.soil(48)
    ((record_id,),) = [
        day["record_ids"]
        for day in garden.manager.water.history(garden.plant_id)["rain"]
    ]
    await garden.manager.water.async_answer(garden.plant_id, record_id, "watering")
    assert garden.waterings() == ["10. 08:02"]
    # It did rain, but the soil doesn't show that.
    assert garden.days() == [("10", 4, None, None)]


# --- Errors and changes --------------------------------------------------------


async def test_moving_the_plant_ends_the_watch(plant: Plant) -> None:
    garden = await plant()
    await garden.manager.async_update_plant(
        garden.plant_id, expected_revision=garden.plant.revision, placement=COVERED
    )
    await garden.wait(HOUR)
    await garden.soil(60)
    assert garden.waterings() == ["10. 09:01"]


async def test_another_soil_sensor_is_watched_too(
    hass: HomeAssistant, plant: Plant
) -> None:
    garden = await plant()
    other = "sensor.mock_other_soil"
    hass.states.async_set(other, "30", PERCENT)
    await garden.manager.async_set_moisture_sources(
        garden.plant_id,
        expected_revision=garden.plant.revision,
        sources=[{"entity_id": other}],
    )
    await garden.rain(4, 20 * MINUTE)
    await garden.wait(MINUTE)
    hass.states.async_set(other, "48", PERCENT)
    await hass.async_block_till_done()
    await garden.wait(HOUR)
    assert garden.waterings() == []
    assert garden.days() == [("10", 4, 30, 48)]


async def test_an_error_here_never_disturbs_the_soil_moisture(
    plant: Plant, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    garden = await plant()

    def _broken(*_args: object, **_kwargs: object) -> None:
        raise RuntimeError("synthetic")

    base = "custom_components.smart_plants.water_effect.SoilWatch"
    monkeypatch.setattr(f"{base}.soil", _broken)
    monkeypatch.setattr(f"{base}.hold_rise", _broken)
    await garden.soil(48)
    # Then a rise is a watering, as without a rain sensor.
    assert garden.waterings() == ["10. 08:01"]
    assert "could not compare" in caplog.text


async def test_a_plant_sensor_is_no_rain_sensor(
    hass: HomeAssistant, plant: Plant
) -> None:
    from custom_components.smart_plants.water_tracker import (  # noqa: PLC0415
        UnsuitableSensorError,
    )

    garden = await plant()
    tray = "binary_sensor.mock_tray"
    hass.states.async_set(tray, "off", {"device_class": "moisture"})
    check = await garden.manager.water.async_check_rain_sensor(tray)
    assert check.reading == "wet"
    await garden.manager.async_set_role_sources(
        garden.plant_id,
        expected_revision=garden.plant.revision,
        role="water_presence",
        sources=[{"entity_id": tray}],
    )
    with pytest.raises(UnsuitableSensorError) as error:
        await garden.manager.water.async_check_rain_sensor(tray)
    assert error.value.reason == "plant_sensor"


@pytest.mark.parametrize(("after", "offered"), [(34, False), (35, True)])
async def test_only_a_clear_rise_can_be_corrected(
    plant: Plant, after: float, *, offered: bool
) -> None:
    # A wobble of a few points during the rain isn't worth a question.
    garden = await plant()
    await garden.rain(4)
    await garden.soil(after, 20 * MINUTE)
    [day] = garden.manager.water.history(garden.plant_id)["rain"]
    assert (day["moisture_before"], day["moisture_after"]) == (30, after)
    assert (day["rise_id"] is not None) is offered


# --- One watering is one entry -------------------------------------------------


def _history(garden: Garden) -> tuple[Any, ...]:
    """Return everything an answer can change, without the revision."""
    return garden.plant.care_events, garden.plant.care_tasks, garden.questions()


async def test_an_answer_leaves_another_detected_watering_alone(plant: Plant) -> None:
    garden = await plant()
    water = garden.manager.water
    record_id = await _question(garden)
    await garden.soil(30, 4 * HOUR)
    await garden.soil(60)
    await garden.wait(15 * MINUTE)
    assert garden.waterings() == ["10. 15:18"]
    before = _history(garden)

    await water.async_answer(garden.plant_id, record_id, "watering")
    assert sorted(garden.waterings()) == ["10. 11:02", "10. 15:18"]
    await water.async_answer(garden.plant_id, record_id, None)
    assert _history(garden) == before


async def _log(garden: Garden, ago: timedelta = 0 * MINUTE) -> None:
    await garden.manager.async_add_care_event(
        garden.plant_id,
        expected_revision=None,
        kind="watering",
        occurred_at=(dt_util.now() - ago).isoformat(),
        payload={"note": None},
    )
    await garden.hass.async_block_till_done()


async def test_a_logged_watering_leaves_nothing_to_ask(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(4)
    await garden.soil(30, 3 * HOUR)
    await garden.soil(48)
    await garden.wait(2 * MINUTE)
    await _log(garden)
    await garden.wait(15 * MINUTE)
    assert garden.questions() == []
    assert garden.manager.water.unclear_rises() == []
    assert garden.waterings() == ["10. 11:04"]


async def test_an_answer_uses_the_entry_that_is_there(plant: Plant) -> None:
    garden = await plant()
    water = garden.manager.water
    record_id = await _question(garden)
    # Written down later, for the time it happened.
    await _log(garden, 13 * MINUTE)
    before = _history(garden)
    for _ in range(2):
        await water.async_answer(garden.plant_id, record_id, "watering")
        assert garden.waterings() == ["10. 11:04"]
        assert garden.questions() == []
    await garden.reload()
    # Taking the answer back keeps what someone wrote themselves.
    water = garden.manager.water
    await water.async_answer(garden.plant_id, record_id, None)
    assert _history(garden) == before
    await water.async_answer(garden.plant_id, record_id, "watering")
    await water.async_answer(garden.plant_id, record_id, "rain")
    assert garden.waterings() == ["10. 11:04"]


async def test_a_watering_hours_later_is_another_one(plant: Plant) -> None:
    garden = await plant()
    record_id = await _question(garden)
    await garden.wait(3 * HOUR)
    await _log(garden)
    await garden.manager.water.async_answer(garden.plant_id, record_id, "watering")
    assert sorted(garden.waterings()) == ["10. 11:02", "10. 14:17"]


async def test_rain_that_was_a_logged_watering(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(4)
    await garden.soil(48)
    await _log(garden)
    [day] = garden.manager.water.history(garden.plant_id)["rain"]
    await garden.manager.water.async_answer(garden.plant_id, day["rise_id"], "watering")
    assert garden.waterings() == ["10. 08:02"]


# --- Rain that raised the soil is always there ---------------------------------


async def test_a_little_rain_on_both_sides_of_midnight(plant: Plant) -> None:
    garden = await plant()
    water = garden.manager.water
    await garden.soil(30, timedelta(hours=13, minutes=40))
    await garden.rain(0.6, 15 * MINUTE)
    # Midnight is at 22:00 UTC.
    await garden.rain(1.2, 10 * MINUTE)
    await garden.soil(48)
    await garden.wait(HOUR)
    assert garden.waterings() == []
    assert garden.questions() == []
    assert garden.days() == [("11", 0.6, 30, 48)]
    [day] = water.days(None)
    assert (day.day.day, day.amount_mm, day.plant_ids) == (11, 0.6, [garden.plant_id])

    rise_id = water.history(garden.plant_id)["rain"][0]["rise_id"]
    await water.async_answer(garden.plant_id, rise_id, "watering")
    assert garden.waterings() == ["10. 22:06"]
    # Without the rise it is only drizzle again.
    assert garden.days() == []
    assert water.days(None) == []
    await water.async_answer(garden.plant_id, rise_id, None)
    assert garden.days() == [("11", 0.6, 30, 48)]


async def test_a_rise_while_it_rains_can_be_corrected(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(4)
    await garden.soil(48)
    # The rain goes on, and the soil sensor has nothing new to say.
    await garden.rain(5, 10 * MINUTE)
    [day] = garden.manager.water.history(garden.plant_id)["rain"]
    assert day["moisture_after"] is None
    await garden.manager.water.async_answer(garden.plant_id, day["rise_id"], "watering")
    assert garden.waterings() == ["10. 08:02"]


async def test_a_replaced_watering_can_be_brought_back(plant: Plant) -> None:
    garden = await plant()
    await _polled_shower(garden)
    await garden.rain(5, 20 * MINUTE)
    assert garden.waterings() == []
    [day] = garden.manager.water.history(garden.plant_id)["rain"]
    await garden.manager.water.async_answer(garden.plant_id, day["rise_id"], "watering")
    assert garden.waterings() == ["10. 08:11"]


# --- Removed rain ----------------------------------------------------------------


def _hide(garden: Garden, *, hidden: bool = True) -> None:
    ids = [
        record.id
        for record in garden.manager.water.log.records
        if record.kind == "rain"
    ]
    garden.manager.water.set_hidden(garden.plant_id, ids, hidden=hidden)


async def test_removed_rain_explains_nothing(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(4)
    _hide(garden)
    await garden.soil(48, 5 * MINUTE)
    await garden.wait(16 * MINUTE)
    assert garden.waterings() == ["10. 08:06"]
    assert garden.days() == []


async def test_removed_rain_keeps_no_alert_quiet(plant: Plant) -> None:
    garden = await plant(detection=False)
    await garden.rain(9)
    await garden.soil(85)
    assert garden.alert() == "ok"
    _hide(garden)
    assert garden.alert() == "wet"


# --- A restart while the soil is too wet ---------------------------------------


async def test_a_restart_does_not_start_the_wait_again(plant: Plant) -> None:
    garden = await plant()
    await garden.rain(9)
    await garden.soil(85)
    # A dip between two showers is no new start of the wait either.
    await garden.soil(50, 17 * HOUR)
    await garden.rain(18, HOUR)
    await garden.soil(90)
    assert garden.alert() == "ok"
    await garden.reload()
    assert garden.alert() == "ok"
    await garden.soil(89, 6 * HOUR)
    assert garden.alert() == "wet"
    for _ in range(2):
        await garden.reload()
        assert garden.alert() == "wet"
        await garden.soil(88, HOUR)
        assert garden.alert() == "wet"


async def test_an_alert_from_before_the_rain_stays_on_after_a_restart(
    plant: Plant,
) -> None:
    garden = await plant(detection=False)
    await garden.soil(70)
    # Below the maximum of 55, but not yet below where the alert ends.
    await garden.soil(54, 2 * HOUR)
    await garden.rain(9)
    await garden.soil(80)
    assert garden.alert() == "wet"
    await garden.reload()
    assert garden.alert() == "wet"
    await garden.soil(79, HOUR)
    assert garden.alert() == "wet"


async def test_soil_that_dried_while_off_is_no_old_alert(plant: Plant) -> None:
    garden = await plant(detection=False)
    await garden.soil(70)
    await garden.wait(MINUTE)
    garden.hass.states.async_set(SOIL, "40", PERCENT)
    await garden.reload()
    await garden.rain(9)
    await garden.soil(80)
    assert garden.alert() == "ok"


async def test_an_alert_from_days_ago_is_no_reason(plant: Plant) -> None:
    garden = await plant(detection=False)
    await garden.soil(70)
    await garden.soil(54, 2 * HOUR)
    assert garden.alert() == "wet"
    assert await garden.hass.config_entries.async_unload(garden.entry.entry_id)
    garden.freezer.tick(48 * HOUR)
    garden.hass.states.async_set(RAIN, "9", garden.attributes)
    garden.hass.states.async_set(SOIL, "54", PERCENT, force_update=True)
    assert await garden.hass.config_entries.async_setup(garden.entry.entry_id)
    await garden.hass.async_block_till_done()
    await garden.soil(80)
    assert garden.alert() == "ok"


# --- A rise that waits when its rain sensor goes ----------------------------------


@pytest.mark.parametrize("detection", [True, False])
@pytest.mark.parametrize("change", ["remove", "move"])
async def test_a_waiting_rise_without_a_rain_sensor(
    plant: Plant, change: str, *, detection: bool
) -> None:
    garden = await plant(detection=detection)
    await garden.soil(48)
    await garden.wait(5 * MINUTE)
    if change == "remove":
        [source] = garden.manager.water.sources
        await garden.manager.water.async_remove_source(source.id)
    else:
        await garden.manager.async_update_plant(
            garden.plant_id, expected_revision=garden.plant.revision, placement=COVERED
        )
    await garden.wait(HOUR)
    assert garden.waterings() == (["10. 08:01"] if detection else [])
    assert garden.manager.water.log.records == ()


async def test_a_waiting_rise_of_a_deleted_plant(
    plant: Plant, caplog: pytest.LogCaptureFixture
) -> None:
    garden = await plant()
    await garden.soil(48)
    await garden.manager.async_archive_plant(
        garden.plant_id, expected_revision=garden.plant.revision
    )
    await garden.wait(HOUR)
    assert garden.manager.water.log.records == ()
    assert "Could not log" not in caplog.text


# --- What someone knows about a detected watering stays --------------------------


def _detected(**more: Any) -> CareEvent:
    return CareEvent(
        **{
            "id": "e6e6553a-f34c-4d88-864c-000000000001",
            "occurred_at": "2026-06-10T10:11:00+02:00",
            "local_date": "2026-06-10",
            "created_at": "2026-06-10T08:26:00Z",
            "updated_at": "2026-06-10T08:26:00Z",
            "payload": {"note": None},
            "provenance": "sensor",
            **more,
        }
    )


def test_which_waterings_nobody_touched() -> None:
    assert is_untouched_detection(_detected())
    changes: tuple[dict[str, Any], ...] = (
        {"photos": ("photo",)},
        {"payload": {"note": "With the can"}},
        # Someone corrected the time, or removed a photo again.
        {"updated_at": "2026-06-10T09:00:00Z"},
        {"provenance": "manual"},
        {"kind": "fertilizing"},
    )
    for change in changes:
        assert not is_untouched_detection(_detected(**change)), change


@pytest.mark.parametrize("change", ["note", "photo", "time"])
async def test_an_entry_someone_changed_meanwhile_is_not_taken_back(
    plant: Plant, change: str
) -> None:
    garden = await plant()
    await _polled_shower(garden)
    manager = garden.manager
    record = garden.plant
    [event] = record.care_events
    # It is decided, but not done yet when the change is saved.
    async with manager._mutation_lock:
        manager.take_back_detected_waterings(garden.plant_id, [event.id])
        await asyncio.sleep(0)
        changes: dict[str, dict[str, Any]] = {
            "note": {"payload": {"note": "With the can"}},
            "photo": {"photos": ("photo",)},
            "time": {"updated_at": "2026-06-10T09:00:00Z"},
        }
        edited = replace(event, **changes[change])
        manager._snapshot = replace(
            manager._snapshot,
            plants={
                **manager._snapshot.plants,
                record.id: replace(record, care_events=(edited,)),
            },
        )
    await garden.hass.async_block_till_done()
    assert [item.id for item in garden.plant.care_events] == [event.id]


# --- Two rises on one day ----------------------------------------------------------


async def test_two_rises_hours_apart_are_two_questions(plant: Plant) -> None:
    garden = await plant()
    await _question(garden)
    await garden.soil(30, HOUR + 30 * MINUTE)
    await garden.soil(55)
    await garden.wait(15 * MINUTE)
    assert garden.questions() == [("after_rain", 30, 55), ("after_rain", 30, 48)]
    water = garden.manager.water
    later, first = water.history(garden.plant_id)["unclear"]
    # Each answer is about its own rise.
    await water.async_answer(garden.plant_id, first["id"], "watering")
    assert garden.waterings() == ["10. 11:02"]
    assert garden.questions() == [("after_rain", 30, 55)]
    await water.async_answer(garden.plant_id, later["id"], "rain")
    assert garden.waterings() == ["10. 11:02"]
    assert garden.questions() == []


async def test_an_entry_belongs_to_one_rise_only(plant: Plant) -> None:
    garden = await plant()
    water = garden.manager.water
    await _question(garden)
    await _log(garden, 10 * MINUTE)
    await garden.soil(30, 50 * MINUTE)
    await garden.soil(55, 5 * MINUTE)
    await garden.wait(15 * MINUTE)
    first = water.history(garden.plant_id)["unclear"][-1]
    await water.async_answer(garden.plant_id, first["id"], "watering")
    assert garden.waterings() == ["10. 11:07"]
    other = PlantWater(30, 55)
    record = WaterRecord(
        "c" * 32,
        "unclear",
        NOW + timedelta(hours=3, minutes=50),
        NOW + timedelta(hours=3, minutes=55),
        reason="after_rain",
        plants={garden.plant_id: other},
    )
    water.log.put(record)
    # The entry is within the hour, but it explains the other rise already.
    await water.async_answer(garden.plant_id, record.id, "watering")
    assert sorted(garden.waterings()) == ["10. 11:07", "10. 11:55"]
