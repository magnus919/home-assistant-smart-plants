"""
Watch rain sensors and irrigation and write what they do into the water log.

It only reads; it never switches a valve or anything else. Without a source it
does nothing: no listener, no timer, no file. It never writes a plant, so water
can't change a plant's revision or its care history.
"""

from __future__ import annotations

import asyncio
import logging
import math
from collections.abc import Callable, Collection, Iterable, Sequence
from dataclasses import dataclass, replace
from datetime import date, datetime, timedelta
from functools import partial
from typing import TYPE_CHECKING, Any, Final

from homeassistant.components.sensor import (
    ATTR_STATE_CLASS,
    SensorDeviceClass,
    SensorStateClass,
)
from homeassistant.const import (
    ATTR_DEVICE_CLASS,
    ATTR_UNIT_OF_MEASUREMENT,
    EVENT_HOMEASSISTANT_STOP,
    STATE_OFF,
    STATE_ON,
    STATE_UNAVAILABLE,
    STATE_UNKNOWN,
    UnitOfPrecipitationDepth,
    UnitOfVolumetricFlux,
)
from homeassistant.core import (
    Event,
    EventStateChangedData,
    EventStateReportedData,
    State,
    callback,
    split_entity_id,
)
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import (
    async_call_later,
    async_track_state_change_event,
    async_track_state_report_event,
    async_track_time_interval,
)
from homeassistant.util import dt as dt_util
from homeassistant.util.unit_conversion import DistanceConverter, SpeedConverter

from .care import utc_timestamp
from .const import DOMAIN
from .events import PlantDeletedEvent, PlantEvent
from .models import SensorSource
from .rain_reader import (
    RainDay,
    RainReader,
    RainStep,
    counter_signs,
    local_day,
    rain_days,
    read_history,
    split_by_day,
)
from .roles import role_definitions
from .run_reader import RunReader, past_runs
from .water import (
    SOURCE_KINDS,
    PlantWater,
    WaterGap,
    WaterRecord,
    WaterSource,
    joined,
    new_id,
    whole_runs,
)
from .water_effect import SoilWatch, logs_run
from .water_history import (
    IrrigationTime,
    WaterDay,
    has_days,
    last_irrigation,
    open_rises,
    plant_water_history,
    run_minutes,
    water_days,
)
from .water_log import WaterLog
from .water_rules import (
    GAP_MIN,
    RUN_LONG,
    RUN_MIN,
    TICK_INTERVAL,
    TICKS_PER_SAVE,
    UNCLEAR_LIST_DAYS,
    WATER_PREVIEW_DAYS,
)
from .water_store import StoredWaterLog, WaterLogStore, WaterSourceStore
from .watering_detector import DETECTION_WINDOW

if TYPE_CHECKING:
    from homeassistant.core import HomeAssistant

    from .care import CareEvent
    from .manager import SmartPlantsManager
    from .models import ArchivedPlant, PlantRecord

_LOGGER = logging.getLogger(__name__)

_DEPTH_UNITS: Final = frozenset(UnitOfPrecipitationDepth)
_FLUX_UNITS: Final = frozenset(UnitOfVolumetricFlux)
_NO_DATA: Final = (STATE_UNAVAILABLE, STATE_UNKNOWN, "")
# The answers to "What does this sensor show?". Nothing can be read from a
# sum over the last hour or day, so that answer is a refusal.
ROLLING_SUM: Final = "rolling_sum"
RAIN_QUESTION: Final = ("counter", "report", ROLLING_SUM)
# A valve that is moving lets water through, or is about to.
_RUNNING_STATES: Final = {
    "valve": {"open": 1.0, "opening": 1.0, "closing": 1.0, "closed": 0.0},
    "switch": {STATE_ON: 1.0, STATE_OFF: 0.0},
    "binary_sensor": {STATE_ON: 1.0, STATE_OFF: 0.0},
}

Samples = list[tuple[datetime, float | None]]

# How many days a page of the timeline looks at first.
_PAGE_DAYS: Final = 45


class UnsuitableSensorError(ValueError):
    """The entity can't tell when water arrives; ``reason`` says why."""

    _MESSAGES: Final = {
        "not_found": "this entity doesn't exist",
        "own_entity": "this entity belongs to Smart Plants",
        "weather_forecast": "a weather entity shows a forecast, not measured rain",
        "not_a_rain_sensor": "this entity doesn't measure rain",
        "wrong_unit": "the unit of this sensor isn't one for rain",
        ROLLING_SUM: "a sum over the last hour or day can't be turned into amounts",
        "needs_answer": "it isn't clear what this sensor shows",
        "already_set_up": "a rain sensor is already set up",
        "plant_sensor": "this entity is assigned to a plant",
        "not_irrigation": "this entity doesn't tell when irrigation runs",
        "gas_valve": "this valve isn't one for water",
        "already_used": "another irrigation uses this entity",
    }

    def __init__(self, reason: str) -> None:
        super().__init__(self._MESSAGES[reason])
        self.reason = reason


class WaterSourceNotFoundError(LookupError):
    """No source has this id."""


class WaterRecordNotFoundError(LookupError):
    """The plant has no such record, or it can't be answered."""


@dataclass(frozen=True, slots=True)
class RainCheck:
    """What Smart Plants makes of a rain sensor before it is set up."""

    # ``None`` when only the user can say it; see ``RAIN_QUESTION``.
    reading: str | None
    # The rain of the last days, oldest first; ``None`` without a history.
    days: list[RainDay] | None
    steps: tuple[RainStep, ...] = ()


@dataclass(frozen=True, slots=True)
class IrrigationCheck:
    """What an entity did lately, before it is set up as an irrigation."""

    # Since when it is on without a break, if it is on.
    on_since: datetime | None
    # The runs of the last days, oldest first; ``None`` without a history.
    runs: list[tuple[datetime, datetime]] | None
    # The plants that got a watering from an automation at the time of a run.
    logged_plant_ids: list[str]

    @property
    def long_run(self) -> bool:
        return is_long(self.on_since)


def is_long(on_since: datetime | None) -> bool:
    """Return whether something is on for longer than water is likely to run."""
    return on_since is not None and dt_util.utcnow() - on_since >= RUN_LONG


