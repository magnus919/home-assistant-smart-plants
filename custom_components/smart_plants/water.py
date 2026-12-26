"""
Rain and irrigation as facts of their own, apart from the care history.

A ``WaterSource`` is an entity that tells when water arrived. A
``WaterRecord`` is one shower, one irrigation run, or a rise of the soil
moisture nobody has explained yet. Rain and irrigation never cross local
midnight, and all plants of a record got all of its water: when the plants
change while it rains, a new record starts. Amounts are always in millimetres.
"""

from __future__ import annotations

import math
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass, field, replace
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any, Final, Self
from uuid import uuid4

from .care import parse_utc_timestamp, utc_timestamp
from .models import SensorSource, rain_reach
from .water_rules import TOO_WET_REST

if TYPE_CHECKING:
    from .models import PlantRecord

SOURCE_KINDS: Final = frozenset({"rain", "irrigation"})
# "unclear": the soil got wet and no source explains it. It has no source.
RECORD_KINDS: Final = SOURCE_KINDS | {"unclear"}
# What the entity's state means:
# counter: rain since midnight, this month or ever, rising until it restarts
# report: rain since the sensor's last report
# intensity: rain per hour, right now
# wet: whether it rains (binary sensor)
# running: whether water flows (valve, switch or binary sensor)
RAIN_READINGS: Final = frozenset({"counter", "report", "intensity", "wet"})
SOURCE_READINGS: Final[Mapping[str, frozenset[str]]] = {
    "rain": RAIN_READINGS,
    "irrigation": frozenset({"running"}),
}
# Which plants a source reaches: all but the listed ones, or only those. Rain
# also needs a placement it can reach.
PLANT_MODES: Final = frozenset({"except", "only"})
# What someone said a record's rise of the soil moisture was for one plant.
WATER_ANSWERS: Final = frozenset({"watering", "rain", "irrigation", "other"})
# Why an unclear record is unclear. "waiting" is a rise of the last minutes that
# isn't judged yet, because the rain may not have been reported so far.
REASON_WAITING: Final = "waiting"
REASON_AFTER_RAIN: Final = "after_rain"
REASON_LIGHT_RAIN: Final = "light_rain"
REASON_NO_DATA: Final = "no_data"
REASON_AFTER_RUN: Final = "after_irrigation"
REASON_LONG_RUN: Final = "long_run"
REASON_NO_RUN_DATA: Final = "no_irrigation_data"

_MAX_NAME: Final = 120
_MAX_REASON: Final = 60
_ID_LENGTH: Final = 32


def new_id() -> str:
    return uuid4().hex


def _text(value: object, name: str, maximum: int) -> str:
    if not isinstance(value, str) or not value or len(value) > maximum:
        raise ValueError(f"{name} is invalid")
    return value


def _optional_text(value: object, name: str, maximum: int) -> str | None:
    return None if value is None else _text(value, name, maximum)


def _choice(value: object, name: str, choices: Iterable[str]) -> str:
    if not isinstance(value, str) or value not in choices:
        raise ValueError(f"{name} is not a known value")
    return value


def _optional_number(value: object, name: str) -> float | None:
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, int | float):
        raise ValueError(f"{name} is not a number")
    if not math.isfinite(value) or value < 0:
        raise ValueError(f"{name} is out of range")
    return float(value)


def _boolean(value: object, name: str) -> bool:
    if not isinstance(value, bool):
        raise ValueError(f"{name} is not true or false")
    return value


def _time(value: object, name: str) -> datetime:
    if not isinstance(value, str):
        raise ValueError(f"{name} is not a time")
    return parse_utc_timestamp(value, name)


def _optional_time(value: object, name: str) -> datetime | None:
    return None if value is None else _time(value, name)


def _mapping(value: object, name: str) -> Mapping[str, Any]:
    if not isinstance(value, Mapping):
        raise ValueError(f"{name} is not an object")
    return value


def _listed(number: object, plant_ids: Sequence[object]) -> str:
    """Return the plant a stored record has only the number of."""
    if not isinstance(number, str) or not number.isdecimal():
        raise ValueError("plant number is invalid")
    if int(number) >= len(plant_ids):
        raise ValueError("plant number is unknown")
    return _text(plant_ids[int(number)], "plant id", 64)


def _time_or_none(value: datetime | None) -> str | None:
    return None if value is None else utc_timestamp(value)


def _number_text(value: float | None) -> str:
    return "" if value is None else repr(round(value, 6)).removesuffix(".0")


