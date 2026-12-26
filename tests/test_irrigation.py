"""Irrigation runs: how they are read, what they explain and what they change."""

from __future__ import annotations

import json
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, replace
from datetime import UTC, datetime, timedelta
from typing import Any
from unittest.mock import patch
from uuid import uuid4

import pytest
from custom_components.smart_plants.care import CareEvent, parse_timeline_cursor
from custom_components.smart_plants.const import DOMAIN, WATER_LOG_STORAGE_KEY
from custom_components.smart_plants.diagnostics import (
    async_get_config_entry_diagnostics,
)
from custom_components.smart_plants.manager import SmartPlantsManager
from custom_components.smart_plants.models import PlantPlacement, SensorSource
from custom_components.smart_plants.overview import plant_overview
from custom_components.smart_plants.rain_reader import RainStep
from custom_components.smart_plants.run_reader import RunReader, past_runs
from custom_components.smart_plants.sensor import _LastWateredSensor
from custom_components.smart_plants.water import (
    LastReading,
    PlantWater,
    WaterGap,
    WaterRecord,
    WaterSource,
)
from custom_components.smart_plants.water_effect import explain, logs_run
from custom_components.smart_plants.water_log import WaterLog
from custom_components.smart_plants.water_store import StoredWaterLog
from custom_components.smart_plants.water_tracker import (
    UnsuitableSensorError,
    WaterSourceNotFoundError,
)
from freezegun.api import FrozenDateTimeFactory
from homeassistant.core import Context, HomeAssistant
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import (
    MockConfigEntry,
    MockUser,
    async_fire_time_changed,
)
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

from .test_websocket_api import _connect, _setup

VALVE = "valve.mock_drip"
SOIL = "sensor.mock_soil"
RAIN = "sensor.mock_rain"
PERCENT = {"unit_of_measurement": "%"}
COUNTER = {
    "device_class": "precipitation",
    "state_class": "total_increasing",
    "unit_of_measurement": "mm",
}
NOW = datetime(2026, 6, 10, 8, 0, tzinfo=UTC)
SECOND = timedelta(seconds=1)
MINUTE = timedelta(minutes=1)
HOUR = timedelta(hours=1)
INDOOR = PlantPlacement("indoor", None, None, None)
OUTDOOR = PlantPlacement("outdoor", None, None, None)