def source_value(reading: str, state: State | None) -> float | None:
    """Return a state as millimetres, mm per hour, or 1 for wet or running."""
    if state is None or state.state in _NO_DATA:
        return None
    if reading == "running":
        states = _RUNNING_STATES.get(split_entity_id(state.entity_id)[0], {})
        return states.get(state.state)
    if reading == "wet":
        return {STATE_ON: 1.0, STATE_OFF: 0.0}.get(state.state)
    return _convert(
        reading, state.state, state.attributes.get(ATTR_UNIT_OF_MEASUREMENT)
    )


def _convert(reading: str, text: str, unit: str | None) -> float | None:
    try:
        value = float(text)
        if reading == "intensity":
            value = SpeedConverter.convert(
                value, unit, UnitOfVolumetricFlux.MILLIMETERS_PER_HOUR
            )
        else:
            value = DistanceConverter.convert(
                value, unit, UnitOfPrecipitationDepth.MILLIMETERS
            )
    except Exception:  # noqa: BLE001 - not a number, or a unit that isn't for rain
        return None
    return value if math.isfinite(value) and value >= 0 else None


def _rise_time(record: WaterRecord, water: PlantWater) -> datetime:
    """Return when the soil got wet, as far as it is known."""
    if record.kind not in SOURCE_KINDS:
        return record.end
    return water.rose_at or water.moisture_after_at or record.end


def _between(
    records: Iterable[WaterRecord], first: date, last: date | None
) -> list[WaterRecord]:
    """Return the records that can be about the days from ``first`` to ``last``."""
    start = dt_util.as_utc(dt_util.start_of_local_day(first))
    end = (
        None
        if last is None
        else dt_util.as_utc(dt_util.start_of_local_day(last + timedelta(days=1)))
    )
    return [
        record
        for record in records
        if record.end >= start and (end is None or record.start < end)
    ]


