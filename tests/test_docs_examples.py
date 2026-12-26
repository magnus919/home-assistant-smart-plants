"""The automations in the user docs load and do what the text says."""

from __future__ import annotations

import re
from datetime import timedelta
from pathlib import Path
from typing import Any

import pytest
from custom_components.smart_plants.care import CARE_TASK_TYPES
from freezegun.api import FrozenDateTimeFactory
from homeassistant.components.automation.config import async_validate_config_item
from homeassistant.const import STATE_ON
from homeassistant.core import HomeAssistant
from homeassistant.setup import async_setup_component
from homeassistant.util.yaml import parse_yaml
from pytest_homeassistant_custom_component.common import (
    async_fire_time_changed,
    async_mock_service,
)

from .test_triggers import (
    AUTOMATION,
    EVERY_TWO_DAYS,
    change,
    manager_of,
    mock_entry,
    mock_plant,
    set_soil,
    setup_integration,
    watered_plant,
)

DOCS = Path(__file__).parents[1] / "docs"
ALL_PLANTS = "binary_sensor.smart_plants_all_plants"


def examples(page: str) -> dict[str, dict[str, Any]]:
    """Return the page's automations by alias."""
    text = (DOCS / page).read_text(encoding="utf-8")
    found: dict[str, dict[str, Any]] = {}
    for block in re.findall(r"^```yaml\n(.*?)^```", text, re.MULTILINE | re.DOTALL):
        config = parse_yaml(block)
        if isinstance(config, dict) and "alias" in config:
            found[config["alias"]] = config
    return found


@pytest.mark.parametrize("page", ["ai-assistants.md", "automations.md"])
async def test_examples_validate(hass: HomeAssistant, page: str) -> None:
    await setup_integration(hass)
    found = examples(page)
    assert len(found) >= 3
    for alias, config in found.items():
        validated = await async_validate_config_item(hass, alias, config)
        assert validated is not None, alias
        assert validated.validation_error is None, (alias, validated.validation_error)


def test_page_names_the_ids_and_task_types() -> None:
    found = examples("ai-assistants.md")
    # The panel lists notifications for all plants by these trigger IDs.
    assert found["Plants: needs water"]["triggers"][0]["id"] == (
        "smart_plants_needs_water"
    )
    assert found["Plants: daily report"]["triggers"][0]["id"] == (
        "smart_plants_daily_report"
    )
    for page in ("ai-assistants.md", "automations.md"):
        text = " ".join((DOCS / page).read_text(encoding="utf-8").split())
        types = re.search(r"task types are (.*?)\.", text)
        assert types is not None, page
        assert set(re.findall(r"`(\w+)`", types[1])) == set(CARE_TASK_TYPES), page


async def test_needs_water_example_sends_a_message_per_plant(
    hass: HomeAssistant, freezer: FrozenDateTimeFactory
) -> None:
    entry = await setup_integration(hass)
    assert hass.states.get(ALL_PLANTS) is not None
    aloe = mock_plant(hass, entry, "Aloe")
    snoozed = mock_plant(hass, entry, "Office Aloe", snoozed=True)
    sent = async_mock_service(hass, "notify", "send_message")
    config = examples("ai-assistants.md")["Plants: needs water"]
    assert await async_setup_component(hass, AUTOMATION, {AUTOMATION: [config]})
    await hass.async_block_till_done()

    await change(hass, aloe["needs_water"], STATE_ON)
    await change(hass, snoozed["needs_water"], STATE_ON)
    freezer.tick(timedelta(minutes=29))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert sent == []
    freezer.tick(timedelta(minutes=2))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert [call.data for call in sent] == [
        {
            "entity_id": ["notify.telegram_bot_chat"],
            "title": "Aloe needs water",
            "message": "Water it when you get a chance.",
        }
    ]


@pytest.mark.parametrize(
    ("include", "expected"),
    [
        (None, ["• Aloe: Needs water. Due: Fertilize"]),
        (["care_tasks"], ["• Aloe: Due: Fertilize"]),
    ],
)
async def test_daily_report_example_is_quiet_with_nothing_to_do(
    hass: HomeAssistant,
    freezer: FrozenDateTimeFactory,
    include: list[str] | None,
    expected: list[str],
) -> None:
    freezer.move_to("2026-06-15T06:59:00-07:00")
    entry = await setup_integration(hass)
    manager = manager_of(entry)
    plant_id = await watered_plant(hass, manager, "Aloe")
    plant = manager.get_plant(plant_id)
    assert plant is not None
    # Due on the second day, when the soil is dry too.
    await manager.async_create_care_task(
        plant_id,
        expected_revision=plant.revision,
        task_type="fertilize",
        name=None,
        schedule=EVERY_TWO_DAYS,
        instructions=None,
        baseline_done_on="2026-06-14",
    )
    sent = async_mock_service(hass, "notify", "send_message")
    config = examples("ai-assistants.md")["Plants: daily report"]
    if include is not None:
        config["conditions"][0]["options"] = {"include": include}
        config["actions"][0]["data"] = {"include": include}
    assert await async_setup_component(hass, AUTOMATION, {AUTOMATION: [config]})
    await hass.async_block_till_done()

    freezer.move_to("2026-06-15T07:00:00-07:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert sent == []

    # The task becomes due just after midnight.
    freezer.move_to("2026-06-16T00:00:01-07:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    freezer.move_to("2026-06-16T06:59:00-07:00")
    await set_soil(hass, "10")
    freezer.move_to("2026-06-16T07:00:00-07:00")
    async_fire_time_changed(hass)
    await hass.async_block_till_done()
    assert [call.data["message"] for call in sent] == expected
    # Detach the time trigger so no timer outlives the test.
    await hass.services.async_call(
        AUTOMATION, "turn_off", {"entity_id": "all"}, blocking=True
    )


async def test_fertilizing_example_watches_one_task(hass: HomeAssistant) -> None:
    entry = mock_entry(hass)
    tasks = {"fertilize": "fertilize", "prune": "prune"}
    monstera = mock_plant(hass, entry, "Monstera", tasks=tasks)
    aloe = mock_plant(hass, entry, "Aloe", tasks=tasks)
    assert monstera["fertilize"] == "binary_sensor.monstera_fertilize"
    sent = async_mock_service(hass, "notify", "mobile_app_my_phone")
    config = examples("ai-assistants.md")["Monstera: fertilizing due"]
    assert await async_setup_component(hass, AUTOMATION, {AUTOMATION: [config]})
    await hass.async_block_till_done()

    await change(hass, aloe["fertilize"], STATE_ON, status="due")
    await change(hass, monstera["prune"], STATE_ON, status="due")
    await change(hass, monstera["needs_water"], STATE_ON)
    assert sent == []
    await change(hass, monstera["fertilize"], STATE_ON, status="due")
    assert [call.data for call in sent] == [
        {"title": "Monstera", "message": "Due: Fertilize"}
    ]
