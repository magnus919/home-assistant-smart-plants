"""
Find out whether a rise of the soil moisture came from rain, irrigation or a watering.

``explain`` holds the rules. ``SoilWatch`` applies them to the plants a rain
sensor or an irrigation reaches: it takes over the sudden rises the watering
detector sees there, so a shower or a run is never logged as a watering, and
says how long the alerts wait. Other plants never get here.
"""

from __future__ import annotations

import logging
from collections import deque
from collections.abc import Callable, Collection, Iterable
from dataclasses import dataclass, replace
from datetime import date, datetime, timedelta
from typing import TYPE_CHECKING, Any, Final

from homeassistant.core import callback
from homeassistant.helpers.event import async_track_point_in_time
from homeassistant.util import dt as dt_util

from .rain_reader import add_amounts, local_day
from .water import (
    REASON_AFTER_RAIN,
    REASON_AFTER_RUN,
    REASON_LIGHT_RAIN,
    REASON_LONG_RUN,
    REASON_NO_DATA,
    REASON_NO_RUN_DATA,
    REASON_WAITING,
    SOURCE_KINDS,
    PlantWater,
    WaterGap,
    WaterRecord,
    WetSoil,
    joined,
    new_id,
    whole_runs,
)
from .water_rules import (
    RAIN_MIN_MM,
    RECORD_MERGE_PAUSE,
    RISE_WAIT,
    RUN_LOGGED_AFTER,
    RUN_REST,
    TOO_WET_REST,
    WATER_EFFECT_AFTER,
    WATER_EFFECT_BEFORE,
    WATER_RISE_POINTS,
    WATER_UNCLEAR_AFTER,
)
from .watering_detector import DETECTION_WINDOW, watered_near

if TYPE_CHECKING:
    from homeassistant.core import HomeAssistant

    from .manager import SmartPlantsManager
    from .models import PlantRecord
    from .water_log import WaterLog
    from .watering_detector import Rise

_LOGGER = logging.getLogger(__name__)

# A little longer than the wait itself, so "Too wet" can't turn on in the
# moment in which the rise is judged.
_WAIT_REST: Final = RISE_WAIT + timedelta(minutes=1)
# The soil's values are kept this long, to know the one from before the water.
_SAMPLES_KEPT: Final = timedelta(hours=2)
# No rule looks further back than this from now.
_RECENT: Final = timedelta(days=2)


@dataclass(frozen=True, slots=True)
class Cause:
    """
    What a rise came from: ``records``, or nothing known, or ``reason``, a doubt.

    Rain and irrigation at the same time are both a cause. Nobody knows how much
    each of them did.
    """

    records: tuple[WaterRecord, ...] = ()
    reason: str | None = None

    @property
    def kind(self) -> str:
        """Return "none", "unclear", or the kinds of the records."""
        if self.reason is not None:
            return "unclear"
        return "+".join(record.kind for record in self.records) or "none"


def enough_rain(records: Iterable[WaterRecord]) -> bool:
    """Return whether the rain wets the soil; without an amount it may."""
    total: float | None = None
    for record in records:
        if (known := record.known_mm) is None:
            return True
        total = add_amounts(total, known)
    return total is not None and total >= RAIN_MIN_MM


def explain(
    records: Iterable[WaterRecord],
    gaps: Iterable[WaterGap],
    low_at: datetime,
    at: datetime,
    *,
    began: tuple[str, datetime] | None = None,
) -> Cause:
    """
    Say what raised the soil moisture between ``low_at`` and ``at``.

    A sensor that reports rarely leaves a long time in which the water came,
    and all of it counts. ``began`` is the id of a record and the earliest time
    its water can have begun, when that is before its start.
    """

    def start(record: WaterRecord) -> datetime:
        if began is not None and record.id == began[0]:
            return min(began[1], record.start)
        return record.start

    def latest(found: list[WaterRecord]) -> WaterRecord:
        begun = [record for record in found if record.start <= at]
        return max(begun or found, key=lambda item: item.start)

    water = [record for record in records if record.kind in SOURCE_KINDS]
    near = [
        record
        for record in water
        if start(record) - WATER_EFFECT_BEFORE <= at
        and low_at <= record.end + WATER_EFFECT_AFTER
    ]
    showers = [record for record in near if record.kind == "rain"]
    runs: dict[str | None, list[WaterRecord]] = {}
    for record in near:
        if record.kind == "irrigation" and not record.long_run:
            runs.setdefault(record.source_id, []).append(record)
    causes = [latest(found) for found in runs.values()]
    if enough_rain(showers):
        causes.insert(0, latest(showers))
    if causes:
        return Cause(tuple(causes))
    return Cause(reason=_doubt(water, near, gaps, low_at, at))


