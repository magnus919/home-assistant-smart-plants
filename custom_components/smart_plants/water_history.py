"""
Rain and irrigation as the panel shows them.

A plant's care history gets one entry per local day with rain, and per
irrigation and day. The timeline of all plants gets the same days, each with
the plants the water reached.
"""

from __future__ import annotations

from collections.abc import Callable, Collection, Iterable, Mapping
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from typing import TYPE_CHECKING, Any

from homeassistant.util import dt as dt_util

from .care import utc_timestamp
from .rain_reader import add_amounts, local_day
from .water import (
    REASON_WAITING,
    PlantWater,
    WaterRecord,
    joined,
    separate,
    whole_runs,
)
from .water_effect import logs_run, raised_soil
from .water_rules import RAIN_MIN_MM

if TYPE_CHECKING:
    from .care import CareEvent

Names = Mapping[str, str | None]


def current_answer(water: PlantWater, care_event_ids: Collection[str]) -> str | None:
    """
    Return the user's answer for a rise.

    Deleting the watering it created takes the answer back as well.
    """
    if water.answer == "watering" and water.care_event_id not in care_event_ids:
        return None
    return water.answer


def run_minutes(record: WaterRecord) -> int | None:
    """Return for how long water flowed, at least a minute."""
    if record.on_seconds is None:
        return None
    return max(1, round(record.on_seconds / 60))


def plant_water_history(  # noqa: PLR0913
    plant_id: str,
    records: Iterable[WaterRecord],
    care_events: Iterable[CareEvent],
    *,
    names: Names,
    silent: Collection[str] = (),
    causes: Iterable[str] = (),
) -> dict[str, Any]:
    """
    Return rain, irrigation and the open questions of a plant, newest first.

    Less than ``RAIN_MIN_MM`` on a day is not listed, unless it raised the soil
    moisture together with the rain of the day before or after. ``names`` are
    the current names of the sources, ``silent`` the ones without data, and
    ``causes`` the kinds of water that reach the plant now.
    """
    events = tuple(care_events)
    event_ids = {event.id for event in events}
    records = sorted(records, key=lambda item: item.start)
    rain: dict[date, list[WaterRecord]] = {}
    runs: dict[tuple[date, str | None], list[WaterRecord]] = {}
    for record in records:
        kind = _kind(record, plant_id, event_ids)
        if kind == "rain":
            moment = record.start if record.kind == "rain" else record.end
            rain.setdefault(local_day(moment), []).append(record)
        elif kind == "irrigation":
            moment = record.start if record.kind == "irrigation" else record.end
            runs.setdefault((local_day(moment), record.source_id), []).append(record)
    logged = _logged_runs(events, records)
    notes = {event.id: event.note for event in events if event.note is not None}
    return {
        "rain": [
            entry
            for day in sorted(rain, reverse=True)
            if (entry := _day(day, plant_id, rain[day], event_ids)) is not None
        ],
        "irrigation": [
            {
                "date": day.isoformat(),
                "source_id": source_id,
                "name": _name(found[-1], names),
                "runs": [
                    {
                        **_run(record, plant_id, event_ids, silent),
                        "logged": record.id in logged,
                        # Those entries have no line of their own.
                        "notes": [
                            notes[event_id]
                            for event_id in logged.get(record.id, ())
                            if event_id in notes
                        ],
                    }
                    for record in reversed(found)
                ],
            }
            for (day, source_id), found in sorted(
                runs.items(), key=lambda item: item[1][-1].end, reverse=True
            )
        ],
        "logged_event_ids": sorted({item for ids in logged.values() for item in ids}),
        "unclear": open_rises(plant_id, records, events),
        "causes": list(causes),
    }


def _kind(record: WaterRecord, plant_id: str, event_ids: Collection[str]) -> str | None:
    """Return "rain" or "irrigation", also when only the user says so."""
    if record.kind != "unclear":
        return record.kind
    answer = current_answer(record.plants[plant_id], event_ids)
    return answer if answer in ("rain", "irrigation") else None


