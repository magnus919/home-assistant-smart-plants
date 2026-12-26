from __future__ import annotations

import copy
import json
import logging
import os
import re
from dataclasses import dataclass
from functools import partial
from pathlib import Path
from typing import Any, Final

from homeassistant.core import CoreState, HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .care import parse_utc_timestamp, validate_task_id
from .const import (
    CARE_PHOTO_MAX_PER_PLANT,
    CARE_PHOTO_MAX_TOTAL,
    DOMAIN,
    READING_STATE_STORAGE_KEY,
    READING_STATE_STORAGE_VERSION,
    STORAGE_KEY,
    STORAGE_MAJOR_VERSION,
    STORAGE_MINOR_VERSION,
)
from .models import (
    COLLECTION_MAX_COUNT,
    DEFAULT_BATTERY_STALE_AFTER_SECONDS,
    DEFAULT_STALE_AFTER_SECONDS,
    PENDING_OPERATION_SCHEMA_VERSION,
    TOMBSTONE_SCHEMA_VERSION,
    ArchivedPlant,
    BatteryConfig,
    Co2Config,
    ConductivityConfig,
    HumidityConfig,
    IlluminanceConfig,
    InventorySnapshot,
    MoistureConfig,
    PendingOperation,
    PlantPlacement,
    PlantRecord,
    SoilTemperatureConfig,
    TemperatureConfig,
    Tombstone,
    _is_pure_int,
    check_care_photo_invariants,
    rain_reach,
)

_LOGGER = logging.getLogger(__name__)

STORE_VERSION: Final = STORAGE_MAJOR_VERSION
STORE_MINOR_VERSION: Final = STORAGE_MINOR_VERSION

# Named boundaries for the per-minor migration branches. Kept as module-level
# constants so PLR2004 doesn't fire on the migration comparisons and each
# branch's meaning is legible without cross-referencing const.py.
_MINOR_OPERATION_COLLECTIONS_ADDED: Final = 1
_MINOR_TYPED_RECORDS: Final = 2
_MINOR_STRICT_RECOVERY_SCHEMAS: Final = 3
_MINOR_MOISTURE_ASSIGNMENTS: Final = 4
_MINOR_DURABLE_REGISTRY_CLEANUP: Final = 5
_MINOR_ROLE_CONTRACTS: Final = 6
_MINOR_SPECIES_SNAPSHOTS: Final = 7
_MINOR_TEMPERATURE_STRESS_OVERRIDES: Final = 8
_MINOR_STRESS_THRESHOLD_OVERRIDES: Final = 9
_MINOR_CARE_EVENTS: Final = 11
_MINOR_CARE_TASKS: Final = 12
_MINOR_SPECIES_CARE_RANGES: Final = 13
_MINOR_READING_CARE_TASKS: Final = 14
_MINOR_ALERT_SNOOZE: Final = 15
_MINOR_FORECAST_READINGS: Final = 16
_MINOR_PEST_CONTROL: Final = 17
_MINOR_PLANT_ARCHIVE: Final = 18
_MINOR_STALE_AFTER_DEFAULTS: Final = 19
_MINOR_STRESS_THRESHOLD_DEFAULTS: Final = 20
_MINOR_DETECTED_WATERING: Final = 21
_MINOR_WINTER_THRESHOLDS: Final = 22
_MINOR_CARE_PHOTOS: Final = 23
_MINOR_WATER_PRESENCE: Final = 24
_MINOR_RAIN_REACH: Final = 25

# Where a plant that follows its placement logged waterings from its soil
# moisture sensor before minor 25.
_DETECTION_PLACEMENTS_BEFORE_RAIN_REACH: Final = frozenset({"indoor", "greenhouse"})

# The staleness window every reading was stored with by default before minor
# 19. It was always written out, so it cannot be told apart from a value a user
# chose; minor 19 treats it as the default.
_LEGACY_DEFAULT_STALE_AFTER_SECONDS: Final = 21_600
_SPECIES_CARE_RANGE_KEYS: Final = (
    "min_temperature",
    "max_temperature",
    "survival_min_temperature",
    "common_names",
)
_LEGACY_CARE_EVENT_SCHEMA: Final = 1
_LEGACY_SPECIES_TEXT_MAX: Final = 500
_INVENTORY_MAX_BYTES: Final = 8 * 1024 * 1024
# Loading accepts a little more than the limit. The reserve covers the
# migration from the latest release (minor 19) to minor 22, which adds 96
# bytes for each of up to 1000 plants and 27 bytes for each of up to 1000
# retired plants, about 123,000 bytes in all, plus the bookkeeping saves that
# finish an accepted change, such as the steps of a plant removal. Changes a
# user makes in Smart Plants never use it: over the limit they may keep or
# shrink the file, so new data cannot use up the room the next migration needs.
# Following an entity renamed in Home Assistant does use it, because refusing
# that save at startup would stop setup.
_INVENTORY_LOAD_HEADROOM_BYTES: Final = 128 * 1024
# The inventory as it was before the last migration, in its original version.
STORAGE_BACKUP_KEY: Final = f"{STORAGE_KEY}.backup"
# Home Assistant's Store writes "version" and "minor_version" first, so the
# start of the file is enough to read them.
_STORAGE_HEADER_BYTES: Final = 256
_STORAGE_HEADER: Final = re.compile(
    rb'\s*\{\s*"version"\s*:\s*(\d+)\s*,\s*"minor_version"\s*:\s*(\d+)'
)


def supported_inventory_version() -> dict[str, int]:
    """Return the inventory storage version this release reads and writes."""
    return {"version": STORAGE_MAJOR_VERSION, "minor_version": STORAGE_MINOR_VERSION}


def stored_inventory_version(hass: HomeAssistant) -> dict[str, int] | None:
    """
    Read the version numbers from the start of the inventory file.

    Blocking; run it in the executor. Only the two numbers are taken and
    nothing else in the file is parsed, so the result is safe to log and to
    put into diagnostics. None means the file is missing, unreadable, or
    doesn't start the way Home Assistant writes storage files.
    """
    path = Path(hass.config.path(".storage", STORAGE_KEY))
    try:
        with path.open("rb") as file:
            header = file.read(_STORAGE_HEADER_BYTES)
    except OSError:
        return None
    match = _STORAGE_HEADER.match(header)
    if match is None:
        return None
    return {"version": int(match[1]), "minor_version": int(match[2])}