def _doubt(
    water: list[WaterRecord],
    near: list[WaterRecord],
    gaps: Iterable[WaterGap],
    low_at: datetime,
    at: datetime,
) -> str | None:
    """Return why a rise without a clear cause may still have one."""
    if any(record.kind == "irrigation" for record in near):
        return REASON_LONG_RUN
    if near:
        return REASON_LIGHT_RAIN
    silent = {gap.kind for gap in gaps if gap.start <= at and low_at <= gap.end}
    if silent:
        return REASON_NO_DATA if "rain" in silent else REASON_NO_RUN_DATA
    before = [
        record
        for record in water
        if record.start <= at and low_at <= record.end + WATER_UNCLEAR_AFTER
    ]
    if enough_rain(record for record in before if record.kind == "rain"):
        return REASON_AFTER_RAIN
    if any(record.kind == "irrigation" for record in before):
        return REASON_AFTER_RUN
    return None


class _Soil:
    """
    The latest values of one plant, and since when its soil is too wet.

    ``known`` is what was saved before a restart.
    """

    def __init__(self, known: WetSoil | None = None) -> None:
        self._samples: deque[tuple[datetime, float]] = deque()
        self._soaked = False
        self._soaked_from = None if known is None else known.start
        self._soaked_to = None if known is None else known.end
        self._alert_was_on = known is not None and known.alert

    def add(self, now: datetime, value: float, maximum: float) -> None:
        if self._soaked:
            # The value before held until now.
            self._soaked_to = now
        self._soaked = value > maximum
        if self._soaked:
            if self._soaked_to is None or now - self._soaked_to >= TOO_WET_REST:
                self._soaked_from = now
                # An alert from days ago says nothing about the soil since.
                self._alert_was_on = False
            self._soaked_to = now
        if not self._samples or self._samples[-1][1] != value:
            self._samples.append((now, value))
        while len(self._samples) > 1 and now - self._samples[1][0] > _SAMPLES_KEPT:
            self._samples.popleft()

    @property
    def soaked(self) -> bool:
        return self._soaked

    def keeps_alert(self) -> bool:
        """Return whether "Too wet" was on before a restart and still has to be."""
        was_on, self._alert_was_on = self._alert_was_on, False
        return was_on and self._soaked

    def wet_soil(self, now: datetime, *, alert: bool) -> WetSoil | None:
        """Return what a restart must not forget."""
        if self._soaked_from is None or self.rest_limit(now) is None:
            return None
        end = now if self._soaked else self._soaked_to
        return WetSoil(self._soaked_from, end or now, alert)

    def lowest(self, start: datetime, end: datetime) -> float | None:
        """Return the lowest value between two times, or the oldest known one."""
        values: list[float] = []
        for at, value in self._samples:
            if at <= start:
                values = [value]
            elif at <= end or not values:
                values.append(value)
        return min(values, default=None)

    def rest_limit(self, now: datetime) -> datetime | None:
        """Return the latest end of a rest, for soil that is or was too wet."""
        if (
            self._soaked_from is None
            or self._soaked_to is None
            or now - self._soaked_to >= TOO_WET_REST
        ):
            return None
        return self._soaked_from + TOO_WET_REST