def _name(record: WaterRecord, names: Names) -> str | None:
    if record.source_id is not None and record.source_id in names:
        return names[record.source_id]
    return record.source_name


def _logged_runs(
    events: Iterable[CareEvent], records: Iterable[WaterRecord]
) -> dict[str, list[str]]:
    """Return the runs the user's own automation logs, with those entries."""
    runs = [record for record in records if record.kind == "irrigation"]
    logged: dict[str, list[str]] = {}
    if not runs:
        return logged
    for event in events:
        found = [record for record in runs if logs_run(event, record)]
        if found:
            # Two valves in a row: the entry belongs to the run before it.
            logged.setdefault(found[-1].id, []).append(event.id)
    return logged


def _run(
    record: WaterRecord,
    plant_id: str,
    event_ids: Collection[str],
    silent: Collection[str],
) -> dict[str, Any]:
    water = record.plants[plant_id]
    if current_answer(water, event_ids) == "watering":
        # The rise wasn't this run's.
        water = PlantWater()
    before, after = water.moisture_before, water.moisture_after
    lost = record.running and record.source_id in silent
    answered = record.kind == "unclear"
    raised = raised_soil(water)
    return {
        "id": record.id,
        "start": utc_timestamp(record.end if answered else record.start),
        "end": utc_timestamp(record.end),
        "minutes": run_minutes(record),
        "running": record.running and not lost,
        "open_end": record.open_end or lost,
        "long_run": record.long_run,
        "moisture_before": before,
        "moisture_after": after,
        "raised": raised and not answered,
        # The plant needed water, and this didn't change the soil.
        "still_dry": water.was_dry and after is not None and not raised,
    }


def open_rises(
    plant_id: str, records: Iterable[WaterRecord], care_events: Iterable[CareEvent]
) -> list[dict[str, Any]]:
    """Return the rises of one plant nobody has explained, newest first."""
    event_ids = {event.id for event in care_events}
    rises = [
        {
            "id": record.id,
            "at": utc_timestamp(record.end),
            "date": local_day(record.end).isoformat(),
            "reason": record.reason,
            "moisture_before": water.moisture_before,
            "moisture_after": water.moisture_after,
        }
        for record in records
        if record.kind == "unclear"
        and record.reason != REASON_WAITING
        and current_answer(water := record.plants[plant_id], event_ids) is None
    ]
    return sorted(rises, key=lambda rise: str(rise["at"]), reverse=True)


@dataclass(frozen=True, slots=True)
class IrrigationTime:
    """When irrigation last watered a plant."""

    at: datetime
    name: str | None


def last_irrigation(
    plant_id: str,
    records: Iterable[WaterRecord],
    care_events: Iterable[CareEvent],
    names: Names,
) -> IrrigationTime | None:
    """
    Return the last run that watered a plant, or ``None``.

    A source that is on all day is hardly watering all day, so it doesn't count.
    An entry the user's own automation logged for the run is the same water; its
    time counts when it is later. A run over midnight counts from its start.
    """
    events = tuple(care_events)
    event_ids = {event.id for event in events}
    found: IrrigationTime | None = None
    seen = [
        record
        for record in records
        if (water := record.plants.get(plant_id)) is not None and not water.hidden
    ]
    runs = whole_runs(seen)
    for record in seen:
        if record.long_run:
            continue
        if _kind(record, plant_id, event_ids) != "irrigation":
            continue
        run = record if record.kind == "unclear" else joined(runs[record.id])
        at = run.end if run.kind == "unclear" else run.start
        if found is None or at > found.at:
            found = IrrigationTime(at, _name(record, names))
            latest = run
    if found is None:
        return None
    times = [
        occurred
        for event in events
        if logs_run(event, latest)
        and (occurred := dt_util.parse_datetime(event.occurred_at)) is not None
    ]
    return IrrigationTime(max([found.at, *times]), found.name)