class SmartPlantsStorageError(Exception):
    pass


class SmartPlantsInvalidStorageError(SmartPlantsStorageError):
    pass


class SmartPlantsUnsupportedStorageError(SmartPlantsStorageError):
    pass


class SmartPlantsStorageFullError(SmartPlantsStorageError):
    pass


class SmartPlantsDiskFullError(SmartPlantsStorageError):
    """
    A file could not be written because the disk is full or read-only.

    Unlike a full inventory, deleting Smart Plants data does not help; the
    user has to free space on the Home Assistant disk.
    """


class SmartPlantsPendingOperationsFullError(
    HomeAssistantError, SmartPlantsStorageError
):
    """
    Too many unfinished operations wait for replay.

    They only pile up when side effects keep failing, and replay at startup
    clears them, so deleting data does not help. The message says to restart.
    """

    def __init__(self) -> None:
        super().__init__(
            f"Smart Plants already has {COLLECTION_MAX_COUNT} unfinished operations",
            translation_domain=DOMAIN,
            translation_key="pending_operations_full",
            translation_placeholders={"max": str(COLLECTION_MAX_COUNT)},
        )


class _SmartPlantsStorageLimitError(SmartPlantsInvalidStorageError):
    """The payload crosses a size or count limit; a save maps it to full."""


class _SmartPlantsPendingLimitError(_SmartPlantsStorageLimitError):
    """The payload holds more pending operations than the loader accepts."""


def _load_size_limit() -> int:
    return _INVENTORY_MAX_BYTES + _INVENTORY_LOAD_HEADROOM_BYTES


def _encoded_inventory_size(inventory: object) -> int:
    """Return the size the size limit applies to, for saves and loads alike."""
    return len(
        json.dumps(inventory, ensure_ascii=False, separators=(",", ":")).encode()
    )


