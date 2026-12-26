"""Smart Plants actions: log_care and skip_care_task."""

from __future__ import annotations

import json
import logging
from datetime import timedelta
from http import HTTPStatus
from pathlib import Path
from typing import Any, cast
from unittest.mock import patch

import pytest
from custom_components.smart_plants import storage as storage_module
from custom_components.smart_plants.const import DOMAIN, SINGLETON_UNIQUE_ID
from custom_components.smart_plants.manager import (
    PlantChange,
    SmartPlantsManager,
    care_event_change,
    skip_task_change,
    snooze_change,
)
from custom_components.smart_plants.models import PlantRecord
from custom_components.smart_plants.overview import plant_overview
from custom_components.smart_plants.schema_library import vol
from custom_components.smart_plants.services import (
    SERVICE_GET_CARE_HISTORY,
    SERVICE_GET_CARE_PLAN,
    SERVICE_GET_REPORT,
    SERVICE_LOG_CARE,
    SERVICE_SKIP_CARE_TASK,
    SERVICE_SNOOZE,
    SERVICE_UNSNOOZE,
    async_setup_services,
)
from custom_components.smart_plants.storage import SmartPlantsPendingOperationsFullError
from homeassistant.auth.const import GROUP_ID_ADMIN, GROUP_ID_USER
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import Context, HomeAssistant
from homeassistant.exceptions import (
    HomeAssistantError,
    ServiceValidationError,
    Unauthorized,
)
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.script import Script
from homeassistant.helpers.translation import async_get_translations
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from homeassistant.util.yaml import parse_yaml
from pytest_homeassistant_custom_component.common import MockConfigEntry, MockUser
from pytest_homeassistant_custom_component.typing import (
    ClientSessionGenerator,
    WebSocketGenerator,
)

from tests.helpers import plant_device

INTERVAL = {
    "kind": "interval",
    "every": 4,
    "unit": "weeks",
    "growing_season_only": False,
}


async def _setup(hass: HomeAssistant) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, data={}, unique_id=SINGLETON_UNIQUE_ID)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


def _manager(entry: MockConfigEntry) -> SmartPlantsManager:
    manager: SmartPlantsManager = entry.runtime_data.manager
    return manager


async def _plant(hass: HomeAssistant, entry: MockConfigEntry, name: str) -> str:
    plant = await _manager(entry).async_create_plant(name=name)
    await hass.async_block_till_done()
    return plant.id


def _device_id(hass: HomeAssistant, plant_id: str) -> str:
    device = plant_device(dr.async_get(hass), plant_id)
    assert device is not None
    return device.id


async def _task(
    hass: HomeAssistant,
    entry: MockConfigEntry,
    plant_id: str,
    task_type: str = "fertilize",
) -> tuple[str, str]:
    """Create a care task and its due entity; return (task_id, entity_id)."""
    manager = _manager(entry)
    plant = manager.get_plant(plant_id)
    _updated, task = await manager.async_create_care_task(
        plant_id,
        expected_revision=plant.revision,
        task_type=task_type,
        name="Mist leaves" if task_type == "custom" else None,
        schedule=INTERVAL,
        instructions=None,
        baseline_done_on=None,
    )
    registry_entry = er.async_get(hass).async_get_or_create(
        "binary_sensor",
        DOMAIN,
        f"{DOMAIN}:{plant_id}:care_task:{task.id}:due",
        config_entry=entry,
        suggested_object_id=f"{plant.name}_{task_type}_due",
    )
    return task.id, registry_entry.entity_id


def _plant_record(entry: MockConfigEntry, plant_id: str) -> PlantRecord:
    return _manager(entry).get_plant(plant_id)


async def _call(hass: HomeAssistant, service: str, data: dict[str, Any]) -> None:
    await hass.services.async_call(DOMAIN, service, data, blocking=True)


async def _expect_error(
    hass: HomeAssistant, service: str, data: dict[str, Any], key: str
) -> ServiceValidationError:
    with pytest.raises(ServiceValidationError) as info:
        await _call(hass, service, data)
    assert info.value.translation_domain == DOMAIN
    assert info.value.translation_key == key
    return info.value


# --- Registration -----------------------------------------------------------


async def test_actions_are_registered_once_and_survive_reload(
    hass: HomeAssistant,
) -> None:
    with patch(
        "custom_components.smart_plants.async_setup_services",
        wraps=async_setup_services,
    ) as setup_services:
        entry = await _setup(hass)
        assert await hass.config_entries.async_reload(entry.entry_id)
        await hass.async_block_till_done()

    assert setup_services.call_count == 1
    assert set(hass.services.async_services_for_domain(DOMAIN)) == {
        SERVICE_LOG_CARE,
        SERVICE_SKIP_CARE_TASK,
        SERVICE_SNOOZE,
        SERVICE_UNSNOOZE,
        SERVICE_GET_CARE_HISTORY,
        SERVICE_GET_CARE_PLAN,
        SERVICE_GET_REPORT,
    }

    plant_id = await _plant(hass, entry, "Aloe")
    await _call(
        hass,
        SERVICE_LOG_CARE,
        {"device_id": _device_id(hass, plant_id), "kind": "watering"},
    )
    assert len(_plant_record(entry, plant_id).care_events) == 1


async def test_actions_stay_registered_after_unload_and_report_not_loaded(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    _task_id, entity_id = await _task(hass, entry, plant_id)
    device_id = _device_id(hass, plant_id)
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()

    assert hass.services.has_service(DOMAIN, SERVICE_LOG_CARE)
    assert hass.services.has_service(DOMAIN, SERVICE_SKIP_CARE_TASK)
    await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"device_id": device_id, "kind": "watering"},
        "integration_not_loaded",
    )
    await _expect_error(
        hass,
        SERVICE_SKIP_CARE_TASK,
        {"entity_id": entity_id},
        "integration_not_loaded",
    )


# --- log_care with plant devices -------------------------------------------


async def test_log_watering_for_device_without_revision(
    hass: HomeAssistant, freezer: Any
) -> None:
    now = dt_util.utcnow().replace(microsecond=0)
    freezer.move_to(now)
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    before = _plant_record(entry, plant_id)

    await _call(
        hass,
        SERVICE_LOG_CARE,
        {"device_id": _device_id(hass, plant_id), "kind": "watering"},
    )

    after = _plant_record(entry, plant_id)
    assert after.revision == before.revision + 1
    (event,) = after.care_events
    assert event.kind == "watering"
    assert event.provenance == "automation"
    assert event.task_id is None
    assert event.payload == {"note": None}
    assert dt_util.parse_datetime(event.occurred_at) == now