@dataclass(slots=True)
class WaterDay:
    """Rain, or one irrigation, on one day, with the plants it reached."""

    id: str
    kind: str
    day: date
    # The last time it began that day, which gives it its place in a timeline.
    at: datetime
    amount_mm: float | None = None
    estimated: bool = False
    name: str | None = None
    runs: int = 0
    # A run of that day was on for unusually long.
    long_run: bool = False
    seconds: float | None = None
    plant_ids: list[str] = field(default_factory=list)

    def as_view(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "kind": self.kind,
            "date": self.day.isoformat(),
            "at": utc_timestamp(self.at),
            "amount_mm": self.amount_mm,
            "estimated": self.estimated,
            "name": self.name,
            "runs": self.runs,
            "long_run": self.long_run,
            "minutes": None
            if self.seconds is None
            else max(1, round(self.seconds / 60)),
            "plant_ids": self.plant_ids,
        }


def water_days(
    records: Iterable[WaterRecord],
    plant_ids: Collection[str],
    kinds: Collection[str],
    care_events: Callable[[str], Iterable[CareEvent]],
    names: Names,
) -> list[WaterDay]:
    """Return the rain and irrigation of some plants, one entry per day."""
    event_ids: dict[str, set[str]] = {}
    rain: dict[date, dict[str, list[WaterRecord]]] = {}
    runs: dict[str, dict[str, WaterRecord]] = {}
    days: dict[str, WaterDay] = {}
    for record in records:
        if record.kind != "unclear" and record.kind not in kinds:
            continue
        for plant_id, water in record.plants.items():
            if plant_id not in plant_ids or water.hidden:
                continue
            if (
                record.kind == "unclear" or water.answer is not None
            ) and plant_id not in event_ids:
                event_ids[plant_id] = {event.id for event in care_events(plant_id)}
            kind = _kind(record, plant_id, event_ids.get(plant_id, ()))
            if kind is None or kind not in kinds:
                continue
            at = record.end if record.kind == "unclear" else record.start
            day = local_day(at)
            if kind == "rain":
                rain.setdefault(day, {}).setdefault(plant_id, []).append(record)
                continue
            key = f"irrigation-{record.source_id or 'other'}-{day.isoformat()}"
            entry = days.setdefault(key, WaterDay(key, kind, day, at))
            entry.at = max(entry.at, at)
            entry.name = _name(record, names)
            entry.long_run |= record.long_run
            if plant_id not in entry.plant_ids:
                entry.plant_ids.append(plant_id)
            if plant_id == entry.plant_ids[0] and record.kind == "unclear":
                entry.runs += 1
            elif record.kind != "unclear":
                runs.setdefault(key, {})[record.id] = record
    for key, found in runs.items():
        _count_runs(days[key], found.values())
    return [*days.values(), *_rainy_days(rain, event_ids)]


def _rainy_days(
    rain: Mapping[date, Mapping[str, list[WaterRecord]]],
    event_ids: Mapping[str, Collection[str]],
) -> list[WaterDay]:
    """Return the days on which enough rain fell, with the plants that got it."""
    days: list[WaterDay] = []
    for day, reached in rain.items():
        entry: WaterDay | None = None
        for plant_id, found in reached.items():
            amount, listed = _rain_amount(found)
            ids = event_ids.get(plant_id, ())
            if not listed and not any(_rose(item, plant_id, ids) for item in found):
                continue
            at = max(record.start for record in found)
            if entry is None:
                entry = WaterDay(f"rain-{day.isoformat()}", "rain", day, at)
                days.append(entry)
            entry.at = max(entry.at, at)
            entry.plant_ids.append(plant_id)
            entry.estimated |= any(record.estimated for record in found)
            if amount is not None:
                # Plants that were moved got less than the others.
                entry.amount_mm = max(entry.amount_mm or 0, amount)
    return days