def _numbers(value: object, name: str, count: int) -> list[float | None]:
    if not isinstance(value, str) or value.count(",") != count - 1:
        raise ValueError(f"{name} is invalid")
    numbers = [float(item) if item else None for item in value.split(",")]
    if not all(item is None or math.isfinite(item) for item in numbers):
        raise ValueError(f"{name} is out of range")
    return numbers


def _seconds_after(value: datetime | None, start: datetime) -> float | None:
    return None if value is None else (value - start).total_seconds()


def _after_seconds(value: float | None, start: datetime) -> datetime | None:
    try:
        return None if value is None else start + timedelta(seconds=value)
    except OverflowError as err:
        raise ValueError("a time is out of range") from err


@dataclass(frozen=True, slots=True)
class WaterSource:
    """Where water comes from, and which plants it reaches."""

    id: str
    kind: str
    reading: str
    entity: SensorSource
    created_at: datetime
    # Irrigation has a name; rain needs none.
    name: str | None = None
    plant_mode: str = "except"
    plant_ids: tuple[str, ...] = ()

    @classmethod
    def from_storage(cls, data: object) -> Self:
        values = _mapping(data, "water source")
        kind = _choice(values.get("kind"), "kind", SOURCE_KINDS)
        plant_ids = values.get("plant_ids")
        if not isinstance(plant_ids, list):
            raise ValueError("plant_ids is not a list")
        return cls(
            id=_text(values.get("id"), "id", _ID_LENGTH),
            kind=kind,
            reading=_choice(values.get("reading"), "reading", SOURCE_READINGS[kind]),
            entity=SensorSource.from_storage(values.get("entity")),
            created_at=_time(values.get("created_at"), "created_at"),
            name=_optional_text(values.get("name"), "name", _MAX_NAME),
            plant_mode=_choice(values.get("plant_mode"), "plant_mode", PLANT_MODES),
            plant_ids=tuple(
                dict.fromkeys(_text(item, "plant id", 64) for item in plant_ids)
            ),
        )

    def as_storage(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "kind": self.kind,
            "reading": self.reading,
            "entity": self.entity.as_storage(),
            "created_at": utc_timestamp(self.created_at),
            "name": self.name,
            "plant_mode": self.plant_mode,
            "plant_ids": list(self.plant_ids),
        }

    def reaches(self, plant: PlantRecord) -> bool:
        """Return whether water from this source arrives at ``plant`` now."""
        if plant.lifecycle_state != "active":
            return False
        if (plant.id in self.plant_ids) != (self.plant_mode == "only"):
            return False
        return self.kind != "rain" or rain_reach(plant.placement) == "open"


@dataclass(frozen=True, slots=True)
class PlantWater:
    """What one record meant for one plant."""

    moisture_before: float | None = None
    moisture_after: float | None = None
    moisture_after_at: datetime | None = None
    # When this water was found to have raised the soil moisture. Stays while it
    # goes on raining, when ``moisture_after`` is forgotten.
    rose_at: datetime | None = None
    # "Too wet" waits until then, because this water raised the soil moisture.
    quiet_until: datetime | None = None
    # A correction by the user, and the care entry it created, if any.
    answer: str | None = None
    care_event_id: str | None = None
    # The care entry was there before the answer, so taking it back keeps it.
    entry_was_logged: bool = False
    # Removed from this plant's history; other plants still show the record.
    hidden: bool = False
    # "Needs water" was on when this run began. Water on its way is no reason to
    # take back an alert.
    was_dry: bool = False

    @classmethod
    def from_storage(cls, data: object, start: datetime) -> Self:
        """Read what ``as_storage`` returned for a record that began at ``start``."""
        values = _mapping({"soil": data} if isinstance(data, str) else data, "water")
        before, after, after_at, rose_at = _numbers(
            values.get("soil", ",,,"), "soil", 4
        )
        quiet = values.get("quiet")
        if quiet is not None and (
            isinstance(quiet, bool) or not isinstance(quiet, int | float)
        ):
            raise ValueError("quiet is not a number")
        answer = values.get("answer")
        return cls(
            moisture_before=_optional_number(before, "moisture before"),
            moisture_after=_optional_number(after, "moisture after"),
            moisture_after_at=_after_seconds(after_at, start),
            rose_at=_after_seconds(rose_at, start),
            quiet_until=_after_seconds(quiet, start),
            answer=None if answer is None else _choice(answer, "answer", WATER_ANSWERS),
            care_event_id=_optional_text(
                values.get("care_event_id"), "care_event_id", 64
            ),
            entry_was_logged=_boolean(
                values.get("entry_was_logged", False), "entry_was_logged"
            ),
            hidden=_boolean(values.get("hidden", False), "hidden"),
            was_dry=_boolean(values.get("was_dry", False), "was_dry"),
        )

    def as_storage(self, start: datetime) -> dict[str, Any] | str:
        """
        Return only what is set, as short as possible.

        A year holds thousands of records with many plants each, and all of them
        are written with every save. ``soil`` is the soil moisture before and
        after, and when it was measured and rose, in seconds after ``start``.
        """
        soil = ",".join(
            _number_text(value)
            for value in (
                self.moisture_before,
                self.moisture_after,
                _seconds_after(self.moisture_after_at, start),
                _seconds_after(self.rose_at, start),
            )
        )
        stored = {
            "soil": None if soil == ",,," else soil,
            "quiet": _seconds_after(self.quiet_until, start),
            "answer": self.answer,
            "care_event_id": self.care_event_id,
            "entry_was_logged": self.entry_was_logged or None,
            "hidden": self.hidden or None,
            "was_dry": self.was_dry or None,
        }
        stored = {key: value for key, value in stored.items() if value is not None}
        return soil if stored.keys() == {"soil"} else stored


