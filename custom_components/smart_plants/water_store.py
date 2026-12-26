"""
Two files for rain and irrigation: the sources, and the log of what they saw.

Neither may ever keep Smart Plants from starting. A damaged file is moved
aside by Home Assistant, which also tells the user. A damaged entry is left
out. A file that a newer version wrote, or that can't be read right now, is
used as far as possible and never written.
"""

from __future__ import annotations

import logging
import sys
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Any, Final

from homeassistant.helpers.storage import Store

from .const import (
    WATER_LOG_STORAGE_KEY,
    WATER_LOG_STORAGE_VERSION,
    WATER_SOURCES_STORAGE_KEY,
    WATER_SOURCES_STORAGE_VERSION,
)
from .storage import SmartPlantsStorageError
from .water import LastReading, WaterGap, WaterRecord, WaterSource, WetSoil

if TYPE_CHECKING:
    from homeassistant.core import HomeAssistant

_LOGGER = logging.getLogger(__name__)

# Rain and irrigation change the log every few minutes; batch the writes.
WATER_LOG_SAVE_DELAY: Final = 30


class _GuardedStore(Store[dict[str, Any]]):
    """A store that never overwrites a file it does not fully understand."""

    def __init__(
        self, hass: HomeAssistant, version: int, key: str, *, in_thread: bool = False
    ) -> None:
        super().__init__(
            hass,
            version,
            key,
            atomic_writes=True,
            # Let a newer file reach the migration below instead of failing.
            max_readable_version=sys.maxsize,
            serialize_in_event_loop=not in_thread,
        )
        self.keep_file = False

    async def _async_migrate_func(
        self, old_major_version: int, old_minor_version: int, old_data: Any
    ) -> Any:
        if (old_major_version, old_minor_version) > (self.version, self.minor_version):
            self.keep_file = True
        return old_data

    async def async_save(self, data: dict[str, Any]) -> None:
        if not self.keep_file:
            await super().async_save(data)

    def async_delay_save(
        self, data_func: Callable[[], dict[str, Any]], delay: float = 0
    ) -> None:
        if not self.keep_file:
            super().async_delay_save(data_func, delay)

    async def _async_handle_write_data(self, *args: Any) -> None:
        # Also a write that was scheduled before the file became read-only.
        if not self.keep_file:
            await super()._async_handle_write_data(*args)  # type: ignore[no-untyped-call]

    async def async_load_guarded(self, what: str) -> Mapping[str, Any]:
        """Return the stored data, or nothing; never raise."""
        try:
            stored = await self.async_load()
        except Exception:  # noqa: BLE001 - the file may be fine, only this read failed
            self.keep_file = True
            _LOGGER.warning(
                "Smart Plants could not read its %s; changes are not saved until "
                "the next start",
                what,
            )
            return {}
        if self.keep_file:
            _LOGGER.warning(
                "Smart Plants %s were saved by a newer version; changes are not "
                "saved until that version runs again",
                what,
            )
        return stored if isinstance(stored, dict) else {}


def _parse_all[T](items: object, parse: Callable[[Any], T], what: str) -> list[T]:
    """Parse a stored list, leaving out what is damaged."""
    parsed: list[T] = []
    dropped = 0
    for item in items if isinstance(items, list) else ():
        try:
            parsed.append(parse(item))
        except ValueError:
            dropped += 1
    if dropped:
        _LOGGER.warning("Smart Plants left out %d damaged %s", dropped, what)
    return parsed


def _parse_values[T](
    items: object, parse: Callable[[Any], T], what: str
) -> dict[str, T]:
    """Parse the values of a stored object, leaving out what is damaged."""
    if not isinstance(items, dict):
        return {}
    return {
        key: value
        for key, item in items.items()
        for value in _parse_all([item], parse, what)
    }


class WaterSourceStore:
    """Persist the sources at once: they are settings the user made."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._store = _GuardedStore(
            hass, WATER_SOURCES_STORAGE_VERSION, WATER_SOURCES_STORAGE_KEY
        )

    def keep_file(self) -> None:
        """Leave the file as it is until the next start."""
        self._store.keep_file = True

    async def async_load(self) -> dict[str, WaterSource]:
        stored = await self._store.async_load_guarded("rain and irrigation settings")
        sources = _parse_all(
            stored.get("sources"), WaterSource.from_storage, "rain or irrigation source"
        )
        return {source.id: source for source in sources}

    async def async_save(self, sources: Iterable[WaterSource]) -> None:
        if self._store.keep_file:
            raise SmartPlantsStorageError("the rain and irrigation file is read-only")
        await self._store.async_save(
            {"sources": [source.as_storage() for source in sources]}
        )


@dataclass(slots=True)
class StoredWaterLog:
    """What the log file holds."""

    records: list[WaterRecord] = field(default_factory=list)
    gaps: list[WaterGap] = field(default_factory=list)
    readings: dict[str, LastReading] = field(default_factory=dict)
    # plant id -> its soil that is too wet right now.
    wet_soils: dict[str, WetSoil] = field(default_factory=dict)


class WaterLogStore:
    """
    Persist the log in batches; losing its last seconds is harmless.

    A log of a year holds thousands of records with many plants each, so it is
    read and written in threads. Payloads must not change while they run.
    """

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        self._store = _GuardedStore(
            hass, WATER_LOG_STORAGE_VERSION, WATER_LOG_STORAGE_KEY, in_thread=True
        )

    def keep_file(self) -> None:
        """Leave the file as it is until the next start."""
        self._store.keep_file = True

    async def async_load(self) -> StoredWaterLog:
        stored = await self._store.async_load_guarded("rain and irrigation records")
        return await self._hass.async_add_executor_job(self._parse, stored)

    @staticmethod
    def _parse(stored: Mapping[str, Any]) -> StoredWaterLog:
        plant_ids = stored.get("plant_ids")
        numbered = plant_ids if isinstance(plant_ids, list) else []
        return StoredWaterLog(
            records=_parse_all(
                stored.get("records"),
                lambda item: WaterRecord.from_storage(item, numbered),
                "water records",
            ),
            gaps=_parse_all(stored.get("gaps"), WaterGap.from_storage, "water gaps"),
            # Without its last value a source starts over: it loses the
            # water since then, but never makes any up.
            readings=_parse_values(
                stored.get("readings"), LastReading.from_storage, "last reading"
            ),
            wet_soils=_parse_values(
                stored.get("wet_soils"), WetSoil.from_storage, "wet soil"
            ),
        )

    def async_schedule_save(self, payload: Callable[[], dict[str, Any]]) -> None:
        self._store.async_delay_save(payload, WATER_LOG_SAVE_DELAY)

    async def async_save_now(self, payload: Callable[[], dict[str, Any]]) -> None:
        await self._store.async_save(await self._hass.async_add_executor_job(payload))


async def async_remove_water_storage(hass: HomeAssistant) -> None:
    """Remove both files, if any."""
    await Store(
        hass, WATER_SOURCES_STORAGE_VERSION, WATER_SOURCES_STORAGE_KEY
    ).async_remove()
    await Store(hass, WATER_LOG_STORAGE_VERSION, WATER_LOG_STORAGE_KEY).async_remove()