async def test_logged_watering_pauses_needs_water(
    hass: HomeAssistant, freezer: Any
) -> None:
    entry = await _setup(hass)
    manager = _manager(entry)
    plant = await manager.async_create_plant(name="Aloe")
    hass.states.async_set("sensor.mock_moisture", "10", {"unit_of_measurement": "%"})
    assigned = await manager.async_set_moisture_sources(
        plant.id,
        expected_revision=plant.revision,
        sources=[{"entity_id": "sensor.mock_moisture"}],
    )
    await manager.async_set_moisture_primary(
        plant.id,
        expected_revision=assigned.revision,
        primary_entity_id="sensor.mock_moisture",
    )
    await hass.async_block_till_done()
    controller = manager.get_moisture_controller(plant.id)
    assert controller is not None
    assert controller.current_evaluation.needs_water is True

    now = dt_util.utcnow().replace(microsecond=0)
    freezer.move_to(now)
    await _call(
        hass,
        SERVICE_LOG_CARE,
        {"device_id": _device_id(hass, plant.id), "kind": "watering"},
    )
    await hass.async_block_till_done()

    evaluation = controller.current_evaluation
    assert evaluation.needs_water is False
    assert controller._watering_grace_deadline() == now + timedelta(hours=24)


@pytest.mark.parametrize(
    ("kind", "payload"),
    [
        (
            "fertilizing",
            {"product": None, "amount": None, "unit": None, "note": "Half dose"},
        ),
        ("pruning", {"part": None, "note": "Half dose"}),
        ("repotting", {"container": None, "medium": None, "note": "Half dose"}),
        ("pest_control", {"pest": None, "product": None, "note": "Half dose"}),
        ("task", {"note": "Half dose"}),
        ("note", {"text": "Half dose"}),
    ],
)
async def test_log_other_kinds_for_device(
    hass: HomeAssistant, kind: str, payload: dict[str, Any]
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    occurred = dt_util.now().replace(microsecond=0) - timedelta(days=2)

    await _call(
        hass,
        SERVICE_LOG_CARE,
        {
            "device_id": _device_id(hass, plant_id),
            "kind": kind,
            "occurred_at": occurred.isoformat(),
            "note": "  Half dose  ",
        },
    )

    (event,) = _plant_record(entry, plant_id).care_events
    assert event.kind == kind
    assert event.provenance == "automation"
    assert dict(event.payload) == payload
    assert dt_util.parse_datetime(event.occurred_at) == occurred


async def test_occurred_at_without_zone_is_local_time(
    hass: HomeAssistant,
) -> None:
    await hass.config.async_set_time_zone("Europe/Berlin")
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")

    await _call(
        hass,
        SERVICE_LOG_CARE,
        {
            "device_id": _device_id(hass, plant_id),
            "kind": "watering",
            "occurred_at": "2026-01-10 08:30:00",
        },
    )

    (event,) = _plant_record(entry, plant_id).care_events
    assert event.occurred_at == "2026-01-10T08:30:00+01:00"
    assert event.local_date == "2026-01-10"


async def test_log_care_for_multiple_devices(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    first = await _plant(hass, entry, "Aloe")
    second = await _plant(hass, entry, "Office Aloe")
    first_device = _device_id(hass, first)

    await _call(
        hass,
        SERVICE_LOG_CARE,
        {
            "device_id": [first_device, _device_id(hass, second), first_device],
            "kind": "watering",
        },
    )

    for plant_id in (first, second):
        (event,) = _plant_record(entry, plant_id).care_events
        assert event.provenance == "automation"


async def test_log_care_device_requires_kind(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"device_id": _device_id(hass, plant_id)},
        "kind_required",
    )
    await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"device_id": _device_id(hass, plant_id), "kind": "note", "note": "   "},
        "note_required",
    )
    assert _plant_record(entry, plant_id).care_events == ()


async def test_log_care_rejects_unknown_kind(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    with pytest.raises(vol.Invalid):
        await _call(
            hass,
            SERVICE_LOG_CARE,
            {"device_id": _device_id(hass, plant_id), "kind": "misting"},
        )
    with pytest.raises(vol.Invalid):
        await _call(
            hass,
            SERVICE_LOG_CARE,
            {
                "device_id": _device_id(hass, plant_id),
                "kind": "watering",
                "note": "x" * 501,
            },
        )
    assert _plant_record(entry, plant_id).care_events == ()


async def test_log_care_rejects_future_time(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    future = dt_util.now() + timedelta(hours=1)
    await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {
            "device_id": _device_id(hass, plant_id),
            "kind": "watering",
            "occurred_at": future.isoformat(),
        },
        "future_time",
    )
    assert _plant_record(entry, plant_id).care_events == ()


async def test_log_care_stores_a_slightly_future_time_as_now(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    ahead = dt_util.now() + timedelta(minutes=2)
    await _call(
        hass,
        SERVICE_LOG_CARE,
        {
            "device_id": _device_id(hass, plant_id),
            "kind": "watering",
            "occurred_at": ahead.isoformat(),
        },
    )
    (event,) = _plant_record(entry, plant_id).care_events
    stored = dt_util.parse_datetime(event.occurred_at)
    assert stored is not None
    assert stored <= dt_util.now()
    assert stored > dt_util.now() - timedelta(minutes=1)


async def test_log_care_rejects_disabled_plant(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    device_id = _device_id(hass, plant_id)
    plant = _plant_record(entry, plant_id)
    await _manager(entry).async_disable_plant(
        plant_id, expected_revision=plant.revision
    )
    await hass.async_block_till_done()

    error = await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"device_id": device_id, "kind": "watering"},
        "plant_disabled",
    )
    assert error.translation_placeholders == {"plant": "Aloe"}
    assert _plant_record(entry, plant_id).care_events == ()


async def test_log_care_rejects_unknown_and_foreign_devices(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    other_entry = MockConfigEntry(domain="mock_other")
    other_entry.add_to_hass(hass)
    foreign = dr.async_get(hass).async_get_or_create(
        config_entry_id=other_entry.entry_id,
        identifiers={("mock_other", "lamp")},
        name="Kitchen Lamp",
    )

    await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"device_id": "not-a-device", "kind": "watering"},
        "unknown_care_target",
    )
    error = await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"device_id": foreign.id, "kind": "watering"},
        "invalid_care_target",
    )
    assert error.translation_placeholders == {"target": "Kitchen Lamp"}
    # One bad target rejects the whole call before anything is written.
    await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"device_id": [_device_id(hass, plant_id), foreign.id], "kind": "watering"},
        "invalid_care_target",
    )
    assert _plant_record(entry, plant_id).care_events == ()


async def test_log_care_requires_a_supported_target(hass: HomeAssistant) -> None:
    await _setup(hass)
    await _expect_error(hass, SERVICE_LOG_CARE, {"kind": "watering"}, "no_target")
    await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"area_id": "kitchen", "kind": "watering"},
        "unsupported_target",
    )
    await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"entity_id": "all", "kind": "watering"},
        "unsupported_target",
    )


