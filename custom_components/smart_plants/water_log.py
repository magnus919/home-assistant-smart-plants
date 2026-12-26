"""The log of rain and irrigation in memory: showers, gaps, last readings."""

from __future__ import annotations

from collections.abc import Collection, Iterable, Mapping
from dataclasses import dataclass, replace
from datetime import datetime, timedelta
from threading import Lock
from typing import TYPE_CHECKING, Any, Final

from .rain_reader import RainStep, add_amounts, local_day
from .water import (
    LastReading,
    PlantWater,
    WaterGap,
    WaterRecord,
    WaterSource,
    WetSoil,
    new_id,
    whole_runs,
)
from .water_rules import (
    GAP_MIN,
    RECORD_MERGE_PAUSE,
    WATER_LOG_MAX_GAPS,
    WATER_LOG_MAX_RECORDS,
    WATER_LOG_RETENTION,
    WATER_RISE_POINTS,
)

if TYPE_CHECKING:
    from .water_store import StoredWaterLog

# No rule looks back this far, so the end of a wait from then is of no use.
_SETTLED: Final = timedelta(days=5)


def _while_it_goes_on(kind: str, water: PlantWater) -> PlantWater:
    """
    Forget the soil during the water: only a later value shows what it did.

    A rise during a run stays. Runs are short, and a sensor that keeps its value
    sends no other one afterwards.
    """
    before, after = water.moisture_before, water.moisture_after
    if (
        kind == "irrigation"
        and before is not None
        and after is not None
        and after - before >= WATER_RISE_POINTS
    ):
        return water
    return replace(water, moisture_after=None, moisture_after_at=None)


def _surely_fell(record: WaterRecord, step: RainStep) -> float | None:
    """Return the ``at_least_mm`` of a record that goes on with a step."""
    if record.at_least_mm is None and step.at_least_mm is None:
        return None
    if record.known_mm is None or step.known_mm is None:
        return None
    return add_amounts(record.known_mm, step.known_mm)


@dataclass(frozen=True, slots=True)
class LogSnapshot:
    """What the log held at one moment. Nothing in it changes any more."""

    records: tuple[WaterRecord, ...]
    gaps: tuple[WaterGap, ...]
    readings: Mapping[str, LastReading]
    wet_soils: Mapping[str, WetSoil]


class LogWriter:
    """
    Turn a snapshot into what is saved. Runs in a thread.

    Records never change, they are replaced. So only new ones have to be
    written out again; the others are kept from the save before.
    """

    def __init__(self) -> None:
        self._lock = Lock()
        self._written: dict[str, tuple[WaterRecord, dict[str, Any]]] = {}
        self._numbers: dict[str, str] = {}

    def payload(self, snapshot: LogSnapshot) -> dict[str, Any]:
        with self._lock:
            return self._payload(snapshot)

    def _payload(self, snapshot: LogSnapshot) -> dict[str, Any]:
        plant_ids = {key for record in snapshot.records for key in record.plants}
        if not self._numbers.keys() <= plant_ids:
            # Nothing that is saved from now on names a plant that is gone.
            self._numbers = {}
            self._written = {}
        written: dict[str, tuple[WaterRecord, dict[str, Any]]] = {}
        for record in snapshot.records:
            known = self._written.get(record.id)
            if known is None or known[0] is not record:
                known = (record, record.as_storage(self._numbers))
            written[record.id] = known
        self._written = written
        return {
            # The records have only the place of a plant in this list.
            "plant_ids": list(self._numbers),
            "records": [stored for _record, stored in written.values()],
            "gaps": [gap.as_storage() for gap in snapshot.gaps],
            "readings": {
                source_id: reading.as_storage()
                for source_id, reading in snapshot.readings.items()
            },
            "wet_soils": {
                plant_id: soil.as_storage()
                for plant_id, soil in snapshot.wet_soils.items()
            },
        }