class SoilWatch:
    """Compare the soil of the plants rain or irrigation reaches with the water."""

    def __init__(
        self,
        hass: HomeAssistant,
        manager: SmartPlantsManager,
        log: WaterLog,
        *,
        gaps: Callable[[str, datetime], list[WaterGap]],
        changed: Callable[[], None],
    ) -> None:
        self._hass = hass
        self._manager = manager
        self._log = log
        self._gaps = gaps
        self._changed = changed
        # plant id -> the controller that asks this watch.
        self._watched: dict[str, Any] = {}
        self._soils: dict[str, _Soil] = {}
        self._timers: dict[str, Callable[[], None]] = {}

    # --- Lifecycle ---------------------------------------------------------

    def start(self, plant_ids: Collection[str]) -> None:
        """Watch the plants, and judge the rises a restart interrupted."""
        for record in self._log.records:
            if record.reason != REASON_WAITING:
                continue
            for plant_id in record.plants:
                controller = self._manager.get_moisture_controller(plant_id)
                if plant_id in plant_ids and controller is not None:
                    self._judge_later(record.id, dt_util.utcnow() + RISE_WAIT)
                else:
                    self._settle(plant_id, record, controller)
        self.watch(plant_ids, forget_alert=True)

    def watch(self, plant_ids: Collection[str], *, forget_alert: bool = False) -> None:
        """Watch exactly these plants from now on."""
        for plant_id in [*self._watched]:
            controller = self._manager.get_moisture_controller(plant_id)
            if plant_id in plant_ids and controller is self._watched[plant_id]:
                continue
            before = self._watched.pop(plant_id)
            if plant_id not in plant_ids or controller is None:
                self._settle_waiting(plant_id, controller or before)
            before.set_water_watch(None)
            self._soils.pop(plant_id, None)
        for plant_id in plant_ids:
            if plant_id in self._watched:
                continue
            controller = self._manager.get_moisture_controller(plant_id)
            if controller is not None:
                self._watched[plant_id] = controller
                controller.set_water_watch(self, forget_alert=forget_alert)

    def close(self) -> None:
        """Stop; a rise that isn't judged yet stays in the log for later."""
        for unsub in self._timers.values():
            unsub()
        self._timers.clear()
        for controller in self._watched.values():
            controller.set_water_watch(None)
        self._watched.clear()
        self._soils.clear()

    def note_wet_soils(self) -> None:
        """Write down whose soil is too wet, before the log is saved."""
        now = dt_util.utcnow()
        wet = self._log.wet_soils
        for plant_id, soil in self._soils.items():
            controller = self._watched.get(plant_id)
            alert = controller is not None and controller.current_evaluation.too_wet
            if (known := soil.wet_soil(now, alert=bool(alert))) is not None:
                wet[plant_id] = known
            else:
                wet.pop(plant_id, None)
        for plant_id in [key for key, item in wet.items() if item.is_over(now)]:
            del wet[plant_id]

    def _settle_waiting(self, plant_id: str, controller: Any) -> None:
        """Decide on a rise whose plant no known water reaches any more."""
        for record in self._log.recent(plant_id, dt_util.utcnow() - _RECENT):
            if record.reason == REASON_WAITING:
                self._settle(plant_id, record, controller)

    def _settle(self, plant_id: str, record: WaterRecord, controller: Any) -> None:
        """Count a rise as the watering it is without rain and irrigation."""
        self._remove(record.id)
        if (
            controller is not None
            and controller.detects_waterings
            and self._plant(plant_id) is not None
        ):
            controller.count_as_watering(record.end)

    def _remove(self, record_id: str) -> None:
        unsub = self._timers.pop(record_id, None)
        if unsub is not None:
            unsub()
        self._log.remove(record_id)

    # --- What the controllers tell and ask ---------------------------------

    def _moisture_before(
        self, plant_id: str, moment: datetime, *, late: bool, goes_on: bool
    ) -> float | None:
        """
        Return the soil moisture from before rain that began at ``moment``.

        Rain is often reported after the soil already got wet. For a late
        amount the value now says nothing about the time before it. A rise from
        before a run went on into this day belongs to the day before.
        """
        soil = self._soils.get(plant_id)
        if soil is None or late:
            return None
        since = moment if goes_on else moment - WATER_EFFECT_BEFORE
        return soil.lowest(since, moment)

    def soil(
        self, plant_id: str, now: datetime, value: float, measured_at: datetime | None
    ) -> datetime | None:
        """Take a value; return until when it is no reason for Too wet."""
        maximum = self._maximum(plant_id)
        soil = self._soils.get(plant_id)
        if soil is None:
            soil = self._soils[plant_id] = _Soil(self._log.wet_soils.get(plant_id))
        soil.add(now, value, maximum)
        if measured_at is not None:
            self._measure(plant_id, now, value, measured_at)
        if soil.keeps_alert():
            return None
        ends: list[datetime] = []
        for record in self._log.recent(plant_id, now - _RECENT):
            water = record.plants[plant_id]
            if water.quiet_until is not None:
                ends.append(water.quiet_until)
            elif self._may_rest(plant_id, water) and (
                not record.long_run
                if record.kind == "irrigation"
                else record.kind == "rain" and enough_rain([record])
            ):
                # Water arrives or did just now; the rise may still come.
                ends.append(record.end + WATER_EFFECT_AFTER)
        if not ends:
            return None
        end = max(ends)
        if (limit := soil.rest_limit(now)) is not None:
            end = min(end, limit)
        return end if end > now else None

    def _measure(
        self, plant_id: str, now: datetime, value: float, measured_at: datetime
    ) -> None:
        """Note on the rain and runs of the last hours what they did to the soil."""
        records = self._log.recent(plant_id, measured_at - _RECENT)
        for record in explain(records, (), measured_at, measured_at).records:
            self._measure_after(record, plant_id, now, value, measured_at)

    def _measure_after(
        self,
        record: WaterRecord,
        plant_id: str,
        now: datetime,
        value: float,
        measured_at: datetime,
    ) -> None:
        water = record.plants[plant_id]
        before = water.moisture_before
        changes: dict[str, Any] = {}
        rises = before is not None and value - before >= WATER_RISE_POINTS
        # While water runs, dry soil says nothing yet, but wet soil does.
        wet_in_run = record.kind == "irrigation" and record.running and rises
        if (measured_at > record.end or wet_in_run) and (
            water.moisture_after is None or value > water.moisture_after
        ):
            changes = {"moisture_after": value, "moisture_after_at": measured_at}
        if rises and water.rose_at is None:
            changes["rose_at"] = measured_at
            if water.quiet_until is None and self._may_rest(plant_id, water):
                changes["quiet_until"] = now + TOO_WET_REST
        # Around a watering the soil doesn't show what this water did.
        if changes and not self._watered_around(plant_id, record):
            self._log.update_plant(record.id, plant_id, **changes)
            self._changed()

    def hold_rise(self, plant_id: str, rise: Rise) -> None:
        """Give a sudden rise to its cause, or wait whether one is reported."""
        records = self._log.recent(plant_id, rise.low_at - _RECENT)
        cause = explain(records, self._gaps(plant_id, rise.at), rise.low_at, rise.at)
        water = PlantWater(
            moisture_before=rise.low,
            moisture_after=rise.value,
            moisture_after_at=rise.at,
        )
        if cause.records:
            self._give_to(plant_id, cause.records, water)
        elif not any(record.reason == REASON_WAITING for record in records):
            record = WaterRecord(
                id=new_id(),
                kind="unclear",
                start=rise.low_at,
                end=rise.at,
                reason=REASON_WAITING,
                plants={
                    plant_id: replace(
                        water,
                        quiet_until=(
                            rise.at + _WAIT_REST
                            if self._may_rest(plant_id, water)
                            else None
                        ),
                    )
                },
            )
            self._log.put(record)
            self._judge_later(record.id, rise.at + RISE_WAIT)
        self._changed()

    def _maximum(self, plant_id: str) -> float:
        controller = self._watched.get(plant_id)
        return 100.0 if controller is None else float(controller.config.moisture_max)

    def _may_rest(self, plant_id: str, water: PlantWater) -> bool:
        """Soil that was too wet before the water is no reason to wait."""
        before = water.moisture_before
        return before is None or before <= self._maximum(plant_id)

    def _plant(self, plant_id: str) -> PlantRecord | None:
        return self._manager.snapshot.plants.get(plant_id)

    def _watered_around(self, plant_id: str, record: WaterRecord) -> bool:
        plant = self._plant(plant_id)
        start = record.start - WATER_EFFECT_AFTER
        if record.kind == "irrigation":
            # An entry from before midnight may be about this run as well.
            records = self._log.recent(plant_id, start)
            record = joined(whole_runs(records).get(record.id, [record]))
        return plant is not None and any(
            event.kind == "watering"
            and (occurred := dt_util.parse_datetime(event.occurred_at)) is not None
            and occurred >= start
            and not logs_run(event, record)
            for event in plant.care_events
        )

    def needs_water_rest(self, plant_id: str, now: datetime) -> datetime | None:
        """
        Return until when "Needs water" doesn't turn on after irrigation.

        Only the first run of a day counts. With one every few hours a clogged
        dripper would otherwise hide a dry pot forever. A run belongs to the day
        it began, also when it goes on after midnight.
        """
        runs = whole_runs(self._log.recent(plant_id, now - _RECENT), RECORD_MERGE_PAUSE)
        first: dict[date, list[WaterRecord]] = {}
        for parts in runs.values():
            day = local_day(parts[0].start)
            if day not in first or parts[0].start < first[day][0].start:
                first[day] = parts
        end = max(
            (
                # Short bursts all day are one record; its pauses don't count.
                parts[-1].start
                + timedelta(seconds=parts[-1].on_seconds or 0)
                + RUN_REST
                for parts in first.values()
                if not parts[-1].long_run and not parts[0].plants[plant_id].was_dry
            ),
            default=now,
        )
        return end if end > now else None

    def before_water(
        self, plant_id: str, moment: datetime, *, late: bool, goes_on: bool = False
    ) -> PlantWater:
        """
        Return what is known about a plant when water begins to arrive.

        ``goes_on``: the water ran before ``moment`` too, and has a record there.
        """
        controller = self._watched.get(plant_id)
        return PlantWater(
            moisture_before=self._moisture_before(
                plant_id, moment, late=late, goes_on=goes_on
            ),
            was_dry=controller is not None
            and bool(controller.current_evaluation.needs_water),
        )

    # --- Judging a rise ----------------------------------------------------

    def _judge_later(self, record_id: str, when: datetime) -> None:
        @callback
        def _judge(_now: datetime) -> None:
            self._timers.pop(record_id, None)
            record = self._log.get(record_id)
            if record is None:
                return
            for plant_id in record.plants:
                self._judge(plant_id, record, waited=True)
                self.refresh(plant_id)
            self._changed()

        self._timers[record_id] = async_track_point_in_time(self._hass, _judge, when)

    def _judge(
        self,
        plant_id: str,
        record: WaterRecord,
        *,
        began: tuple[str, datetime] | None = None,
        waited: bool = False,
        known_dry: bool = False,
    ) -> None:
        """
        Decide what an unclear record was; water and waterings remove it.

        A watering someone logged meanwhile leaves nothing to ask.

        ``waited``: the wait for reports is over. ``known_dry``: a sensor that had
        no data came back, and it didn't rain meanwhile.
        """
        water = record.plants[plant_id]
        records = self._log.recent(plant_id, record.start - _RECENT)
        gaps = self._gaps(plant_id, dt_util.utcnow())
        cause = explain(records, gaps, record.start, record.end, began=began)
        if cause.records:
            self._remove(record.id)
            self._give_to(plant_id, cause.records, water)
            return
        if record.reason == REASON_WAITING:
            if not waited:
                return
        elif record.reason != REASON_NO_DATA or not known_dry or cause.reason:
            return
        controller = self._watched.get(plant_id)
        plant = self._plant(plant_id)
        if controller is None or not controller.detects_waterings:
            # Without watering detection a rise only matters for known water.
            self._remove(record.id)
        elif cause.reason is None or watered_near(
            () if plant is None else plant.care_events, record.end
        ):
            controller.count_as_watering(record.end)
            self._remove(record.id)
        else:
            self._ask(plant_id, record, cause.reason)

    def _ask(self, plant_id: str, record: WaterRecord, reason: str) -> None:
        """
        Keep a rise nobody can explain.

        Water soaks in in several steps, so what rises again within
        ``DETECTION_WINDOW`` is the same question. A later rise can have another
        cause and gets a question of its own.
        """
        water = record.plants[plant_id]
        if self._may_rest(plant_id, water):
            water = replace(water, quiet_until=record.end + TOO_WET_REST)
        for other in self._log.recent(plant_id, record.end - _RECENT):
            known = other.plants[plant_id]
            if (
                other.id != record.id
                and is_open_question(other, known)
                and timedelta(0) <= record.end - other.end <= DETECTION_WINDOW
            ):
                self._remove(other.id)
                record = replace(record, start=other.start)
                water = replace(water, moisture_before=known.moisture_before)
        self._log.put(replace(record, reason=reason, plants={plant_id: water}))

    def _give_to(
        self, plant_id: str, records: Iterable[WaterRecord], rise: PlantWater
    ) -> None:
        """Note on the records that they raised the soil moisture."""
        for record in records:
            self._give_to_one(plant_id, record, rise)

    def _give_to_one(
        self, plant_id: str, record: WaterRecord, rise: PlantWater
    ) -> None:
        if rise.moisture_after_at is None:
            return
        at = rise.moisture_after_at
        water = record.plants[plant_id]
        lows = [
            value
            for value in (water.moisture_before, rise.moisture_before)
            if value is not None
        ]
        water = replace(
            water,
            moisture_before=min(lows, default=None),
            rose_at=at if water.rose_at is None else water.rose_at,
        )
        if at > record.end:
            highs = [
                value
                for value in (water.moisture_after, rise.moisture_after)
                if value is not None
            ]
            water = replace(
                water, moisture_after=max(highs, default=None), moisture_after_at=at
            )
        if water.quiet_until is None and self._may_rest(plant_id, water):
            water = replace(water, quiet_until=at + TOO_WET_REST)
        self._log.put(replace(record, plants={**record.plants, plant_id: water}))

    def refresh(self, plant_id: str) -> None:
        """Let the plant's alerts look at the water again."""
        controller = self._watched.get(plant_id)
        if controller is not None:
            controller.refresh()

    # --- When the water is known better ------------------------------------

    def water_changed(
        self,
        plant_ids: Collection[str],
        *,
        began: tuple[str, datetime] | None = None,
        since: datetime | None = None,
        known_dry: bool = False,
        refresh: bool = False,
    ) -> None:
        """
        Look again at what was written down before this water was known.

        ``refresh``: a run also decides how long "Needs water" waits.
        """
        now = dt_util.utcnow()
        since = now - _RECENT if since is None else since
        for plant_id in plant_ids:
            for record in self._log.recent(plant_id, since):
                water = record.plants[plant_id]
                if record.reason == REASON_WAITING or is_open_question(record, water):
                    self._judge(plant_id, record, began=began, known_dry=known_dry)
            self._replace_waterings(plant_id, since, began)
            soil = self._soils.get(plant_id)
            if refresh or (soil is not None and soil.soaked):
                self.refresh(plant_id)

    def _replace_waterings(
        self, plant_id: str, since: datetime, began: tuple[str, datetime] | None
    ) -> None:
        """
        Take back detected waterings that were rain or irrigation.

        A note, a photo or an edit shows that someone knows about the watering,
        so such an entry stays.
        """
        plant = self._plant(plant_id)
        if plant is None:
            return
        found: list[str] = []
        records: list[WaterRecord] | None = None
        for event in plant.care_events:
            if not is_untouched_detection(event):
                continue
            when = dt_util.parse_datetime(event.occurred_at)
            if when is None or when < since:
                continue
            if records is None:
                records = self._log.recent(plant_id, since - _RECENT)
            causes = explain(records, (), when, when, began=began).records
            if not causes:
                continue
            found.append(event.id)
            self._give_to(
                plant_id, causes, PlantWater(moisture_after_at=dt_util.as_utc(when))
            )
            records = None
        if found:
            self._manager.take_back_detected_waterings(plant_id, found)