class _SmartPlantsHAStore(Store[dict[str, Any]]):
    """HA Store subclass that owns migration and rejects unsupported versions."""

    def __init__(self, *args: Any, **kwargs: Any) -> None:
        super().__init__(*args, **kwargs)
        # HA Store's ``_async_handle_write_data`` catches
        # ``SerializationError`` and ``WriteError`` and only logs them, so a
        # bare ``async_save`` can return "success" even when nothing was
        # written. We shadow
        # ``_async_write_data`` below and record the outcome here so
        # ``SmartPlantsStore.async_save`` can surface swallowed failures
        # to the manager before it advances the in-memory snapshot.
        self._last_write_error: BaseException | None = None

    async def _async_write_data(self, data: dict[str, Any]) -> None:
        try:
            await super()._async_write_data(data)
        except Exception as err:
            self._last_write_error = err
            raise
        self._last_write_error = None

    async def _async_write_backup(
        self, major_version: int, minor_version: int, data: dict[str, Any]
    ) -> None:
        """
        Keep the pre-migration inventory with its original version.

        ``data`` must be a copy that nothing else changes.

        An older Smart Plants release refuses storage written by a newer
        one. Copying this file back over the inventory is how a user rolls
        back an update. Migration stops if the copy cannot be written.
        """
        backup = _SmartPlantsHAStore(
            self.hass,
            major_version,
            STORAGE_BACKUP_KEY,
            atomic_writes=True,
            minor_version=minor_version,
        )
        await backup.async_save(data)
        write_error: BaseException | None = backup._last_write_error
        if write_error is not None:
            raise SmartPlantsStorageError(
                f"Smart Plants could not back up storage before migrating: "
                f"{write_error}"
            ) from write_error

    async def _async_migrate_func(  # noqa: PLR0912, PLR0915
        self,
        old_major_version: int,
        old_minor_version: int,
        old_data: dict[str, Any],
    ) -> dict[str, Any]:
        if old_major_version > STORE_VERSION or (
            old_major_version == STORE_VERSION
            and old_minor_version > STORE_MINOR_VERSION
        ):
            raise SmartPlantsUnsupportedStorageError(
                "Smart Plants storage was created by a newer integration version"
            )

        data = _strip_legacy_envelope(old_data)

        if old_major_version < 1:
            raise SmartPlantsUnsupportedStorageError(
                "Smart Plants storage major version is not supported"
            )

        # The steps below change the payload in place, so keep the original
        # for the backup that is written once the result proves loadable.
        original_data = copy.deepcopy(old_data)

        # Migrations must recognize the previous format's minimum shape
        # before transforming it. Otherwise a payload that happens
        # to be missing ``plants`` gets a synthesized empty list and passes
        # downstream validation as a valid empty inventory. The pre-2 shape
        # always carried ``revision`` (int) and ``plants`` (list); anything
        # else is unrecognized garbage that migration must not repair into
        # a "valid" empty inventory.
        if not _is_pure_int(data.get("revision")) or not isinstance(
            data.get("plants"), list
        ):
            raise SmartPlantsInvalidStorageError(
                "Smart Plants migration source is missing the previous format's "
                "'revision' or 'plants' field; refusing to synthesize an empty "
                "inventory from unrecognized data"
            )

        if (
            old_major_version == 1
            and old_minor_version < _MINOR_OPERATION_COLLECTIONS_ADDED
        ):
            data.setdefault("pending_operations", [])
            data.setdefault("tombstones", [])

        if old_major_version == 1 and old_minor_version < _MINOR_TYPED_RECORDS:
            # Minor 2 adds timestamps, species, placement, tags,
            # category, and image metadata to PlantRecord, and switches the
            # operation collections from opaque dicts to typed records. Pre-2
            # storage never carried real pending operations or tombstones
            # (the fields were structural only), so the safe migration is:
            #   - fill missing plant fields with typed-shape defaults, using
            #     the migration time as the created_at fallback so records
            #     stay chronologically monotonic under a fresh install;
            #   - discard any legacy operation entries, which by construction
            #     were only ever the empty list.
            fallback_created_at = _utcnow_iso()
            migrated_plants: list[dict[str, Any]] = []
            for plant in data.get("plants", []):
                if not isinstance(plant, dict):
                    # Let _snapshot_from_payload raise the structured error
                    # after migration; keep migration side-effect-free on
                    # obviously invalid rows.
                    migrated_plants.append(plant)
                    continue
                plant.setdefault("created_at", fallback_created_at)
                plant.setdefault("acquired_at", None)
                plant.setdefault("species", None)
                plant.setdefault("placement", None)
                plant.setdefault("tags", [])
                plant.setdefault("category", None)
                plant.setdefault("image", None)
                migrated_plants.append(plant)
            data["plants"] = migrated_plants
            data["pending_operations"] = []
            data["tombstones"] = []

        if (
            old_major_version == 1
            and old_minor_version < _MINOR_STRICT_RECOVERY_SCHEMAS
        ):
            migrated_operations: list[Any] = []
            for raw_op in data.get("pending_operations", []):
                if not isinstance(raw_op, dict):
                    migrated_operations.append(raw_op)
                    continue
                operation = dict(raw_op)
                payload = operation.get("payload")
                if operation.get("kind") == "update_plant" and isinstance(
                    payload, dict
                ):
                    area_id = payload.get("area_id")
                    if area_id is not None:
                        operation["kind"] = "update_area"
                        operation["payload"] = {"target_area_id": area_id}
                    else:
                        operation["payload"] = {}
                operation["schema_version"] = PENDING_OPERATION_SCHEMA_VERSION
                migrated_operations.append(operation)
            data["pending_operations"] = migrated_operations

            migrated_tombstones: list[Any] = []
            for raw_tombstone in data.get("tombstones", []):
                if not isinstance(raw_tombstone, dict):
                    migrated_tombstones.append(raw_tombstone)
                    continue
                tombstone = dict(raw_tombstone)
                tombstone["schema_version"] = TOMBSTONE_SCHEMA_VERSION
                migrated_tombstones.append(tombstone)
            data["tombstones"] = migrated_tombstones

        if old_major_version == 1 and old_minor_version < _MINOR_MOISTURE_ASSIGNMENTS:
            # Minor 4 adds a moisture config to every plant. Existing
            # plants get the documented defaults: no assigned sources, primary
            # aggregation, the default staleness window, and the 15/35/55 threshold
            # anchors. from_storage still accepts a missing 'moisture' key
            # for forward-compat with tests that seed pre-migration payloads,
            # but a migrated payload always carries the explicit shape.
            default_moisture = MoistureConfig().as_storage()
            migrated_moisture: list[dict[str, Any]] = []
            for plant in data.get("plants", []):
                if not isinstance(plant, dict):
                    migrated_moisture.append(plant)
                    continue
                plant.setdefault("moisture", dict(default_moisture))
                migrated_moisture.append(plant)
            data["plants"] = migrated_moisture

        if (
            old_major_version == 1
            and old_minor_version < _MINOR_DURABLE_REGISTRY_CLEANUP
        ):
            migrated_tombstones = []
            for raw_tombstone in data.get("tombstones", []):
                if not isinstance(raw_tombstone, dict):
                    migrated_tombstones.append(raw_tombstone)
                    continue
                tombstone = dict(raw_tombstone)
                payload = tombstone.get("payload")
                if isinstance(payload, dict):
                    payload = dict(payload)
                    payload.setdefault("cleanup_phase", "pending")
                    tombstone["payload"] = payload
                tombstone["schema_version"] = TOMBSTONE_SCHEMA_VERSION
                migrated_tombstones.append(tombstone)
            data["tombstones"] = migrated_tombstones

        if old_major_version == 1 and old_minor_version < _MINOR_ROLE_CONTRACTS:
            migrated_roles: list[Any] = []
            for raw_plant in data.get("plants", []):
                if not isinstance(raw_plant, dict):
                    migrated_roles.append(raw_plant)
                    continue
                plant = dict(raw_plant)
                moisture = plant.pop("moisture", MoistureConfig().as_storage())
                if isinstance(moisture, dict):
                    # Parse and serialize to make nullable overrides and default
                    # attribution explicit in the first v6 write.
                    moisture = MoistureConfig.from_storage(moisture).as_storage()
                roles = plant.get("roles")
                roles = dict(roles) if isinstance(roles, dict) else {}
                roles["moisture"] = moisture
                plant["roles"] = roles
                migrated_roles.append(plant)
            data["plants"] = migrated_roles

        if old_major_version == 1 and old_minor_version < _MINOR_SPECIES_SNAPSHOTS:
            migrated_species: list[Any] = []
            for raw_plant in data.get("plants", []):
                if not isinstance(raw_plant, dict):
                    migrated_species.append(raw_plant)
                    continue
                plant = dict(raw_plant)
                species = plant.get("species")
                if species is not None:
                    if not _is_valid_minor_six_manual_species(species):
                        raise SmartPlantsInvalidStorageError(
                            "minor-6 species payload is malformed or unsupported"
                        )
                    old_snapshot = species.get("snapshot")
                    if not isinstance(old_snapshot, dict):
                        raise SmartPlantsInvalidStorageError(
                            "minor-6 species snapshot is malformed"
                        )
                    attribution = "User supplied"
                    fields = {
                        key: attribution
                        for key in ("common_name", "latin_name", "category")
                        if isinstance(old_snapshot.get(key), str)
                    }
                    species = {
                        "provider": "manual",
                        "snapshot": {
                            "provider": "manual",
                            "provider_id": None,
                            "provider_ref": None,
                            "fetched_at": plant.get("created_at", _utcnow_iso()),
                            "locale": "und",
                            "source_status": "manual",
                            "attribution": attribution,
                            "common_name": old_snapshot.get("common_name"),
                            "latin_name": old_snapshot.get("latin_name"),
                            "category": old_snapshot.get("category"),
                            "confidence": None,
                            "care_text": {},
                            "field_sources": fields,
                            "threshold_defaults": {},
                        },
                    }
                    plant["species"] = species
                migrated_species.append(plant)
            data["plants"] = migrated_species

        if (
            old_major_version == 1
            and old_minor_version < _MINOR_TEMPERATURE_STRESS_OVERRIDES
        ):
            # Minor 8 adds a per-plant temperature stress override map. Every
            # persisted temperature role config is re-round-tripped so it
            # carries the explicit all-``null`` override map; effective
            # threshold values are unchanged.
            migrated_temperature: list[Any] = []
            for raw_plant in data.get("plants", []):
                if not isinstance(raw_plant, dict):
                    migrated_temperature.append(raw_plant)
                    continue
                plant = dict(raw_plant)
                roles = plant.get("roles")
                if isinstance(roles, dict) and "temperature" in roles:
                    temperature_raw = roles["temperature"]
                    if isinstance(temperature_raw, dict):
                        temperature = TemperatureConfig.from_storage(
                            temperature_raw
                        ).as_storage()
                        roles = dict(roles)
                        roles["temperature"] = temperature
                        plant["roles"] = roles
                migrated_temperature.append(plant)
            data["plants"] = migrated_temperature

        if (
            old_major_version == 1
            and old_minor_version < _MINOR_STRESS_THRESHOLD_OVERRIDES
        ):
            # Minor 9 adds a per-plant stress override map for the six
            # remaining non-moisture stress binaries. Every persisted role config
            # for humidity, illuminance, battery, conductivity,
            # soil_temperature, and co2 is re-round-tripped so it carries
            # the explicit all-``null`` override map; effective threshold
            # values are unchanged.
            role_migrators: tuple[tuple[str, Any], ...] = (
                ("humidity", HumidityConfig),
                ("illuminance", IlluminanceConfig),
                ("battery", BatteryConfig),
                ("conductivity", ConductivityConfig),
                ("soil_temperature", SoilTemperatureConfig),
                ("co2", Co2Config),
            )
            migrated_stress: list[Any] = []
            for raw_plant in data.get("plants", []):
                if not isinstance(raw_plant, dict):
                    migrated_stress.append(raw_plant)
                    continue
                plant = dict(raw_plant)
                roles = plant.get("roles")
                if isinstance(roles, dict):
                    roles = dict(roles)
                    changed = False
                    for role_key, config_cls in role_migrators:
                        role_raw = roles.get(role_key)
                        if isinstance(role_raw, dict):
                            roles[role_key] = config_cls.from_storage(
                                role_raw
                            ).as_storage()
                            changed = True
                    if changed:
                        plant["roles"] = roles
                migrated_stress.append(plant)
            data["plants"] = migrated_stress

        # Minor 10 changes creation gating but adds no historical assignment
        # field. An empty source list in an older minor may belong to a role
        # assigned and cleared before upgrade. Registry entries remain intact.

        if old_major_version == 1 and old_minor_version < _MINOR_CARE_EVENTS:
            for plant in data["plants"]:
                if isinstance(plant, dict):
                    if "care_events" in plant:
                        raise SmartPlantsInvalidStorageError(
                            "older storage cannot contain care events"
                        )
                    plant["care_events"] = []

        if old_major_version == 1 and old_minor_version < _MINOR_CARE_TASKS:
            # Minor 12 adds per-plant care tasks and an optional rest period,
            # and links care events to tasks (care event schema 2). Existing
            # plants start with no tasks and no rest period; existing events
            # keep every field and gain an empty task link. Events in any
            # other schema are left untouched so the strict load rejects them.
            for plant in data["plants"]:
                if not isinstance(plant, dict):
                    continue
                if "care_tasks" in plant or "rest_period" in plant:
                    raise SmartPlantsInvalidStorageError(
                        "older storage cannot contain care tasks or a rest period"
                    )
                plant["care_tasks"] = []
                plant["rest_period"] = None
                events = plant.get("care_events")
                if isinstance(events, list):
                    plant["care_events"] = [
                        {**event, "schema_version": 2, "task_id": None}
                        if isinstance(event, dict)
                        and "task_id" not in event
                        and event.get("schema_version") == _LEGACY_CARE_EVENT_SCHEMA
                        and type(event.get("schema_version")) is int
                        else event
                        for event in events
                    ]

        if old_major_version == 1 and old_minor_version < _MINOR_SPECIES_CARE_RANGES:
            # Minor 13 keeps a species temperature range, a survival
            # temperature, and per-language common names in the snapshot.
            # Existing snapshots predate them and start empty. A snapshot that
            # already carries one of the keys cannot come from an older minor,
            # so the load fails closed instead of guessing.
            for plant in data["plants"]:
                species = plant.get("species") if isinstance(plant, dict) else None
                snapshot = (
                    species.get("snapshot") if isinstance(species, dict) else None
                )
                if not isinstance(snapshot, dict):
                    continue
                if any(key in snapshot for key in _SPECIES_CARE_RANGE_KEYS):
                    raise SmartPlantsInvalidStorageError(
                        "older storage cannot contain species care ranges"
                    )
                snapshot.update(
                    min_temperature=None,
                    max_temperature=None,
                    survival_min_temperature=None,
                    common_names={},
                )

        if old_major_version == 1 and old_minor_version < _MINOR_READING_CARE_TASKS:
            # Minor 14 adds the reading schedule kind and the winter
            # protection task type. Existing tasks are unchanged. A task that
            # already uses either cannot come from an older minor, so the
            # load fails closed instead of guessing.
            for plant in data["plants"]:
                tasks = plant.get("care_tasks") if isinstance(plant, dict) else None
                for task in tasks if isinstance(tasks, list) else ():
                    if not isinstance(task, dict):
                        continue
                    schedule = task.get("schedule")
                    if task.get("type") == "winter_protection" or (
                        isinstance(schedule, dict) and schedule.get("kind") == "reading"
                    ):
                        raise SmartPlantsInvalidStorageError(
                            "older storage cannot contain reading care tasks "
                            "or winter protection tasks"
                        )

        if old_major_version == 1 and old_minor_version < _MINOR_ALERT_SNOOZE:
            # Minor 15 records when an alert snooze ends. Existing plants are
            # not snoozed. Earlier branches may re-serialize a plant, which
            # adds an empty snooze; a set snooze cannot come from an older
            # minor, so the load fails closed instead of guessing.
            for plant in data["plants"]:
                if not isinstance(plant, dict):
                    continue
                if plant.get("snoozed_until") is not None:
                    raise SmartPlantsInvalidStorageError(
                        "older storage cannot contain an alert snooze"
                    )
                plant["snoozed_until"] = None

        if old_major_version == 1 and old_minor_version < _MINOR_FORECAST_READINGS:
            # Minor 16 adds the weather forecast as a reading task source.
            # Existing tasks are unchanged. A task that already reads a
            # forecast cannot come from an older minor, so the load fails
            # closed instead of guessing.
            for plant in data["plants"]:
                tasks = plant.get("care_tasks") if isinstance(plant, dict) else None
                for task in tasks if isinstance(tasks, list) else ():
                    schedule = task.get("schedule") if isinstance(task, dict) else None
                    source = (
                        schedule.get("source") if isinstance(schedule, dict) else None
                    )
                    if isinstance(source, dict) and "forecast" in source:
                        raise SmartPlantsInvalidStorageError(
                            "older storage cannot contain forecast reading tasks"
                        )

        if old_major_version == 1 and old_minor_version < _MINOR_PEST_CONTROL:
            # Minor 17 adds the pest control care event kind. Existing events
            # are unchanged. An event of that kind cannot come from an older
            # minor, so the load fails closed instead of guessing.
            for plant in data["plants"]:
                events = plant.get("care_events") if isinstance(plant, dict) else None
                for event in events if isinstance(events, list) else ():
                    if isinstance(event, dict) and event.get("kind") == "pest_control":
                        raise SmartPlantsInvalidStorageError(
                            "older storage cannot contain pest control care events"
                        )

        if old_major_version == 1 and old_minor_version < _MINOR_PLANT_ARCHIVE:
            # Minor 18 adds the collection of retired plants. Older storage
            # has none; one that claims some is not trusted.
            if data.get("archived_plants", []) != []:
                raise SmartPlantsInvalidStorageError(
                    "older storage cannot contain retired plants"
                )
            data["archived_plants"] = []

        if old_major_version == 1 and old_minor_version < _MINOR_STALE_AFTER_DEFAULTS:
            # Minor 19 raises the default staleness window to a day, and to
            # seven days for the battery, because sensors that send nothing
            # while their value stays the same went stale after the old six
            # hours although they worked. A reading still on the old default
            # moves to its new default; any other value was chosen and stays.
            for plant in data["plants"]:
                roles = plant.get("roles") if isinstance(plant, dict) else None
                if not isinstance(roles, dict):
                    continue
                for role, config in roles.items():
                    if not isinstance(config, dict):
                        continue
                    stale_after = config.get("stale_after_seconds")
                    if (
                        type(stale_after) is int
                        and stale_after == _LEGACY_DEFAULT_STALE_AFTER_SECONDS
                    ):
                        config["stale_after_seconds"] = (
                            DEFAULT_BATTERY_STALE_AFTER_SECONDS
                            if role == "battery"
                            else DEFAULT_STALE_AFTER_SECONDS
                        )

        if (
            old_major_version == 1
            and old_minor_version < _MINOR_STRESS_THRESHOLD_DEFAULTS
        ):
            # Minor 20 lets a species supply the temperature and air
            # humidity problem thresholds. Existing plants have none from a
            # species and keep the built-in values they used so far; a
            # species refresh brings in the species values.
            for plant in data["plants"]:
                roles = plant.get("roles") if isinstance(plant, dict) else None
                if not isinstance(roles, dict):
                    continue
                for role in ("temperature", "humidity"):
                    config = roles.get(role)
                    if isinstance(config, dict):
                        config.setdefault("species_defaults", {})
        if old_major_version == 1 and old_minor_version < _MINOR_DETECTED_WATERING:
            # Minor 21 lets a plant log a watering when its soil moisture
            # jumps. Existing plants keep logging waterings only by hand, so
            # they get detection off; new plants follow their placement.
            # A detected watering, with the "sensor" provenance, or a choice
            # for the plant cannot come from an older minor.
            for plant in data["plants"]:
                if not isinstance(plant, dict):
                    continue
                if plant.get("watering_detection") is not None:
                    raise SmartPlantsInvalidStorageError(
                        "older storage cannot contain watering detection"
                    )
                plant["watering_detection"] = False
                events = plant.get("care_events")
                if isinstance(events, list) and any(
                    isinstance(event, dict) and event.get("provenance") == "sensor"
                    for event in events
                ):
                    raise SmartPlantsInvalidStorageError(
                        "older storage cannot contain detected waterings"
                    )
            # Retired plants keep the choice for a restore, the same as the
            # plants that existed before.
            for archived in data.get("archived_plants", []):
                if not isinstance(archived, dict):
                    continue
                if archived.get("watering_detection") is not None:
                    raise SmartPlantsInvalidStorageError(
                        "older storage cannot contain watering detection"
                    )
                archived["watering_detection"] = False

        if old_major_version == 1 and old_minor_version < _MINOR_WINTER_THRESHOLDS:
            # Minor 22 adds winter values: thresholds that replace the normal
            # ones during the rest period or in dormant storage. Existing
            # plants have none. Winter values cannot come from an older
            # minor, so the load fails closed instead of guessing.
            for plant in data["plants"]:
                if not isinstance(plant, dict):
                    continue
                if plant.get("winter_thresholds") is not None:
                    raise SmartPlantsInvalidStorageError(
                        "older storage cannot contain winter values"
                    )
                plant["winter_thresholds"] = None

        if old_major_version == 1 and old_minor_version < _MINOR_CARE_PHOTOS:
            # Minor 23 lets a care entry name its photos. Older storage has
            # none, and a photo list cannot come from an older minor, so the
            # load fails closed instead of guessing which files belong to it.
            archived = data.get("archived_plants")
            records = [
                *data["plants"],
                *(archived if isinstance(archived, list) else []),
            ]
            for record in records:
                events = record.get("care_events") if isinstance(record, dict) else None
                if isinstance(events, list) and any(
                    isinstance(event, dict) and "photos" in event for event in events
                ):
                    raise SmartPlantsInvalidStorageError(
                        "older storage cannot contain care photos"
                    )

        if old_major_version == 1 and old_minor_version < _MINOR_WATER_PRESENCE:
            # Optional role. Older records stay unconfigured, including archived plants.
            for record in [*data["plants"], *(data.get("archived_plants") or [])]:
                if isinstance(record, dict) and "water_presence" in (
                    record.get("roles") or {}
                ):
                    raise SmartPlantsInvalidStorageError(
                        "Unexpected legacy water presence role"
                    )

        if old_major_version == 1 and old_minor_version < _MINOR_RAIN_REACH:
            _keep_watering_detection_off(data)

        # Home Assistant writes the result back right after this returns.
        # Check it first, so storage that fails to migrate never replaces
        # the backup of the last inventory that converted cleanly.
        _snapshot_from_payload(data, require_roles=True, size_limit=_load_size_limit())
        await self._async_write_backup(
            old_major_version, old_minor_version, original_data
        )
        return data


