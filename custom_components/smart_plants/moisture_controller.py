"""Per-plant moisture evaluation driven by tracked source deadlines."""

from __future__ import annotations

import contextlib
import logging
from collections.abc import Callable
from dataclasses import replace
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Protocol

from homeassistant.helpers.event import async_track_point_in_time
from homeassistant.util import dt as dt_util

from .moisture_evaluator import (
    MoistureEvaluation,
    SourceReading,
    evaluate,
)
from .source_tracker import SourceTracker
from .watering_detector import WateringDetector

if TYPE_CHECKING:
    from homeassistant.core import HomeAssistant

    from .care import CareEvent
    from .models import MoistureConfig
    from .roles import MeasurementAdapter
    from .watering_detector import Rise

from homeassistant.core import callback

_LOGGER = logging.getLogger(__name__)


class WaterWatch(Protocol):
    """Follows the soil of a plant that rain or irrigation reaches."""

    def hold_rise(self, plant_id: str, rise: Rise) -> None:
        """Take over a sudden rise and find out what it came from."""

    def soil(
        self, plant_id: str, now: datetime, value: float, measured_at: datetime | None
    ) -> datetime | None:
        """Take a value; return until when it is no reason for Too wet."""

    def needs_water_rest(self, plant_id: str, now: datetime) -> datetime | None:
        """Return until when Needs water doesn't turn on after irrigation."""