def is_open_question(record: WaterRecord, water: PlantWater) -> bool:
    """Return whether the user can still say what a rise was."""
    return (
        record.kind == "unclear"
        and record.reason != REASON_WAITING
        and water.answer is None
        and not water.hidden
    )


def raised_soil(water: PlantWater) -> bool:
    """Return whether a record is known to have raised the soil moisture."""
    before, after = water.moisture_before, water.moisture_after
    return water.rose_at is not None or (
        after is not None and (before is None or after - before >= WATER_RISE_POINTS)
    )


def is_untouched_detection(event: Any) -> bool:
    """
    Return whether Smart Plants alone wrote this watering.

    An edit shows in ``updated_at``, also when it only corrected the time.
    """
    return (
        event.kind == "watering"
        and event.provenance == "sensor"
        and event.updated_at == event.created_at
        and event.note is None
        and not event.photos
    )


def logs_run(event: Any, record: WaterRecord) -> bool:
    """
    Return whether an automation logged this watering for this run.

    It may do that after the valve closed. A person who logs a watering at that
    time watered as well. An entry with a photo stays on its own, or the photo
    would be out of sight. While a valve is stuck open for hours, an entry can be
    about anything.
    """
    if (
        record.kind != "irrigation"
        or record.long_run
        or event.kind != "watering"
        or event.provenance != "automation"
        or event.photos
    ):
        return False
    occurred = dt_util.parse_datetime(event.occurred_at)
    return (
        occurred is not None
        # The care log keeps whole seconds.
        and record.start.replace(microsecond=0)
        <= occurred
        <= record.end + RUN_LOGGED_AFTER
    )