def _count_runs(day: WaterDay, records: Iterable[WaterRecord]) -> None:
    """Add the runs of a day; a run is one however many plants it reached."""
    # Plants that came or went meanwhile have records beside the whole run.
    parts = separate(records)
    day.runs += len({id(run) for run in whole_runs(parts).values()})
    for record in parts:
        day.seconds = add_amounts(day.seconds, record.on_seconds)


def has_days(
    records: Iterable[WaterRecord],
    plant_ids: Collection[str],
    kind: str,
    care_events: Callable[[str], Iterable[CareEvent]],
) -> bool:
    """Return whether ``water_days`` would have a day of ``kind``."""
    drizzle: list[WaterRecord] = []
    for record in reversed(tuple(records)):
        if record.kind not in (kind, "unclear"):
            continue
        for plant_id, water in record.plants.items():
            if water.hidden or plant_id not in plant_ids:
                continue
            if record.kind == "unclear":
                ids = {event.id for event in care_events(plant_id)}
                if _kind(record, plant_id, ids) == kind:
                    return True
                continue
            if kind == "irrigation" or _rain_amount([record])[1]:
                return True
            drizzle.append(record)
            break
    # Little rain can be enough together, or have raised the soil moisture.
    return bool(drizzle and water_days(drizzle, plant_ids, (kind,), care_events, {}))


def last_rain(records: Iterable[WaterRecord]) -> dict[str, Any] | None:
    """
    Return the last day with rain, or ``None``.

    Rain from a sensor used before counts too; it is still in the histories.
    """
    seen = [
        record for record in records if record.kind == "rain" and record.amount_mm != 0
    ]
    if not seen:
        return None
    latest = max(record.start for record in seen)
    day = local_day(latest)
    amount: float | None = None
    # Plants that were moved while it rained split a shower into records with
    # different plants; each record is rain of its own.
    for record in separate(
        record for record in seen if record.start > latest - timedelta(days=2)
    ):
        if local_day(record.start) == day:
            amount = add_amounts(amount, record.amount_mm)
    return {"date": day.isoformat(), "amount_mm": amount}


def _rain_amount(records: Iterable[WaterRecord]) -> tuple[float | None, bool]:
    """Return a day's rain, and whether it is worth an entry."""
    amount: float | None = None
    known = True
    for record in records:
        amount = add_amounts(amount, record.amount_mm)
        known = known and record.amount_mm is not None
    # Rain without an amount is listed; the sensor or the user says it rained.
    return amount, not known or (amount is not None and amount >= RAIN_MIN_MM)


def _rose(record: WaterRecord, plant_id: str, event_ids: Collection[str]) -> bool:
    """Return whether the soil got wet from this rain, also as the user sees it."""
    water = record.plants[plant_id]
    return raised_soil(water) and current_answer(water, event_ids) != "watering"


def _day(
    day: date,
    plant_id: str,
    records: list[WaterRecord],
    care_event_ids: Collection[str],
) -> dict[str, Any] | None:
    amount, listed = _rain_amount(records)
    if not listed and not any(
        _rose(record, plant_id, care_event_ids) for record in records
    ):
        return None
    before = after = None
    rise_id: str | None = None
    for record in records:
        water = record.plants[plant_id]
        if current_answer(water, care_event_ids) == "watering":
            continue
        if raised_soil(water):
            rise_id = record.id
        # From before the first shower to after the last one that has a value.
        if water.moisture_after is not None:
            after = water.moisture_after
        if before is None:
            before = water.moisture_before
    return {
        "date": day.isoformat(),
        "amount_mm": amount,
        "estimated": any(record.estimated for record in records),
        "late": any(record.late for record in records),
        "running": any(record.running for record in records),
        "moisture_before": before,
        "moisture_after": after,
        "rise_id": rise_id,
        "record_ids": [record.id for record in records],
    }