def _keep_watering_detection_off(data: dict[str, Any]) -> None:
    """
    Turn detection off where following the placement would now turn it on.

    From minor 25 on, a plant that follows its placement logs waterings
    wherever rain can't reach it, not only indoors and in a greenhouse.
    Detection writes to the care history by itself, so it never starts for a
    plant that existed before: a plant it was off for gets its own "off".
    Every other plant, and every stored placement, stays as it is.

    A changed plant gets a new revision, like after any other change. A panel
    that was open during the update then reads the plant again instead of
    saving "follow the placement" back. A pending operation that waits for the
    plant's revision moves along with it.
    """
    changed: dict[str, int] = {}
    archived = data.get("archived_plants")
    for record in [*data["plants"], *(archived if isinstance(archived, list) else [])]:
        if (
            not isinstance(record, dict)
            or record.get("watering_detection") is not None
            or record.get("placement") is None
        ):
            continue
        try:
            placement = PlantPlacement.from_storage(record["placement"])
        except ValueError:
            continue  # The check of the migrated inventory reports it.
        if (
            placement.mode in _DETECTION_PLACEMENTS_BEFORE_RAIN_REACH
            or rain_reach(placement) != "covered"
        ):
            continue
        record["watering_detection"] = False
        if _is_pure_int(record.get("revision")) and isinstance(record.get("id"), str):
            changed[record["id"]] = record["revision"]
            record["revision"] += 1
    operations = data.get("pending_operations")
    for operation in operations if isinstance(operations, list) else ():
        if not isinstance(operation, dict):
            continue
        plant_id = operation.get("plant_id")
        if (
            isinstance(plant_id, str)
            and plant_id in changed
            and operation.get("expected_revision") == changed[plant_id]
        ):
            operation["expected_revision"] += 1