@dataclass(frozen=True, slots=True)
class WaterRecord:
    """One shower, one run, or one unexplained rise of the soil moisture."""

    id: str
    kind: str
    start: datetime
    # The last time water was seen. While ``running`` it keeps moving.
    end: datetime
    source_id: str | None = None
    # The source's name back then, so the entry stays readable without it.
    source_name: str | None = None
    running: bool = False
    amount_mm: float | None = None
    # Rain from before the sensor was set up can have an unknown amount. It was
    # at least this much, and only that may correct what the user already sees.
    at_least_mm: float | None = None
    # The amount was worked out from the intensity.
    estimated: bool = False
    # The amount arrived after a time without data: it fell at some point
    # between ``start`` and ``end``.
    late: bool = False
    # For irrigation: how long water flowed, without the pauses.
    on_seconds: float | None = None
    # It was on for so long without a break that water hardly flowed all the
    # time: a stuck valve, or a switch that means something else.
    long_run: bool = False
    # The source had no data when the run ended, so ``end`` is only the last
    # time it was known to be on.
    open_end: bool = False
    # Why an unclear record is unclear; one of the ``REASON_*`` above.
    reason: str | None = None
    plants: Mapping[str, PlantWater] = field(default_factory=dict)

    @property
    def known_mm(self) -> float | None:
        """Return how much rain surely fell; ``None`` when nobody can say."""
        return self.amount_mm if self.at_least_mm is None else self.at_least_mm

    @classmethod
    def from_storage(cls, data: object, plant_ids: Sequence[object] = ()) -> Self:
        """Read a stored record; ``plant_ids`` are the plants it has numbers for."""
        values = _mapping(data, "water record")
        start = _time(values.get("start"), "start")
        end = _time(values.get("end"), "end")
        if end < start:
            raise ValueError("a water record ends before it starts")
        return cls(
            id=_text(values.get("id"), "id", _ID_LENGTH),
            kind=_choice(values.get("kind"), "kind", RECORD_KINDS),
            start=start,
            end=end,
            source_id=_optional_text(values.get("source_id"), "source_id", _ID_LENGTH),
            source_name=_optional_text(
                values.get("source_name"), "source_name", _MAX_NAME
            ),
            running=_boolean(values.get("running", False), "running"),
            amount_mm=_optional_number(values.get("amount_mm"), "amount_mm"),
            at_least_mm=_optional_number(values.get("at_least_mm"), "at_least_mm"),
            estimated=_boolean(values.get("estimated", False), "estimated"),
            late=_boolean(values.get("late", False), "late"),
            on_seconds=_optional_number(values.get("on_seconds"), "on_seconds"),
            long_run=_boolean(values.get("long_run", False), "long_run"),
            open_end=_boolean(values.get("open_end", False), "open_end"),
            reason=_optional_text(values.get("reason"), "reason", _MAX_REASON),
            plants={
                _listed(number, plant_ids): PlantWater.from_storage(water, start)
                for number, water in _mapping(values.get("plants"), "plants").items()
            },
        )

    def as_storage(self, numbers: dict[str, str]) -> dict[str, Any]:
        """Return the record; plants get their number, a new one the next."""
        stored = {
            "id": self.id,
            "kind": self.kind,
            "start": utc_timestamp(self.start),
            "end": utc_timestamp(self.end),
            "source_id": self.source_id,
            "source_name": self.source_name,
            "running": self.running or None,
            "amount_mm": self.amount_mm,
            "at_least_mm": self.at_least_mm,
            "estimated": self.estimated or None,
            "late": self.late or None,
            "on_seconds": self.on_seconds,
            "long_run": self.long_run or None,
            "open_end": self.open_end or None,
            "reason": self.reason,
            "plants": {
                numbers.setdefault(plant_id, str(len(numbers))): water.as_storage(
                    self.start
                )
                for plant_id, water in self.plants.items()
            },
        }
        return {key: value for key, value in stored.items() if value is not None}


