"""How values of a rain sensor become rain."""

from __future__ import annotations

from collections.abc import Iterator
from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
from custom_components.smart_plants.rain_reader import (
    RainReader,
    RainStep,
    counter_signs,
    local_day,
    rain_days,
    read_history,
    split_by_day,
)
from custom_components.smart_plants.water import LastReading
from homeassistant.util import dt as dt_util

BERLIN = ZoneInfo("Europe/Berlin")
NOON = datetime(2026, 6, 10, 10, 0, tzinfo=UTC)  # 12:00 in Berlin
MINUTE = timedelta(minutes=1)
HOUR = timedelta(hours=1)
Samples = list[tuple[datetime, float | None]]


@pytest.fixture(autouse=True)
def _berlin() -> Iterator[None]:
    before = dt_util.get_default_time_zone()
    dt_util.set_default_time_zone(BERLIN)
    yield
    dt_util.set_default_time_zone(before)


def _local(*args: int) -> datetime:
    return datetime(*args, tzinfo=BERLIN).astimezone(UTC)  # type: ignore[misc,arg-type]


def _amounts(
    values: list[float | None], every: timedelta = 5 * MINUTE, start: datetime = NOON
) -> list[float | None]:
    """Return the amount each counter value added."""
    reader = RainReader("counter")
    result: list[float | None] = []
    for index, value in enumerate(values):
        now = start + index * every
        step = reader.drop_out(now) if value is None else reader.observe(now, value)
        result.append(None if step is None else step.amount_mm)
    return result


def _has_data(reader: RainReader) -> bool:
    # Asked through a function, so mypy doesn't assume it stays the same.
    return reader.has_data


def _raining(reader: RainReader) -> bool:
    return reader.raining


def test_counter_ignores_the_first_value_and_adds_up_rises() -> None:
    assert _amounts([812.4, 812.4, 812.6, 814.1]) == [None, None, 0.2, 1.5]


@pytest.mark.parametrize(
    ("values", "expected"),
    [
        # A new period starts near zero; what it shows fell since then.
        ([8, 0, 0.4], [None, None, 0.4]),
        ([8, 0.4], [None, 0.4]),
        ([80, 6], [None, 6]),
        # A correction is not a new period, and adds only what comes after it.
        ([8, 7.8, 8.0], [None, None, 0.2]),
        ([8, 5, 5.5], [None, None, 0.5]),
        ([0.6, 0.4], [None, None]),
        # Back at the old value after a short zero: a hiccup, not rain.
        ([8, 0, 8], [None, None, None]),
        ([8, 0, 8.5], [None, None, 0.5]),
        ([1532, 0, 1532, 1533], [None, None, None, 1]),
        # The same with the sensor away in between.
        ([8, None, 0, None, 8], [None, None, None, None, None]),
        # No cloud gives this; the counter was replaced.
        ([3, 1532, 1533], [None, None, 1]),
        ([0, 60], [None, None]),
    ],
)
def test_counter_traps(
    values: list[float | None], expected: list[float | None]
) -> None:
    assert _amounts(values) == expected


def test_counter_may_climb_to_the_old_value_again_after_a_while() -> None:
    assert _amounts([2, 0, 0, 2], every=40 * MINUTE) == [None, None, None, 2]


def test_daily_counter_over_midnight() -> None:
    evening = _local(2026, 6, 10, 23, 58)
    # At midnight the old total may be reached again by real rain at once.
    assert _amounts([2, 0, 2.5], start=evening) == [None, None, 2.5]
    # The zero itself was missed, also when the sensor went away after midnight.
    assert _amounts([6, None, 2.5], start=evening) == [None, None, 2.5]
    # On the same day the same fall is a correction.
    assert _amounts([6, None, 2.5]) == [None, None, None]


def test_restart_adds_the_rain_a_counter_saw_meanwhile() -> None:
    reader = RainReader("counter", LastReading(3.0, NOON))
    assert _has_data(reader) is False
    step = reader.observe(NOON + 2 * HOUR, 5.2)
    assert step == RainStep(NOON, NOON + 2 * HOUR, 2.2, late=True)
    assert _has_data(reader) is True
    # From here on it is on time again.
    later = NOON + 3 * HOUR
    assert reader.observe(later, 5.4) == RainStep(later, later, 0.2)