class MoisturePlantController:
    """
    One stateful moisture controller per plant, including while disabled.

    Hysteresis latches initialize to ``False`` after process startup. The first
    available aggregate initializes them through the normal threshold rules;
    temporary unavailability never changes them. Stopping and re-enabling the
    same controller therefore preserves both latches and source timestamps.
    """

    def __init__(
        self,
        hass: HomeAssistant,
        plant_id: str,
        config: MoistureConfig,
        *,
        adapter: MeasurementAdapter,
    ) -> None:
        self._plant_id = plant_id
        self._hass = hass
        self._config = config
        self._previous_needs_water = False
        self._previous_too_wet = False
        self._listeners: list[Callable[[], None]] = []
        self._active = False
        self._care_events: tuple[CareEvent, ...] = ()
        self._unsub_watering_deadline: Callable[[], None] | None = None
        self._watering_detector = WateringDetector()
        self._on_watering_detected: Callable[[str, datetime], bool] | None = None
        self._water_watch: WaterWatch | None = None
        self._watering_rest: datetime | None = None
        self._water_rest: datetime | None = None
        self._run_rest: datetime | None = None
        # The sources behind the value the detector saw last; when they
        # change, the value can jump without any water.
        self._detector_members: tuple[str, ...] | None = None
        # A detected watering is saved by a task that runs after this reading
        # was evaluated. Until it is in the care log, its time starts the
        # grace here, so the reading that showed the water never counts as
        # too wet.
        self._detected_grace_start: datetime | None = None
        self._tracker = SourceTracker(
            hass,
            is_valid=adapter.is_valid,
            on_change=self._recompute_and_notify,
            on_report=self._on_report,
        )
        self._tracker.configure(
            config.sources, stale_after=timedelta(seconds=config.stale_after_seconds)
        )
        self._evaluation_now = dt_util.utcnow()
        self._evaluation = self._evaluate_now(self._watering_grace_deadline())

    @property
    def plant_id(self) -> str:
        return self._plant_id

    @property
    def current_evaluation(self) -> MoistureEvaluation:
        return self._evaluation

    @property
    def last_valid_at(self) -> datetime | None:
        """Most recent valid reading across this role's sources, if any."""
        return self._tracker.last_valid_at

    @property
    def needs_water_rest_until(self) -> datetime | None:
        """Until when Needs water stays off because the plant got water."""
        ends = [end for end in (self._watering_rest, self._run_rest) if end]
        return max(ends, default=None)

    @property
    def too_wet_rest_until(self) -> datetime | None:
        """Until when Too wet stays off after a watering, irrigation or rain."""
        ends = [end for end in (self._watering_rest, self._water_rest) if end]
        return max(ends, default=None)

    @property
    def detects_waterings(self) -> bool:
        return self._on_watering_detected is not None

    @property
    def config(self) -> MoistureConfig:
        return self._config

    def add_listener(self, callback_fn: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(callback_fn)

        def _unsubscribe() -> None:
            with contextlib.suppress(ValueError):
                self._listeners.remove(callback_fn)

        return _unsubscribe

    def start(self) -> None:
        if self._active:
            return
        self._active = True
        self._tracker.start()
        self._recompute_and_notify(dt_util.utcnow())

    def stop(self) -> None:
        self._active = False
        self._cancel_watering_deadline()
        self._tracker.stop()
        # Readings that arrive while stopped are never seen, so the value seen
        # last says nothing about the soil when monitoring resumes.
        self._reset_watering_detector()

    def close(self) -> None:
        """Permanently release tracker resources."""
        self._active = False
        self._cancel_watering_deadline()
        self._tracker.close()

    def set_care_events(self, events: tuple[CareEvent, ...]) -> None:
        self._care_events = events
        if self._detected_grace_start is not None and self._logged_since(
            self._detected_grace_start
        ):
            self._detected_grace_start = None
        if self._active:
            self._recompute_and_notify(dt_util.utcnow())

    def _logged_since(self, start: datetime) -> bool:
        # The log keeps whole seconds, so the saved detected watering can be
        # up to a second before the moment it was detected.
        earliest = start.replace(microsecond=0)
        return any(
            event.kind == "watering"
            and (occurred := dt_util.parse_datetime(event.occurred_at)) is not None
            and occurred >= earliest
            for event in self._care_events
        )

    def discard_detected_watering(self) -> None:
        """Stop the grace of a detected watering that could not be saved."""
        if self._detected_grace_start is None:
            return
        self._detected_grace_start = None
        if self._active:
            self._recompute_and_notify(dt_util.utcnow())

    def set_watering_detection(
        self, on_detected: Callable[[str, datetime], bool] | None
    ) -> None:
        """
        Call ``on_detected(plant_id, when)`` for a sudden rise, or stop.

        ``on_detected`` returns whether it will log the watering; only then
        does the reading get the watering's grace.
        """
        self._on_watering_detected = on_detected
        self._reset_watering_detector()

    def set_water_watch(
        self, watch: WaterWatch | None, *, forget_alert: bool = False
    ) -> None:
        """
        Let ``watch`` follow the soil, or stop.

        ``forget_alert`` is for the start, when an alert can only be on since a
        moment ago and nobody has seen it.
        """
        if watch is self._water_watch:
            return
        self._water_watch = watch
        self._water_rest = self._run_rest = None
        if not self.detects_waterings:
            self._reset_watering_detector()
        if forget_alert:
            self._previous_too_wet = False
            if self._ask_run_rest(dt_util.utcnow()) is not None:
                self._previous_needs_water = False
        if self._active:
            self._recompute_and_notify(dt_util.utcnow())

    def count_as_watering(self, when: datetime) -> None:
        """Log a rise the water watch took over as the watering it was."""
        if self._on_watering_detected is not None and self._on_watering_detected(
            self._plant_id, when
        ):
            self._detected_grace_start = when

    def _reset_watering_detector(self) -> None:
        self._watering_detector.reset()
        self._detector_members = None

    def _clear_alert(self, previous: MoistureConfig) -> None:
        """
        Forget an alert that was on if its side's thresholds changed.

        Used when other thresholds take over, such as winter values: an alert
        that was on must not wait for a clear value that belongs to the new
        thresholds. A side whose thresholds stay the same keeps its alert.
        """
        if previous.moisture_min != self._config.moisture_min:
            self._previous_needs_water = False
        if previous.moisture_max != self._config.moisture_max:
            self._previous_too_wet = False

    def refresh(self) -> None:
        """Evaluate again with the current config and notify listeners."""
        self._recompute_and_notify(dt_util.utcnow())

    def reconfigure(self, config: MoistureConfig, *, clear_alert: bool = False) -> None:
        previous = self._config
        self._config = config
        if clear_alert:
            self._clear_alert(previous)
        # New sources, aggregation or main sensor change the value by themselves.
        # A detected watering's grace stays: its save is still on the way and
        # ends that grace either way, logged or discarded.
        self._reset_watering_detector()
        self._tracker.configure(
            config.sources, stale_after=timedelta(seconds=config.stale_after_seconds)
        )
        self._recompute_and_notify(dt_util.utcnow())

    def _evaluate_now(self, grace_deadline: datetime | None) -> MoistureEvaluation:
        """Evaluate at ``_evaluation_now``; ``grace_deadline`` as computed for it."""
        readings: dict[str, SourceReading] = {}
        for key, tracked in self._tracker.snapshots.items():
            state = tracked.state
            readings[key] = SourceReading(
                entity_id=tracked.entity_id,
                source_key=key,
                value=state.state if state is not None else None,
                unit_of_measurement=(
                    state.attributes.get("unit_of_measurement")
                    if state is not None
                    else None
                ),
                last_valid_at=(
                    tracked.last_valid_at.timestamp()
                    if tracked.last_valid_at is not None
                    else None
                ),
                grace_until=(
                    tracked.grace_until.timestamp()
                    if tracked.grace_until is not None
                    else None
                ),
            )
        return evaluate(
            self._config,
            readings,
            now=self._evaluation_now.timestamp(),
            previous_needs_water=self._previous_needs_water,
            previous_too_wet=self._previous_too_wet,
            watering_grace=grace_deadline is not None,
        )

    def _watering_grace_deadline(self) -> datetime | None:
        # Every logged watering counts, whatever logged it: the panel, an
        # action call after an irrigation valve ran, or an automation.
        now = self._evaluation_now
        starts = [
            occurred
            for event in self._care_events
            if event.kind == "watering"
            and (occurred := dt_util.parse_datetime(event.occurred_at)) is not None
        ]
        if self._detected_grace_start is not None:
            starts.append(self._detected_grace_start)
        deadlines = [
            deadline
            for occurred in starts
            if occurred <= now and (deadline := occurred + timedelta(hours=24)) > now
        ]
        return max(deadlines) if deadlines else None

    def _cancel_watering_deadline(self) -> None:
        if self._unsub_watering_deadline is not None:
            self._unsub_watering_deadline()
            self._unsub_watering_deadline = None

    def _recompute_and_notify(self, now: datetime) -> None:
        self._cancel_watering_deadline()
        self._evaluation_now = now
        # One pass over the care history gives both the grace verdict and the
        # deadline at which it ends.
        deadline = self._watering_grace_deadline()
        result = self._evaluate_now(deadline)
        # A reading that shows a watering is judged with that watering's
        # grace, before any alert can latch on it.
        if self._detect_watering(now, result):
            self._detected_grace_start = now
            deadline = self._watering_grace_deadline()
            result = self._evaluate_now(deadline)
        self._watering_rest = deadline
        self._water_rest = self._ask_water_watch(now, result)
        if self._water_rest is not None and not self._previous_too_wet:
            # Rain and irrigation soak the soil as well. An alert that is on stays on.
            result = replace(result, too_wet=False)
        self._run_rest = self._ask_run_rest(now)
        if self._run_rest is not None and result.needs_water:
            if self._previous_needs_water:
                self._run_rest = None
            else:
                # The water is on its way to the roots.
                result = replace(result, needs_water=False)
        # Unavailability is observational, not a healthy sample. Keep latches
        # until a future valid aggregate crosses an explicit off boundary.
        if result.computed_available:
            self._previous_needs_water = result.needs_water
            self._previous_too_wet = result.too_wet
        self._evaluation = result
        ends = [end for end in (deadline, self._water_rest, self._run_rest) if end]
        if self._active and ends:
            self._unsub_watering_deadline = async_track_point_in_time(
                self._hass, self._handle_watering_deadline, min(ends)
            )
        for listener in list(self._listeners):
            try:
                listener()
            except Exception:
                _LOGGER.exception("moisture controller listener raised; continuing")

    def _ask_water_watch(
        self, now: datetime, result: MoistureEvaluation
    ) -> datetime | None:
        """Show the watch a value; return until when it keeps Too wet off."""
        if (
            not self._active
            or self._water_watch is None
            or result.computed_percent is None
        ):
            return None
        try:
            return self._water_watch.soil(
                self._plant_id,
                now,
                float(result.computed_percent),
                self._tracker.last_valid_at,
            )
        except Exception:
            _LOGGER.exception("Smart Plants could not compare the soil with the water")
            return None

    def _ask_run_rest(self, now: datetime) -> datetime | None:
        if self._water_watch is None:
            return None
        try:
            return self._water_watch.needs_water_rest(self._plant_id, now)
        except Exception:
            _LOGGER.exception("Smart Plants could not look up the irrigation")
            return None

    def _detect_watering(self, now: datetime, result: MoistureEvaluation) -> bool:
        """Feed the detector; return True for a new watering that will be logged."""
        if not self._active or (
            self._on_watering_detected is None and self._water_watch is None
        ):
            return False
        if not result.computed_available or result.computed_percent is None:
            # Without a value the sources come back one by one; start afresh.
            self._reset_watering_detector()
            return False
        if result.members != self._detector_members:
            self._watering_detector.reset()
            self._detector_members = result.members
        if not self._watering_detector.observe(
            now, float(result.computed_percent), self._care_events
        ):
            return False
        if self._hold_rise():
            return False
        return self._on_watering_detected is not None and self._on_watering_detected(
            self._plant_id, now
        )

    def _hold_rise(self) -> bool:
        """Let the watch find out what a rise came from; False without one."""
        rise = self._watering_detector.rise
        if self._water_watch is None or rise is None:
            return False
        try:
            self._water_watch.hold_rise(self._plant_id, rise)
        except Exception:
            _LOGGER.exception("Smart Plants could not compare a rise with the water")
            return False
        # Someone may water soon after the rain or a run, so the next rise counts too.
        self._watering_detector.forget_detected()
        return True

    @callback
    def _on_report(self, now: datetime) -> None:
        # An identical re-report leaves the value and every output as they
        # are, so nothing is evaluated. It only tells the detector that the
        # value it saw last still holds, which keeps the baseline for the next
        # watering fresh.
        if not self._active:
            return
        if self._on_watering_detected is not None or self._water_watch is not None:
            self._watering_detector.still_reads(now)
        # The watch wants to know that it was measured again, after the water.
        self._ask_water_watch(now, self._evaluation)

    @callback
    def _handle_watering_deadline(self, _now: datetime) -> None:
        self._unsub_watering_deadline = None
        self._recompute_and_notify(dt_util.utcnow())
