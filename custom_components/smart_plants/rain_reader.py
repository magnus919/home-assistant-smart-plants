"""
Turn the values of a rain sensor into rain.

``RainReader`` is fed every value in order, live or from the recorder, and
answers with the rain since the value before. It knows nothing about plants
or files. Having no value is never the same as having no rain: rain is only
counted between values that belong together.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field, replace
from datetime import date, datetime, timedelta
from typing import Final

from homeassistant.util import dt as dt_util

from .water import LastReading
from .water_rules import (
    COUNTER_MIN_RISES,
    COUNTER_NEW_DAY_SHARE,
    COUNTER_NEW_DAY_WINDOW,
    COUNTER_RESET_MM,
    COUNTER_RESET_SHARE,
    COUNTER_RETURN_WINDOW,
    GAP_MIN,
    INTENSITY_HOLD,
    RAIN_MAX_MM_PER_HOUR,
    RAIN_MAX_STEP_MM,
    RAIN_MIN_STEP_TIME,
    REPORT_SPAN_MAX,
    ROLLING_MIN_FALLS,
)

_HOUR: Final = timedelta(hours=1)
# Sums of decimal readings are rounded, so 0.1 + 0.2 stays 0.3.
AMOUNT_DECIMALS: Final = 3


@dataclass(frozen=True, slots=True)
class RainStep:
    """Water between two times. Without an amount it only says that it came."""

    start: datetime
    end: datetime
    amount_mm: float | None
    running: bool = False
    estimated: bool = False
    late: bool = False
    # The rain may have begun as early as this: when the sensor reported before.
    earliest: datetime | None = field(default=None, compare=False)
    # For irrigation; see ``WaterRecord``.
    long_run: bool = False
    open_end: bool = False
    # For past rain without an amount; see ``WaterRecord``.
    at_least_mm: float | None = None

    @property
    def known_mm(self) -> float | None:
        """Return how much rain surely fell; ``None`` when nobody can say."""
        return self.amount_mm if self.at_least_mm is None else self.at_least_mm


def local_day(moment: datetime) -> date:
    return dt_util.as_local(moment).date()


def split_by_day(step: RainStep) -> list[RainStep]:
    """
    Cut a step at each local midnight.

    Watched rain is shared out by time. An amount that arrived after a gap
    counts for the day it arrived, because nobody knows when it fell.
    """
    parts: list[RainStep] = []
    while (last := local_day(step.end)) != local_day(step.start):
        if step.late:
            midnight = dt_util.as_utc(dt_util.start_of_local_day(last))
            return [replace(step, start=midnight)]
        midnight = dt_util.as_utc(
            dt_util.start_of_local_day(local_day(step.start) + timedelta(days=1))
        )
        amount = step.amount_mm
        before = after = amount
        if amount is not None:
            before = amount * ((midnight - step.start) / (step.end - step.start))
            after = amount - before
        parts.append(
            replace(step, end=midnight, amount_mm=before, running=False, open_end=False)
        )
        step = replace(step, start=midnight, amount_mm=after)
    return [*parts, step]


def is_new_period(last: float, value: float, *, new_day: bool) -> bool:
    """Return whether a counter that fell from ``last`` started over."""
    if value > last * COUNTER_NEW_DAY_SHARE:
        return False
    return new_day or value <= max(COUNTER_RESET_MM, last * COUNTER_RESET_SHARE)


class RainReader:
    """
    Follow one rain sensor.

    ``last`` is the value stored before a restart. What happened between it
    and the first new value is a time without data.
    """

    def __init__(self, reading: str, last: LastReading | None = None) -> None:
        self._reading = reading
        self.last = last
        self._gap = last is not None
        # The last real report. After a gap Home Assistant often shows the value
        # from before once more; that says nothing about now.
        self._reported_at: datetime | None = None
        self._restored = False

    @property
    def has_data(self) -> bool:
        """Whether the sensor gave a value and has not dropped out since."""
        return self.last is not None and not self._gap

    @property
    def raining(self) -> bool:
        """Whether it rains now, for sensors that say so."""
        return (
            self.has_data
            and self._reading in ("intensity", "wet")
            and self.last is not None
            and self.last.value > 0
        )

    def observe(self, now: datetime, value: float) -> RainStep | None:
        """Take a value the sensor reported at ``now``."""
        if self.last is not None and now < self.last.at:
            # The clock was set back; start over from here.
            self.last = None
        last, came_back = self.last, self._gap
        step = self._step(now, value)
        self._gap = False
        self._restored = came_back and last is not None and value == last.value
        if not self._restored:
            self._reported_at = now
        elif self._reported_at is None and last is not None:
            self._reported_at = last.at
        return step

    def tick(self, now: datetime) -> RainStep | None:
        """Note that the sensor still works and its value still holds."""
        if self.last is None or self._gap or now < self.last.at:
            return None
        if self.raining:
            step = self._step(now, self.last.value)
            if step is not None and not step.running:
                # The value is too old to go on; the next report starts anew.
                self.last = LastReading(0.0, now)
            return step
        self.last = replace(self.last, at=now)
        return None

    def drop_out(self, now: datetime) -> RainStep | None:
        """Note that the sensor has no value any more."""
        step = self.tick(now) if self.raining else None
        if self.last is not None and not self._gap:
            self.last = replace(self.last, at=max(now, self.last.at))
            self._gap = True
        return None if step is None else replace(step, running=False)

    def _step(self, now: datetime, value: float) -> RainStep | None:
        if self._reading == "counter":
            return self._count(now, value)
        if self._reading == "report":
            # The first report after a gap may be an old one, restored.
            first = not self.has_data
            self.last = LastReading(value, now)
            if first or value <= 0:
                return None
            return RainStep(now, now, value, earliest=self._report_before(now))
        return self._hold(now, value)

    def _hold(self, now: datetime, value: float) -> RainStep | None:
        """Rain went on at the last value until now, or until it got too old."""
        last = self.last
        going_on = last is not None and last.value > 0 and not self._gap
        intensity = self._reading == "intensity"
        until = now
        if intensity and self._reported_at is not None:
            until = min(now, self._reported_at + INTENSITY_HOLD)
        self.last = LastReading(value, now)
        if last is None or not going_on:
            if value <= 0:
                return None
            return RainStep(
                now, now, 0.0 if intensity else None, running=True, estimated=intensity
            )
        until = max(until, last.at)
        return RainStep(
            last.at,
            until,
            last.value * ((until - last.at) / _HOUR) if intensity else None,
            running=value > 0 and until == now,
            estimated=intensity,
        )

    def _count(self, now: datetime, value: float) -> RainStep | None:
        last = self.last
        if last is None:
            # The counter may have been running for years.
            self.last = LastReading(value, now)
            return None
        # A restart or a hiccup takes a moment; only after a real gap nobody
        # knows when the rain fell.
        late = self._gap and now - last.at >= GAP_MIN
        before, before_at = last.before, last.before_at
        if before_at is None or now - before_at > COUNTER_RETURN_WINDOW:
            before = before_at = None
        amount = value - last.value
        since = last.at
        if amount < 0:
            # From when the old value was reported: a sensor that is asked every
            # half hour still shows yesterday's total for a while.
            new_day = local_day(now) != local_day(self._reported_at or last.at)
            if is_new_period(last.value, value, new_day=new_day):
                amount = value
                if self._restored and new_day and self._reported_at is not None:
                    # All of it can have fallen since the last real report.
                    since = self._reported_at
                    late = now - since >= GAP_MIN
                if not new_day:
                    before, before_at = last.value, now
            else:
                # A correction. Nothing evaporates from a counter, and what
                # it adds from here on is new.
                amount = 0.0
        elif before is not None and value >= before:
            amount = value - before
            before = before_at = None
        self.last = LastReading(value, now, before, before_at)
        amount = round(amount, AMOUNT_DECIMALS)
        elapsed = max(now - last.at, RAIN_MIN_STEP_TIME)
        possible = min(RAIN_MAX_STEP_MM, RAIN_MAX_MM_PER_HOUR * (elapsed / _HOUR))
        if amount <= 0 or amount > possible:
            return None
        if late:
            return RainStep(since, now, amount, late=True, earliest=since)
        return RainStep(now, now, amount, earliest=self._report_before(now))

    def _report_before(self, now: datetime) -> datetime | None:
        """Return the report before the one at ``now``, if it is close to it."""
        before = self._reported_at
        return None if before is None or now - before > REPORT_SPAN_MAX else before


@dataclass(frozen=True, slots=True)
class RainDay:
    """Rain on one local day, as the preview shows it."""

    day: date
    amount_mm: float | None
    estimated: bool = False


def read_history(
    reading: str, samples: Iterable[tuple[datetime, float | None]], now: datetime
) -> list[RainStep]:
    """Return the rain a sensor would have given for its past values."""
    reader = RainReader(reading)
    steps: list[RainStep] = []
    for moment, value in samples:
        step = (
            reader.drop_out(moment) if value is None else reader.observe(moment, value)
        )
        if step is not None:
            steps.extend(split_by_day(step))
    if (step := reader.tick(now)) is not None:
        steps.extend(split_by_day(step))
    if reading == "report":
        # Repeated values are not in the history, so a sum would be too low.
        steps = [
            replace(step, amount_mm=None, at_least_mm=step.amount_mm) for step in steps
        ]
    elif reading == "wet":
        steps = [replace(step, at_least_mm=0.0) for step in steps]
    return [step for step in steps if step.amount_mm != 0]


def rain_days(steps: Iterable[RainStep]) -> list[RainDay]:
    """Add up steps per local day, oldest first."""
    days: dict[date, RainDay] = {}
    for step in steps:
        day = local_day(step.end if step.late else step.start)
        known = days.get(day)
        amount = add_amounts(known.amount_mm if known else None, step.amount_mm)
        days[day] = RainDay(day, amount, step.estimated)
    return [days[day] for day in sorted(days)]


def add_amounts(first: float | None, second: float | None) -> float | None:
    if first is None or second is None:
        return second if first is None else first
    return round(first + second, AMOUNT_DECIMALS)


@dataclass(frozen=True, slots=True)
class CounterSigns:
    """How a sensor's past values moved."""

    # Falls to a value above zero, which a counter doesn't do.
    falls: int
    # The most rises in a row without going back to zero.
    rises: int
    # The most new periods on one local day.
    restarts_per_day: int

    @property
    def rolling(self) -> bool:
        return self.falls >= ROLLING_MIN_FALLS

    @property
    def counter(self) -> bool:
        return (
            not self.falls
            and self.rises >= COUNTER_MIN_RISES
            and self.restarts_per_day <= 1
        )


def counter_signs(
    samples: Iterable[tuple[datetime, float | None]],
) -> CounterSigns:
    """Look for what tells a counter apart from a sum over the last hours."""
    falls = rises = most_rises = 0
    restarts: dict[date, int] = {}
    last: tuple[datetime, float] | None = None
    after_gap = False
    for moment, value in samples:
        if value is None:
            after_gap = True
            continue
        if last is not None and value > last[1]:
            rises += 1
            most_rises = max(most_rises, rises)
        elif last is not None and value < last[1]:
            day = local_day(moment)
            new_day = day != local_day(last[0]) and (
                after_gap
                or moment - dt_util.start_of_local_day(day) <= COUNTER_NEW_DAY_WINDOW
            )
            if is_new_period(last[1], value, new_day=new_day):
                restarts[day] = restarts.get(day, 0) + 1
                rises = 0
            else:
                falls += 1
        last = (moment, value)
        after_gap = False
    return CounterSigns(falls, most_rises, max(restarts.values(), default=0))