def _is_valid_minor_six_manual_species(value: object) -> bool:
    """Recognize only the documented minor-6 manual species shape."""
    if not isinstance(value, dict) or set(value) != {"provider", "snapshot"}:
        return False
    snapshot = value.get("snapshot")
    if value.get("provider") != "manual" or not isinstance(snapshot, dict):
        return False
    if not set(snapshot) <= {"common_name", "latin_name", "category"}:
        return False
    return all(
        item is None
        or (
            isinstance(item, str)
            and bool(item)
            and len(item) <= _LEGACY_SPECIES_TEXT_MAX
        )
        for item in snapshot.values()
    )


class SmartPlantsStore:
    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        self._store = _SmartPlantsHAStore(
            hass,
            STORE_VERSION,
            STORAGE_KEY,
            atomic_writes=True,
            minor_version=STORE_MINOR_VERSION,
        )
        # Size of the inventory file as last loaded or confirmed written, in
        # the measure the size limit uses. None until either happened.
        self._size_on_disk: int | None = None

    @property
    def path(self) -> str:
        return str(self._store.path)

    async def async_load(self) -> InventorySnapshot:
        path = self._store.path
        had_file = await self._hass.async_add_executor_job(os.path.isfile, path)
        self._store._last_write_error = None  # noqa: SLF001
        try:
            stored = await self._store.async_load()
        except HomeAssistantError as err:
            # HA raises UnsupportedStorageVersionError before our Store
            # subclass migrate hook runs when the on-disk major version is
            # newer than what we support. Translate to the integration's own
            # exception hierarchy so callers only need to handle one kind.
            raise SmartPlantsUnsupportedStorageError(str(err)) from err
        migration_write_error: BaseException | None = self._store._last_write_error  # noqa: SLF001
        if migration_write_error is not None:
            self._store._last_write_error = None  # noqa: SLF001
            raise SmartPlantsStorageError(
                f"Smart Plants failed to persist migrated storage: "
                f"{migration_write_error}"
            ) from migration_write_error
        if stored is None:
            if had_file:
                # HA quarantined a malformed file and returned None. Never
                # authorize an empty snapshot on top of that: fail loudly.
                raise SmartPlantsInvalidStorageError(
                    "Smart Plants storage file was quarantined as corrupt; "
                    "refusing to fall back to an empty inventory"
                )
            try:
                corrupt_marker = await self._hass.async_add_executor_job(
                    _has_corrupt_sibling, path
                )
            except OSError as err:
                raise SmartPlantsStorageError(
                    "Smart Plants could not inspect storage corruption markers"
                ) from err
            if corrupt_marker:
                raise SmartPlantsInvalidStorageError(
                    "Smart Plants storage file was previously quarantined as corrupt"
                )
            return InventorySnapshot.empty()
        snapshot, size = _snapshot_and_size_from_payload(
            stored, require_roles=True, size_limit=_load_size_limit()
        )
        self._size_on_disk = size
        return snapshot

    def _save_size_limit(self, *, reserve: bool) -> int:
        """
        Return the largest payload a save may write.

        A migration can leave the file over the limit. A change the user
        makes may then keep the file at its size or shrink it, so deleting
        entries works and brings the file back under the limit; under the
        limit, the strict limit applies. A bookkeeping save that finishes an
        accepted change (``reserve``) may use the whole reserve the loader
        accepts, so a removal or a startup replay can always complete and
        never writes a file that fails to load.
        """
        if reserve:
            return _load_size_limit()
        return max(_INVENTORY_MAX_BYTES, self._size_on_disk or 0)

    async def async_save(
        self, snapshot: InventorySnapshot, *, reserve: bool = False
    ) -> None:
        # HA's Store swallows WriteError/SerializationError inside
        # _async_handle_write_data. Our subclass captures the exception on
        # _last_write_error; reset it before the save and re-raise it as
        # our own error if the write failed, so the manager never publishes
        # a snapshot that is not durable on disk.
        if self._hass.state is CoreState.stopping:
            raise SmartPlantsStorageError(
                "Smart Plants cannot persist mutations while Home Assistant is stopping"
            )
        payload = snapshot.as_storage()
        # Refuse a snapshot the loader would reject, so a save can never
        # leave storage that makes the next setup fail. Running the loader
        # itself keeps both sides of every invariant in one place. A large
        # inventory takes tens of milliseconds to check, so it runs in the
        # executor; nothing else holds a reference to the fresh payload.
        try:
            _, size = await self._hass.async_add_executor_job(
                partial(
                    _snapshot_and_size_from_payload,
                    payload,
                    require_roles=True,
                    size_limit=self._save_size_limit(reserve=reserve),
                )
            )
        except _SmartPlantsPendingLimitError as err:
            raise SmartPlantsPendingOperationsFullError from err
        except _SmartPlantsStorageLimitError as err:
            raise SmartPlantsStorageFullError(str(err)) from err
        except SmartPlantsInvalidStorageError as err:
            raise SmartPlantsStorageError(
                f"Smart Plants refused to save storage it could not load: {err}"
            ) from err
        self._store._last_write_error = None  # noqa: SLF001
        await self._store.async_save(payload)
        # Read through a fresh reference so mypy does not treat the attribute
        # as still-narrowed to None from the assignment above; the executor
        # thread may mutate it while ``async_save`` is awaited.
        write_error: BaseException | None = self._store._last_write_error  # noqa: SLF001
        if write_error is not None:
            self._store._last_write_error = None  # noqa: SLF001
            raise SmartPlantsStorageError(
                f"Smart Plants failed to persist snapshot: {write_error}"
            ) from write_error
        self._size_on_disk = size

    async def async_remove(self) -> None:
        await self._store.async_remove()
        self._size_on_disk = None