class WaterTracker:
    """Own the sources and the log of a loaded manager."""

    def __init__(self, hass: HomeAssistant, manager: SmartPlantsManager) -> None:
        self._hass = hass
        self._manager = manager
        self._source_store = WaterSourceStore(hass)
        self._log_store = WaterLogStore(hass)
        self._sources: dict[str, WaterSource] = {}
        self._log: WaterLog | None = None
        self._soil: SoilWatch | None = None
        self._readers: dict[str, RainReader | RunReader] = {}
        # Wait until a run is long enough to count.
        self._run_timers: dict[str, Callable[[], None]] = {}
        # plant id -> its last irrigation, until something about it changes.
        self._last_irrigation: dict[str, IrrigationTime | None] = {}
        # source id -> the plants it reaches, kept so that water up to a change
        # of the plants still goes to the plants from before it.
        self._reached: dict[str, frozenset[str]] = {}
        # source id -> the plants it reached until some time, for changes while
        # it had no data. Only its next value says what happened before them.
        self._reached_before: dict[str, list[tuple[datetime, frozenset[str]]]] = {}
        self._unsubs: list[Callable[[], None]] = []
        self._listeners: list[Callable[[], None]] = []
        self._ticks = 0
        self._running = False
        self._unsaved = False
        # Changes of the sources wait for each other, so none is lost.
        self._change_lock = asyncio.Lock()
        # Not the lock above: an answer writes a care entry, and delivering that
        # change may have to wait for a deleted plant that needs the other one.
        self._answer_lock = asyncio.Lock()
        self._unsub_stop: Callable[[], None] | None = None

    # --- Lifecycle ---------------------------------------------------------

    async def async_setup(self) -> None:
        """
        Load and start. An error here never keeps the plants from loading.

        Rain and irrigation are then off until the next start, and both files
        stay as they are.
        """
        try:
            await self._async_load()
            self._start()
        except Exception:
            _LOGGER.exception(
                "Smart Plants could not start reading rain and irrigation; "
                "the plants are not affected"
            )
            self._source_store.keep_file()
            self._log_store.keep_file()
            self._stop_watching()
            self._close_soil()
            self._running = False
            self._sources = {}
            self._readers = {}
            self._reached = {}
            self._log = WaterLog(StoredWaterLog())

    async def _async_load(self) -> None:
        sources = await self._source_store.async_load()
        stored = await self._log_store.async_load()
        log = await self._hass.async_add_executor_job(WaterLog, stored)
        # Both at once, and nothing is saved before: no one sees half of it.
        self._sources, self._log = sources, log
        snapshot = self._manager.snapshot
        known = snapshot.plants.keys() | snapshot.archived_plants.keys()
        changed = self._log.forget_plants(self._log.plant_ids() - known)
        # Rain that fell when Home Assistant stopped ended there as far as
        # anyone knows; if it goes on, the next value continues it. An
        # irrigation run stays open until its source says whether it is still on.
        self._log.end_running(
            keep={
                source.id
                for source in self._sources.values()
                if source.kind == "irrigation"
            }
        )
        if self._log.prune(dt_util.utcnow()) or changed:
            self._schedule_save()

    def _start(self) -> None:
        self._running = True
        self._unsub_stop = self._hass.bus.async_listen_once(
            EVENT_HOMEASSISTANT_STOP, self._on_stop
        )
        self._follow_renames()
        for source in self._sources.values():
            self._add_reader(source, resume=True)
        self._soil = SoilWatch(
            self._hass,
            self._manager,
            self.log,
            gaps=self._gaps_for,
            changed=self._on_log_changed,
        )
        self._soil.start(self._plants_watched())
        self._watch()

    def _close_soil(self) -> None:
        if self._soil is not None:
            self._soil.close()
            self._soil = None

    @callback
    def _on_stop(self, _event: Event[Any]) -> None:
        """Note how far the sensors were read; Home Assistant writes it out."""
        self._unsub_stop = None
        self._stop_watching()
        if self._sources:
            self._tick_all(dt_util.utcnow())
            self._schedule_save()

    async def async_close(self) -> None:
        """Write down that the sensors worked until now, and stop."""
        self._stop_watching()
        self._listeners.clear()
        if self._unsub_stop is not None:
            self._unsub_stop()
            self._unsub_stop = None
        if not self._running:
            return
        self._running = False
        self._tick_all(dt_util.utcnow())
        payload = self._payload()
        self._close_soil()
        # Also replaces a batched write, which must not come after the files
        # were removed together with the integration.
        if self._sources or self._unsaved:
            await self._log_store.async_save_now(payload)

    @property
    def log(self) -> WaterLog:
        if self._log is None:
            raise RuntimeError("the water log is not loaded")
        return self._log

    @property
    def sources(self) -> tuple[WaterSource, ...]:
        return tuple(self._sources.values())

    def has_data(self, source_id: str) -> bool:
        reader = self._readers.get(source_id)
        return reader is not None and reader.has_data

    def no_data_since(self, source_id: str) -> str | None:
        """Return the time of the last value of a sensor that has none now."""
        reader = self._readers.get(source_id)
        if reader is None or reader.has_data or reader.last is None:
            return None
        return utc_timestamp(reader.last.at)

    def is_missing(self, source: WaterSource) -> bool:
        """Whether the source's entity was removed from Home Assistant."""
        registry_id = source.entity.registry_id
        return (
            registry_id is not None
            and er.async_get(self._hass).async_get(registry_id) is None
        )

    def add_listener(self, listener: Callable[[], None]) -> Callable[[], None]:
        """Call ``listener`` when the sources or the log changed."""
        self._listeners.append(listener)

        def _remove() -> None:
            if listener in self._listeners:
                self._listeners.remove(listener)

        return _remove

    def _notify(self) -> None:
        for listener in list(self._listeners):
            try:
                listener()
            except Exception:
                _LOGGER.exception("Smart Plants water listener raised")

    # --- Watching ----------------------------------------------------------

    def _watch(self) -> None:
        """Subscribe to the sources' entities; without sources, to nothing."""
        self._stop_listening()
        if not self._running or not self._sources:
            self._stop_watching()
            return
        entity_ids = {source.entity.entity_id for source in self._sources.values()}
        self._unsubs = [
            async_track_state_change_event(self._hass, entity_ids, self._on_change),
            # A sensor that repeats its value sends no change, but each repeat
            # is more rain for a sensor that reports the rain since the last.
            async_track_state_report_event(self._hass, entity_ids, self._on_report),
            async_track_time_interval(self._hass, self._on_tick, TICK_INTERVAL),
        ]

    def _stop_watching(self) -> None:
        self._stop_listening()
        for unsub in self._run_timers.values():
            unsub()
        self._run_timers.clear()

    def _stop_listening(self) -> None:
        """Drop the subscriptions; a run that just began still waits to count."""
        for unsub in self._unsubs:
            unsub()
        self._unsubs = []

    def _add_reader(self, source: WaterSource, *, resume: bool) -> None:
        last = self.log.readings.get(source.id) if resume else None
        self._readers[source.id] = (
            RunReader(last)
            if source.kind == "irrigation"
            else RainReader(source.reading, last)
        )
        reached = self._plants_reached(source)
        self._reached[source.id] = reached
        self._reached_before.pop(source.id, None)
        if last is not None:
            # Plants from after its last value, before a restart.
            plants = self._manager.snapshot.plants
            created = {
                plant_id: dt_util.parse_datetime(plants[plant_id].created_at)
                for plant_id in reached
            }
            new = {key: at for key, at in created.items() if at and at > last.at}
            if new:
                self._reached_before[source.id] = [
                    (max(new.values()), reached - new.keys())
                ]
        state = self._hass.states.get(source.entity.entity_id)
        if state is not None:
            self._observe(source, state, dt_util.utcnow())

    def _observe_current(self) -> None:
        for source in self._sources.values():
            state = self._hass.states.get(source.entity.entity_id)
            if state is not None:
                self._observe(source, state, dt_util.utcnow())

    @callback
    def _on_change(self, event: Event[EventStateChangedData]) -> None:
        self._on_state(event.data["entity_id"], event.data["new_state"])

    @callback
    def _on_report(self, event: Event[EventStateReportedData]) -> None:
        self._on_state(event.data["entity_id"], event.data["new_state"])

    def _on_state(self, entity_id: str, state: State | None) -> None:
        now = dt_util.utcnow() if state is None else state.last_reported
        for source in list(self._sources.values()):
            if source.entity.entity_id == entity_id:
                self._observe(source, state, now)

    def _observe(self, source: WaterSource, state: State | None, now: datetime) -> None:
        reader = self._readers[source.id]
        value = source_value(source.reading, state)
        if value is None:
            step = reader.drop_out(now)
        else:
            last, was_gap = reader.last, not reader.has_data
            if isinstance(reader, RunReader):
                before = reader.on_since
                since = None if state is None else state.last_changed
                step = reader.observe(now, value, since)
                began = reader.on_since
                if began != before or (
                    # A run that began just before a restart has no timer yet.
                    began is not None
                    and now - began < RUN_MIN
                    and source.id not in self._run_timers
                ):
                    self._wait_for_run(source, reader)
            else:
                step = reader.observe(now, value)
            if last is not None and was_gap and isinstance(reader, RunReader):
                if not (last.value and reader.on_since == last.since):
                    # A run may have begun, or gone on, without anyone seeing it.
                    self.log.add_gap(source.id, last.at, max(now, last.at))
            elif last is not None and was_gap:
                # A counter that goes on where it was has missed nothing: what
                # it added meanwhile is this step.
                known = (
                    source.reading == "counter"
                    and value >= last.value
                    and local_day(last.at) == local_day(now)
                )
                if not known:
                    self.log.add_gap(source.id, last.at, max(now, last.at))
                elif step is None and self._soil is not None:
                    self._soil.water_changed(self._reached[source.id], known_dry=True)
        self._keep(source, reader, step)
        if value is not None:
            self._reached_before.pop(source.id, None)

    def _wait_for_run(self, source: WaterSource, reader: RunReader) -> None:
        """Look again once a run that just began is long enough to count."""
        if (unsub := self._run_timers.pop(source.id, None)) is not None:
            unsub()
        if reader.on_since is None:
            return

        @callback
        def _look(now: datetime) -> None:
            self._run_timers.pop(source.id, None)
            current = self._sources.get(source.id)
            if current is not None and self._readers.get(source.id) is reader:
                self._keep(current, reader, reader.tick(now))

        self._run_timers[source.id] = async_call_later(
            self._hass, RUN_MIN + timedelta(seconds=1), _look
        )

    def _keep(
        self,
        source: WaterSource,
        reader: RainReader | RunReader,
        step: RainStep | None,
    ) -> None:
        before = self.log.readings.get(source.id)
        if reader.last is not None:
            self.log.readings[source.id] = reader.last
        if step is not None:
            self._add_step(source, step)
        elif before is not None and before.value == reader.last.value:  # type: ignore[union-attr]
            # Only the time moved on; that is saved with the next tick.
            return
        self._schedule_save()

    def _add_step(self, source: WaterSource, step: RainStep) -> None:
        for share, plant_ids in self._shares(source, step):
            self._add_share(source, share, sorted(plant_ids))
        self._notify()

    def _shares(
        self, source: WaterSource, step: RainStep
    ) -> list[tuple[RainStep, frozenset[str]]]:
        """
        Share out a step from a time in which the plants of a source changed.

        A run goes to the plants of each moment. When late rain fell is unknown,
        so only plants that were there all the time surely got it.
        """
        reached = self._reached[source.id]
        snapshot = self._manager.snapshot
        known = snapshot.plants.keys() | snapshot.archived_plants.keys()
        shares: list[tuple[RainStep, frozenset[str]]] = []
        for until, before in self._reached_before.get(source.id, ()):
            if step.start >= until:
                continue
            if source.kind == "rain":
                reached &= before
            elif step.end <= until:
                return [*shares, (step, before & known)]
            else:
                part = replace(step, end=until, running=False, open_end=False)
                shares.append((part, before & known))
                step = replace(step, start=until)
        return [*shares, (step, reached)]

    def _change_reached(self, source: WaterSource) -> None:
        """Use the plants a source reaches now, from now on."""
        reader = self._readers[source.id]
        if reader.last is not None and not reader.has_data:
            self._reached_before.setdefault(source.id, []).append(
                (dt_util.utcnow(), self._reached[source.id])
            )
        self._reached[source.id] = self._plants_reached(source)

    def _add_share(
        self, source: WaterSource, step: RainStep, reached: list[str]
    ) -> None:
        for part in split_by_day(step):
            soil = self._soil
            goes_on = source.kind == "irrigation" and self.log.goes_on(
                source.id, part.start
            )
            records = self.log.add_step(
                source,
                part,
                {
                    plant_id: PlantWater()
                    if soil is None
                    else soil.before_water(
                        plant_id, part.start, late=part.late, goes_on=goes_on
                    )
                    for plant_id in reached
                },
            )
            if part.long_run:
                # Also its parts from before, with other plants, don't count.
                self._last_irrigation.clear()
            elif source.kind == "irrigation":
                for plant_id in reached:
                    self._last_irrigation.pop(plant_id, None)
            if soil is None:
                continue
            for record in records:
                soil.water_changed(
                    record.plants.keys(),
                    began=None if part.earliest is None else (record.id, part.earliest),
                    refresh=source.kind == "irrigation",
                )

    def _on_log_changed(self) -> None:
        self._schedule_save()
        self._notify()

    def _gaps_for(self, plant_id: str, now: datetime) -> list[WaterGap]:
        """Return the times in which nobody knows whether a plant got water."""
        kinds = {
            source_id: self._sources[source_id].kind
            for source_id, reached in self._reached.items()
            if plant_id in reached
        }
        gaps = [
            replace(gap, kind=kinds[gap.source_id])
            for gap in self.log.gaps
            if gap.source_id in kinds
        ]
        for source_id, kind in kinds.items():
            reader = self._readers[source_id]
            if reader.has_data:
                continue
            since = (
                self._sources[source_id].created_at
                if reader.last is None
                else reader.last.at
            )
            if now - since >= GAP_MIN:
                gaps.append(WaterGap(source_id, since, now, kind))
        return gaps

    @callback
    def _on_tick(self, now: datetime) -> None:
        self._tick_all(now)
        self._ticks += 1
        if self._ticks % TICKS_PER_SAVE == 0:
            if self.log.prune(now):
                self._last_irrigation.clear()
            self._schedule_save()

    def _tick_all(self, now: datetime) -> None:
        """Bring running water and the time each source worked up to ``now``."""
        for source in self._sources.values():
            reader = self._readers.get(source.id)
            if reader is not None:
                self._keep(source, reader, reader.tick(now))

    def _schedule_save(self) -> None:
        self._unsaved = True
        self._log_store.async_schedule_save(self._payload())

    def _payload(self) -> Callable[[], dict[str, Any]]:
        """Return what a thread can save, whatever happens to the log meanwhile."""
        if self._soil is not None:
            self._soil.note_wet_soils()
        return partial(self.log.writer.payload, self.log.snapshot())

    # --- Plants ------------------------------------------------------------

    def _plants_watched(self) -> frozenset[str]:
        return frozenset().union(*self._reached.values())

    def _watch_soil(self) -> None:
        if self._soil is not None:
            self._soil.watch(self._plants_watched())

    def _plants_reached(self, source: WaterSource) -> frozenset[str]:
        return frozenset(
            plant.id
            for plant in self._manager.snapshot.plants.values()
            if source.reaches(plant)
        )

    async def async_handle_event(self, event: PlantEvent) -> None:
        """Follow a plant that was added, moved, paused, retired or deleted."""
        # Its care history can hold the user's own entry for a run.
        plant_id = (
            event.plant_id if isinstance(event, PlantDeletedEvent) else event.plant.id
        )
        self._last_irrigation.pop(plant_id, None)
        changed = [
            source
            for source in self._sources.values()
            if self._plants_reached(source) != self._reached[source.id]
        ]
        if changed:
            self._tick_all(dt_util.utcnow())
            for source in changed:
                self._change_reached(source)
        # Also without a change: the plant may have got a new controller.
        self._watch_soil()
        if isinstance(event, PlantDeletedEvent):
            await self.async_forget_plant(event.plant_id)

    async def async_forget_plant(self, plant_id: str) -> None:
        """Remove a plant that is gone for good; a retired one keeps its history."""
        snapshot = self._manager.snapshot
        if plant_id in snapshot.plants or plant_id in snapshot.archived_plants:
            return
        if self.log.forget_plants({plant_id}):
            self._schedule_save()
        async with self._change_lock:
            kept = {
                source.id: replace(
                    source,
                    plant_ids=tuple(
                        item for item in source.plant_ids if item != plant_id
                    ),
                )
                for source in self._sources.values()
            }
            if kept != self._sources:
                self._sources = kept
                try:
                    await self._source_store.async_save(kept.values())
                except Exception as err:  # noqa: BLE001
                    # The plant is gone already. Its id left in the file reaches
                    # nothing, and the next change of a source removes it.
                    _LOGGER.warning(
                        "Could not remove a deleted plant from the rain and "
                        "irrigation settings: %s",
                        err,
                    )

    # --- What a plant's history shows and changes --------------------------

    def history(self, plant_id: str) -> dict[str, Any]:
        """Return a plant's rain, its irrigation and what nobody could explain."""
        return plant_water_history(
            plant_id,
            self.log.for_plant(plant_id),
            self._care_events(plant_id),
            names=self._names(),
            silent=self._silent(),
            causes=self._causes(plant_id),
        )

    def _care_events(self, plant_id: str) -> tuple[CareEvent, ...]:
        snapshot = self._manager.snapshot
        plant: PlantRecord | ArchivedPlant | None = snapshot.plants.get(
            plant_id
        ) or snapshot.archived_plants.get(plant_id)
        return () if plant is None else plant.care_events

    def _names(self) -> dict[str, str | None]:
        return {source.id: source.name for source in self._sources.values()}

    def _silent(self) -> frozenset[str]:
        """Return the sources without data; nobody knows if their run goes on."""
        return frozenset(
            source_id for source_id in self._sources if not self.has_data(source_id)
        )

    def _causes(self, plant_id: str) -> list[str]:
        """Return the kinds of water that can reach a plant."""
        kinds = {
            self._sources[source_id].kind
            for source_id, reached in self._reached.items()
            if plant_id in reached
        }
        return sorted(kinds, reverse=True)

    def last_irrigation(self, plant_id: str) -> IrrigationTime | None:
        """Return when irrigation last watered a plant."""
        if plant_id not in self._last_irrigation:
            self._last_irrigation[plant_id] = last_irrigation(
                plant_id,
                self.log.last_runs(plant_id),
                self._care_events(plant_id),
                self._names(),
            )
        return self._last_irrigation[plant_id]

    def last_watered(self, plant: PlantRecord) -> tuple[str | None, bool]:
        """
        Return when a plant last got water, and whether irrigation gave it.

        The care history itself only counts waterings someone logged.
        """
        logged = plant.care_summary()["last_watered_at"]
        run = self.last_irrigation(plant.id)
        if run is None:
            return logged, False
        by_hand = None if logged is None else dt_util.parse_datetime(logged)
        if by_hand is not None and by_hand > run.at:
            return logged, False
        return dt_util.as_local(run.at).isoformat(), True

    def unclear_rises(self) -> list[dict[str, Any]]:
        """Return the open questions of the last days, newest first."""
        since = dt_util.utcnow() - timedelta(days=UNCLEAR_LIST_DAYS)
        rises = [
            {"plant_id": plant_id, **rise, "causes": self._causes(plant_id)}
            for plant_id in self._manager.snapshot.plants
            for rise in open_rises(
                plant_id,
                self.log.recent(plant_id, since),
                self._care_events(plant_id),
            )
        ]
        return sorted(rises, key=lambda rise: rise["at"], reverse=True)

    def days(
        self,
        plant_id: str | None,
        kinds: Collection[str] = tuple(SOURCE_KINDS),
        *,
        after: tuple[datetime, str] | None = None,
        limit: int | None = None,
    ) -> list[WaterDay]:
        """
        Return the rain and irrigation of all plants or one, day by day.

        ``after`` is the place in the timeline the days come after. With a
        ``limit`` only so many of them are surely there, the newest ones, so a
        page of the timeline doesn't add up a whole year.
        """
        if not kinds:
            return []
        records, plant_ids = self._seen(plant_id)
        if limit is None or not records:
            return water_days(
                records, plant_ids, kinds, self._care_events, self._names()
            )
        latest = local_day(dt_util.utcnow() if after is None else after[0])
        oldest = local_day(min(record.start for record in records))
        span = timedelta(days=_PAGE_DAYS)
        while True:
            first = latest - span
            days = [
                day
                for day in water_days(
                    _between(records, first, None if after is None else latest),
                    plant_ids,
                    kinds,
                    self._care_events,
                    self._names(),
                )
                if day.day >= first
                and (
                    after is None
                    or day.at < after[0]
                    or (day.at == after[0] and day.id > after[1])
                )
            ]
            if len(days) >= limit or first <= oldest:
                return days
            span *= 3

    def kinds_seen(self, plant_id: str | None) -> list[str]:
        """Return which kinds of water ``days`` would have, rain first."""
        records, plant_ids = self._seen(plant_id)
        return [
            kind
            for kind in ("rain", "irrigation")
            if has_days(records, plant_ids, kind, self._care_events)
        ]

    def _seen(
        self, plant_id: str | None
    ) -> tuple[Sequence[WaterRecord], Collection[str]]:
        """Return the records and plants a timeline is about."""
        if plant_id is not None:
            return self.log.for_plant(plant_id), {plant_id}
        snapshot = self._manager.snapshot
        known = snapshot.plants.keys() | snapshot.archived_plants.keys()
        return self.log.records, known

    def _plant_record(self, plant_id: str, record_id: str) -> WaterRecord:
        record = self.log.get(record_id)
        if record is None or plant_id not in record.plants:
            raise WaterRecordNotFoundError(record_id)
        return record

    async def async_answer(
        self, plant_id: str, record_id: str, answer: str | None
    ) -> None:
        """
        Say what a rise of the soil moisture was, or take that back.

        A watering becomes a normal care entry, or belongs to the one someone
        logged for it already. Taking it back leaves the history as it was. An
        entry someone added a note or a photo to stays.
        """
        async with self._answer_lock:
            record = self._plant_record(plant_id, record_id)
            water = record.plants[plant_id]
            if record.kind in SOURCE_KINDS and answer not in (None, "watering"):
                raise WaterRecordNotFoundError(record_id)
            same_rise = self._same_rise(plant_id, record)
            plant = self._manager.get_plant(plant_id)
            entry = next(
                (item for item in plant.care_events if item.id == water.care_event_id),
                None,
            )
            care_event_id = None if entry is None else entry.id
            was_logged = entry is not None and water.entry_was_logged
            if answer == "watering" and entry is None:
                when = _rise_time(record, water)
                logged = self._logged_watering(plant, record, same_rise)
                was_logged = logged is not None
                if logged is None:
                    _, logged = await self._manager.async_add_care_event(
                        plant_id,
                        expected_revision=None,
                        kind="watering",
                        occurred_at=dt_util.as_local(when).isoformat(),
                        payload={"note": None},
                        # One detected near it had a rise of its own.
                        replace_detected=False,
                    )
                care_event_id = logged.id
            elif answer != "watering":
                care_event_id = None
                if (
                    entry is not None
                    and not was_logged
                    and entry.note is None
                    and not entry.photos
                ):
                    await self._manager.async_delete_care_event(
                        plant_id, expected_revision=plant.revision, event_id=entry.id
                    )
            # The record can be gone meanwhile, for example with the plant.
            self._plant_record(plant_id, record_id)
            for item_id in (record_id, *same_rise):
                if self.log.get(item_id) is not None:
                    self.log.update_plant(
                        item_id,
                        plant_id,
                        answer=answer,
                        care_event_id=care_event_id,
                        entry_was_logged=was_logged and care_event_id is not None,
                    )
        self._on_records_edited(plant_id)

    def _logged_watering(
        self, plant: PlantRecord, record: WaterRecord, same_rise: Collection[str]
    ) -> CareEvent | None:
        """
        Return the entry someone already wrote for the watering behind a rise.

        Water needs up to ``DETECTION_WINDOW`` to show in the soil, and an entry
        is often written some time later. An entry further away, one that has a
        rise of its own, and one for an irrigation run are about other water.
        """
        since = record.start - timedelta(days=2)
        records = self.log.recent(plant.id, since)
        taken = {
            item.plants[plant.id].care_event_id
            for item in self.log.recent(plant.id, since, hidden=True)
            if item.id != record.id and item.id not in same_rise
        }
        rise = _rise_time(record, record.plants[plant.id])
        start = rise if record.kind in SOURCE_KINDS else record.start
        found = [
            (abs(rise - occurred), event.occurred_at, event)
            for event in plant.care_events
            if event.kind == "watering"
            and event.provenance != "sensor"
            and event.id not in taken
            and (occurred := dt_util.parse_datetime(event.occurred_at)) is not None
            and start - DETECTION_WINDOW <= occurred <= rise + DETECTION_WINDOW
            and not any(logs_run(event, item) for item in records)
        ]
        return min(found, key=lambda item: item[:2])[2] if found else None

    def _on_records_edited(self, plant_id: str) -> None:
        self._last_irrigation.pop(plant_id, None)
        self._on_log_changed()
        if self._soil is not None:
            # Its alert says when the plant was last watered.
            self._soil.refresh(plant_id)

    def _same_rise(self, plant_id: str, record: WaterRecord) -> list[str]:
        """Return the other records that show the same rise as their own."""
        at = record.plants[plant_id].moisture_after_at
        if at is None or record.kind not in SOURCE_KINDS:
            return []
        return [
            other.id
            for other in self.log.recent(
                plant_id, record.start - timedelta(days=1), hidden=True
            )
            if other.id != record.id
            and other.kind in SOURCE_KINDS
            and other.plants[plant_id].moisture_after_at == at
        ]

    def set_hidden(
        self, plant_id: str, record_ids: Collection[str], *, hidden: bool
    ) -> None:
        """Remove records from one plant's history, or bring them back."""
        for record_id in record_ids:
            self._plant_record(plant_id, record_id)
        for record_id in record_ids:
            self.log.update_plant(record_id, plant_id, hidden=hidden)
        self._on_records_edited(plant_id)

    # --- Entity registry ---------------------------------------------------

    def _follow_renames(self) -> bool:
        """Use the current entity id of every registered entity."""
        registry = er.async_get(self._hass)
        renamed = False
        for source in list(self._sources.values()):
            registry_id = source.entity.registry_id
            entry = None if registry_id is None else registry.async_get(registry_id)
            if entry is not None and entry.entity_id != source.entity.entity_id:
                entity = SensorSource(entry.entity_id, registry_id)
                self._sources[source.id] = replace(source, entity=entity)
                renamed = True
        return renamed

    async def async_handle_registry_change(self) -> None:
        """Follow a renamed entity, and tell listeners about a missing one."""
        if not self._sources:
            return
        async with self._change_lock:
            if self._follow_renames():
                self._last_irrigation.clear()
                self._watch()
                # The sensor may already have reported under its new name.
                self._observe_current()
                await self._source_store.async_save(self._sources.values())
        self._notify()

    # --- Setting up a rain sensor ------------------------------------------

    async def async_check_rain_sensor(
        self, entity_id: str, answer: str | None = None
    ) -> RainCheck:
        """
        Say how a sensor would be read, with the rain it saw lately.

        ``answer`` is the user's reply to ``RAIN_QUESTION``. Raises
        ``UnsuitableSensorError`` for an entity that can't be used.
        """
        state = self._rain_state(entity_id)
        now = dt_util.utcnow()
        reading: str | None
        if split_entity_id(entity_id)[0] == "binary_sensor":
            reading = "wet"
        elif (
            state.attributes.get(ATTR_DEVICE_CLASS)
            == SensorDeviceClass.PRECIPITATION_INTENSITY
        ):
            reading = "intensity"
        else:
            reading = None
        samples = await self._async_samples(entity_id, reading or "counter", state, now)
        if reading is None:
            reading = self._amount_reading(state, samples or [], answer)
        if samples is None or reading is None:
            return RainCheck(reading, None)
        steps = read_history(reading, samples, now)
        return RainCheck(reading, rain_days(steps), tuple(steps))

    def _rain_state(self, entity_id: str) -> State:
        """Return the entity's state if it is a kind of rain sensor."""
        state = self._foreign_state(entity_id)
        domain = split_entity_id(entity_id)[0]
        device_class = state.attributes.get(ATTR_DEVICE_CLASS)
        if domain == "weather":
            raise UnsuitableSensorError("weather_forecast")
        if domain == "binary_sensor" and device_class == "moisture":
            return state
        units: frozenset[str] | None = None
        if device_class == SensorDeviceClass.PRECIPITATION:
            units = _DEPTH_UNITS
        elif device_class == SensorDeviceClass.PRECIPITATION_INTENSITY:
            units = _FLUX_UNITS
        if domain != "sensor" or units is None:
            raise UnsuitableSensorError("not_a_rain_sensor")
        if state.attributes.get(ATTR_UNIT_OF_MEASUREMENT) not in units:
            raise UnsuitableSensorError("wrong_unit")
        return state

    def _foreign_state(self, entity_id: str) -> State:
        """Return the state of an entity that isn't part of a plant already."""
        entry = er.async_get(self._hass).async_get(entity_id)
        state = self._hass.states.get(entity_id)
        if state is None:
            raise UnsuitableSensorError("not_found")
        if entry is not None and entry.platform == DOMAIN:
            raise UnsuitableSensorError("own_entity")
        if self._is_plant_sensor(entity_id):
            # A leak sensor under a pot has the same device class as a sensor
            # that says whether it rains.
            raise UnsuitableSensorError("plant_sensor")
        return state

    def _is_plant_sensor(self, entity_id: str) -> bool:
        """Return whether a plant uses the entity as one of its own sensors."""
        return any(
            source.entity_id == entity_id
            for plant in self._manager.snapshot.plants.values()
            for definition in role_definitions()
            if (config := definition.config_for(plant)) is not None
            for source in getattr(config, "sources", ())
        )

    @staticmethod
    def _amount_reading(
        state: State, samples: Samples, answer: str | None
    ) -> str | None:
        """
        Tell a counter from other amounts, or ask.

        The state class doesn't settle it: some integrations mark the rain of
        the day as a measurement, others a sum over 24 hours as a total. What
        the values did does, once it has rained.
        """
        signs = counter_signs(samples)
        if answer == ROLLING_SUM or (answer == "counter" and signs.rolling):
            raise UnsuitableSensorError(ROLLING_SUM)
        if answer is not None:
            return answer
        state_class = state.attributes.get(ATTR_STATE_CLASS)
        if state_class == SensorStateClass.TOTAL_INCREASING:
            if signs.rolling:
                raise UnsuitableSensorError(ROLLING_SUM)
            return "counter"
        return "counter" if signs.counter else None

    async def _async_samples(
        self, entity_id: str, reading: str, state: State, now: datetime
    ) -> Samples | None:
        """Return the entity's values of the last days from the recorder."""
        if "recorder" not in self._hass.config.components:
            return None
        from homeassistant.components.recorder import history  # noqa: PLC0415
        from homeassistant.helpers.recorder import get_instance  # noqa: PLC0415

        first_day = dt_util.start_of_local_day() - timedelta(
            days=WATER_PREVIEW_DAYS - 1
        )
        start = dt_util.as_utc(first_day)
        try:
            states = await get_instance(self._hass).async_add_executor_job(
                lambda: history.state_changes_during_period(
                    self._hass, start, now, entity_id, include_start_time_state=True
                ).get(entity_id, [])
            )
        except Exception:
            _LOGGER.exception("Smart Plants could not read the sensor history")
            return None
        samples = [
            (max(item.last_updated, start), source_value(reading, item))
            for item in states
        ]
        # The recorder writes with a delay, so the latest value may be missing.
        if not samples or samples[-1][0] < state.last_updated:
            samples.append((state.last_updated, source_value(reading, state)))
        return samples

    async def async_set_rain_source(
        self,
        entity_id: str,
        *,
        answer: str | None = None,
        excluded_plant_ids: Collection[str] = (),
        source_id: str | None = None,
    ) -> WaterSource:
        """
        Set up a rain sensor, or change the one with ``source_id``.

        A new sensor also gets the rain it saw during the last days, as the
        preview showed it. Another sensor for an existing source starts with
        its next value: its past would repeat what is already in the log.
        """
        async with self._change_lock:
            return await self._async_set_rain_source(
                entity_id, answer, excluded_plant_ids, source_id
            )

    async def _async_set_rain_source(
        self,
        entity_id: str,
        answer: str | None,
        excluded_plant_ids: Collection[str],
        source_id: str | None,
    ) -> WaterSource:
        old = None if source_id is None else self._require_source(source_id, "rain")
        if old is None and any(item.kind == "rain" for item in self._sources.values()):
            raise UnsuitableSensorError("already_set_up")
        same = old is not None and old.entity.entity_id == entity_id
        steps: Iterable[RainStep] = ()
        if old is not None and same and answer is None:
            reading, entity = old.reading, old.entity
        else:
            check = await self.async_check_rain_sensor(entity_id, answer)
            if check.reading is None:
                raise UnsuitableSensorError("needs_answer")
            reading = check.reading
            entity = self._source_entity(entity_id)
            steps = check.steps
        now = dt_util.utcnow()
        source = WaterSource(
            id=new_id() if old is None else old.id,
            kind="rain",
            reading=reading,
            entity=entity,
            created_at=now if old is None else old.created_at,
            plant_ids=self._listed_plants(excluded_plant_ids, old),
        )
        await self._async_save_source(source)
        if old is None:
            plants = self._manager.snapshot.plants
            self.log.add_past_rain(
                source,
                steps,
                {
                    plant_id: dt_util.parse_datetime(plants[plant_id].created_at) or now
                    for plant_id in self._plants_reached(source)
                },
            )
            if self._soil is not None:
                self._soil.water_changed(
                    self._plants_reached(source),
                    since=now - timedelta(days=WATER_PREVIEW_DAYS + 1),
                )
        self._use_source(
            source, old if same and old and reading == old.reading else None
        )
        return source

    def _source_entity(self, entity_id: str) -> SensorSource:
        entry = er.async_get(self._hass).async_get(entity_id)
        return SensorSource(entity_id, None if entry is None else entry.id)

    def _listed_plants(
        self, plant_ids: Iterable[str], old: WaterSource | None
    ) -> tuple[str, ...]:
        """
        Return the plants to store with a source.

        The list the user picked from has no retired plants, so those keep what
        was chosen for them before.
        """
        snapshot = self._manager.snapshot
        before = () if old is None else old.plant_ids
        return tuple(
            dict.fromkeys(
                [
                    *(item for item in plant_ids if item in snapshot.plants),
                    *(item for item in before if item in snapshot.archived_plants),
                ]
            )
        )

    async def _async_save_source(self, source: WaterSource) -> None:
        await self._source_store.async_save(
            {**self._sources, source.id: source}.values()
        )
        self._tick_all(dt_util.utcnow())
        self._sources[source.id] = source

    def _use_source(self, source: WaterSource, same: WaterSource | None) -> None:
        """Read a saved source; ``same`` is it before a change of its plants."""
        if same is not None:
            self._change_reached(source)
        else:
            if source.id in self._readers:
                self.log.forget_source(source.id)
            # Its first state may be a run, and then its plants are watched.
            self._reached[source.id] = self._plants_reached(source)
            self._watch_soil()
            self._add_reader(source, resume=False)
        self._last_irrigation.clear()
        self._watch_soil()
        self._watch()
        self._schedule_save()
        self._notify()

    # --- Setting up an irrigation ------------------------------------------

    async def async_check_irrigation(self, entity_id: str) -> IrrigationCheck:
        """
        Say what an entity did lately, so a wrong switch is noticed.

        Raises ``UnsuitableSensorError`` for an entity that can't be used.
        """
        state = self._irrigation_state(entity_id)
        now = dt_util.utcnow()
        samples = await self._async_samples(entity_id, "running", state, now)
        reader = RunReader()
        for moment, value in samples or ():
            if value is None:
                reader.drop_out(moment)
            else:
                reader.observe(moment, value)
        on_since: datetime | None = None
        if source_value("running", state):
            known = [item for item in (reader.on_since, state.last_changed) if item]
            known += [
                item.on_since
                for source in self._sources.values()
                if source.entity.entity_id == entity_id
                and isinstance(item := self._readers[source.id], RunReader)
                and item.on_since is not None
            ]
            on_since = min(known)
        runs = None if samples is None else past_runs(samples, now)
        return IrrigationCheck(on_since, runs, self._logged_plants(runs or []))

    def _logged_plants(self, runs: Iterable[tuple[datetime, datetime]]) -> list[str]:
        """Return the plants whose waterings an automation logs for these runs."""
        records = [
            WaterRecord(id="run", kind="irrigation", start=start, end=end)
            for start, end in runs
            # Within days that a switch was on, an entry can be about anything.
            if end - start < RUN_LONG
        ]
        return [
            plant.id
            for plant in self._manager.snapshot.plants.values()
            if any(
                logs_run(event, record)
                for event in plant.care_events
                for record in records
            )
        ]

    def _irrigation_state(self, entity_id: str) -> State:
        """Return the entity's state if it can tell when water flows."""
        state = self._foreign_state(entity_id)
        domain = split_entity_id(entity_id)[0]
        device_class = state.attributes.get(ATTR_DEVICE_CLASS)
        if domain == "valve":
            if device_class not in (None, "water"):
                raise UnsuitableSensorError("gas_valve")
        elif domain != "switch" and (
            domain != "binary_sensor" or device_class not in (None, "running")
        ):
            raise UnsuitableSensorError("not_irrigation")
        return state

    async def async_set_irrigation(
        self,
        entity_id: str,
        *,
        name: str,
        plant_ids: Collection[str],
        source_id: str | None = None,
    ) -> WaterSource:
        """
        Set up an irrigation, or change the one with ``source_id``.

        It counts from now on. What the entity did before stays out of the
        histories, where it may already stand as waterings.
        """
        async with self._change_lock:
            old = (
                None
                if source_id is None
                else self._require_source(source_id, "irrigation")
            )
            if any(
                item.entity.entity_id == entity_id and item.id != source_id
                for item in self._sources.values()
            ):
                raise UnsuitableSensorError("already_used")
            same = old if old and old.entity.entity_id == entity_id else None
            if same is None:
                self._irrigation_state(entity_id)
            source = WaterSource(
                id=new_id() if old is None else old.id,
                kind="irrigation",
                reading="running",
                entity=self._source_entity(entity_id) if same is None else same.entity,
                created_at=dt_util.utcnow() if old is None else old.created_at,
                name=name,
                plant_mode="only",
                plant_ids=self._listed_plants(plant_ids, old),
            )
            await self._async_save_source(source)
            self._use_source(source, same)
            return source

    def irrigation_view(self, source_id: str) -> dict[str, Any]:
        """Return what an irrigation does now and when it last ran."""
        reader = self._readers.get(source_id)
        on_since = reader.on_since if isinstance(reader, RunReader) else None
        last = self.log.newest(source_id)
        if last is not None:
            records = self.log.of_source(source_id, last.start - timedelta(days=2))
            last = joined(whole_runs(records)[last.id])
        return {
            "on_since": None if on_since is None else utc_timestamp(on_since),
            "long_run": is_long(on_since),
            "last_run": None
            if last is None
            else {
                "start": utc_timestamp(last.start),
                "minutes": run_minutes(last),
            },
        }

    async def async_remove_source(self, source_id: str) -> None:
        """Stop reading a source. What it measured stays in the log."""
        async with self._change_lock:
            self._require_source(source_id)
            kept = {
                key: item for key, item in self._sources.items() if key != source_id
            }
            await self._source_store.async_save(kept.values())
            self._tick_all(dt_util.utcnow())
            self._sources = kept
        self._readers.pop(source_id, None)
        if (unsub := self._run_timers.pop(source_id, None)) is not None:
            unsub()
        self._reached.pop(source_id, None)
        self._reached_before.pop(source_id, None)
        self._last_irrigation.clear()
        self.log.forget_source(source_id)
        self._watch_soil()
        self._watch()
        self._schedule_save()
        self._notify()

    def _require_source(self, source_id: str, kind: str | None = None) -> WaterSource:
        source = self._sources.get(source_id)
        if source is None or kind not in (None, source.kind):
            raise WaterSourceNotFoundError(source_id)
        return source