def test_late_amount_counts_for_the_day_it_arrived() -> None:
    reader = RainReader("counter", LastReading(3.0, _local(2026, 6, 10, 22, 0)))
    step = reader.observe(_local(2026, 6, 11, 7, 0), 1.0)
    assert step is not None
    parts = split_by_day(step)
    assert [(local_day(part.start), part.amount_mm) for part in parts] == [
        (date(2026, 6, 11), 1.0)
    ]
    assert parts[0].start == _local(2026, 6, 11, 0, 0)


def test_unavailable_is_not_dry() -> None:
    reader = RainReader("wet")
    reader.observe(NOON, 1)
    assert _raining(reader)
    step = reader.drop_out(NOON + 10 * MINUTE)
    assert step == RainStep(NOON, NOON + 10 * MINUTE, None, running=False)
    assert _has_data(reader) is False
    assert not _raining(reader)
    # Nothing is known about the hour without data, so it is not rain either.
    back = NOON + 70 * MINUTE
    assert reader.observe(back, 1) == RainStep(back, back, None, running=True)
    assert reader.drop_out(back) is not None
    assert reader.drop_out(back + HOUR) is None


def test_intensity_is_added_up_over_time() -> None:
    reader = RainReader("intensity")
    assert reader.observe(NOON, 0) is None
    first = reader.observe(NOON + HOUR, 6)
    assert first is not None
    assert (first.amount_mm, first.running, first.estimated) == (0, True, True)
    tick = reader.tick(NOON + HOUR + 15 * MINUTE)
    assert tick is not None
    assert tick.amount_mm == pytest.approx(1.5)
    assert tick.running
    end = reader.observe(NOON + HOUR + 30 * MINUTE, 0)
    assert end is not None
    assert end.amount_mm == pytest.approx(1.5)
    assert not end.running
    assert reader.tick(NOON + 3 * HOUR) is None


def test_intensity_that_is_never_reported_again_stops() -> None:
    reader = RainReader("intensity")
    reader.observe(NOON, 1)
    total, running = 0.0, True
    for index in range(1, 40):
        step = reader.tick(NOON + index * 15 * MINUTE)
        if step is not None:
            total += step.amount_mm or 0
            running = step.running
    assert total == pytest.approx(2)
    assert not running
    assert not _raining(reader)


def test_intensity_does_not_count_a_gap() -> None:
    reader = RainReader("intensity", LastReading(10, NOON))
    step = reader.observe(NOON + 5 * HOUR, 2)
    assert step is not None
    assert step.amount_mm == 0


def test_every_report_counts_but_the_first_after_a_gap() -> None:
    reader = RainReader("report")
    values = [0.2, 0.2, 0.2, 0, 0.1]
    steps = [
        reader.observe(NOON + index * MINUTE, value)
        for index, value in enumerate(values)
    ]
    assert [step and step.amount_mm for step in steps] == [None, 0.2, 0.2, None, 0.1]
    reader.drop_out(NOON + HOUR)
    assert reader.observe(NOON + 2 * HOUR, 0.4) is None


def test_clock_set_back_starts_over() -> None:
    reader = RainReader("counter")
    reader.observe(NOON, 5)
    assert reader.observe(NOON - HOUR, 9) is None
    step = reader.observe(NOON, 10)
    assert step is not None
    assert step.amount_mm == 1


def test_rain_over_midnight_is_shared_out() -> None:
    start, end = _local(2026, 6, 10, 23, 0), _local(2026, 6, 11, 2, 0)
    step = RainStep(start, end, 6.0, running=True)
    first, second = split_by_day(step)
    assert first.amount_mm == pytest.approx(2)
    assert not first.running
    assert second.amount_mm == pytest.approx(4)
    assert second.running
    assert first.end == second.start == _local(2026, 6, 11, 0, 0)


@pytest.mark.parametrize(
    ("day", "hours"),
    [
        # Clocks go forward: 23 hours. Clocks go back: 25 hours.
        (date(2026, 3, 29), 23),
        (date(2026, 10, 25), 25),
    ],
)
def test_days_with_a_clock_change(day: date, hours: int) -> None:
    before = _local(day.year, day.month, day.day, 0, 0) - HOUR
    step = RainStep(before, before + (hours + 2) * HOUR, hours + 2.0)
    parts = split_by_day(step)
    assert [part.amount_mm for part in parts] == [
        pytest.approx(1),
        pytest.approx(hours),
        pytest.approx(1),
    ]
    assert local_day(parts[1].start) == day