@pytest.fixture(autouse=True)
async def _clock(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> None:
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to(NOW)


# --- Reading a source ------------------------------------------------------


def test_a_run_is_what_lies_between_on_and_off() -> None:
    reader = RunReader()
    assert reader.observe(NOW, 0) is None
    assert reader.observe(NOW + MINUTE, 1) is None
    step = reader.tick(NOW + 2 * MINUTE)
    assert step is not None
    assert (step.start, step.end, step.running) == (
        NOW + MINUTE,
        NOW + 2 * MINUTE,
        True,
    )
    step = reader.observe(NOW + 5 * MINUTE, 0)
    assert step is not None
    assert (step.start, step.end) == (NOW + 2 * MINUTE, NOW + 5 * MINUTE)
    assert not step.running
    assert reader.on_since is None


def test_a_flicker_is_no_run() -> None:
    reader = RunReader()
    reader.observe(NOW, 1)
    assert reader.observe(NOW + 9 * SECOND, 0) is None
    reader.observe(NOW + MINUTE, 1)
    assert reader.observe(NOW + MINUTE + 10 * SECOND, 0) is not None


@pytest.mark.parametrize(
    ("away", "value", "expected"),
    [
        # Still on: the run went on. Off: it ended at the last known time.
        (HOUR, 1, (NOW + HOUR, True, False)),
        (HOUR, 0, (NOW, False, True)),
        # After a long time still on is hardly the same run.
        (13 * HOUR, 1, (NOW, False, True)),
    ],
)
def test_after_a_restart(
    away: timedelta, value: float, expected: tuple[datetime, bool, bool]
) -> None:
    reader = RunReader(LastReading(1, NOW, since=NOW - MINUTE))
    assert not reader.has_data
    # While the source has no state nothing is decided.
    assert reader.tick(NOW + MINUTE) is None
    assert reader.drop_out(NOW + MINUTE) is None
    step = reader.observe(NOW + away, value)
    assert step is not None
    assert (step.end, step.running, step.open_end) == expected
    assert reader.has_data


def test_on_all_day_is_a_long_run() -> None:
    reader = RunReader()
    # It was on before anyone looked; only the water from now on is recorded.
    reader.observe(NOW, 1, NOW - 11 * HOUR)
    step = reader.tick(NOW + 59 * MINUTE)
    assert step is not None
    assert step.start == NOW
    assert not step.long_run
    step = reader.tick(NOW + HOUR)
    assert step is not None
    assert step.long_run


def test_a_clock_set_back_starts_over() -> None:
    reader = RunReader()
    reader.observe(NOW, 1)
    assert reader.observe(NOW - HOUR, 1) is None
    assert reader.on_since == NOW - HOUR


def test_past_runs() -> None:
    samples: list[tuple[datetime, float | None]] = [
        (NOW, 0),
        (NOW + 1 * HOUR, 1),
        (NOW + 1 * HOUR + 10 * MINUTE, 0),
        # A pause of less than an hour is the same run.
        (NOW + 1 * HOUR + 30 * MINUTE, 1),
        (NOW + 1 * HOUR + 40 * MINUTE, 0),
        (NOW + 5 * HOUR, None),
        (NOW + 6 * HOUR, 1),
    ]
    assert past_runs(samples, NOW + 7 * HOUR) == [
        (NOW + HOUR, NOW + 1 * HOUR + 40 * MINUTE),
        (NOW + 6 * HOUR, NOW + 7 * HOUR),
    ]


# --- What a rise came from ---------------------------------------------------


def _record(kind: str, start: datetime, end: datetime, **more: Any) -> WaterRecord:
    return WaterRecord(
        **{
            "id": f"{kind}{start:%d%H%M}",
            "kind": kind,
            "start": start,
            "end": end,
            "source_id": kind,
            "amount_mm": 8 if kind == "rain" else None,
            "on_seconds": None if kind == "rain" else (end - start).total_seconds(),
            "plants": {"p": PlantWater()},
            **more,
        }
    )


RUN = _record("irrigation", NOW, NOW + 20 * MINUTE)
SHOWER = _record("rain", NOW, NOW + 20 * MINUTE)


@pytest.mark.parametrize(
    ("minutes", "expected"),
    [
        (-16, ("none", None)),
        (-15, ("irrigation", None)),
        (10, ("irrigation", None)),
        (140, ("irrigation", None)),
        (141, ("unclear", "after_irrigation")),
        (380, ("unclear", "after_irrigation")),
        (381, ("none", None)),
    ],
)
def test_time_between_run_and_rise(
    minutes: int, expected: tuple[str, str | None]
) -> None:
    at = NOW + minutes * MINUTE
    cause = explain([RUN], (), at, at)
    assert (cause.kind, cause.reason) == expected


def test_rain_and_a_run_at_once_are_both_the_cause() -> None:
    at = NOW + 30 * MINUTE
    cause = explain([SHOWER, RUN], (), at, at)
    assert cause.kind == "rain+irrigation"
    assert cause.records == (SHOWER, RUN)
    # Two irrigations as well, each with its latest run.
    other = replace(RUN, id="other", source_id="other")
    assert explain([RUN, other], (), at, at).records == (RUN, other)
    # A drizzle next to a run is no cause.
    drizzle = replace(SHOWER, amount_mm=0.3)
    assert explain([drizzle, RUN], (), at, at).records == (RUN,)


def test_what_leaves_a_rise_unclear() -> None:
    at = NOW + 30 * MINUTE
    stuck = replace(RUN, long_run=True)
    assert explain([stuck], (), at, at).reason == "long_run"
    # Known rain explains it all the same.
    assert explain([stuck, SHOWER], (), at, at).kind == "rain"
    gap = WaterGap("irrigation", NOW, NOW + HOUR, "irrigation")
    assert explain([], [gap], at, at).reason == "no_irrigation_data"
    assert explain([], [gap, WaterGap("r", NOW, at)], at, at).reason == "no_data"
    assert explain([RUN], [gap], at, at).kind == "irrigation"


# --- A plant on a drip line -----------------------------------------------


@dataclass
class Balcony:
    """One plant with a soil sensor on a drip line."""

    hass: HomeAssistant
    freezer: FrozenDateTimeFactory
    entry: MockConfigEntry
    plant_id: str
    source_id: str

    @property
    def manager(self) -> SmartPlantsManager:
        manager: SmartPlantsManager = self.entry.runtime_data.manager
        return manager

    async def wait(self, time: timedelta) -> None:
        self.freezer.tick(time)
        async_fire_time_changed(self.hass)
        await self.hass.async_block_till_done()

    async def set(
        self, entity_id: str, value: Any, after: timedelta = MINUTE, **attributes: Any
    ) -> None:
        await self.wait(after)
        self.hass.states.async_set(entity_id, str(value), attributes, force_update=True)
        await self.hass.async_block_till_done()

    async def valve(self, state: str, after: timedelta = MINUTE) -> None:
        await self.set(VALVE, state, after)

    async def soil(self, percent: float, after: timedelta = MINUTE) -> None:
        await self.set(SOIL, percent, after, **PERCENT)

    async def run(self, minutes: int = 20) -> None:
        await self.valve("open")
        await self.valve("closed", minutes * MINUTE)

    async def reload(self) -> None:
        assert await self.hass.config_entries.async_reload(self.entry.entry_id)
        await self.hass.async_block_till_done()

    async def log_watering(
        self, *, context: Context | None = None, **more: Any
    ) -> None:
        """Log a watering, without ``context`` like an automation."""
        await self.hass.services.async_call(
            DOMAIN,
            "log_care",
            {"device_id": self.device_id, "kind": "watering", **more},
            blocking=True,
            context=context,
        )

    @property
    def device_id(self) -> str:
        entity_id = self.entity("sensor", "last_watered")
        entry = er.async_get(self.hass).async_get(entity_id)
        assert entry is not None
        assert entry.device_id is not None
        return entry.device_id

    def entity(self, domain: str, key: str) -> str:
        for item in er.async_entries_for_config_entry(
            er.async_get(self.hass), self.entry.entry_id
        ):
            if item.domain == domain and item.unique_id.endswith(key):
                return item.entity_id
        raise AssertionError(key)

    def history(self) -> dict[str, Any]:
        return self.manager.water.history(self.plant_id)

    def runs(self) -> list[tuple[Any, ...]]:
        """Return date, minutes, soil before and after, and if it rose, per run."""
        return [
            (
                day["date"][-2:],
                run["minutes"],
                run["moisture_before"],
                run["moisture_after"],
                run["raised"],
            )
            for day in self.history()["irrigation"]
            for run in day["runs"]
        ]

    def questions(self) -> list[str]:
        return [rise["reason"] for rise in self.history()["unclear"]]

    def waterings(self) -> int:
        events = self.manager.get_plant(self.plant_id).care_events
        return sum(event.kind == "watering" for event in events)

    def alert(self) -> str:
        controller = self.manager.get_moisture_controller(self.plant_id)
        assert controller is not None
        result = controller.current_evaluation
        return "wet" if result.too_wet else "dry" if result.needs_water else "ok"


Make = Callable[..., Awaitable[Balcony]]


@pytest.fixture
async def balcony(hass: HomeAssistant, freezer: FrozenDateTimeFactory) -> Make:
    async def _create(
        *,
        soil: float = 30,
        state: str = "closed",
        placement: PlantPlacement = INDOOR,
    ) -> Balcony:
        entry = await _setup(hass)
        manager = entry.runtime_data.manager
        hass.states.async_set(VALVE, state)
        hass.states.async_set(SOIL, str(soil), PERCENT)
        plant = await manager.async_create_plant(name="Aloe", placement=placement)
        plant = await manager.async_update_plant(
            plant.id, expected_revision=plant.revision, watering_detection=True
        )
        await manager.async_set_moisture_sources(
            plant.id, expected_revision=plant.revision, sources=[{"entity_id": SOIL}]
        )
        source = await manager.water.async_set_irrigation(
            VALVE, name="Drip line", plant_ids=[plant.id]
        )
        await hass.async_block_till_done()
        return Balcony(hass, freezer, entry, plant.id, source.id)

    return _create


async def test_a_run_that_wets_the_soil_is_no_watering(balcony: Make) -> None:
    home = await balcony()
    before = home.manager.get_plant(home.plant_id)
    await home.run()
    await home.soil(48, 10 * MINUTE)
    await home.wait(HOUR)
    assert home.runs() == [("10", 20, 30, 48, True)]
    assert home.waterings() == 0
    assert home.questions() == []
    # Nothing at all was written to the plant.
    assert home.manager.get_plant(home.plant_id) == before


async def test_soil_that_got_wet_while_the_water_ran(balcony: Make) -> None:
    home = await balcony()
    await home.valve("open")
    await home.soil(55, 5 * MINUTE)
    # The sensor keeps its value from here on, so nothing more comes from it.
    await home.valve("closed", 15 * MINUTE)
    await home.wait(HOUR)
    assert home.runs() == [("10", 20, 30, 55, True)]
    assert home.waterings() == 0


async def test_soil_still_dry_while_the_water_runs_says_nothing(balcony: Make) -> None:
    home = await balcony()
    await home.valve("open")
    await home.soil(31, 5 * MINUTE)
    await home.valve("closed", 15 * MINUTE)
    assert home.runs() == [("10", 20, 30, None, False)]


async def test_a_run_past_a_dry_pot(balcony: Make) -> None:
    home = await balcony()
    await home.run()
    await home.soil(30, 30 * MINUTE)
    assert home.runs() == [("10", 20, 30, 30, False)]


async def test_a_run_past_a_pot_that_asked_for_water(balcony: Make) -> None:
    home = await balcony(soil=5)
    await home.wait(HOUR)
    assert home.alert() == "dry"
    await home.run()
    (run,) = home.history()["irrigation"][0]["runs"]
    # The sensor said nothing since, so nobody knows yet.
    assert not run["still_dry"]
    await home.soil(5, 30 * MINUTE)
    (run,) = home.history()["irrigation"][0]["runs"]
    assert run["still_dry"]
    await home.wait(3 * HOUR)
    await home.run()
    await home.soil(40, MINUTE)
    (run, _) = home.history()["irrigation"][0]["runs"]
    assert run["raised"]
    assert not run["still_dry"]


async def test_a_short_run_is_seen_while_it_goes_on(balcony: Make) -> None:
    home = await balcony()
    await home.valve("open")
    assert home.runs() == []
    await home.wait(12 * SECOND)
    (run,) = home.history()["irrigation"][0]["runs"]
    assert run["running"]
    await home.valve("closed", SECOND)
    (run,) = home.history()["irrigation"][0]["runs"]
    assert not run["running"]


async def test_moving_valves_count_as_open(balcony: Make) -> None:
    home = await balcony()
    await home.valve("opening")
    await home.valve("open", 30 * SECOND)
    await home.valve("closing", 5 * MINUTE)
    await home.valve("closed", 30 * SECOND)
    assert home.runs() == [("10", 6, 30, None, False)]


async def test_rain_and_a_run_share_a_rise(hass: HomeAssistant, balcony: Make) -> None:
    home = await balcony(placement=OUTDOOR)
    hass.states.async_set(RAIN, "0", COUNTER)
    await home.manager.water.async_set_rain_source(RAIN)
    await home.set(RAIN, 6, MINUTE, **COUNTER)
    await home.run()
    await home.soil(48, 5 * MINUTE)
    history = home.history()
    assert history["rain"][0]["moisture_after"] == 48
    assert home.runs() == [("10", 20, 30, 48, True)]
    assert history["causes"] == ["rain", "irrigation"]

    # Correcting it at one of them corrects both, and undoing as well.
    water = home.manager.water
    rise_id = history["rain"][0]["rise_id"]
    await water.async_answer(home.plant_id, rise_id, "watering")
    assert home.waterings() == 1
    assert home.history()["rain"][0]["moisture_after"] is None
    assert home.runs() == [("10", 20, None, None, False)]
    await water.async_answer(home.plant_id, rise_id, None)
    assert home.waterings() == 0
    assert home.history()["rain"][0]["moisture_after"] == 48
    assert home.runs() == [("10", 20, 30, 48, True)]


async def test_an_unclear_rise_can_be_the_irrigation(balcony: Make) -> None:
    home = await balcony()
    await home.run()
    await home.soil(30, 3 * HOUR)
    await home.soil(48)
    await home.wait(15 * MINUTE)
    assert home.questions() == ["after_irrigation"]
    water = home.manager.water
    (rise,) = water.unclear_rises()
    assert (rise["plant_id"], rise["causes"]) == (home.plant_id, ["irrigation"])
    before = water.last_irrigation(home.plant_id)
    await water.async_answer(home.plant_id, rise["id"], "irrigation")
    assert home.questions() == []
    assert water.unclear_rises() == []
    after = water.last_irrigation(home.plant_id)
    assert before is not None
    assert after is not None
    assert after.at > before.at
    await water.async_answer(home.plant_id, rise["id"], None)
    assert home.questions() == ["after_irrigation"]
    # The list is about the last days only.
    await home.wait(timedelta(days=8))
    assert water.unclear_rises() == []
    assert home.questions() == ["after_irrigation"]


def _minutes(moment: datetime | None) -> int | None:
    """Return the minutes since the start; the tests' clock adds half seconds."""
    return None if moment is None else round((moment - NOW) / MINUTE)


# --- Alerts -------------------------------------------------------------------


async def test_needs_water_waits_two_hours_after_the_end(balcony: Make) -> None:
    home = await balcony()
    await home.run()
    await home.soil(5)
    assert home.alert() == "ok"
    controller = home.manager.get_moisture_controller(home.plant_id)
    assert controller is not None
    assert _minutes(controller.needs_water_rest_until) == 21 + 120
    await home.wait(HOUR)
    assert home.alert() == "ok"
    # Also over a restart.
    await home.reload()
    assert home.alert() == "ok"
    await home.wait(HOUR)
    assert home.alert() == "dry"


async def test_only_the_first_run_of_a_day_makes_it_wait(balcony: Make) -> None:
    home = await balcony()
    await home.run()
    await home.wait(4 * HOUR)
    await home.run()
    await home.soil(5)
    assert home.alert() == "dry"


async def test_short_bursts_do_not_hide_a_dry_pot_all_day(balcony: Make) -> None:
    home = await balcony()
    for _ in range(6):
        await home.run(1)
        await home.wait(40 * MINUTE)
    await home.soil(5)
    assert len(home.runs()) == 1
    assert home.alert() == "dry"


async def test_an_alert_that_is_on_stays_on(balcony: Make) -> None:
    home = await balcony(soil=5)
    assert home.alert() == "dry"
    await home.run()
    assert home.alert() == "dry"
    await home.reload()
    assert home.alert() == "dry"


async def test_too_wet_waits_a_day(balcony: Make) -> None:
    home = await balcony()
    await home.run()
    await home.soil(95)
    assert home.alert() == "ok"
    await home.soil(95, 23 * HOUR)
    assert home.alert() == "ok"
    await home.soil(95, 2 * HOUR)
    assert home.alert() == "wet"


async def test_a_valve_that_stays_open(balcony: Make) -> None:
    home = await balcony()
    await home.valve("open")
    for _ in range(12):
        await home.wait(HOUR)
    water = home.manager.water
    view = water.irrigation_view(home.source_id)
    assert view["long_run"]
    (run,) = home.history()["irrigation"][0]["runs"]
    assert run["long_run"]
    assert water.last_irrigation(home.plant_id) is None
    await home.soil(48)
    await home.wait(15 * MINUTE)
    assert home.questions() == ["long_run"]
    assert home.waterings() == 0
    await home.soil(5)
    assert home.alert() == "dry"


async def test_a_watering_logged_while_a_valve_is_stuck(balcony: Make) -> None:
    home = await balcony()
    await home.valve("open")
    for _ in range(13):
        await home.wait(HOUR)
    await home.soil(48)
    await home.wait(16 * MINUTE)
    [rise] = home.history()["unclear"]
    before = home.manager.get_plant(home.plant_id).care_events
    await home.log_watering()
    # Nobody logs a stuck valve: the entry keeps its own line.
    assert home.history()["logged_event_ids"] == []
    events = home.manager.get_plant(home.plant_id).care_events
    assert len(events) == len(before) + 1

    water = home.manager.water
    await water.async_answer(home.plant_id, rise["id"], "watering")
    assert home.waterings() == 1
    assert home.questions() == []
    await water.async_answer(home.plant_id, rise["id"], None)
    assert home.manager.get_plant(home.plant_id).care_events == events
    assert home.questions() == ["long_run"]


async def test_no_data_is_never_off(balcony: Make) -> None:
    home = await balcony()
    await home.valve("open")
    await home.valve("unavailable", 5 * MINUTE)
    await home.wait(HOUR)
    (run,) = home.history()["irrigation"][0]["runs"]
    assert (run["running"], run["open_end"]) == (False, True)
    await home.soil(48)
    await home.valve("open", 5 * MINUTE)
    await home.valve("closed", 5 * MINUTE)
    ((_date, minutes, *_rest),) = home.runs()
    assert minutes == 76
    # Off when it comes back: it ended some time after it was last seen on.
    await home.wait(2 * HOUR)
    await home.valve("open")
    await home.valve("unavailable", 5 * MINUTE)
    await home.valve("closed", HOUR)
    run = home.history()["irrigation"][0]["runs"][0]
    assert (run["minutes"], run["open_end"]) == (5, True)


async def test_a_rise_while_the_valve_is_silent_is_unclear(balcony: Make) -> None:
    home = await balcony()
    await home.valve("unavailable")
    await home.soil(30, HOUR)
    await home.soil(48)
    await home.wait(15 * MINUTE)
    assert home.questions() == ["no_irrigation_data"]
    assert home.waterings() == 0


@pytest.mark.parametrize("state", ["open", "closed"])
async def test_a_restart_during_a_run(balcony: Make, state: str) -> None:
    home = await balcony()
    await home.valve("open")
    await home.wait(10 * MINUTE)
    assert await home.hass.config_entries.async_unload(home.entry.entry_id)
    home.freezer.tick(30 * MINUTE)
    home.hass.states.async_set(VALVE, state)
    assert await home.hass.config_entries.async_setup(home.entry.entry_id)
    await home.hass.async_block_till_done()
    (run,) = home.history()["irrigation"][0]["runs"]
    if state == "open":
        assert (run["minutes"], run["running"], run["open_end"]) == (40, True, False)
    else:
        assert (run["minutes"], run["running"], run["open_end"]) == (10, False, True)


async def test_a_run_over_midnight_is_on_both_days(
    balcony: Make, freezer: FrozenDateTimeFactory
) -> None:
    freezer.move_to(datetime(2026, 6, 10, 21, 49, tzinfo=UTC))
    home = await balcony()
    await home.run(30)
    assert [run[:2] for run in home.runs()] == [("11", 20), ("10", 10)]
    last = home.manager.water.last_irrigation(home.plant_id)
    assert last is not None
    # It is one run, and it watered the plant from its start on.
    began = datetime(2026, 6, 10, 21, 50, tzinfo=UTC)
    assert abs(last.at - began) < MINUTE / 2
    view = home.manager.water.irrigation_view(home.source_id)
    assert view["last_run"] == {"start": "2026-06-10T21:50:00Z", "minutes": 30}


@pytest.mark.parametrize("restart", [None, "evening", "midnight", "morning"])
async def test_a_valve_stuck_open_over_midnight(
    balcony: Make, freezer: FrozenDateTimeFactory, restart: str | None
) -> None:
    """The part from before midnight is as unlikely as the one after it."""
    freezer.move_to(datetime(2026, 6, 10, 16, 0, tzinfo=UTC))
    home = await balcony()
    await home.valve("open")
    for hour in range(14):
        if restart == "midnight" and hour == 5:
            # Home Assistant is off from 23:01 to 0:01.
            assert await home.hass.config_entries.async_unload(home.entry.entry_id)
            home.freezer.tick(HOUR)
            assert await home.hass.config_entries.async_setup(home.entry.entry_id)
            await home.hass.async_block_till_done()
            continue
        if (restart, hour) in (("evening", 3), ("morning", 8)):
            await home.reload()
        await home.wait(HOUR)
    water = home.manager.water
    assert [run[:2] for run in home.runs()] == [("11", 481), ("10", 359)]
    assert all(
        run["long_run"] for day in home.history()["irrigation"] for run in day["runs"]
    )
    assert water.last_irrigation(home.plant_id) is None
    # A restart keeps that.
    await home.reload()
    assert home.manager.water.last_irrigation(home.plant_id) is None
    # The soil sensor was silent since the evening, so the rise may be from then.
    await home.soil(48)
    await home.wait(15 * MINUTE)
    assert home.questions() == ["long_run"]
    assert home.waterings() == 0
    await home.valve("closed")
    await home.soil(5)
    assert home.alert() == "dry"


async def test_a_run_belongs_to_the_day_it_began(
    balcony: Make, freezer: FrozenDateTimeFactory
) -> None:
    freezer.move_to(datetime(2026, 6, 10, 21, 49, tzinfo=UTC))
    home = await balcony()
    await home.run(30)
    await home.wait(6 * HOUR)
    # The first run of the next day is this one, not the end of the last.
    await home.run()
    await home.soil(5)
    assert home.alert() == "ok"
    await home.wait(118 * MINUTE)
    assert home.alert() == "ok"
    await home.wait(2 * MINUTE)
    assert home.alert() == "dry"


async def test_needs_water_waits_for_the_end_after_midnight(
    balcony: Make, freezer: FrozenDateTimeFactory
) -> None:
    freezer.move_to(datetime(2026, 6, 10, 21, 49, tzinfo=UTC))
    home = await balcony()
    await home.run(30)
    await home.soil(5)
    assert home.alert() == "ok"
    await home.wait(118 * MINUTE)
    assert home.alert() == "ok"
    await home.wait(2 * MINUTE)
    assert home.alert() == "dry"


@pytest.mark.parametrize("wait", [5, 20])
async def test_an_entry_for_a_run_over_midnight(
    balcony: Make, freezer: FrozenDateTimeFactory, wait: int
) -> None:
    """One entry of an own automation stands on one of the two days only."""
    freezer.move_to(datetime(2026, 6, 10, 21, 49, tzinfo=UTC))
    home = await balcony()
    await home.run(15)
    await home.wait(wait * MINUTE)
    await home.log_watering()
    history = home.history()
    (event,) = home.manager.get_plant(home.plant_id).care_events
    assert history["logged_event_ids"] == [event.id]
    assert [day["runs"][0]["logged"] for day in history["irrigation"]] == [True, False]
    # The entry is the same water and doesn't keep the soil from being compared.
    await home.soil(48)
    assert home.runs()[0] == ("11", 5, 30, 48, True)
    assert home.waterings() == 1


async def test_soil_that_got_wet_before_midnight(
    balcony: Make, freezer: FrozenDateTimeFactory
) -> None:
    """The day after doesn't show the same rise a second time."""
    freezer.move_to(datetime(2026, 6, 10, 21, 29, tzinfo=UTC))
    home = await balcony()
    await home.valve("open")
    await home.soil(48, 20 * MINUTE)
    await home.valve("closed", 25 * MINUTE)
    await home.soil(49, 5 * MINUTE)
    assert home.runs() == [("11", 15, 48, 49, False), ("10", 30, 30, 48, True)]


def test_past_rain_does_not_hide_a_run() -> None:
    log = WaterLog(StoredWaterLog(records=[RUN]))
    rain = WaterSource("rain", "rain", "counter", SensorSource(RAIN), NOW)
    before = NOW - timedelta(days=6)
    log.add_past_rain(
        rain, [RainStep(before, before + HOUR, 5)], {"p": NOW - timedelta(days=30)}
    )
    assert len(log.records) == 2
    assert log.recent("p", NOW - HOUR) == [RUN]


async def test_a_valve_that_is_open_when_it_is_added(balcony: Make) -> None:
    home = await balcony(state="open")
    assert home.runs() == []
    await home.wait(12 * SECOND)
    (run,) = home.history()["irrigation"][0]["runs"]
    assert run["running"]


async def test_other_changes_do_not_delay_a_run(
    hass: HomeAssistant, balcony: Make
) -> None:
    home = await balcony()
    hass.states.async_set(RAIN, "0", COUNTER)
    await home.valve("open")
    await home.wait(4 * SECOND)
    await home.manager.water.async_set_rain_source(RAIN)
    await home.wait(8 * SECOND)
    assert len(home.runs()) == 1


async def test_a_restart_right_after_the_valve_opened(balcony: Make) -> None:
    home = await balcony()
    await home.valve("open")
    await home.wait(4 * SECOND)
    await home.reload()
    assert home.runs() == []
    await home.wait(12 * SECOND)
    assert len(home.runs()) == 1


async def test_removing_a_valve_that_just_opened(balcony: Make) -> None:
    home = await balcony()
    await home.valve("open")
    await home.manager.water.async_remove_source(home.source_id)
    await home.wait(12 * SECOND)
    assert home.runs() == []


# --- Last watered and the user's own entries -------------------------------


async def test_irrigation_counts_as_last_watered(balcony: Make) -> None:
    # The sensor is off until the user turns it on.
    with patch.object(
        _LastWateredSensor, "_attr_entity_registry_enabled_default", new=True
    ):
        home = await balcony()
    sensor = home.entity("sensor", "last_watered")
    alert = home.entity("binary_sensor", "needs_water")
    assert home.hass.states.get(sensor).state == "unknown"  # type: ignore[union-attr]
    await home.log_watering()
    state = home.hass.states.get(sensor)
    assert state is not None
    assert "watered_by" not in state.attributes
    await home.run()
    await home.soil(31)
    state = home.hass.states.get(sensor)
    assert state is not None
    assert dt_util.parse_datetime(state.state) == NOW + MINUTE
    assert state.attributes["watered_by"] == "irrigation"
    attributes = home.hass.states.get(alert).attributes  # type: ignore[union-attr]
    assert attributes["last_watered_by"] == "irrigation"
    view = plant_overview(home.manager, home.manager.get_plant(home.plant_id))
    assert view["last_irrigation"] == {
        "at": "2026-06-10T08:01:00+00:00",
        "name": "Drip line",
    }
    # It is no care: the plant's own history doesn't know it.
    summary = home.manager.get_plant(home.plant_id).care_summary()
    assert dt_util.parse_datetime(str(summary["last_watered_at"])) == NOW
    # A run the user removed doesn't count.
    (run,) = home.history()["irrigation"][0]["runs"]
    home.manager.water.set_hidden(home.plant_id, [run["id"]], hidden=True)
    state = home.hass.states.get(sensor)
    assert state is not None
    assert dt_util.parse_datetime(state.state) == NOW
    assert home.history()["irrigation"] == []
    attributes = home.hass.states.get(alert).attributes  # type: ignore[union-attr]
    assert "last_watered_by" not in attributes


async def test_entries_of_an_own_automation_belong_to_the_run(balcony: Make) -> None:
    home = await balcony()
    await home.run()
    await home.log_watering()
    await home.soil(48, 10 * MINUTE)
    history = home.history()
    (event,) = home.manager.get_plant(home.plant_id).care_events
    assert history["logged_event_ids"] == [event.id]
    assert history["irrigation"][0]["runs"][0]["logged"]
    # The entry doesn't keep the soil from being compared.
    assert home.runs() == [("10", 20, 30, 48, True)]
    last, by_irrigation = home.manager.water.last_watered(
        home.manager.get_plant(home.plant_id)
    )
    assert by_irrigation
    assert dt_util.parse_datetime(str(last)) == NOW + 21 * MINUTE
    # A watering long after the run is one of its own.
    await home.wait(HOUR)
    await home.log_watering()
    assert home.history()["logged_event_ids"] == [event.id]
    assert not home.manager.water.last_watered(home.manager.get_plant(home.plant_id))[1]


async def test_runs_never_complete_a_task(balcony: Make) -> None:
    home = await balcony()
    before = home.manager.get_plant(home.plant_id)
    await home.run()
    view = plant_overview(home.manager, before)
    assert view["last_watered_at"] is None
    assert home.manager.get_plant(home.plant_id) == before


# --- Setting it up -------------------------------------------------------------


@pytest.mark.parametrize(
    ("entity_id", "attributes", "error"),
    [
        ("valve.mock_a", {"device_class": "water"}, None),
        ("valve.mock_a", {"device_class": "gas"}, "gas_valve"),
        ("switch.mock_a", {"device_class": "outlet"}, None),
        ("binary_sensor.mock_a", {"device_class": "running"}, None),
        ("binary_sensor.mock_a", {}, None),
        ("binary_sensor.mock_a", {"device_class": "door"}, "not_irrigation"),
        ("sensor.mock_a", {}, "not_irrigation"),
        ("switch.mock_missing", None, "not_found"),
        (SOIL, {}, "plant_sensor"),
    ],
)
async def test_which_entities_can_be_an_irrigation(
    hass: HomeAssistant,
    balcony: Make,
    entity_id: str,
    attributes: dict[str, Any] | None,
    error: str | None,
) -> None:
    home = await balcony()
    if attributes is not None and entity_id != SOIL:
        hass.states.async_set(entity_id, "off", attributes)
    if error is None:
        check = await home.manager.water.async_check_irrigation(entity_id)
        assert check.on_since is None
        return
    for call in (
        home.manager.water.async_check_irrigation(entity_id),
        home.manager.water.async_set_irrigation(entity_id, name="X", plant_ids=[]),
    ):
        with pytest.raises(UnsuitableSensorError) as raised:
            await call
        assert raised.value.reason == error


async def test_change_and_remove(hass: HomeAssistant, balcony: Make) -> None:
    home = await balcony()
    water = home.manager.water
    basil = await home.manager.async_create_plant(name="Basil", placement=INDOOR)
    await home.run()
    with pytest.raises(UnsuitableSensorError) as raised:
        await water.async_set_irrigation(VALVE, name="Again", plant_ids=[])
    assert raised.value.reason == "already_used"

    # New name, more plants, the same valve: the past stays.
    await water.async_set_irrigation(
        VALVE,
        name="Balcony",
        plant_ids=[home.plant_id, basil.id],
        source_id=home.source_id,
    )
    assert home.history()["irrigation"][0]["name"] == "Balcony"
    assert water.history(basil.id)["irrigation"] == []
    await home.wait(2 * HOUR)
    await home.run()
    assert len(home.runs()) == 2
    assert len(water.history(basil.id)["irrigation"]) == 1

    # Another entity: the runs of the old one stay as well.
    hass.states.async_set("switch.mock_pump", "off")
    await water.async_set_irrigation(
        "switch.mock_pump",
        name="Balcony",
        plant_ids=[home.plant_id],
        source_id=home.source_id,
    )
    await home.wait(2 * HOUR)
    await home.run()
    assert len(home.runs()) == 2
    await home.set("switch.mock_pump", "on")
    await home.set("switch.mock_pump", "off", 5 * MINUTE)
    assert len(home.runs()) == 3

    await water.async_remove_source(home.source_id)
    assert water.sources == ()
    assert home.history()["irrigation"][0]["name"] == "Balcony"
    assert home.history()["causes"] == []


async def test_a_retired_plant_gets_its_irrigation_back(balcony: Make) -> None:
    home = await balcony()
    water = home.manager.water
    await home.run()
    await home.manager.async_archive_plant(
        home.plant_id,
        expected_revision=home.manager.get_plant(home.plant_id).revision,
    )
    await home.hass.async_block_till_done()
    await water.async_set_irrigation(
        VALVE, name="Drip line", plant_ids=[], source_id=home.source_id
    )
    assert water.sources[0].plant_ids == (home.plant_id,)


async def test_a_removed_entity_raises_a_repair(
    hass: HomeAssistant, balcony: Make
) -> None:
    registry = er.async_get(hass)
    entity_id = registry.async_get_or_create(
        "valve", "mock", "drip", suggested_object_id="mock_drip"
    ).entity_id
    assert entity_id == VALVE
    home = await balcony()
    issues = ir.async_get(hass)
    issue_id = f"irrigation_missing::{home.source_id}"
    registry.async_update_entity(VALVE, new_entity_id="valve.mock_renamed")
    await hass.async_block_till_done()
    assert home.manager.water.sources[0].entity.entity_id == "valve.mock_renamed"
    assert issues.async_get_issue(DOMAIN, issue_id) is None
    registry.async_remove("valve.mock_renamed")
    await hass.async_block_till_done()
    issue = issues.async_get_issue(DOMAIN, issue_id)
    assert issue is not None
    assert issue.translation_key == "irrigation_missing"
    assert issue.translation_placeholders == {
        "entity_id": "valve.mock_renamed",
        "name": "Drip line",
    }
    await home.manager.water.async_remove_source(home.source_id)
    assert issues.async_get_issue(DOMAIN, issue_id) is None


async def test_smart_plants_never_switches_anything(
    hass: HomeAssistant, balcony: Make
) -> None:
    calls: list[Any] = []
    hass.bus.async_listen("call_service", lambda event: calls.append(event.data))
    home = await balcony(soil=5)
    await home.run()
    await home.soil(95)
    assert calls == []


async def test_diagnostics_do_not_name_it(hass: HomeAssistant, balcony: Make) -> None:
    home = await balcony()
    await home.run()
    diagnostics = await async_get_config_entry_diagnostics(hass, home.entry)
    assert diagnostics["water"] == {
        "sources": [
            {
                "kind": "irrigation",
                "reading": "running",
                "domain": "valve",
                "long_run": False,
                "has_data": True,
                "missing": False,
                "plant_mode": "only",
                "listed_plant_count": 1,
            }
        ],
        "record_counts": {"irrigation": 1},
        "gap_count": 0,
    }
    assert "Drip line" not in repr(diagnostics)
    assert VALVE not in repr(diagnostics["water"])


# --- What is stored ---------------------------------------------------------


def test_new_fields_survive_a_round_trip_and_may_be_missing() -> None:
    run = replace(
        RUN,
        running=True,
        long_run=True,
        open_end=True,
        plants={"p": PlantWater(was_dry=True)},
    )
    stored = json.loads(json.dumps(run.as_storage({})))
    assert WaterRecord.from_storage(stored, ["p"]) == run
    for key in ("on_seconds", "long_run", "open_end"):
        stored.pop(key, None)
    old = WaterRecord.from_storage(stored, ["p"])
    assert (old.on_seconds, old.long_run, old.open_end) == (None, False, False)

    reading = LastReading(1, NOW, since=NOW - HOUR)
    assert LastReading.from_storage(json.loads(json.dumps(reading.as_storage()))) == (
        reading
    )
    plain = json.loads(json.dumps(LastReading(1, NOW).as_storage()))
    assert LastReading.from_storage(plain).since is None


async def test_a_broken_file_never_hurts_the_plants(
    hass: HomeAssistant, balcony: Make
) -> None:
    home = await balcony()
    with patch(
        "custom_components.smart_plants.water_tracker.RunReader",
        side_effect=RuntimeError("broken"),
    ):
        await home.reload()
    assert home.manager.get_plant(home.plant_id).name == "Aloe"
    assert home.alert() == "ok"
    await home.reload()
    assert len(home.manager.water.sources) == 1


# --- The panel's commands -----------------------------------------------------


async def test_commands(
    hass: HomeAssistant, balcony: Make, hass_ws_client: WebSocketGenerator
) -> None:
    home = await balcony()
    await home.run()
    client = await _connect(hass, hass_ws_client)

    async def _call(command: str, **fields: Any) -> dict[str, Any]:
        await client.send_json_auto_id({"type": f"smart_plants/{command}", **fields})
        reply: dict[str, Any] = await client.receive_json()
        return reply

    (source,) = (await _call("water/sources"))["result"]["sources"]
    assert source["plant_ids"] == [home.plant_id]
    assert source["last_rain"] is None
    assert source["irrigation"] == {
        "on_since": None,
        "long_run": False,
        "last_run": {"start": "2026-06-10T08:01:00Z", "minutes": 20},
    }
    hass.states.async_set("switch.mock_pump", "on")
    check = (await _call("water/check_irrigation", entity_id="switch.mock_pump"))[
        "result"
    ]
    assert check == {
        "error": None,
        "on_since": "2026-06-10T08:21:00Z",
        "long_run": False,
        "runs": None,
        "last_run": None,
        "logged_plant_ids": [],
    }
    check = (await _call("water/check_irrigation", entity_id="light.mock"))["result"]
    assert check["error"] == "not_found"
    created = await _call(
        "water/set_irrigation",
        entity_id="switch.mock_pump",
        name="  Pump ",
        plant_ids=[home.plant_id],
    )
    assert created["result"]["source"]["name"] == "Pump"
    for fields, code in (
        ({"name": " "}, "invalid_format"),
        ({"entity_id": VALVE}, "already_used"),
        ({"entity_id": SOIL}, "unsuitable_sensor"),
        ({"source_id": "nope"}, "not_found"),
    ):
        reply = await _call(
            "water/set_irrigation",
            **{
                "entity_id": "switch.mock_pump",
                "name": "Pump",
                "plant_ids": [],
                **fields,
            },
        )
        assert reply["error"]["code"] == code
    assert (await _call("water/unclear"))["result"] == {"rises": []}
    page = (await _call("care/timeline", water=["irrigation"], care=False))["result"]
    assert [day["id"] for day in page["water"]] == [
        f"irrigation-{home.source_id}-2026-06-10"
    ]
    reply = await _call("care/timeline", water=["dew"])
    assert reply["error"]["code"] == "invalid_format"


async def test_check_reads_the_last_week(balcony: Make) -> None:
    home = await balcony()
    await home.log_watering(occurred_at=(NOW - 50 * MINUTE).isoformat())
    samples = [
        (NOW - 5 * HOUR, 0.0),
        (NOW - HOUR, 1.0),
        (NOW - 55 * MINUTE, 0.0),
        (NOW - 13 * HOUR, 0.0),
    ]
    water = home.manager.water
    with patch.object(water, "_async_samples", return_value=samples[:3]):
        check = await water.async_check_irrigation(VALVE)
    assert check.runs == [(NOW - HOUR, NOW - 55 * MINUTE)]
    assert check.on_since is None
    # An automation already logs a watering for it.
    assert check.logged_plant_ids == [home.plant_id]

    await home.valve("open")
    samples = [(NOW - 13 * HOUR, 1.0)]
    with patch.object(water, "_async_samples", return_value=samples):
        check = await water.async_check_irrigation(VALVE)
    assert check.on_since == NOW - 13 * HOUR
    assert check.long_run
    # An entry somewhere within half a day says nothing about the switch.
    assert check.logged_plant_ids == []


async def test_the_timeline_of_all_plants(balcony: Make) -> None:
    home = await balcony()

    def _page(**fields: Any) -> dict[str, Any]:
        return home.manager.care_timeline(**fields)

    assert _page()["facets"]["water"] == []
    basil = await home.manager.async_create_plant(name="Basil", placement=INDOOR)
    await home.manager.water.async_set_irrigation(
        VALVE,
        name="Drip line",
        plant_ids=[home.plant_id, basil.id],
        source_id=home.source_id,
    )
    await home.log_watering()
    await home.wait(HOUR)
    await home.run()
    await home.wait(2 * HOUR)
    await home.run(10)
    # Without asking for it nothing changes, apart from the filter on offer.
    page = _page()
    assert "water" not in page or page["water"] == []
    assert len(page["events"]) == 1
    assert page["facets"]["water"] == ["irrigation"]

    page = _page(water=["rain", "irrigation"], limit=1)
    (day,) = page["water"]
    assert page["events"] == []
    assert (day["kind"], day["name"], day["runs"], day["minutes"]) == (
        "irrigation",
        "Drip line",
        2,
        30,
    )
    assert sorted(day["plant_ids"]) == sorted([home.plant_id, basil.id])
    page = _page(
        water=["rain", "irrigation"],
        limit=1,
        after=parse_timeline_cursor(page["next_cursor"]),
    )
    assert page["water"] == []
    assert len(page["events"]) == 1
    assert page["next_cursor"] is None
    page = _page(water=["irrigation"], kinds=(), plant_id=basil.id)
    assert page["events"] == []
    assert page["water"][0]["plant_ids"] == [basil.id]
    assert not page["water"][0]["long_run"]


async def test_a_stuck_valve_in_the_timeline_of_all_plants(balcony: Make) -> None:
    home = await balcony()
    await home.valve("open")
    for _ in range(20):
        await home.wait(HOUR)
    days = home.manager.care_timeline(water=["irrigation"])["water"]
    assert sorted((day["date"], day["long_run"]) for day in days) == [
        ("2026-06-10", True),
        ("2026-06-11", True),
    ]


def test_source_keeps_its_plants() -> None:
    source = WaterSource(
        id="a" * 32,
        kind="irrigation",
        reading="running",
        entity=SensorSource(VALVE),
        created_at=NOW,
        name="Drip line",
        plant_mode="only",
        plant_ids=("p1",),
    )
    assert WaterSource.from_storage(json.loads(json.dumps(source.as_storage()))) == (
        source
    )


# --- Runs someone removed, and changes while nobody sees the valve ---------------


async def test_a_removed_run_explains_nothing(balcony: Make) -> None:
    home = await balcony()
    await home.run()
    await home.soil(5)
    assert home.alert() == "ok"
    [day] = home.history()["irrigation"]
    home.manager.water.set_hidden(home.plant_id, [day["runs"][0]["id"]], hidden=True)
    # Nothing is on its way to the roots.
    assert home.alert() == "dry"
    assert home.manager.water.last_irrigation(home.plant_id) is None
    await home.soil(48, 5 * MINUTE)
    await home.wait(16 * MINUTE)
    assert home.runs() == []
    assert home.waterings() == 1


async def test_a_run_removed_while_the_valve_is_open_stays_removed(
    balcony: Make,
) -> None:
    home = await balcony()
    # Midnight is at 22:00 UTC.
    await home.valve("open", timedelta(hours=13, minutes=30))
    await home.wait(15 * MINUTE)
    ids = [run["id"] for run in home.history()["irrigation"][0]["runs"]]
    home.manager.water.set_hidden(home.plant_id, ids, hidden=True)
    await home.wait(30 * MINUTE)
    await home.valve("closed")
    assert home.runs() == []
    # The next burst is new water.
    await home.valve("open", 10 * MINUTE)
    await home.valve("closed", 5 * MINUTE)
    assert [run[:2] for run in home.runs()] == [("11", 5)]


async def _second_plant(home: Balcony) -> str:
    other = await home.manager.async_create_plant(name="Basil", placement=INDOOR)
    await home.manager.water.async_set_irrigation(
        VALVE,
        name="Drip line",
        plant_ids=[home.plant_id, other.id],
        source_id=home.source_id,
    )
    return other.id


@pytest.mark.parametrize("restart", [False, True])
async def test_a_plant_added_while_the_valve_has_no_data(
    balcony: Make, *, restart: bool
) -> None:
    home = await balcony()
    await home.valve("open")
    await home.valve("unavailable", 5 * MINUTE)
    await home.wait(10 * MINUTE)
    other = await _second_plant(home)
    if restart:
        await home.reload()
    await home.valve("closed", 10 * MINUTE)
    water = home.manager.water
    assert water.history(other)["irrigation"] == []
    assert water.last_irrigation(other) is None
    [run] = home.history()["irrigation"][0]["runs"]
    assert (run["minutes"], run["open_end"]) == (5, True)


async def test_a_plant_added_before_the_valve_is_back_and_still_open(
    balcony: Make,
) -> None:
    home = await balcony()
    await home.valve("open")
    await home.valve("unavailable", 5 * MINUTE)
    await home.wait(10 * MINUTE)
    other = await _second_plant(home)
    await home.valve("open", 10 * MINUTE)
    await home.valve("closed", 5 * MINUTE)
    [day] = home.manager.water.history(other)["irrigation"]
    assert [run["minutes"] for run in day["runs"]] == [15]
    last = home.manager.water.last_irrigation(home.plant_id)
    assert last is not None
    assert last.at == NOW + MINUTE
    view = home.manager.water.irrigation_view(home.source_id)
    assert view["last_run"]["minutes"] == 30


async def test_a_run_is_counted_once_after_it_was_removed_from_one_plant(
    balcony: Make,
) -> None:
    home = await balcony()
    other = await _second_plant(home)
    water = home.manager.water
    await home.run(10)
    ids = [run["id"] for run in home.history()["irrigation"][0]["runs"]]
    water.set_hidden(home.plant_id, ids, hidden=True)
    await home.valve("open", 10 * MINUTE)
    await home.valve("closed", 10 * MINUTE)
    assert [run[1] for run in home.runs()] == [10]
    [day] = water.history(other)["irrigation"]
    assert [run["minutes"] for run in day["runs"]] == [20]
    assert water.irrigation_view(home.source_id)["last_run"]["minutes"] == 20


async def test_each_kind_of_source_keeps_its_command(
    hass: HomeAssistant, balcony: Make
) -> None:
    home = await balcony()
    water = home.manager.water
    hass.states.async_set(RAIN, "0", COUNTER)
    rain = await water.async_set_rain_source(RAIN)
    before = water.sources
    with pytest.raises(WaterSourceNotFoundError):
        await water.async_set_rain_source(RAIN, source_id=home.source_id)
    with pytest.raises(WaterSourceNotFoundError):
        await water.async_set_irrigation(
            VALVE, name="Rain", plant_ids=[], source_id=rain.id
        )
    assert water.sources == before


# --- A person next to a run ------------------------------------------------------


async def test_a_person_waters_while_the_water_runs(
    hass: HomeAssistant, balcony: Make, hass_admin_user: MockUser
) -> None:
    home = await balcony()
    water = home.manager.water
    await home.valve("open")
    await home.soil(48, 5 * MINUTE)
    await home.wait(MINUTE)
    await home.log_watering(context=Context(user_id=hass_admin_user.id))
    await home.valve("closed", 10 * MINUTE)
    history = home.history()
    assert history["logged_event_ids"] == []
    [run] = history["irrigation"][0]["runs"]
    assert not run["logged"]
    plant = home.manager.get_plant(home.plant_id)
    last, by_irrigation = water.last_watered(plant)
    assert not by_irrigation
    assert dt_util.parse_datetime(str(last)) == NOW + 7 * MINUTE
    # "This was a watering" is about the entry that is there already.
    await water.async_answer(home.plant_id, run["id"], "watering")
    assert home.waterings() == 1
    await water.async_answer(home.plant_id, run["id"], None)
    assert home.manager.get_plant(home.plant_id).care_events == plant.care_events


async def _edit(home: Balcony, note: str | None) -> None:
    plant = home.manager.get_plant(home.plant_id)
    [event] = plant.care_events
    await home.manager.async_edit_care_event(
        home.plant_id,
        expected_revision=plant.revision,
        event_id=event.id,
        kind="watering",
        occurred_at=event.occurred_at,
        payload={"note": note},
    )


async def test_a_note_for_a_run_stays_visible(balcony: Make) -> None:
    home = await balcony()
    await home.run()
    await home.log_watering()
    [run] = home.history()["irrigation"][0]["runs"]
    assert (run["logged"], run["notes"]) == (True, [])
    await _edit(home, "With fertilizer")
    [run] = home.history()["irrigation"][0]["runs"]
    assert (run["logged"], run["notes"]) == (True, ["With fertilizer"])
    # In the timeline of all plants the entry has a line of its own.
    page = home.manager.care_timeline(water=["irrigation"])
    assert [event["payload"]["note"] for event in page["events"]] == ["With fertilizer"]


def _entry(at: datetime, **more: Any) -> CareEvent:
    stamp = at.strftime("%Y-%m-%dT%H:%M:%SZ")
    return CareEvent(
        **{
            "id": str(uuid4()),
            "occurred_at": at.isoformat(),
            "local_date": at.date().isoformat(),
            "created_at": stamp,
            "updated_at": stamp,
            "payload": {"note": None},
            "provenance": "automation",
            **more,
        }
    )


def test_which_entries_are_about_a_run() -> None:
    at = NOW + 20 * MINUTE
    assert logs_run(_entry(at), RUN)
    assert logs_run(_entry(at, payload={"note": "Drip"}), RUN)
    # With a photo it would be out of sight on the line of the run.
    assert not logs_run(_entry(at, photos=("photo",)), RUN)
    for provenance in ("manual", "action", "sensor"):
        assert not logs_run(_entry(at, provenance=provenance), RUN)
    assert not logs_run(_entry(at, kind="fertilizing"), RUN)
    assert not logs_run(_entry(at), SHOWER)
    assert logs_run(_entry(NOW + 50 * MINUTE), RUN)
    assert not logs_run(_entry(NOW + 51 * MINUTE), RUN)


async def test_an_entry_of_a_run_is_no_watering_by_hand(balcony: Make) -> None:
    home = await balcony()
    await home.run()
    await home.log_watering()
    await home.soil(48, 10 * MINUTE)
    [run] = home.history()["irrigation"][0]["runs"]
    await home.manager.water.async_answer(home.plant_id, run["id"], "watering")
    # The automation logged the run, so the watering is another one.
    assert home.waterings() == 2


# --- Other plants while the water runs --------------------------------------------


async def _reach(home: Balcony, *plant_ids: str) -> None:
    await home.manager.water.async_set_irrigation(
        VALVE, name="Drip line", plant_ids=plant_ids, source_id=home.source_id
    )


def _minutes_of(home: Balcony, plant_id: str) -> list[int]:
    return [
        run["minutes"]
        for day in home.manager.water.history(plant_id)["irrigation"]
        for run in day["runs"]
    ]


@pytest.mark.parametrize("restart", [False, True])
async def test_a_run_stays_one_when_its_plants_change(
    balcony: Make, *, restart: bool
) -> None:
    home = await balcony()
    names = ("Basil", "Chives")
    basil, chives = [
        (await home.manager.async_create_plant(name=name, placement=INDOOR)).id
        for name in names
    ]
    await _reach(home, home.plant_id, basil)
    await home.valve("open")
    await home.wait(10 * MINUTE)
    # Basil goes, chives come.
    await _reach(home, home.plant_id, chives)
    await home.wait(MINUTE)
    if restart:
        await home.reload()
    await home.soil(48, 4 * MINUTE)
    await home.valve("closed", 5 * MINUTE)
    assert _minutes_of(home, home.plant_id) == [20]
    assert _minutes_of(home, basil) == [10]
    assert _minutes_of(home, chives) == [10]
    assert home.runs() == [("10", 20, 30, 48, True)]
    water = home.manager.water
    assert water.irrigation_view(home.source_id)["last_run"] == {
        "start": "2026-06-10T08:01:00Z",
        "minutes": 20,
    }
    [day] = water.days(None)
    assert (day.runs, day.seconds) == (1, 20 * 60)
    assert sorted(day.plant_ids) == sorted([home.plant_id, basil, chives])
    # The pause of a sprinkler is no other run either.
    await _reach(home, home.plant_id)
    await home.valve("open", 10 * MINUTE)
    await home.valve("closed", 10 * MINUTE)
    assert _minutes_of(home, home.plant_id) == [30]
    assert _minutes_of(home, chives) == [10]


async def test_a_run_over_midnight_after_its_plants_changed(balcony: Make) -> None:
    home = await balcony()
    basil = (await home.manager.async_create_plant(name="Basil", placement=INDOOR)).id
    await _reach(home, home.plant_id, basil)
    # Midnight is at 22:00 UTC.
    await home.valve("open", timedelta(hours=13, minutes=30))
    await home.wait(10 * MINUTE)
    await _reach(home, home.plant_id)
    await home.valve("closed", 40 * MINUTE)
    assert _minutes_of(home, home.plant_id) == [20, 30]
    assert _minutes_of(home, basil) == [10]
    assert (
        home.manager.water.irrigation_view(home.source_id)["last_run"]["minutes"] == 50
    )


# --- What the alerts and the file keep ----------------------------------------------


async def test_needs_water_that_is_on_stays_on(balcony: Make) -> None:
    home = await balcony()
    await home.run()
    await home.soil(5)
    assert home.alert() == "ok"
    ids = [run["id"] for run in home.history()["irrigation"][0]["runs"]]
    water = home.manager.water
    water.set_hidden(home.plant_id, ids, hidden=True)
    assert home.alert() == "dry"
    # The run is back and would make the alert wait, but it is on already.
    water.set_hidden(home.plant_id, ids, hidden=False)
    controller = home.manager.get_moisture_controller(home.plant_id)
    assert controller is not None
    for _ in range(2):
        assert home.alert() == "dry"
        assert controller.needs_water_rest_until is None
        await home.soil(6, 10 * MINUTE)


async def test_the_time_a_source_worked_is_saved_every_hour(
    hass: HomeAssistant, hass_storage: dict[str, Any], balcony: Make
) -> None:
    home = await balcony()
    await home.wait(MINUTE)

    def _saved() -> str:
        log = hass_storage[WATER_LOG_STORAGE_KEY]["data"]
        saved: str = log["readings"][home.source_id]["at"]
        return saved

    first = _saved()
    for _ in range(3):
        await home.wait(15 * MINUTE)
    await home.wait(MINUTE)
    # Nothing happened, so not every quarter of an hour is written.
    assert _saved() == first
    await home.wait(15 * MINUTE)
    await home.wait(MINUTE)
    assert _saved() == "2026-06-10T09:02:00Z"