@dataclass(frozen=True, slots=True)
class WaterGap:
    """A time a source had no data; whether water arrived then is unknown."""

    source_id: str
    start: datetime
    end: datetime
    # Of its source, which the file knows; filled in where it matters.
    kind: str = "rain"

    @classmethod
    def from_storage(cls, data: object) -> Self:
        values = _mapping(data, "water gap")
        start = _time(values.get("start"), "start")
        end = _time(values.get("end"), "end")
        if end < start:
            raise ValueError("a water gap ends before it starts")
        return cls(_text(values.get("source_id"), "source_id", _ID_LENGTH), start, end)

    def as_storage(self) -> dict[str, Any]:
        return {
            "source_id": self.source_id,
            "start": utc_timestamp(self.start),
            "end": utc_timestamp(self.end),
        }


@dataclass(frozen=True, slots=True)
class LastReading:
    """The last value of a source, so a restart doesn't lose or invent water."""

    value: float
    # When the source was last known to have this value.
    at: datetime
    # The value before a counter fell to about zero, while it may still return.
    before: float | None = None
    before_at: datetime | None = None
    # For irrigation that is on: since when, without a break.
    since: datetime | None = None

    @classmethod
    def from_storage(cls, data: object) -> Self:
        values = _mapping(data, "last reading")
        value = _optional_number(values.get("value"), "value")
        if value is None:
            raise ValueError("a last reading needs a value")
        return cls(
            value,
            _time(values.get("at"), "at"),
            _optional_number(values.get("before"), "before"),
            _optional_time(values.get("before_at"), "before_at"),
            _optional_time(values.get("since"), "since"),
        )

    def as_storage(self) -> dict[str, Any]:
        return {
            "value": self.value,
            "at": utc_timestamp(self.at),
            "before": self.before,
            "before_at": _time_or_none(self.before_at),
            "since": _time_or_none(self.since),
        }


@dataclass(frozen=True, slots=True)
class WetSoil:
    """Since when a plant's soil is too wet, so a restart starts no new wait."""

    start: datetime
    # The last time it was known to be too wet.
    end: datetime
    # "Too wet" was on.
    alert: bool = False

    @classmethod
    def from_storage(cls, data: object) -> Self:
        values = _mapping(data, "wet soil")
        return cls(
            _time(values.get("start"), "start"),
            _time(values.get("end"), "end"),
            _boolean(values.get("alert", False), "alert"),
        )

    def is_over(self, now: datetime) -> bool:
        """Return whether the soil had time enough to dry since."""
        return now - self.end >= TOO_WET_REST

    def as_storage(self) -> dict[str, Any]:
        return {
            "start": utc_timestamp(self.start),
            "end": utc_timestamp(self.end),
            "alert": self.alert,
        }


def separate(records: Iterable[WaterRecord]) -> list[WaterRecord]:
    """
    Leave out records whose water is in another one as well.

    After someone removes a shower from one plant's history, more rain is a new
    record for that plant, while the other plants go on with theirs.
    """
    kept: list[WaterRecord] = []
    ends: dict[str | None, datetime] = {}
    for record in sorted(records, key=lambda item: (item.start, -item.end.timestamp())):
        end = ends.get(record.source_id)
        if end is None or record.end > end:
            kept.append(record)
            ends[record.source_id] = record.end
    return kept


def whole_runs(
    records: Iterable[WaterRecord], pause: timedelta = timedelta(0)
) -> dict[str, list[WaterRecord]]:
    """
    Return the parts of each irrigation run, oldest first, by the id of each part.

    A run is cut at midnight, and new plants get a record beside it, so no
    record begins later than another one of the same run ends. Runs up to
    ``pause`` apart count as one as well.
    """
    runs: dict[str, list[WaterRecord]] = {}
    latest: dict[str | None, list[WaterRecord]] = {}
    for record in sorted(records, key=lambda item: item.start):
        if record.kind != "irrigation":
            continue
        parts = latest.get(record.source_id)
        if parts is None or record.start - max(part.end for part in parts) > pause:
            parts = latest[record.source_id] = []
        parts.append(record)
        runs[record.id] = parts
    return runs


def joined(parts: Sequence[WaterRecord]) -> WaterRecord:
    """Return the parts of a run as one record, with the plants of the last."""
    return replace(
        parts[-1],
        start=parts[0].start,
        end=max(part.end for part in parts),
        on_seconds=sum(part.on_seconds or 0 for part in separate(parts)),
    )