async def test_log_care_does_not_log_note_text(
    hass: HomeAssistant, caplog: pytest.LogCaptureFixture
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    task_id, entity_id = await _task(hass, entry, plant_id)
    caplog.set_level(logging.DEBUG)

    await _call(
        hass,
        SERVICE_LOG_CARE,
        {
            "device_id": _device_id(hass, plant_id),
            "entity_id": entity_id,
            "note": "Private note text",
            "kind": "fertilizing",
        },
    )

    # Only the integration's own log lines matter here; the test harness
    # dumps the mocked storage contents on its own logger.
    messages = [
        record.getMessage()
        for record in caplog.records
        if record.name.startswith("custom_components.smart_plants")
    ]
    assert any(task_id in message for message in messages)
    assert not any("Private note text" in message for message in messages)


# --- log_care with care task entities --------------------------------------


async def test_log_care_for_task_entity_completes_task(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    task_id, entity_id = await _task(hass, entry, plant_id)

    await _call(hass, SERVICE_LOG_CARE, {"entity_id": entity_id, "note": "Spring"})

    plant = _plant_record(entry, plant_id)
    (event,) = plant.care_events
    assert event.kind == "fertilizing"
    assert event.task_id == task_id
    assert event.provenance == "automation"
    assert event.payload["note"] == "Spring"
    task = plant.care_task(task_id)
    assert task is not None
    assert task.last_done_at is not None


async def test_log_care_picker_offers_task_entities_and_only_plant_devices(
    hass: HomeAssistant,
) -> None:
    """
    The action editor can pick every log_care target, but no other device.

    The UI target picker offers an entity that matches one of the entity
    filters, and a device only when one of its entities matches. So every
    Smart Plants entity in a filtered domain must be the All plants entity
    (no device) or belong to a plant device.
    """
    services = parse_yaml(
        (
            Path(__file__).parents[1] / "custom_components" / DOMAIN / "services.yaml"
        ).read_text(encoding="utf-8")
    )
    assert isinstance(services, dict)
    filters = services["log_care"]["target"]["entity"]
    assert all(item["integration"] == DOMAIN for item in filters)
    domains = {item["domain"] for item in filters}
    assert domains == {"binary_sensor", "sensor", "button"}

    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    manager = _manager(entry)
    await manager.async_create_care_task(
        plant_id,
        expected_revision=manager.get_plant(plant_id).revision,
        task_type="fertilize",
        name=None,
        schedule=INTERVAL,
        instructions=None,
        baseline_done_on=None,
    )
    await hass.async_block_till_done()

    entity_registry = er.async_get(hass)
    entities = [
        item
        for item in er.async_entries_for_config_entry(entity_registry, entry.entry_id)
        if item.domain in domains
    ]
    # The care task's sensors and its Done button are pickable.
    task_entities = [item for item in entities if ":care_task:" in item.unique_id]
    assert {item.domain for item in task_entities} == {
        "binary_sensor",
        "sensor",
        "button",
    }

    plant_device_id = _device_id(hass, plant_id)
    offered_devices = {item.device_id for item in entities if item.device_id}
    assert offered_devices == {plant_device_id}
    (deviceless,) = [item for item in entities if item.device_id is None]
    assert deviceless.unique_id == f"{DOMAIN}:all_plants"


async def test_log_care_for_task_entity_by_registry_id_and_matching_kind(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    task_id, entity_id = await _task(hass, entry, plant_id, "custom")
    registry_entry = er.async_get(hass).async_get(entity_id)
    assert registry_entry is not None

    await _call(
        hass,
        SERVICE_LOG_CARE,
        {"entity_id": [registry_entry.id, entity_id], "kind": "task"},
    )

    (event,) = _plant_record(entry, plant_id).care_events
    assert event.kind == "task"
    assert event.task_id == task_id


async def test_log_care_rejects_kind_that_does_not_match_task(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    _task_id, entity_id = await _task(hass, entry, plant_id)

    error = await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"entity_id": entity_id, "kind": "watering"},
        "kind_mismatch",
    )
    assert error.translation_placeholders == {
        "target": entity_id,
        "kind": "watering",
        "task_kind": "fertilizing",
    }
    assert _plant_record(entry, plant_id).care_events == ()


async def test_log_care_for_tasks_of_several_plants_and_a_device(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    first = await _plant(hass, entry, "Aloe")
    second = await _plant(hass, entry, "Office Aloe")
    _first_task, first_entity = await _task(hass, entry, first)
    second_task, second_entity = await _task(hass, entry, second)

    await _call(
        hass,
        SERVICE_LOG_CARE,
        {
            "entity_id": [first_entity, second_entity],
            "device_id": _device_id(hass, second),
            "kind": "fertilizing",
        },
    )

    assert len(_plant_record(entry, first).care_events) == 1
    second_events = _plant_record(entry, second).care_events
    assert sorted(str(event.task_id) for event in second_events) == sorted(
        ["None", second_task]
    )
    assert {event.provenance for event in second_events} == {"automation"}


async def test_log_care_returns_the_created_events(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    first = await _plant(hass, entry, "Aloe")
    second = await _plant(hass, entry, "Office Aloe")
    second_task, second_entity = await _task(hass, entry, second)

    response = await hass.services.async_call(
        DOMAIN,
        SERVICE_LOG_CARE,
        {
            "device_id": [_device_id(hass, first), _device_id(hass, second)],
            "entity_id": second_entity,
            "kind": "fertilizing",
        },
        blocking=True,
        return_response=True,
    )

    assert response is not None
    events = cast("list[dict[str, Any]]", response["events"])
    stored = {
        event.id: (plant_id, event)
        for plant_id in (first, second)
        for event in _plant_record(entry, plant_id).care_events
    }
    assert len(events) == len(stored) == 3
    for row in events:
        plant_id, event = stored[row["event_id"]]
        assert row == {
            "plant_id": plant_id,
            "event_id": event.id,
            "kind": "fertilizing",
            "occurred_at": event.occurred_at,
            "task_id": event.task_id,
        }
    assert [row["task_id"] for row in events if row["plant_id"] == second] == [
        None,
        second_task,
    ]


async def test_log_care_without_response_returns_nothing(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")

    response = await hass.services.async_call(
        DOMAIN,
        SERVICE_LOG_CARE,
        {"device_id": _device_id(hass, plant_id), "kind": "watering"},
        blocking=True,
    )

    assert response is None
    assert len(_plant_record(entry, plant_id).care_events) == 1


# --- log_care with plant entities ------------------------------------------

ALL_PLANTS = "binary_sensor.smart_plants_all_plants"
TARGET_HINT = "Choose a plant, one of its entities or a care task entity."


def _plant_entity(entry: MockConfigEntry, plant_id: str, role: str) -> str:
    entity = _manager(entry).get_entity("binary_sensor", plant_id, role)
    assert entity is not None
    entity_id: str = entity.entity_id
    return entity_id


async def test_log_care_for_plant_entity_logs_care(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    first = await _plant(hass, entry, "Aloe")
    second = await _plant(hass, entry, "Office Aloe")
    needs_water = _plant_entity(entry, first, "needs_water")
    # The registry id of an entity counts like its entity ID.
    registry_entry = er.async_get(hass).async_get(
        _plant_entity(entry, second, "sensor_stale")
    )
    assert registry_entry is not None

    await _call(
        hass,
        SERVICE_LOG_CARE,
        {"entity_id": [needs_water, registry_entry.id], "kind": "watering"},
    )

    for plant_id in (first, second):
        (event,) = _plant_record(entry, plant_id).care_events
        assert event.kind == "watering"
        assert event.task_id is None
        assert event.provenance == "automation"


async def test_log_care_for_plant_entity_requires_kind(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    needs_water = _plant_entity(entry, plant_id, "needs_water")

    await _expect_error(
        hass, SERVICE_LOG_CARE, {"entity_id": needs_water}, "kind_required"
    )
    await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"entity_id": needs_water, "kind": "note", "note": "   "},
        "note_required",
    )
    assert _plant_record(entry, plant_id).care_events == ()


async def test_log_care_for_device_and_entities_of_one_plant_logs_once(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")

    response = await hass.services.async_call(
        DOMAIN,
        SERVICE_LOG_CARE,
        {
            "device_id": _device_id(hass, plant_id),
            "entity_id": [
                _plant_entity(entry, plant_id, "needs_water"),
                _plant_entity(entry, plant_id, "sensor_stale"),
            ],
            "kind": "pruning",
        },
        blocking=True,
        return_response=True,
    )

    (event,) = _plant_record(entry, plant_id).care_events
    assert event.kind == "pruning"
    assert response is not None
    events = cast("list[dict[str, Any]]", response["events"])
    assert [row["event_id"] for row in events] == [event.id]


async def test_log_care_for_plant_entity_and_task_entity(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    first = await _plant(hass, entry, "Aloe")
    second = await _plant(hass, entry, "Office Aloe")
    task_id, task_entity = await _task(hass, entry, first)

    # A care task entity still marks its task as done, without a kind.
    await _call(hass, SERVICE_LOG_CARE, {"entity_id": task_entity})
    (event,) = _plant_record(entry, first).care_events
    assert event.task_id == task_id

    # Beside a plant entity it still checks the kind against its task.
    await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {
            "entity_id": [task_entity, _plant_entity(entry, second, "needs_water")],
            "kind": "watering",
        },
        "kind_mismatch",
    )
    assert _plant_record(entry, second).care_events == ()

    await _call(
        hass,
        SERVICE_LOG_CARE,
        {
            "entity_id": [task_entity, _plant_entity(entry, second, "needs_water")],
            "kind": "fertilizing",
        },
    )
    task_events = [
        event
        for event in _plant_record(entry, first).care_events
        if event.task_id == task_id
    ]
    assert len(task_events) == 2
    (plant_event,) = _plant_record(entry, second).care_events
    assert plant_event.kind == "fertilizing"
    assert plant_event.task_id is None


async def test_log_care_rejects_plant_entity_of_paused_plant(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    active = await _plant(hass, entry, "Aloe")
    paused = await _plant(hass, entry, "Office Aloe")
    paused_entity = _plant_entity(entry, paused, "needs_water")
    plant = _plant_record(entry, paused)
    await _manager(entry).async_disable_plant(paused, expected_revision=plant.revision)
    await hass.async_block_till_done()

    error = await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {
            "entity_id": [_plant_entity(entry, active, "needs_water"), paused_entity],
            "kind": "watering",
        },
        "plant_disabled",
    )
    assert error.translation_placeholders == {"plant": "Office Aloe"}
    assert _plant_record(entry, active).care_events == ()
    assert _plant_record(entry, paused).care_events == ()


async def test_log_care_rejects_other_entities_and_names_the_targets(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    other_entry = MockConfigEntry(domain="mock_other")
    other_entry.add_to_hass(hass)
    foreign = er.async_get(hass).async_get_or_create(
        "binary_sensor", "mock_other", "lamp-problem", config_entry=other_entry
    )
    foreign_device = dr.async_get(hass).async_get_or_create(
        config_entry_id=other_entry.entry_id,
        identifiers={("mock_other", "lamp")},
        name="Kitchen Lamp",
    )
    hass.states.async_set("sun.mock_sun", "above_horizon")
    assert er.async_get(hass).async_get(ALL_PLANTS) is not None

    cases = [
        ({"entity_id": foreign.entity_id}, "invalid_care_target", foreign.entity_id),
        ({"entity_id": "sun.mock_sun"}, "invalid_care_target", "sun.mock_sun"),
        (
            {"entity_id": "binary_sensor.mock_missing"},
            "unknown_care_target",
            "binary_sensor.mock_missing",
        ),
        ({"device_id": foreign_device.id}, "invalid_care_target", "Kitchen Lamp"),
        ({"device_id": "not-a-device"}, "unknown_care_target", "not-a-device"),
        ({"entity_id": ALL_PLANTS}, "all_plants_care_target", ALL_PLANTS),
    ]
    for target, key, placeholder in cases:
        error = await _expect_error(
            hass, SERVICE_LOG_CARE, {**target, "kind": "watering"}, key
        )
        assert error.translation_placeholders == {"target": placeholder}
    assert _plant_record(entry, plant_id).care_events == ()

    messages = await async_get_translations(hass, "en", "exceptions", [DOMAIN])
    for key in ("invalid_care_target", "unknown_care_target", "all_plants_care_target"):
        message = messages[f"component.{DOMAIN}.exceptions.{key}.message"]
        assert message.endswith(TARGET_HINT)


async def test_log_care_with_one_invalid_entity_logs_nothing(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    first = await _plant(hass, entry, "Aloe")
    second = await _plant(hass, entry, "Office Aloe")
    _task_id, task_entity = await _task(hass, entry, first)
    device_id = _device_id(hass, first)
    entities = [_plant_entity(entry, second, "needs_water"), task_entity]

    for invalid, key in (
        ("binary_sensor.mock_missing", "unknown_care_target"),
        (ALL_PLANTS, "all_plants_care_target"),
    ):
        await _expect_error(
            hass,
            SERVICE_LOG_CARE,
            {
                "device_id": device_id,
                "entity_id": [*entities, invalid],
                "kind": "fertilizing",
            },
            key,
        )
    assert _plant_record(entry, first).care_events == ()
    assert _plant_record(entry, second).care_events == ()


# --- log_care with the other entities of a care task -----------------------

TASK_ENTITY_PLATFORMS = {
    "due": "binary_sensor",
    "next": "sensor",
    "last": "sensor",
    "done": "button",
}


async def _task_entity(
    hass: HomeAssistant, plant_id: str, task_id: str, suffix: str
) -> er.RegistryEntry:
    """Return the registry entry of one of a care task's own entities."""
    await hass.async_block_till_done()
    registry = er.async_get(hass)
    entity_id = registry.async_get_entity_id(
        TASK_ENTITY_PLATFORMS[suffix],
        DOMAIN,
        f"{DOMAIN}:{plant_id}:care_task:{task_id}:{suffix}",
    )
    assert entity_id is not None
    registry_entry = registry.async_get(entity_id)
    assert registry_entry is not None
    return registry_entry


@pytest.mark.parametrize("suffix", list(TASK_ENTITY_PLATFORMS))
async def test_log_care_for_any_task_entity_completes_the_task(
    hass: HomeAssistant, suffix: str
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    task_id, _due = await _task(hass, entry, plant_id)
    target = await _task_entity(hass, plant_id, task_id, suffix)
    # Next due, Last done and Done are disabled by default and still count.
    assert (target.disabled_by is None) == (suffix == "due")

    await _call(hass, SERVICE_LOG_CARE, {"entity_id": target.entity_id})

    plant = _plant_record(entry, plant_id)
    (event,) = plant.care_events
    assert event.kind == "fertilizing"
    assert event.task_id == task_id
    task = plant.care_task(task_id)
    assert task is not None
    assert task.last_done_at is not None


async def test_log_care_for_done_button_of_a_custom_task(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    task_id, _due = await _task(hass, entry, plant_id, "custom")
    done = await _task_entity(hass, plant_id, task_id, "done")
    task = _plant_record(entry, plant_id).care_task(task_id)
    assert task is not None
    assert task.last_done_at is None

    await _call(hass, SERVICE_LOG_CARE, {"entity_id": done.entity_id, "kind": "task"})

    plant = _plant_record(entry, plant_id)
    (event,) = plant.care_events
    assert event.kind == "task"
    assert event.task_id == task_id
    task = plant.care_task(task_id)
    assert task is not None
    assert task.last_done_at is not None


async def test_log_care_checks_the_kind_of_a_done_button(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    task_id, _due = await _task(hass, entry, plant_id)
    done = await _task_entity(hass, plant_id, task_id, "done")

    error = await _expect_error(
        hass,
        SERVICE_LOG_CARE,
        {"entity_id": done.entity_id, "kind": "watering"},
        "kind_mismatch",
    )
    assert error.translation_placeholders == {
        "target": done.entity_id,
        "kind": "watering",
        "task_kind": "fertilizing",
    }
    assert _plant_record(entry, plant_id).care_events == ()


async def test_log_care_for_several_entities_of_one_task_completes_it_once(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    task_id, due = await _task(hass, entry, plant_id)
    entities = [
        due,
        *[
            (await _task_entity(hass, plant_id, task_id, suffix)).entity_id
            for suffix in ("next", "last")
        ],
        # The registry id of an entity counts like its entity ID.
        (await _task_entity(hass, plant_id, task_id, "done")).id,
    ]

    await _call(hass, SERVICE_LOG_CARE, {"entity_id": entities})

    (event,) = _plant_record(entry, plant_id).care_events
    assert event.task_id == task_id


async def test_skip_care_task_still_needs_the_task_sensor(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    task_id, _due = await _task(hass, entry, plant_id)
    before = _plant_record(entry, plant_id)

    for suffix in ("next", "last", "done"):
        target = await _task_entity(hass, plant_id, task_id, suffix)
        error = await _expect_error(
            hass,
            SERVICE_SKIP_CARE_TASK,
            {"entity_id": target.entity_id},
            "invalid_target",
        )
        assert error.translation_placeholders == {"target": target.entity_id}
    assert _plant_record(entry, plant_id) == before


async def test_task_entity_errors(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    task_id, entity_id = await _task(hass, entry, plant_id)
    registry = er.async_get(hass)
    plant_entity = registry.async_get_or_create(
        "binary_sensor",
        DOMAIN,
        f"{DOMAIN}:{plant_id}:needs_water",
        config_entry=entry,
    )
    other_entity = registry.async_get_or_create(
        "binary_sensor", "mock_other", f"{DOMAIN}:{plant_id}:care_task:{task_id}:due"
    )

    # A state without a registry entry is a wrong target, not a missing one.
    hass.states.async_set("sun.mock_sun", "above_horizon")
    # log_care names the targets it accepts in these errors.
    services = (
        (SERVICE_LOG_CARE, "unknown_care_target", "invalid_care_target"),
        (SERVICE_SKIP_CARE_TASK, "unknown_target", "invalid_target"),
    )
    for service, unknown, invalid in services:
        await _expect_error(
            hass, service, {"entity_id": "binary_sensor.mock_missing"}, unknown
        )
        await _expect_error(
            hass, service, {"entity_id": other_entity.entity_id}, invalid
        )
        await _expect_error(hass, service, {"entity_id": "sun.mock_sun"}, invalid)
    # A plant entity is a plant target for log_care, but no care task.
    await _expect_error(
        hass, SERVICE_LOG_CARE, {"entity_id": plant_entity.entity_id}, "kind_required"
    )
    await _expect_error(
        hass,
        SERVICE_SKIP_CARE_TASK,
        {"entity_id": plant_entity.entity_id},
        "invalid_target",
    )

    plant = _plant_record(entry, plant_id)
    await _manager(entry).async_delete_care_task(
        plant_id, task_id, expected_revision=plant.revision
    )
    await hass.async_block_till_done()
    # Deleting the task removes its entities from the registry.
    assert registry.async_get(entity_id) is None
    for service, unknown, _invalid in services:
        await _expect_error(hass, service, {"entity_id": entity_id}, unknown)

    # A registry entry that outlives its task names the missing task.
    stale = registry.async_get_or_create(
        "binary_sensor",
        DOMAIN,
        f"{DOMAIN}:{plant_id}:care_task:{task_id}:due",
        config_entry=entry,
    )
    for service in (SERVICE_LOG_CARE, SERVICE_SKIP_CARE_TASK):
        await _expect_error(
            hass, service, {"entity_id": stale.entity_id}, "care_task_not_found"
        )

    orphan = registry.async_get_or_create(
        "binary_sensor",
        DOMAIN,
        f"{DOMAIN}:mock_missing_plant:care_task:{task_id}:due",
        config_entry=entry,
    )
    await _expect_error(
        hass, SERVICE_LOG_CARE, {"entity_id": orphan.entity_id}, "unknown_care_target"
    )


async def test_task_entity_of_disabled_plant_is_rejected(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    _task_id, entity_id = await _task(hass, entry, plant_id)
    plant = _plant_record(entry, plant_id)
    await _manager(entry).async_disable_plant(
        plant_id, expected_revision=plant.revision
    )

    for service in (SERVICE_LOG_CARE, SERVICE_SKIP_CARE_TASK):
        await _expect_error(hass, service, {"entity_id": entity_id}, "plant_disabled")


# --- skip_care_task ---------------------------------------------------------


async def test_skip_care_task(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    first = await _plant(hass, entry, "Aloe")
    second = await _plant(hass, entry, "Office Aloe")
    first_task, first_entity = await _task(hass, entry, first)
    second_task, second_entity = await _task(hass, entry, second, "prune")
    before = _plant_record(entry, first).revision

    await _call(
        hass, SERVICE_SKIP_CARE_TASK, {"entity_id": [first_entity, second_entity]}
    )

    today = dt_util.now().date().isoformat()
    for plant_id, task_id in ((first, first_task), (second, second_task)):
        task = _plant_record(entry, plant_id).care_task(task_id)
        assert task is not None
        assert task.last_skipped_on == today
        assert _plant_record(entry, plant_id).care_events == ()
    assert _plant_record(entry, first).revision == before + 1


async def test_skip_care_task_requires_task_entities(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    await _expect_error(hass, SERVICE_SKIP_CARE_TASK, {}, "no_target")
    await _expect_error(
        hass,
        SERVICE_SKIP_CARE_TASK,
        {"device_id": _device_id(hass, plant_id)},
        "task_target_required",
    )
    await _expect_error(
        hass,
        SERVICE_SKIP_CARE_TASK,
        {"label_id": "plants"},
        "unsupported_target",
    )


async def test_failed_save_is_reported_and_changes_nothing(
    hass: HomeAssistant,
) -> None:
    entry = await _setup(hass)
    manager = _manager(entry)
    plant_id = await _plant(hass, entry, "Aloe")
    with (
        patch.object(
            manager._store,
            "async_save",
            side_effect=OSError("disk full"),
        ),
        pytest.raises(HomeAssistantError) as info,
    ):
        await _call(
            hass,
            SERVICE_LOG_CARE,
            {"device_id": _device_id(hass, plant_id), "kind": "watering"},
        )
    assert info.value.translation_domain == DOMAIN
    assert info.value.translation_key == "storage_failed"
    assert _plant_record(entry, plant_id).care_events == ()


async def test_full_change_queue_asks_for_a_restart(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    manager = _manager(entry)
    plant_id = await _plant(hass, entry, "Aloe")
    with (
        patch.object(
            manager._store,
            "async_save",
            side_effect=SmartPlantsPendingOperationsFullError(),
        ),
        pytest.raises(HomeAssistantError) as info,
    ):
        await _call(
            hass,
            SERVICE_LOG_CARE,
            {"device_id": _device_id(hass, plant_id), "kind": "watering"},
        )
    assert info.value.translation_domain == DOMAIN
    assert info.value.translation_key == "pending_operations_full"
    assert _plant_record(entry, plant_id).care_events == ()


# --- Storage size limit ------------------------------------------------------


def _inventory_size(manager: SmartPlantsManager) -> int:
    return len(
        json.dumps(
            manager.snapshot.as_storage(), ensure_ascii=False, separators=(",", ":")
        ).encode()
    )


async def test_log_care_refuses_a_save_the_loader_would_refuse(
    hass: HomeAssistant, monkeypatch: pytest.MonkeyPatch
) -> None:
    entry = await _setup(hass)
    manager = _manager(entry)
    note = "n" * 500
    plant_ids = [await _plant(hass, entry, name) for name in ("Aloe", "Office Aloe")]
    for plant_id in plant_ids:
        for minutes in range(1, 41):
            await manager.async_add_care_event(
                plant_id,
                expected_revision=None,
                kind="note",
                occurred_at=(dt_util.utcnow() - timedelta(minutes=minutes)).isoformat(),
                payload={"text": note},
            )
    # Lower the limit so the stored inventory just fits; one more
    # 500-character note does not.
    monkeypatch.setattr(
        storage_module, "_INVENTORY_MAX_BYTES", _inventory_size(manager) + 200
    )
    before = _plant_record(entry, plant_ids[0]).care_events
    group = await hass.auth.async_get_group(GROUP_ID_USER)
    assert group is not None
    user = MockUser(groups=[group]).add_to_hass(hass)
    assert not user.is_admin

    with pytest.raises(HomeAssistantError) as info:
        await hass.services.async_call(
            DOMAIN,
            SERVICE_LOG_CARE,
            {
                "device_id": _device_id(hass, plant_ids[0]),
                "kind": "note",
                "note": note,
            },
            blocking=True,
            context=Context(user_id=user.id),
        )
    assert info.value.translation_domain == DOMAIN
    assert info.value.translation_key == "storage_full"
    assert _plant_record(entry, plant_ids[0]).care_events == before

    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.state is ConfigEntryState.LOADED
    assert _plant_record(entry, plant_ids[0]).care_events == before


@pytest.mark.parametrize(
    "service", [SERVICE_LOG_CARE, SERVICE_SKIP_CARE_TASK, SERVICE_SNOOZE]
)
async def test_failed_multi_target_action_changes_no_target(
    hass: HomeAssistant, monkeypatch: pytest.MonkeyPatch, service: str
) -> None:
    entry = await _setup(hass)
    manager = _manager(entry)
    plant_ids = [await _plant(hass, entry, name) for name in ("Aloe", "Office Aloe")]
    note = "n" * 500
    targets: list[dict[str, Any]]
    first_change: PlantChange
    if service == SERVICE_SKIP_CARE_TASK:
        tasks = [await _task(hass, entry, plant_id) for plant_id in plant_ids]
        targets = [{"entity_id": entity_id} for _task_id, entity_id in tasks]
        first_change = skip_task_change(tasks[0][0])
    elif service == SERVICE_LOG_CARE:
        targets = [
            {"device_id": _device_id(hass, plant_id), "kind": "note", "note": note}
            for plant_id in plant_ids
        ]
        first_change = care_event_change(
            kind="note",
            occurred_at=dt_util.now().replace(microsecond=0).isoformat(),
            payload={"text": note},
            provenance="automation",
        )
    else:
        targets = [
            {"device_id": _device_id(hass, plant_id), "duration": {"days": 7}}
            for plant_id in plant_ids
        ]
        first_change = snooze_change(dt_util.utcnow() + timedelta(days=7))
    # The limit fits the first target's change, but not both.
    first = manager.snapshot.plants[plant_ids[0]]
    one_fits = manager.snapshot.with_plant(first_change(first))
    monkeypatch.setattr(
        storage_module,
        "_INVENTORY_MAX_BYTES",
        len(
            json.dumps(
                one_fits.as_storage(), ensure_ascii=False, separators=(",", ":")
            ).encode()
        ),
    )
    before = manager.snapshot
    both = {
        key: [target[key] for target in targets]
        if key in ("device_id", "entity_id")
        else value
        for key, value in targets[0].items()
    }

    with pytest.raises(HomeAssistantError) as info:
        await _call(hass, service, both)
    assert info.value.translation_key == "storage_full"
    assert manager.snapshot is before

    # The first target alone still fits.
    await _call(hass, service, targets[0])
    assert manager.snapshot.revision == before.revision + 1
    assert manager.snapshot.plants[plant_ids[1]] == before.plants[plant_ids[1]]


# --- Control permission -----------------------------------------------------


async def _plant_for(
    hass: HomeAssistant, entry: MockConfigEntry, service: str
) -> tuple[str, dict[str, Any]]:
    """Create a plant that ``service`` changes; return (plant_id, action data)."""
    plant_id = await _plant(hass, entry, "Aloe")
    device = {"device_id": _device_id(hass, plant_id)}
    if service == SERVICE_LOG_CARE:
        return plant_id, {**device, "kind": "watering"}
    if service == SERVICE_SKIP_CARE_TASK:
        _task_id, entity_id = await _task(hass, entry, plant_id)
        return plant_id, {"entity_id": entity_id}
    if service == SERVICE_SNOOZE:
        return plant_id, {**device, "duration": {"days": 7}}
    await _manager(entry).async_snooze_plant(
        plant_id, expected_revision=None, until=dt_util.now() + timedelta(days=7)
    )
    return plant_id, device


async def _user(hass: HomeAssistant, group_id: str) -> MockUser:
    group = await hass.auth.async_get_group(group_id)
    assert group is not None
    return MockUser(groups=[group]).add_to_hass(hass)


CARE_READS = (SERVICE_GET_CARE_HISTORY, SERVICE_GET_CARE_PLAN)


async def _read_care(
    hass: HomeAssistant, service: str, data: dict[str, Any], user_id: str | None = None
) -> dict[str, Any]:
    result = await hass.services.async_call(
        DOMAIN,
        service,
        data,
        blocking=True,
        return_response=True,
        context=Context(user_id=user_id),
    )
    assert result is not None
    return dict(result)


@pytest.mark.parametrize("service", CARE_READS)
async def test_private_care_access(hass: HomeAssistant, service: str) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    device = _device_id(hass, plant_id)
    target = {"device_id": device}
    user = await _user(hass, GROUP_ID_USER)
    for user_id in (user.id, "missing"):
        with pytest.raises(Unauthorized):
            await _read_care(hass, service, target, user_id)
    for invalid in ({}, {"device_id": [device, "other"]}, {**target, "area_id": "all"}):
        with pytest.raises(vol.Invalid):
            await _read_care(hass, service, invalid)
    with pytest.raises(ServiceValidationError):
        await _read_care(hass, service, {"device_id": "missing"})
    other = MockConfigEntry(domain="mock_other")
    other.add_to_hass(hass)
    foreign = dr.async_get(hass).async_get_or_create(
        config_entry_id=other.entry_id, identifiers={("mock_other", "lamp")}
    )
    with pytest.raises(ServiceValidationError):
        await _read_care(hass, service, {"device_id": foreign.id})
    admin = await _user(hass, GROUP_ID_ADMIN)
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    result = await _read_care(hass, service, target, admin.id)
    assert result["plant_id"] == plant_id
    assert result["device_id"] == device
    assert result["plant"] == "Aloe"
    assert result["paused"] is False
    assert result == await _read_care(hass, service, target)
    manager = _manager(entry)
    await manager.async_disable_plant(
        plant_id, expected_revision=manager.get_plant(plant_id).revision
    )
    paused = await _read_care(hass, service, target)
    assert paused["plant_id"] == plant_id
    assert paused["paused"] is True
    assert await hass.config_entries.async_unload(entry.entry_id)
    with pytest.raises(ServiceValidationError) as exc:
        await _read_care(hass, service, target, admin.id)
    assert exc.value.translation_key == "integration_not_loaded"


@pytest.mark.parametrize("service", CARE_READS)
async def test_care_read_script(hass: HomeAssistant, service: str) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    sequence = cv.SCRIPT_SCHEMA(
        [
            {
                "action": f"{DOMAIN}.{service}",
                "data": {"device_id": _device_id(hass, plant_id)},
                "response_variable": "care",
            }
        ]
    )
    result = await Script(hass, sequence, "Read care", DOMAIN).async_run()
    assert result is not None
    assert result.variables["care"]["plant_id"] == plant_id


async def test_care_plan_calendar(hass: HomeAssistant, freezer: Any) -> None:
    freezer.move_to("2026-12-10 12:00:00")
    entry = await _setup(hass)
    manager = _manager(entry)
    plant_id = await _plant(hass, entry, "Aloe")
    target = {"device_id": _device_id(hass, plant_id)}
    assert (await _read_care(hass, SERVICE_GET_CARE_PLAN, target))["tasks"] == []
    today = dt_util.now().date()
    plant, pests = await manager.async_create_care_task(
        plant_id,
        expected_revision=manager.get_plant(plant_id).revision,
        task_type="pests",
        name=None,
        schedule=INTERVAL,
        instructions="Check leaf undersides",
        baseline_done_on=today.isoformat(),
    )
    plant = await manager.async_set_rest_period(
        plant_id,
        expected_revision=plant.revision,
        rest_period={"start_month": 11, "end_month": 2},
    )
    plant, seasonal = await manager.async_create_care_task(
        plant_id,
        expected_revision=plant.revision,
        task_type="fertilize",
        name=None,
        schedule={**INTERVAL, "growing_season_only": True},
        instructions=None,
        baseline_done_on=None,
    )
    plan = await _read_care(hass, SERVICE_GET_CARE_PLAN, target)
    panel = plant_overview(manager, plant)
    assert plan["rest_period"] == panel["rest_period"]
    for actual, expected in zip(plan["tasks"], panel["care"], strict=True):
        assert "type" not in actual
        assert actual["task_type"] == expected["type"]
        assert actual["name"]
        for key in expected.keys() - {"type", "name"}:
            assert actual[key] == expected[key]
    tasks = {row["task_id"]: row for row in plan["tasks"]}
    assert tasks[seasonal.id]["status"] == "resting"
    assert tasks[pests.id]["next_due"] == (today + timedelta(weeks=4)).isoformat()
    assert not tasks[pests.id]["is_due"]
    assert tasks[pests.id]["instructions"] == "Check leaf undersides"
    assert tasks[pests.id]["schedule"] == INTERVAL
    assert tasks[pests.id]["name"] == "Check for pests"
    assert manager.get_plant(plant_id) == plant
    freezer.tick(timedelta(weeks=6))
    overdue = await _read_care(hass, SERVICE_GET_CARE_PLAN, target)
    assert overdue["tasks"][0]["task_id"] == pests.id
    assert overdue["tasks"][0]["is_due"]
    await manager.async_skip_care_task(plant_id, pests.id, expected_revision=None)
    updated = await _read_care(hass, SERVICE_GET_CARE_PLAN, target)
    skipped = next(task for task in updated["tasks"] if task["task_id"] == pests.id)
    assert skipped["last_skipped_on"] == dt_util.now().date().isoformat()
    assert not skipped["is_due"]


@pytest.mark.parametrize(
    ("utc", "local"),
    [
        ("2026-01-09 23:05:00", "2026-01-10T00:05:00+01:00"),
        ("2026-07-09 22:05:00", "2026-07-10T00:05:00+02:00"),
    ],
)
async def test_plan_local_completion_and_paused_overdue(
    hass: HomeAssistant, freezer: Any, utc: str, local: str
) -> None:
    await hass.config.async_set_time_zone("Europe/Berlin")
    freezer.move_to(utc)
    entry = await _setup(hass)
    manager = _manager(entry)
    plant_id = await _plant(hass, entry, "Fern")
    target = {"device_id": _device_id(hass, plant_id)}
    task_id, _ = await _task(hass, entry, plant_id, "custom")
    plant, _event = await manager.async_complete_care_task(
        plant_id, task_id, expected_revision=None
    )
    freezer.tick(timedelta(weeks=6))
    await manager.async_disable_plant(plant_id, expected_revision=plant.revision)
    plan = await _read_care(hass, SERVICE_GET_CARE_PLAN, target)
    assert plan["plant"] == "Fern"
    assert plan["paused"] is True
    (task,) = plan["tasks"]
    assert task["name"] == "Mist leaves"
    assert task["status"] == "overdue"
    assert task["days"] == 14
    assert task["last_done_at"] == local


async def test_history_matches_panel(hass: HomeAssistant) -> None:
    entry = await _setup(hass)
    manager = _manager(entry)
    plant_id = await _plant(hass, entry, "Aloe")
    target = {"device_id": _device_id(hass, plant_id)}
    assert (await _read_care(hass, SERVICE_GET_CARE_HISTORY, target))["events"] == []
    for days, origin in enumerate(("sensor", "manual", "automation"), start=1):
        await manager.async_add_watering(
            plant_id,
            expected_revision=None,
            occurred_at=(dt_util.utcnow() - timedelta(days=days)).isoformat(),
            note=origin,
            provenance=origin,
        )
    await _call(hass, SERVICE_LOG_CARE, {**target, "kind": "watering"})
    before = manager.get_plant(plant_id)
    panel = manager.care_history(plant_id)
    result = await _read_care(hass, SERVICE_GET_CARE_HISTORY, target)
    for event, stored in zip(result["events"], panel["events"], strict=True):
        assert set(event) == {
            "event_id",
            "kind",
            "occurred_at",
            "local_date",
            "provenance",
            "task_id",
            "payload",
        }
        assert event["event_id"] == stored["id"]
        for key in event.keys() - {"event_id"}:
            assert event[key] == stored[key]
    assert result["summary"] == panel["summary"]
    assert [event["provenance"] for event in result["events"]] == [
        "automation",
        "sensor",
        "manual",
        "automation",
    ]
    assert result["events"][1]["payload"]["note"] == "sensor"
    assert manager.get_plant(plant_id) == before
    await _call(hass, SERVICE_LOG_CARE, {**target, "kind": "note", "note": "Blooming"})
    history = await _read_care(hass, SERVICE_GET_CARE_HISTORY, target)
    note = next(event for event in history["events"] if event["kind"] == "note")
    assert note["payload"]["text"] == "Blooming"


MUTATING_SERVICES = (
    SERVICE_LOG_CARE,
    SERVICE_SKIP_CARE_TASK,
    SERVICE_SNOOZE,
    SERVICE_UNSNOOZE,
)


@pytest.mark.parametrize("service", MUTATING_SERVICES)
async def test_read_only_user_cannot_change_plants(
    hass: HomeAssistant, hass_read_only_user: MockUser, service: str
) -> None:
    entry = await _setup(hass)
    plant_id, data = await _plant_for(hass, entry, service)
    before = _plant_record(entry, plant_id)

    with pytest.raises(Unauthorized):
        await hass.services.async_call(
            DOMAIN,
            service,
            data,
            blocking=True,
            context=Context(user_id=hass_read_only_user.id),
        )

    assert _plant_record(entry, plant_id) == before


@pytest.mark.parametrize("service", MUTATING_SERVICES)
@pytest.mark.parametrize("group_id", [GROUP_ID_ADMIN, GROUP_ID_USER, None])
async def test_users_who_may_control_and_automations_change_plants(
    hass: HomeAssistant, service: str, group_id: str | None
) -> None:
    entry = await _setup(hass)
    plant_id, data = await _plant_for(hass, entry, service)
    before = _plant_record(entry, plant_id).revision
    user_id = None if group_id is None else (await _user(hass, group_id)).id

    await hass.services.async_call(
        DOMAIN, service, data, blocking=True, context=Context(user_id=user_id)
    )

    assert _plant_record(entry, plant_id).revision > before


async def test_read_only_user_is_refused_over_websocket(
    hass: HomeAssistant,
    hass_ws_client: WebSocketGenerator,
    hass_read_only_access_token: str,
) -> None:
    entry = await _setup(hass)
    plant_id, data = await _plant_for(hass, entry, SERVICE_LOG_CARE)
    before = _plant_record(entry, plant_id)
    client = await hass_ws_client(hass, hass_read_only_access_token)

    await client.send_json_auto_id(
        {
            "type": "call_service",
            "domain": DOMAIN,
            "service": SERVICE_LOG_CARE,
            "service_data": data,
        }
    )
    response = await client.receive_json()

    assert response["success"] is False
    # The WebSocket call_service command reports every HomeAssistantError,
    # Unauthorized included, with this generic code.
    assert response["error"] == {
        "code": "home_assistant_error",
        "message": "Unauthorized",
    }
    assert _plant_record(entry, plant_id) == before


async def test_read_only_user_is_refused_over_rest(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    hass_read_only_access_token: str,
) -> None:
    entry = await _setup(hass)
    plant_id, data = await _plant_for(hass, entry, SERVICE_SNOOZE)
    before = _plant_record(entry, plant_id)
    client = await hass_client(hass_read_only_access_token)

    response = await client.post(f"/api/services/{DOMAIN}/{SERVICE_SNOOZE}", json=data)

    assert response.status == HTTPStatus.UNAUTHORIZED
    assert _plant_record(entry, plant_id) == before


# --- Who logged it -----------------------------------------------------------


async def test_a_call_by_a_person_is_no_automation(
    hass: HomeAssistant, hass_admin_user: MockUser
) -> None:
    entry = await _setup(hass)
    plant_id = await _plant(hass, entry, "Aloe")
    data = {"device_id": _device_id(hass, plant_id), "kind": "pruning"}
    assert await async_setup_component(
        hass,
        "script",
        {
            "script": {
                "prune": {
                    "sequence": [{"action": "smart_plants.log_care", "data": data}]
                }
            }
        },
    )
    assert await async_setup_component(
        hass,
        "automation",
        {
            "automation": {
                "alias": "prune",
                "triggers": {"trigger": "event", "event_type": "prune"},
                "actions": {"action": "smart_plants.log_care", "data": data},
            }
        },
    )
    person = Context(user_id=hass_admin_user.id)

    async def _logged() -> str:
        await hass.async_block_till_done()
        return _plant_record(entry, plant_id).care_events[-1].provenance

    await hass.services.async_call(
        DOMAIN, SERVICE_LOG_CARE, data, blocking=True, context=person
    )
    assert await _logged() == "action"
    # A script a person starts is the person; the same one in a schedule isn't.
    await hass.services.async_call("script", "prune", blocking=True, context=person)
    assert await _logged() == "action"
    await hass.services.async_call("script", "prune", blocking=True)
    assert await _logged() == "automation"
    # Whatever triggered it, an automation is one.
    hass.bus.async_fire("prune", context=person)
    assert await _logged() == "automation"
    assert len(_plant_record(entry, plant_id).care_events) == 4