async def async_remove_storage(hass: HomeAssistant) -> None:
    """
    Remove the persisted Smart Plants files, if any.

    Uses fresh HA Store instances instead of a full manager so removal
    cannot be raced by an old, still-referenced manager finishing a
    pending write and recreating the file.
    """
    await Store(hass, STORE_VERSION, STORAGE_KEY).async_remove()
    await Store(hass, STORE_VERSION, STORAGE_BACKUP_KEY).async_remove()
    await Store(
        hass, READING_STATE_STORAGE_VERSION, READING_STATE_STORAGE_KEY
    ).async_remove()


# Sensor-driven changes arrive in bursts; batch their writes.
READING_STATE_SAVE_DELAY: Final = 10


@dataclass(frozen=True, slots=True)
class ReadingTimestamps:
    """When a reading care task last became due and was last re-armed (UTC)."""

    triggered_at: str | None = None
    rearmed_at: str | None = None

    @classmethod
    def from_storage(cls, data: object) -> ReadingTimestamps:
        if not isinstance(data, dict) or set(data) != {"triggered_at", "rearmed_at"}:
            raise ValueError("reading state entry has invalid fields")
        for key in ("triggered_at", "rearmed_at"):
            if data[key] is not None:
                parse_utc_timestamp(data[key], key)
        return cls(triggered_at=data["triggered_at"], rearmed_at=data["rearmed_at"])

    def as_storage(self) -> dict[str, Any]:
        return {"triggered_at": self.triggered_at, "rearmed_at": self.rearmed_at}

    @property
    def empty(self) -> bool:
        return self.triggered_at is None and self.rearmed_at is None