class WaterLog:
    """Keep what arrived, oldest first, and answer for one plant."""

    def __init__(self, stored: StoredWaterLog) -> None:
        self._records: dict[str, WaterRecord] = {}
        # plant id -> the ids of its records, so nothing searches a whole year.
        self._of_plant: dict[str, dict[str, None]] = {}
        self.writer = LogWriter()
        # The plants the last save can name, also when their records are gone.
        self._saved_plants: set[str] = set()
        for record in sorted(stored.records, key=lambda item: item.start):
            self.put(record)
        self._gaps = sorted(stored.gaps, key=lambda gap: gap.start)
        self.readings: dict[str, LastReading] = dict(stored.readings)
        self.wet_soils: dict[str, WetSoil] = dict(stored.wet_soils)
        # The newest records of each source, which more rain may continue. After
        # someone removed a shower from one plant's history they are several, each
        # with other plants.
        self._latest: dict[str, tuple[str, ...]] = {}
        for record in self._records.values():
            if record.source_id is not None:
                self._latest[record.source_id] = (
                    *self._beside(record),
                    record.id,
                )
        # After the plants of a run changed, a part of it that is over can begin
        # later than what goes on.
        ends: dict[str, datetime] = {}
        for record in self._records.values():
            if record.kind == "irrigation" and record.source_id is not None:
                end = ends.get(record.source_id)
                if end is None or record.end > end:
                    ends[record.source_id] = record.end
                    self._latest[record.source_id] = ()
                if end is None or record.end >= end:
                    self._latest[record.source_id] += (record.id,)

    @property
    def records(self) -> tuple[WaterRecord, ...]:
        return tuple(self._records.values())

    @property
    def gaps(self) -> tuple[WaterGap, ...]:
        return tuple(self._gaps)

    def for_plant(self, plant_id: str) -> list[WaterRecord]:
        """Return what reached one plant and wasn't removed from its history."""
        return [
            record
            for record in self._newest_first(plant_id)
            if not record.plants[plant_id].hidden
        ][::-1]

    def recent(
        self, plant_id: str, since: datetime, *, hidden: bool = False
    ) -> list[WaterRecord]:
        """
        Return a plant's records that ended after ``since``, oldest first.

        One removed from its history explains nothing for it any more, so those
        are only there with ``hidden``.
        """
        return [
            record
            for record in self._since(self._newest_first(plant_id), since)
            if hidden or not record.plants[plant_id].hidden
        ][::-1]

    def of_source(
        self, source_id: str, since: datetime | None = None
    ) -> list[WaterRecord]:
        """Return a source's records, oldest first."""
        newest: Iterable[WaterRecord] = reversed(self._records.values())
        if since is not None:
            newest = self._since(newest, since)
        return [record for record in newest if record.source_id == source_id][::-1]

    def newest(self, source_id: str) -> WaterRecord | None:
        """Return the record a source wrote last."""
        for record_id in reversed(self._latest.get(source_id, ())):
            if record_id in self._records:
                return self._records[record_id]
        for record in reversed(self._records.values()):
            if record.source_id == source_id:
                return record
        return None

    def last_runs(self, plant_id: str) -> list[WaterRecord]:
        """Return a plant's records that decide when irrigation last watered it."""
        found: list[WaterRecord] = []
        since: datetime | None = None
        for record in self._newest_first(plant_id):
            if since is not None and record.end < since:
                break
            if record.kind == "rain" or record.plants[plant_id].hidden:
                continue
            found.append(record)
            if since is None and record.kind == "irrigation" and not record.long_run:
                # Its parts from before midnight, and what came in out of order.
                since = record.start - timedelta(days=2)
        return found[::-1]

    def _newest_first(self, plant_id: str) -> Iterable[WaterRecord]:
        ids = self._of_plant.get(plant_id, {})
        return (self._records[record_id] for record_id in reversed(ids))

    @staticmethod
    def _since(
        newest_first: Iterable[WaterRecord], since: datetime
    ) -> Iterable[WaterRecord]:
        for record in newest_first:
            # Records are kept in the order they came in, which is only roughly
            # the order of their times.
            if record.end < since - timedelta(days=1):
                return
            if record.end >= since:
                yield record

    def _beside(self, record: WaterRecord) -> tuple[str, ...]:
        """Return the newest records of a source that go on beside ``record``."""
        return tuple(
            item
            for item in self._latest.get(record.source_id or "", ())
            if self._records[item].end == record.end
            and self._records[item].plants.keys().isdisjoint(record.plants)
        )

    def get(self, record_id: str) -> WaterRecord | None:
        return self._records.get(record_id)

    def put(self, record: WaterRecord) -> None:
        """Add a record, or replace the one with its id."""
        old = self._records.get(record.id)
        self._records[record.id] = record
        if old is not None and old.plants.keys() == record.plants.keys():
            return
        for plant_id in () if old is None else old.plants.keys() - record.plants.keys():
            self._unlist(plant_id, record.id)
        for plant_id in record.plants:
            self._of_plant.setdefault(plant_id, {})[record.id] = None

    def _unlist(self, plant_id: str, record_id: str) -> None:
        ids = self._of_plant[plant_id]
        del ids[record_id]
        if not ids:
            del self._of_plant[plant_id]

    def update_plant(self, record_id: str, plant_id: str, **changes: Any) -> None:
        """Change what a record meant for one plant."""
        record = self._records[record_id]
        water = replace(record.plants[plant_id], **changes)
        self.put(replace(record, plants={**record.plants, plant_id: water}))

    def remove(self, record_id: str) -> None:
        record = self._records.pop(record_id, None)
        for plant_id in () if record is None else record.plants:
            self._unlist(plant_id, record_id)

    def add_step(
        self, source: WaterSource, step: RainStep, plants: Mapping[str, PlantWater]
    ) -> tuple[WaterRecord, ...]:
        """
        Add a step within one day to the shower or run it belongs to, or start one.

        Returns its records, none when it reached no plant. They are more than
        one after a shower was removed from the history of some of the plants.

        ``plants`` are the plants it reached, with what is known from before it;
        a new record keeps that.
        """
        on_seconds: float | None = None
        if source.kind == "irrigation":
            on_seconds = (step.end - step.start).total_seconds()
        latest = [
            self._records[item]
            for item in self._latest.get(source.id, ())
            if item in self._records
        ]
        if latest and self._continues(latest, step, plants.keys()):
            goes_on = self._shared(self._apart(latest, step), plants.keys())
        else:
            goes_on = []
            for record in latest:
                if record.running:
                    self.put(replace(record, running=False))
        for index, record in enumerate(goes_on):
            goes_on[index] = replace(
                record,
                end=max(record.end, step.end),
                running=step.running,
                amount_mm=add_amounts(record.amount_mm, step.amount_mm),
                at_least_mm=_surely_fell(record, step),
                estimated=record.estimated or step.estimated,
                on_seconds=add_amounts(record.on_seconds, on_seconds),
                long_run=record.long_run or step.long_run,
                open_end=step.open_end,
                plants={
                    plant_id: _while_it_goes_on(source.kind, water)
                    for plant_id, water in record.plants.items()
                },
            )
        known = {plant_id for record in goes_on for plant_id in record.plants}
        removed = {
            plant_id
            for record in latest
            if self._same_run(record, step)
            for plant_id, water in record.plants.items()
            if water.hidden
        }
        new = {
            # A run removed from a history stays out of it, also after midnight.
            plant_id: replace(water, hidden=plant_id in removed)
            for plant_id, water in plants.items()
            if plant_id not in known
        }
        if new:
            goes_on.append(
                WaterRecord(
                    id=new_id(),
                    kind=source.kind,
                    start=step.start,
                    end=step.end,
                    source_id=source.id,
                    source_name=source.name,
                    running=step.running,
                    amount_mm=add_amounts(None, step.amount_mm),
                    at_least_mm=step.at_least_mm,
                    estimated=step.estimated,
                    late=step.late,
                    on_seconds=on_seconds,
                    long_run=step.long_run,
                    open_end=step.open_end,
                    plants=new,
                )
            )
        if not goes_on:
            return ()
        for record in goes_on:
            self.put(record)
        self._latest[source.id] = tuple(record.id for record in goes_on)
        for record in goes_on:
            self._mark_long(record)
        return tuple(goes_on)

    def _apart(self, latest: list[WaterRecord], step: RainStep) -> list[WaterRecord]:
        """
        Return the records a step continues.

        More water after someone removed a shower from a plant's history is new
        water for that plant. The removed part keeps its id, so it can come back,
        and the other plants go on with the whole shower under a new one.
        """
        goes_on: list[WaterRecord] = []
        for record in latest:
            hidden = {
                plant_id: water
                for plant_id, water in record.plants.items()
                if water.hidden
            }
            if not hidden or self._same_run(record, step):
                goes_on.append(record)
                continue
            shown = {
                plant_id: water
                for plant_id, water in record.plants.items()
                if plant_id not in hidden
            }
            self.put(replace(record, running=False, plants=hidden))
            if shown:
                goes_on.append(replace(record, id=new_id(), plants=shown))
        return goes_on

    def _shared(
        self, records: list[WaterRecord], plant_ids: Collection[str]
    ) -> list[WaterRecord]:
        """
        Return the records that go on for the plants a source reaches now.

        A run goes on when its plants change. What a plant got that is no longer
        reached stands apart, and a new plant gets a record from now on.
        """
        goes_on: list[WaterRecord] = []
        for record in records:
            left = {
                plant_id: water
                for plant_id, water in record.plants.items()
                if plant_id not in plant_ids
            }
            if not left:
                goes_on.append(record)
                continue
            stays = {
                plant_id: water
                for plant_id, water in record.plants.items()
                if plant_id not in left
            }
            until = replace(record, running=False, plants=left)
            if stays:
                until = replace(until, id=new_id())
                goes_on.append(replace(record, plants=stays))
                self.put(goes_on[-1])
            self.put(until)
        return goes_on

    @staticmethod
    def _same_run(record: WaterRecord, step: RainStep) -> bool:
        """Return whether the valve was open all the time since the record."""
        return record.kind == "irrigation" and step.start <= record.end

    def _mark_long(self, record: WaterRecord) -> None:
        """Once a run is too long, so are its parts from before midnight."""
        if not record.long_run or record.source_id is None:
            return
        # What is older was marked when the run became too long.
        same = self.of_source(record.source_id, record.end - timedelta(days=2))
        for part in whole_runs(same)[record.id]:
            if not part.long_run:
                self.put(replace(part, long_run=True))

    def goes_on(self, source_id: str, moment: datetime) -> bool:
        """Return whether water from a source ran right up to ``moment``."""
        latest = self.newest(source_id)
        return latest is not None and moment <= latest.end

    @staticmethod
    def _continues(
        records: list[WaterRecord], step: RainStep, plant_ids: Collection[str]
    ) -> bool:
        latest = records[-1]
        if local_day(latest.start) != local_day(step.start):
            return False
        known = {plant_id for record in records for plant_id in record.plants}
        if latest.kind == "rain" and known != set(plant_ids):
            return False
        if step.late == latest.late:
            return step.start - latest.end < RECORD_MERGE_PAUSE
        # When a late amount fell is only known roughly, when a watched shower
        # fell is known. After a short gap the late amount belongs to the
        # shower around it, whose times still hold; otherwise they stay apart.
        return step.late and step.end - latest.end < RECORD_MERGE_PAUSE

    def add_gap(self, source_id: str, start: datetime, end: datetime) -> bool:
        """Note that a source had no data; return whether it was worth noting."""
        if end - start < GAP_MIN:
            return False
        self._gaps.append(WaterGap(source_id, start, end))
        return True

    def end_running(
        self,
        source_ids: Collection[str] | None = None,
        *,
        keep: Collection[str] = (),
    ) -> None:
        """Close the running records, of the given sources or of all but some."""
        for record in list(self._records.values()):
            if (
                record.running
                and (source_ids is None or record.source_id in source_ids)
                and record.source_id not in keep
            ):
                self.put(replace(record, running=False))

    def forget_plants(self, plant_ids: Collection[str]) -> bool:
        """Remove deleted plants; a record that reached only them goes too."""
        changed = False
        for plant_id in plant_ids:
            changed |= self.wet_soils.pop(plant_id, None) is not None
            # The last save can name a plant whose records are all gone since.
            changed |= plant_id in self._saved_plants
            self._saved_plants.discard(plant_id)
            for record_id in [*self._of_plant.get(plant_id, ())]:
                changed = True
                record = self._records[record_id]
                plants = {
                    key: water
                    for key, water in record.plants.items()
                    if key != plant_id
                }
                if plants:
                    self.put(replace(record, plants=plants))
                else:
                    self.remove(record_id)
        return changed

    def plant_ids(self) -> set[str]:
        return self._of_plant.keys() | self.wet_soils.keys()

    def forget_source(self, source_id: str) -> None:
        """Forget how a source was read. What it measured stays in the log."""
        self.end_running({source_id})
        self.readings.pop(source_id, None)
        self._latest.pop(source_id, None)
        self._gaps = [gap for gap in self._gaps if gap.source_id != source_id]

    def prune(self, now: datetime) -> bool:
        """Drop what is older than the log keeps."""
        oldest = now - WATER_LOG_RETENTION
        records = [record for record in self._records.values() if record.end >= oldest]
        kept = {record.id for record in records[-WATER_LOG_MAX_RECORDS:]}
        old = [record_id for record_id in self._records if record_id not in kept]
        for record_id in old:
            self.remove(record_id)
        gaps = [gap for gap in self._gaps if gap.end >= oldest][-WATER_LOG_MAX_GAPS:]
        changed = bool(old) or len(gaps) != len(self._gaps)
        self._gaps = gaps
        return self._settle(now) or changed

    def _settle(self, now: datetime) -> bool:
        """Forget until when alerts waited long ago."""
        changed = False
        for record in list(self._records.values()):
            if record.end >= now - _SETTLED or all(
                water.quiet_until is None for water in record.plants.values()
            ):
                continue
            changed = True
            plants = {
                plant_id: replace(water, quiet_until=None)
                for plant_id, water in record.plants.items()
            }
            self.put(replace(record, plants=plants))
        return changed

    def snapshot(self) -> LogSnapshot:
        """Return what is to be saved; ``writer`` makes it a payload."""
        self._saved_plants.update(self._of_plant)
        return LogSnapshot(
            self.records, self.gaps, dict(self.readings), dict(self.wet_soils)
        )

    def add_past_rain(
        self,
        source: WaterSource,
        steps: Iterable[RainStep],
        plants: Mapping[str, datetime],
    ) -> None:
        """Add rain from before the source was set up, for plants that existed."""
        # Another or the same sensor may have been set up before. Its rain is
        # still in the log, so only what fell after it is new.
        known_until = max(
            (record.end for record in self._records.values() if record.kind == "rain"),
            default=None,
        )
        for step in steps:
            if known_until is not None and step.start <= known_until:
                continue
            self.add_step(
                source,
                step,
                {
                    plant_id: PlantWater()
                    for plant_id, since in plants.items()
                    if since <= step.start
                },
            )
        # Runs of an irrigation may be newer, and ``recent`` stops at an old record.
        records = sorted(self._records.values(), key=lambda item: item.start)
        self._records = {}
        self._of_plant = {}
        for record in records:
            self.put(record)
