"""A single water contact can serve several plants independently."""

from __future__ import annotations

import logging
from collections.abc import Callable, Mapping
from dataclasses import dataclass, replace
from datetime import datetime, timedelta
from typing import TYPE_CHECKING, Any, Self

from homeassistant.core import State
from homeassistant.util import dt as dt_util

from .models import DEFAULT_STALE_AFTER_SECONDS, SensorSource
from .source_tracker import SourceTracker

if TYPE_CHECKING:
    from homeassistant.core import HomeAssistant

    from .roles import MeasurementAdapter

_LOGGER = logging.getLogger(__name__)
_STALE_AFTER = timedelta(seconds=DEFAULT_STALE_AFTER_SECONDS)
_STATES = {"on": "wet", "off": "dry"}


@dataclass(frozen=True, slots=True)
class WaterConfig:
    sources: tuple[SensorSource, ...] = ()
    expected_state: str | None = None
    log_refills: bool = False

    @classmethod
    def from_storage(cls, data: object) -> Self:
        if not isinstance(data, dict) or set(data) != {
            "sources",
            "expected_state",
            "log_refills",
        }:
            raise ValueError("Invalid water presence configuration")
        sources = data["sources"]
        if not isinstance(sources, list) or len(sources) > 1:
            raise ValueError("Water presence accepts one source")
        return cls(tuple(SensorSource.from_storage(s) for s in sources)).with_settings(
            {
                "expected_state": data["expected_state"],
                "log_refills": data["log_refills"],
            }
        )

    def with_settings(self, values: Mapping[str, object]) -> Self:
        expected = values.get("expected_state", self.expected_state)
        log = values.get("log_refills", self.log_refills)
        if set(values) - {"expected_state", "log_refills"} or not isinstance(log, bool):
            raise ValueError("Invalid water presence settings")
        if expected is not None and (
            not isinstance(expected, str) or expected not in ("wet", "dry")
        ):
            raise ValueError("Expected wet, dry or null")
        return replace(self, expected_state=expected, log_refills=log)

    def as_storage(self) -> dict[str, Any]:
        return {
            "sources": [s.as_storage() for s in self.sources],
            "expected_state": self.expected_state,
            "log_refills": self.log_refills,
        }


class WaterAdapter:
    def is_valid(self, state: State) -> bool:
        return (
            state.attributes.get("device_class") == "moisture"
            and state.state in _STATES
        )


@dataclass(frozen=True, slots=True)
class WaterReading:
    value: str | None = None
    sensor_stale: bool = False
    reasons: tuple[str, ...] = ()
    mismatch: bool = False

    @property
    def computed_available(self) -> bool:
        return self.value is not None


class WaterController:
    """Track the assigned source without creating a mirror entity."""

    def __init__(
        self,
        hass: HomeAssistant,
        plant_id: str,
        config: WaterConfig,
        adapter: MeasurementAdapter,
    ) -> None:
        self._plant_id = plant_id
        self._detect: Callable[[str, datetime], bool] | None = None
        self._active = False
        self._was_dry = False
        self._adapter = adapter
        self._listeners: list[Callable[[], None]] = []
        self._tracker = SourceTracker(
            hass, is_valid=adapter.is_valid, on_change=self._update
        )
        self.current_evaluation = WaterReading()
        self.reconfigure(config)

    @property
    def last_valid_at(self) -> datetime | None:
        return self._tracker.last_valid_at

    def add_listener(self, callback_fn: Callable[[], None]) -> Callable[[], None]:
        self._listeners.append(callback_fn)

        def unsubscribe() -> None:
            if callback_fn in self._listeners:
                self._listeners.remove(callback_fn)

        return unsubscribe

    def reconfigure(self, config: WaterConfig, *, clear_alert: bool = False) -> None:
        del clear_alert
        self._was_dry = False
        self._config = config
        self._tracker.configure(config.sources, stale_after=_STALE_AFTER)
        self.refresh()

    def start(self) -> None:
        self._tracker.start()
        self._active = True
        self.refresh()

    def stop(self) -> None:
        self._active = False
        self._was_dry = False
        self._tracker.stop()

    def close(self) -> None:
        self._tracker.close()

    def refresh(self) -> None:
        self._update(dt_util.utcnow())

    def _read(self, now: datetime) -> WaterReading:
        source = next(iter(self._tracker.snapshots.values()), None)
        if source is None:
            return WaterReading(reasons=("no_sources",))
        state = source.state
        if state is None or not self._adapter.is_valid(state):
            return WaterReading()
        if source.last_valid_at is None or now - source.last_valid_at >= _STALE_AFTER:
            return WaterReading(sensor_stale=True)
        value = _STATES[state.state]
        return WaterReading(
            value, mismatch=self._config.expected_state not in (None, value)
        )

    def set_watering_detection(self, detect: Callable[[str, datetime], bool]) -> None:
        self._detect = detect

    def _update(self, now: datetime) -> None:
        self.current_evaluation = self._read(now)
        value = self.current_evaluation.value
        refill = self._was_dry and value == "wet"
        self._was_dry = self._active and self._config.log_refills and value == "dry"
        if refill and self._detect is not None:
            self._detect(self._plant_id, now)
        for listener in list(self._listeners):
            try:
                listener()
            except Exception:
                _LOGGER.exception("Water presence listener failed")