class ReadingStateStore:
    """
    Persist the runtime state of reading care tasks.

    The state lives in its own file so that a sensor reading never writes the
    inventory or changes a plant revision. Losing it is harmless: a missing
    or unreadable file means every reading task is armed and not due.
    """

    def __init__(self, hass: HomeAssistant) -> None:
        self._store: Store[dict[str, Any]] = Store(
            hass,
            READING_STATE_STORAGE_VERSION,
            READING_STATE_STORAGE_KEY,
            atomic_writes=True,
        )
        self._data: dict[str, ReadingTimestamps] = {}

    async def async_load(self) -> dict[str, ReadingTimestamps]:
        try:
            stored = await self._store.async_load()
        except Exception:  # noqa: BLE001 - any failure falls back to empty
            _LOGGER.warning(
                "Smart Plants could not read the reading care task state; "
                "every reading care task starts armed and not due"
            )
            return {}
        if stored is None:
            return {}
        tasks = stored.get("tasks") if isinstance(stored, dict) else None
        if not isinstance(tasks, dict):
            _LOGGER.warning(
                "Smart Plants reading care task state is malformed; "
                "every reading care task starts armed and not due"
            )
            return {}
        result: dict[str, ReadingTimestamps] = {}
        for task_id, entry in tasks.items():
            try:
                validate_task_id(task_id)
                timestamps = ReadingTimestamps.from_storage(entry)
            except ValueError:
                _LOGGER.warning(
                    "Smart Plants dropped a malformed reading care task state entry"
                )
                continue
            if not timestamps.empty:
                result[task_id] = timestamps
        return result

    def async_schedule_save(self, data: dict[str, ReadingTimestamps]) -> None:
        """Write ``data`` a few seconds from now, batching later changes."""
        self._data = dict(data)
        self._store.async_delay_save(self._payload, READING_STATE_SAVE_DELAY)

    async def async_save_now(self, data: dict[str, ReadingTimestamps]) -> None:
        self._data = dict(data)
        await self._store.async_save(self._payload())

    def _payload(self) -> dict[str, Any]:
        return {
            "tasks": {
                task_id: timestamps.as_storage()
                for task_id, timestamps in sorted(self._data.items())
            }
        }


def _strip_legacy_envelope(data: object) -> dict[str, Any]:
    # Legacy dev payloads wrapped the inventory in
    # ``{"store_version": ..., "inventory": ...}``. Current payloads are the
    # flat inventory dict, and HA Store metadata is the single source of
    # version truth.
    if not isinstance(data, dict):
        raise SmartPlantsInvalidStorageError("Smart Plants storage root is invalid")

    inner = data.get("inventory")
    if isinstance(inner, dict) and "store_version" in data:
        return dict(inner)
    return dict(data)


def _snapshot_from_payload(
    data: object, *, require_roles: bool = False, size_limit: int | None = None
) -> InventorySnapshot:
    """Return the snapshot ``data`` holds; see ``_snapshot_and_size_from_payload``."""
    return _snapshot_and_size_from_payload(
        data, require_roles=require_roles, size_limit=size_limit
    )[0]