def _several_days() -> Samples:
    """Return a daily counter over four days, with an outage and a hiccup."""
    return [
        (_local(2026, 6, 7, 0, 0), 0.0),
        (_local(2026, 6, 7, 9, 0), 1.0),
        (_local(2026, 6, 7, 9, 10), 4.0),
        (_local(2026, 6, 7, 9, 20), 8.0),
        (_local(2026, 6, 8, 0, 0), 0.0),
        (_local(2026, 6, 9, 13, 0), None),
        (_local(2026, 6, 9, 14, 0), 2.0),
        (_local(2026, 6, 9, 15, 0), 0.0),
        (_local(2026, 6, 9, 15, 1), 2.0),
        (_local(2026, 6, 9, 16, 0), 2.4),
        (_local(2026, 6, 10, 0, 0), 0.0),
    ]


def test_history_gives_rain_per_day() -> None:
    days = rain_days(read_history("counter", _several_days(), NOON))
    assert [(day.day, day.amount_mm) for day in days] == [
        (date(2026, 6, 7), 8.0),
        (date(2026, 6, 9), 2.4),
    ]


def test_history_of_single_reports_shows_days_without_amounts() -> None:
    samples: Samples = [(NOON, 0.0), (NOON + MINUTE, 0.3), (NOON + 2 * MINUTE, 0.0)]
    days = rain_days(read_history("report", samples, NOON + HOUR))
    assert [(day.day, day.amount_mm) for day in days] == [(date(2026, 6, 10), None)]


def test_history_ends_with_rain_that_goes_on() -> None:
    samples: Samples = [(NOON, 0.0), (NOON + HOUR, 2.0)]
    days = rain_days(read_history("intensity", samples, NOON + 2 * HOUR))
    assert [(day.amount_mm, day.estimated) for day in days] == [(2.0, True)]


def test_signs_of_a_counter() -> None:
    signs = counter_signs(_several_days())
    assert signs.counter
    assert not signs.rolling


def test_signs_of_a_rolling_sum() -> None:
    values = [0, 2, 5, 8, 7, 4, 2, 0]
    samples: Samples = [
        (NOON + index * HOUR, float(value)) for index, value in enumerate(values)
    ]
    assert counter_signs(samples).rolling


def test_signs_of_a_rolling_sum_with_few_values() -> None:
    values = [(1, 10, 4), (1, 11, 6), (2, 10, 2), (2, 20, 3), (3, 20, 1)]
    samples: Samples = [
        (_local(2026, 6, day, hour, 0), value) for day, hour, value in values
    ]
    assert counter_signs(samples).rolling


def test_signs_of_a_daily_counter_with_rain_around_midnight() -> None:
    samples: Samples = [
        (_local(2026, 6, 1, 23, 0), 6.0),
        (_local(2026, 6, 2, 0, 20), 2.0),
        (_local(2026, 6, 2, 22, 0), 5.0),
        (_local(2026, 6, 3, 6, 0), None),
        (_local(2026, 6, 3, 7, 0), 1.0),
    ]
    assert counter_signs(samples).falls == 0


def test_signs_of_single_reports_are_not_a_counter() -> None:
    values = [0, 0.2, 0, 0.3, 0, 0.1, 0]
    samples: Samples = [
        (NOON + index * MINUTE, value) for index, value in enumerate(values)
    ]
    signs = counter_signs(samples)
    assert not signs.counter
    assert not signs.rolling


def test_no_rain_yet_says_nothing() -> None:
    assert not counter_signs([(NOON, 0.0), (NOON + HOUR, 0.0)]).counter


def test_a_restart_that_shows_the_total_of_yesterday_once_more() -> None:
    # Berlin's midnight is at 22:00 UTC; the last known time was 23:45 there.
    midnight = datetime(2026, 6, 10, 22, 0, tzinfo=UTC)
    before = midnight - 15 * MINUTE
    reader = RainReader("counter", LastReading(8, before))
    restored = midnight + 30 * MINUTE
    assert reader.observe(restored, 8) is None
    reader.tick(restored + MINUTE)
    step = reader.observe(restored + 5 * MINUTE, 3)
    assert step is not None
    assert (step.amount_mm, step.late) == (3, True)
    # It fell at some point since then, and counts for today.
    [part] = split_by_day(step)
    assert (part.start, part.end) == (midnight, restored + 5 * MINUTE)
    # On the same day a fall like that is a correction.
    reader = RainReader("counter", LastReading(8, midnight + HOUR))
    reader.observe(midnight + 2 * HOUR, 8)
    assert reader.observe(midnight + 3 * HOUR, 3) is None
