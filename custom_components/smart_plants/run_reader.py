"""
Turn the states of a valve, a switch or a running sensor into runs.

``RunReader`` is fed every state in order. Having no state is never the same as
being off: a run stays open until the source says again what it does.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import replace
from datetime import datetime

from .rain_reader import RainStep
from .water import LastReading
from .water_rules import RECORD_MERGE_PAUSE, RUN_LONG, RUN_MIN, RUN_RESUME_MAX


class RunReader:
    """
    Follow one irrigation source.

    ``last`` is the state stored before a restart. Is the source still on when
    it comes back, the run went on. Is it off, the run ended at some point
    after the last time it was known to be on.
    """

    def __init__(self, last: LastReading | None = None) -> None:
        self.last = last
        self._gap = last is not None

    @property
    def has_data(self) -> bool:
        """Whether the source gave a state and has not dropped out since."""
        return self.last is not None and not self._gap

    @property
    def on_since(self) -> datetime | None:
        """Since when the source has been on without a break, if it is on."""
        return None if self.last is None or not self.last.value else self.last.since

    def observe(
        self, now: datetime, value: float, since: datetime | None = None
    ) -> RainStep | None:
        """
        Take the state at ``now``; ``value`` is 1 for on.

        ``since`` is when the state began, for a source that is on when it is
        read for the first time. Only its water from now on is recorded.
        """
        last = self.last
        if last is not None and now < last.at:
            # The clock was set back; start over from here.
            last = None
        missed, self._gap = self._gap, False
        was_on = last is not None and last.value > 0
        if last is not None and was_on:
            if value and not (missed and now - last.at > RUN_RESUME_MAX):
                return self._go_on(last, now)
            step = self._step(last, last.at if missed else now, open_end=missed)
        else:
            step = None
        began = since if last is None and since is not None else now
        self.last = LastReading(value, now, since=began if value else None)
        return step

    def tick(self, now: datetime) -> RainStep | None:
        """Note that the source still works and is still on or off."""
        if self.last is None or self._gap or now < self.last.at:
            return None
        if self.last.value:
            return self._go_on(self.last, now)
        self.last = replace(self.last, at=now)
        return None

    def drop_out(self, now: datetime) -> RainStep | None:
        """Note that the source has no state any more. A run stays open."""
        step = self.tick(now)
        self._gap = self.last is not None
        return step

    def _go_on(self, last: LastReading, now: datetime) -> RainStep | None:
        self.last = replace(last, value=1.0, at=now)
        return self._step(last, now, running=True)

    @staticmethod
    def _step(
        last: LastReading,
        end: datetime,
        *,
        running: bool = False,
        open_end: bool = False,
    ) -> RainStep | None:
        """Return what is new since ``last``; a run counts from ``RUN_MIN`` on."""
        since = last.at if last.since is None else last.since
        if end - since < RUN_MIN:
            return None
        return RainStep(
            # The first step reaches back to the start of the run.
            since if last.at - since < RUN_MIN else last.at,
            end,
            None,
            running=running,
            long_run=end - since >= RUN_LONG,
            open_end=open_end,
        )


def past_runs(
    samples: Iterable[tuple[datetime, float | None]], now: datetime
) -> list[tuple[datetime, datetime]]:
    """Return start and end of the runs a source made, short pauses joined."""
    reader = RunReader()
    steps: list[RainStep | None] = []
    for moment, value in samples:
        steps.append(
            reader.drop_out(moment) if value is None else reader.observe(moment, value)
        )
    steps.append(reader.tick(now))
    runs: list[tuple[datetime, datetime]] = []
    for step in steps:
        if step is None:
            continue
        if runs and step.start - runs[-1][1] < RECORD_MERGE_PAUSE:
            runs[-1] = (runs[-1][0], max(runs[-1][1], step.end))
        else:
            runs.append((step.start, step.end))
    return runs