def _snapshot_and_size_from_payload(  # noqa: PLR0912
    data: object, *, require_roles: bool = False, size_limit: int | None = None
) -> tuple[InventorySnapshot, int]:
    """
    Validate ``data`` and return its snapshot and encoded size.

    ``size_limit`` defaults to the strict limit a fresh save may write.
    """
    inventory = _strip_legacy_envelope(data)
    try:
        encoded_size = _encoded_inventory_size(inventory)
    except (RecursionError, TypeError, ValueError) as err:
        raise SmartPlantsInvalidStorageError(
            "Smart Plants storage must be JSON serializable"
        ) from err
    if size_limit is None:
        size_limit = _INVENTORY_MAX_BYTES
    if encoded_size > size_limit:
        raise _SmartPlantsStorageLimitError(
            "Smart Plants storage exceeds its size limit"
        )

    revision = inventory.get("revision")
    plants = inventory.get("plants")
    pending_operations = inventory.get("pending_operations")
    tombstones = inventory.get("tombstones")

    if not _is_pure_int(revision) or revision < 0:
        raise SmartPlantsInvalidStorageError("Smart Plants revision is invalid")
    if not isinstance(plants, list):
        raise SmartPlantsInvalidStorageError(
            "Smart Plants plants collection is invalid"
        )
    if not isinstance(pending_operations, list):
        raise SmartPlantsInvalidStorageError(
            "Smart Plants pending operations are invalid"
        )
    if not isinstance(tombstones, list):
        raise SmartPlantsInvalidStorageError("Smart Plants tombstones are invalid")
    if len(pending_operations) > COLLECTION_MAX_COUNT:
        raise _SmartPlantsPendingLimitError(
            "Smart Plants collection size limit exceeded"
        )
    if any(
        len(collection) > COLLECTION_MAX_COUNT for collection in (plants, tombstones)
    ):
        raise _SmartPlantsStorageLimitError(
            "Smart Plants collection size limit exceeded"
        )

    plant_records: dict[str, PlantRecord] = {}
    for plant_data in plants:
        try:
            plant = PlantRecord.from_storage(plant_data, require_roles=require_roles)
        except ValueError as err:
            raise SmartPlantsInvalidStorageError(str(err)) from err
        if plant.id in plant_records:
            raise SmartPlantsInvalidStorageError("duplicate Smart Plants plant id")
        plant_records[plant.id] = plant

    pending_records: list[PendingOperation] = []
    for op in pending_operations:
        try:
            pending_records.append(PendingOperation.from_storage(op))
        except ValueError as err:
            raise SmartPlantsInvalidStorageError(str(err)) from err

    tombstone_records: list[Tombstone] = []
    for entry in tombstones:
        try:
            tombstone_records.append(Tombstone.from_storage(entry))
        except ValueError as err:
            raise SmartPlantsInvalidStorageError(str(err)) from err

    live_ids = set(plant_records)
    conflicting_tombstone = next(
        (entry.plant_id for entry in tombstone_records if entry.plant_id in live_ids),
        None,
    )
    if conflicting_tombstone is not None:
        raise SmartPlantsInvalidStorageError(
            f"plant {conflicting_tombstone!r} cannot also have a tombstone"
        )

    archived_records = _archived_from_payload(
        inventory.get("archived_plants"), live_ids, require_roles=require_roles
    )

    snapshot = InventorySnapshot(
        revision=revision,
        plants=plant_records,
        pending_operations=tuple(pending_records),
        tombstones=tuple(tombstone_records),
        archived_plants=archived_records,
    )
    return _with_checked_care_photos(snapshot), encoded_size


def _with_checked_care_photos(snapshot: InventorySnapshot) -> InventorySnapshot:
    """Return ``snapshot`` once its care photos hold every invariant."""
    try:
        check_care_photo_invariants(
            snapshot, per_plant=CARE_PHOTO_MAX_PER_PLANT, total=CARE_PHOTO_MAX_TOTAL
        )
    except ValueError as err:
        raise SmartPlantsInvalidStorageError(str(err)) from err
    return snapshot


def _archived_from_payload(
    archived: object, live_ids: set[str], *, require_roles: bool
) -> dict[str, ArchivedPlant]:
    """
    Parse the retired plants and check them against the live plants.

    A retired plant keeps its id so it can come back, so an id may be live
    or retired, never both. A tombstone may name a retired plant while its
    device and entities are still being removed.
    """
    if archived is None and not require_roles:
        return {}
    if not isinstance(archived, list):
        raise SmartPlantsInvalidStorageError(
            "Smart Plants retired plants collection is invalid"
        )
    if len(archived) > COLLECTION_MAX_COUNT:
        raise _SmartPlantsStorageLimitError(
            "Smart Plants collection size limit exceeded"
        )
    records: dict[str, ArchivedPlant] = {}
    for entry in archived:
        try:
            record = ArchivedPlant.from_storage(entry)
        except ValueError as err:
            raise SmartPlantsInvalidStorageError(str(err)) from err
        if record.id in records:
            raise SmartPlantsInvalidStorageError(
                "duplicate Smart Plants retired plant id"
            )
        if record.id in live_ids:
            raise SmartPlantsInvalidStorageError(
                f"plant {record.id!r} cannot be live and retired"
            )
        records[record.id] = record
    return records


def _has_corrupt_sibling(path: str) -> bool:
    """
    Return True if HA has quarantined an earlier copy of ``path``.

    HA names the quarantined file ``<path>.corrupt.<isoformat>`` (see
    ``homeassistant.helpers.storage.Store._async_load_data``), not the bare
    ``<path>.corrupt`` the older HA versions used. Checking for the bare
    name missed every real quarantine and let the loader fall back to an
    empty inventory on a later setup attempt. Match anything that starts
    with the ``<name>.corrupt`` prefix so both the bare form and the
    timestamped form are caught.
    """
    directory = Path(path).parent
    prefix = Path(path).name + ".corrupt"
    try:
        entries = list(directory.iterdir())
    except FileNotFoundError:
        return False
    return any(
        entry.name == prefix or entry.name.startswith(prefix + ".") for entry in entries
    )


def _utcnow_iso() -> str:
    """
    Return the current UTC time in ISO 8601 with a Z suffix.

    Kept module-private so migration and the manager share one canonical
    timestamp shape; tests can freeze time via HA's dt_util patch helpers.
    """
    return dt_util.utcnow().isoformat().replace("+00:00", "Z")
