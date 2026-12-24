"""Shared water sources are plant readings, without per-plant entities."""

from typing import Any

from custom_components.smart_plants.const import DOMAIN, SINGLETON_UNIQUE_ID
from custom_components.smart_plants.manager import SmartPlantsManager
from custom_components.smart_plants.overview import plant_overview
from custom_components.smart_plants.roles import require_role
from homeassistant.core import HomeAssistant
from homeassistant.helpers import entity_registry as er
from pytest_homeassistant_custom_component.common import MockConfigEntry


async def test_shared_tray(hass: HomeAssistant) -> None:
    manager = SmartPlantsManager(hass)
    await manager.async_load()
    tray = "binary_sensor.mock_tray"
    hass.states.async_set(tray, "off", {"device_class": "moisture"})
    plants = []
    for name in ("Aloe", "Fern"):
        plant = await manager.async_create_plant(name=name)
        plants.append(
            await manager.async_set_role_sources(
                plant.id,
                role="water_presence",
                expected_revision=plant.revision,
                sources=[{"entity_id": tray}],
            )
        )
    assert not require_role("water_presence").entities
    reloaded = SmartPlantsManager(hass)
    await reloaded.async_load()
    for plant in plants:
        config = reloaded.snapshot.plants[plant.id].role_config("water_presence")
        assert config is not None
        assert config.sources[0].entity_id == tray
        assert config.expected_state is None
        assert set(config.as_storage()) == {"sources", "expected_state"}


async def test_tray_transitions_update_reminders_without_logging_waterings(
    hass: HomeAssistant,
) -> None:
    entry = MockConfigEntry(domain=DOMAIN, data={}, unique_id=SINGLETON_UNIQUE_ID)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    manager: SmartPlantsManager = entry.runtime_data.manager
    tray = "binary_sensor.mock_water"

    def report(state: str) -> None:
        hass.states.async_set(tray, state, {"device_class": "moisture"})

    report("off")
    plants = [
        await manager.async_create_plant(name=name) for name in ("Fern", "Sundew")
    ]
    await hass.async_block_till_done()
    registry = er.async_get(hass)
    baseline = set(registry.entities)
    actions = set(hass.services.async_services()[DOMAIN])
    for plant in plants:
        await manager.async_set_role_sources(
            plant.id,
            role="water_presence",
            expected_revision=plant.revision,
            sources=[{"entity_id": tray}],
        )
    a, b = (p.id for p in plants)

    def view(key: str) -> dict[str, Any]:
        return plant_overview(manager, manager.snapshot.plants[key])

    await manager.async_set_role_threshold_overrides(
        a,
        role="water_presence",
        expected_revision=manager.snapshot.plants[a].revision,
        values={"expected_state": "wet"},
    )
    await hass.async_block_till_done()
    assert set(registry.entities) == baseline
    _, task = await manager.async_create_care_task(
        b,
        expected_revision=manager.snapshot.plants[b].revision,
        task_type="custom",
        name="Fill tray",
        instructions=None,
        baseline_done_on=None,
        schedule={
            "kind": "reading",
            "source": {"role": "water_presence"},
            "condition": "is_dry",
            "value": None,
            "reset_value": None,
            "unit": None,
            "for_minutes": 0,
        },
    )
    await hass.async_block_till_done()
    assert view(a)["status"] == "problem"
    assert view(b)["status"] == "healthy"
    assert view(b)["care"][0]["is_due"]
    await manager.async_complete_care_task(b, task.id, expected_revision=None)
    for state in ("unavailable", "on", "off", "unknown", "on"):
        report(state)
        await hass.async_block_till_done()
    assert not manager.snapshot.plants[a].care_events
    for state in ("off", "on", "on", "off", "on"):
        report(state)
        await hass.async_block_till_done()
    assert view(a)["roles"]["water_presence"]["water_state"] == "wet"
    assert view(a)["status"] == "healthy"
    assert not view(b)["care"][0]["is_due"]
    assert not manager.snapshot.plants[a].care_events
    assert not any(e.kind == "watering" for e in manager.snapshot.plants[b].care_events)

    assert len(set(registry.entities) - baseline) == 4
    await manager.async_delete_care_task(
        b, task.id, expected_revision=manager.snapshot.plants[b].revision
    )
    await hass.async_block_till_done()
    assert set(registry.entities) == baseline
    assert set(hass.services.async_services()[DOMAIN]) == actions


async def test_wet_source_after_resume_reload_and_replacement(
    hass: HomeAssistant,
) -> None:
    entry = MockConfigEntry(domain=DOMAIN, data={}, unique_id=SINGLETON_UNIQUE_ID)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    manager: SmartPlantsManager = entry.runtime_data.manager
    tray = "binary_sensor.mock_tray"
    other = "binary_sensor.mock_second"
    attrs = {"device_class": "moisture"}
    hass.states.async_set(tray, "off", attrs)
    hass.states.async_set(other, "on", attrs)
    plant = await manager.async_create_plant(name="Sundew")
    plant = await manager.async_set_role_sources(
        plant.id,
        role="water_presence",
        expected_revision=plant.revision,
        sources=[{"entity_id": tray}],
    )
    plant = await manager.async_set_role_threshold_overrides(
        plant.id,
        role="water_presence",
        expected_revision=plant.revision,
        values={"expected_state": "dry"},
    )
    assert plant_overview(manager, plant)["status"] == "healthy"
    plant = await manager.async_disable_plant(
        plant.id, expected_revision=plant.revision
    )
    hass.states.async_set(tray, "on", attrs)
    plant = await manager.async_reenable_plant(
        plant.id, expected_revision=plant.revision
    )
    await hass.async_block_till_done()
    assert plant_overview(manager, plant)["status"] == "problem"
    hass.states.async_set(tray, "off", attrs)
    await hass.async_block_till_done()
    plant = await manager.async_set_role_sources(
        plant.id,
        role="water_presence",
        expected_revision=plant.revision,
        sources=[{"entity_id": other}],
    )
    await hass.async_block_till_done()
    assert not manager.snapshot.plants[plant.id].care_events
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    restored = entry.runtime_data.manager.snapshot.plants[plant.id]
    assert restored.role_config("water_presence").expected_state == "dry"
    assert not restored.care_events
