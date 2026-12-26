"""The care timeline across plants: ``smart_plants/care/timeline``."""

from __future__ import annotations

from datetime import datetime
from typing import Any
from unittest.mock import patch

import pytest
from custom_components.smart_plants.care import (
    CareEvent,
    minimal_care_payload,
    ordered_events,
)
from custom_components.smart_plants.const import (
    DOMAIN,
    SINGLETON_UNIQUE_ID,
    STORAGE_KEY,
    STORAGE_MAJOR_VERSION,
    STORAGE_MINOR_VERSION,
)
from custom_components.smart_plants.manager import (
    SmartPlantsManager,
    SmartPlantsManagerUnavailableError,
)
from custom_components.smart_plants.models import ArchivedPlant, PlantRecord
from custom_components.smart_plants.photo_meta import CarePhotoMeta
from homeassistant.core import HomeAssistant
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.typing import WebSocketGenerator

_HASH = "3wcKNZqAh4eAiHeIeHiHiICACPh3"
_TIMELINE = "smart_plants/care/timeline"


def _event_id(index: int) -> str:
    return f"00000000-0000-4000-8000-{index:012d}"


def _photo(index: int) -> str:
    return f"{index:032x}"


def _event(
    index: int,
    occurred_at: str,
    *,
    kind: str = "watering",
    photos: tuple[str, ...] = (),
) -> CareEvent:
    payload = (
        {"text": None if photos else "Looked fine"}
        if kind == "note"
        else minimal_care_payload(kind, None)
    )
    stored: dict[str, Any] = {
        "schema_version": 2,
        "id": _event_id(index),
        "kind": kind,
        "provenance": "manual",
        "task_id": None,
        "occurred_at": occurred_at,
        "local_date": datetime.fromisoformat(occurred_at).date().isoformat(),
        "created_at": "2026-01-01T00:00:00Z",
        "updated_at": "2026-01-01T00:00:00Z",
        "payload": payload,
    }
    if photos:
        stored["photos"] = list(photos)
    return CareEvent.from_storage(stored)


def _live(plant_id: str, name: str, events: list[CareEvent]) -> dict[str, Any]:
    return PlantRecord(
        id=plant_id,
        revision=1,
        name=name,
        created_at="2026-01-01T00:00:00Z",
        care_events=tuple(events),
    ).as_storage()


def _retired(plant_id: str, name: str, events: list[CareEvent]) -> dict[str, Any]:
    return ArchivedPlant(
        id=plant_id,
        revision=2,
        name=name,
        created_at="2026-01-01T00:00:00Z",
        archived_at="2026-10-01T00:00:00Z",
        care_events=tuple(events),
    ).as_storage()


# Aloe and Office Aloe are live, Fern is retired. Events 1 and 2 happen at
# the same instant on different plants, written with different offsets;
# events 3 and 4 share their occurred_at text.
ALOE = [
    _event(1, "2026-03-01T12:00:00+02:00", photos=(_photo(1),)),
    _event(3, "2026-02-01T08:00:00+00:00", kind="fertilizing"),
    _event(5, "2026-01-01T08:00:00+00:00", kind="note"),
]
OFFICE = [
    _event(2, "2026-03-01T10:00:00Z", kind="pruning"),
    _event(4, "2026-02-01T08:00:00+00:00"),
    _event(6, "2025-12-01T08:00:00-05:00", photos=(_photo(2), _photo(3))),
]
FERN = [
    _event(7, "2026-02-15T09:00:00+00:00", kind="repotting", photos=(_photo(4),)),
    _event(8, "2025-11-01T09:00:00+00:00"),
]
# Newest first; the same instant (1, 2) and the same text (3, 4) by id.
EXPECTED_ORDER = [_event_id(index) for index in (1, 2, 7, 3, 4, 5, 6, 8)]
OWNER = {
    **{event.id: ("aloe", False) for event in ALOE},
    **{event.id: ("office", False) for event in OFFICE},
    **{event.id: ("fern", True) for event in FERN},
}


def _seed(
    hass_storage: dict[str, Any],
    plants: list[dict[str, Any]] | None = None,
    retired: list[dict[str, Any]] | None = None,
) -> None:
    hass_storage[STORAGE_KEY] = {
        "key": STORAGE_KEY,
        "version": STORAGE_MAJOR_VERSION,
        "minor_version": STORAGE_MINOR_VERSION,
        "data": {
            "revision": 1,
            "plants": (
                plants
                if plants is not None
                else [
                    _live("aloe", "Aloe", ALOE),
                    _live("office", "Office Aloe", OFFICE),
                ]
            ),
            "pending_operations": [],
            "tombstones": [],
            "archived_plants": (
                retired if retired is not None else [_retired("fern", "Fern", FERN)]
            ),
        },
    }


async def _setup(hass: HomeAssistant) -> tuple[MockConfigEntry, SmartPlantsManager]:
    entry = MockConfigEntry(domain=DOMAIN, data={}, unique_id=SINGLETON_UNIQUE_ID)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    manager: SmartPlantsManager = entry.runtime_data.manager
    return entry, manager


def _meta(index: int) -> CarePhotoMeta:
    return CarePhotoMeta(
        w=400 + index,
        h=300,
        thumbhash=_HASH,
        added_at="2026-01-01T00:00:00Z",
        v=f"{index:016x}",
    )


async def _client(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator, **kwargs: Any
) -> Any:
    client = await hass_ws_client(hass, **kwargs)

    async def call(**payload: Any) -> dict[str, Any]:
        await client.send_json_auto_id({"type": _TIMELINE, **payload})
        response: dict[str, Any] = await client.receive_json()
        return response

    return call


async def _ok(call: Any, **payload: Any) -> dict[str, Any]:
    response = await call(**payload)
    assert response["success"], response
    result: dict[str, Any] = response["result"]
    return result


async def _walk(call: Any, **payload: Any) -> list[dict[str, Any]]:
    """Return every entry, page by page."""
    events: list[dict[str, Any]] = []
    page = await _ok(call, **payload)
    events.extend(page["events"])
    while page["next_cursor"] is not None:
        page = await _ok(call, cursor=page["next_cursor"], **payload)
        assert page["facets"] is None
        events.extend(page["events"])
    return events


# --- Order and shape ------------------------------------------------------


async def test_entries_of_all_plants_newest_first_with_owner(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    page = await _ok(call)

    assert [event["id"] for event in page["events"]] == EXPECTED_ORDER
    assert page["next_cursor"] is None
    by_id = {event.id: event for event in [*ALOE, *OFFICE, *FERN]}
    for event in page["events"]:
        plant_id, retired = OWNER[event["id"]]
        assert event == {
            **by_id[event["id"]].as_storage(),
            "plant_id": plant_id,
            "retired": retired,
        }


async def test_order_matches_the_care_list_order_for_one_plant(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    page = await _ok(call, plant_id="office")

    assert [event["id"] for event in page["events"]] == [
        event.id for event in ordered_events(tuple(OFFICE))
    ]
    assert {event["plant_id"] for event in page["events"]} == {"office"}


# --- Filters --------------------------------------------------------------


@pytest.mark.parametrize(
    ("payload", "expected"),
    [
        ({"plant_id": "aloe"}, (1, 3, 5)),
        ({"kinds": ["watering"]}, (1, 4, 6, 8)),
        ({"kinds": ["fertilizing", "pruning"]}, (2, 3)),
        ({"with_photos": True}, (1, 7, 6)),
        ({"plant_id": "office", "with_photos": True}, (6,)),
        ({"kinds": ["watering"], "with_photos": True}, (1, 6)),
        ({"plant_id": "aloe", "kinds": ["repotting"]}, ()),
        ({"plant_id": "fern"}, (7, 8)),
        ({"plant_id": "fern", "kinds": ["repotting"], "with_photos": True}, (7,)),
        # Waterings without a photo (4 and 8) are left out, everything else stays.
        ({"photo_kinds": ["watering"]}, (1, 2, 7, 3, 5, 6)),
        ({"photo_kinds": ["watering", "note"]}, (1, 2, 7, 3, 6)),
        ({"photo_kinds": ["watering"], "with_photos": True}, (1, 7, 6)),
        ({"photo_kinds": ["watering"], "kinds": ["watering"]}, (1, 6)),
        ({"photo_kinds": ["watering"], "kinds": ["pruning", "note"]}, (2, 5)),
        ({"photo_kinds": ["watering"], "plant_id": "fern"}, (7,)),
    ],
)
async def test_filters_alone_and_combined(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
    payload: dict[str, Any],
    expected: tuple[int, ...],
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    page = await _ok(call, **payload)

    assert [event["id"] for event in page["events"]] == [
        _event_id(index) for index in expected
    ]


async def test_retired_entries_are_marked(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    page = await _ok(call, plant_id="fern")

    assert {(event["plant_id"], event["retired"]) for event in page["events"]} == {
        ("fern", True)
    }


async def test_a_deleted_plant_leaves_the_timeline(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    _entry, manager = await _setup(hass)
    await manager.async_delete_archived("fern", expected_revision=2)
    call = await _client(hass, hass_ws_client)

    page = await _ok(call)

    assert "fern" not in {event["plant_id"] for event in page["events"]}
    response = await call(plant_id="fern")
    assert response["error"]["code"] == "not_found"


# --- Paging ---------------------------------------------------------------


@pytest.mark.parametrize("limit", [1, 2, 3, 50])
async def test_paging_returns_every_entry_once(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
    limit: int,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    events = await _walk(call, limit=limit)

    assert [event["id"] for event in events] == EXPECTED_ORDER


async def test_paging_with_filters(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    events = await _walk(call, limit=1, with_photos=True)

    assert [event["id"] for event in events] == [_event_id(i) for i in (1, 7, 6)]


@pytest.mark.parametrize("limit", [1, 2, 6])
async def test_paging_without_the_waterings_that_have_no_photo(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
    limit: int,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    events = await _walk(call, limit=limit, photo_kinds=["watering"])

    assert [event["id"] for event in events] == [
        _event_id(index) for index in (1, 2, 7, 3, 5, 6)
    ]
    # The last watering (8) is left out and must not announce another page.
    page = await _ok(call, limit=6, photo_kinds=["watering"])
    assert page["next_cursor"] is None


async def test_the_last_full_page_has_no_cursor(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    page = await _ok(call, limit=len(EXPECTED_ORDER))

    assert len(page["events"]) == len(EXPECTED_ORDER)
    assert page["next_cursor"] is None


async def test_the_default_page_holds_fifty_entries(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    events = [
        _event(100 + minute, f"2026-01-01T08:{minute:02d}:00+00:00")
        for minute in range(60)
    ]
    _seed(hass_storage, plants=[_live("aloe", "Aloe", events)], retired=[])
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    page = await _ok(call)

    assert len(page["events"]) == 50
    assert page["next_cursor"] is not None
    rest = await _ok(call, cursor=page["next_cursor"])
    assert len(rest["events"]) == 10
    assert rest["next_cursor"] is None


async def test_a_newer_entry_does_not_shift_later_pages(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    _entry, manager = await _setup(hass)
    call = await _client(hass, hass_ws_client)
    first = await _ok(call, limit=2)

    plant = manager.get_plant("aloe")
    await manager.async_add_care_event(
        "aloe",
        expected_revision=plant.revision,
        kind="watering",
        occurred_at="2026-04-01T08:00:00+00:00",
        payload={"note": None},
    )
    second = await _ok(call, limit=2, cursor=first["next_cursor"])

    assert [event["id"] for event in second["events"]] == EXPECTED_ORDER[2:4]


async def test_paging_with_kinds(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    events = await _walk(call, limit=1, kinds=["watering", "fertilizing"])

    assert [event["id"] for event in events] == [_event_id(i) for i in (1, 3, 4, 6, 8)]


async def test_a_cursor_keeps_fractions_of_a_second(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    events = [
        _event(1, "2026-01-01T08:00:00.000002+01:00"),
        _event(2, "2026-01-01T07:00:00.000001Z"),
        _event(3, "2026-01-01T07:00:00Z"),
    ]
    _seed(hass_storage, plants=[_live("aloe", "Aloe", events)], retired=[])
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    first = await _ok(call, limit=1)
    walked = await _walk(call, limit=1)

    assert first["next_cursor"] == f"2026-01-01T07:00:00.000002Z|{_event_id(1)}"
    assert [event["id"] for event in walked] == [_event_id(i) for i in (1, 2, 3)]


async def test_a_cursor_entry_deleted_between_pages(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    _entry, manager = await _setup(hass)
    call = await _client(hass, hass_ws_client)
    first = await _ok(call, limit=4)
    assert first["events"][-1]["id"] == _event_id(3)

    plant = manager.get_plant("aloe")
    await manager.async_delete_care_event(
        "aloe", expected_revision=plant.revision, event_id=_event_id(3)
    )
    second = await _ok(call, cursor=first["next_cursor"])

    assert [event["id"] for event in second["events"]] == EXPECTED_ORDER[4:]


@pytest.mark.parametrize(
    "cursor",
    [
        "",
        "no separator",
        f"2026-03-01T10:00:00Z{_event_id(1)}",
        f"2026-03-01T10:00:00Z|{_event_id(1)}|x",
        f"yesterday|{_event_id(1)}",
        f"2026-03-01T10:00:00|{_event_id(1)}",
        f"2026-03-01T12:00:00+02:00|{_event_id(1)}",
        "2026-03-01T10:00:00Z|not-a-uuid",
        "2026-03-01T10:00:00Z|00000000-0000-1000-8000-000000000001",
        "2026-03-01T10:00:00Z|00000000000040008000000000000001",
        f"2026-03-01T10:00:00Z|{_event_id(1)}" + " " * 100,
        5,
        None,
    ],
)
async def test_a_malformed_cursor_is_refused(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
    cursor: object,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    response = await call(cursor=cursor)

    assert response["error"]["code"] == "invalid_format"


@pytest.mark.parametrize(
    "payload",
    [
        {"limit": 0},
        {"limit": 101},
        {"limit": True},
        {"limit": "5"},
        {"kinds": []},
        {"kinds": ["watering", "watering"]},
        {"kinds": ["sowing"]},
        {"kinds": "watering"},
        {"kinds": [1]},
        {"kinds": [["watering"]]},
        {"kinds": [{}]},
        {"with_photos": "yes"},
        {"photo_kinds": []},
        {"photo_kinds": ["watering", "watering"]},
        {"photo_kinds": ["sowing"]},
        {"photo_kinds": "watering"},
        {"photo_kinds": [1]},
        {"plant_id": " aloe"},
        {"plant_id": ""},
        {"extra": 1},
    ],
)
async def test_invalid_fields_are_refused(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
    payload: dict[str, Any],
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    response = await call(**payload)

    assert response["error"]["code"] == "invalid_format"


async def test_limit_bounds_are_accepted(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    assert len((await _ok(call, limit=1))["events"]) == 1
    assert len((await _ok(call, limit=100))["events"]) == len(EXPECTED_ORDER)


# --- Facets and photos ----------------------------------------------------


async def test_facets_come_with_the_first_page_and_ignore_the_filters(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    everything = await _ok(call, kinds=["note"], with_photos=True, limit=1)
    aloe = await _ok(call, plant_id="aloe", kinds=["watering"])
    fern = await _ok(call, plant_id="fern", photo_kinds=["watering"])

    assert everything["events"] == []
    assert everything["facets"] == {
        "kinds": ["watering", "fertilizing", "pruning", "repotting", "note"],
        "has_photos": True,
        "water": [],
    }
    assert aloe["facets"] == {
        "kinds": ["watering", "fertilizing", "note"],
        "has_photos": True,
        "water": [],
    }
    assert fern["facets"] == {
        "kinds": ["watering", "repotting"],
        "has_photos": True,
        "water": [],
    }
    second = await _ok(call, limit=1, cursor=(await _ok(call, limit=1))["next_cursor"])
    assert second["facets"] is None


async def test_facets_without_care(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(
        hass_storage,
        plants=[_live("aloe", "Aloe", [_event(1, "2026-01-01T08:00:00Z")])],
        retired=[],
    )
    _entry, manager = await _setup(hass)
    empty = await manager.async_create_plant(name="Office Aloe")
    call = await _client(hass, hass_ws_client)

    page = await _ok(call, plant_id=empty.id)

    assert page == {
        "events": [],
        "care_photos": {},
        "water": [],
        "next_cursor": None,
        "facets": {"kinds": [], "has_photos": False, "water": []},
    }
    assert (await _ok(call))["facets"] == {
        "kinds": ["watering"],
        "has_photos": False,
        "water": [],
    }


async def test_care_photos_hold_exactly_the_photos_of_the_page(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    _entry, manager = await _setup(hass)
    for index in (1, 2, 3, 4):
        manager._photo_meta.set_care(_photo(index), _meta(index))
    call = await _client(hass, hass_ws_client)

    first = await _ok(call, limit=3)
    rest = await _ok(call, cursor=first["next_cursor"])

    # Page one holds events 1, 2 and 7: photo 1 of Aloe, photo 4 of Fern.
    assert first["care_photos"] == {
        _photo(1): _meta(1).as_view(),
        _photo(4): _meta(4).as_view(),
    }
    assert rest["care_photos"] == {
        _photo(2): _meta(2).as_view(),
        _photo(3): _meta(3).as_view(),
    }


# --- plants/list ----------------------------------------------------------


async def _has_care_photos(
    hass: HomeAssistant, hass_ws_client: WebSocketGenerator
) -> bool:
    client = await hass_ws_client(hass)
    await client.send_json_auto_id({"type": "smart_plants/plants/list"})
    response = await client.receive_json()
    assert response["success"], response
    value: bool = response["result"]["has_care_photos"]
    return value


@pytest.mark.parametrize(
    "case",
    [
        ([_live("aloe", "Aloe", ALOE[1:])], [], False),
        ([_live("aloe", "Aloe", ALOE)], [], True),
        ([_live("aloe", "Aloe", ALOE[1:])], [_retired("fern", "Fern", FERN)], True),
        ([], [_retired("fern", "Fern", FERN)], True),
        ([], [_retired("fern", "Fern", FERN[1:])], False),
    ],
)
async def test_plants_list_tells_whether_any_care_photo_exists(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
    case: tuple[list[dict[str, Any]], list[dict[str, Any]], bool],
) -> None:
    plants, retired, expected = case
    _seed(hass_storage, plants=plants, retired=retired)
    await _setup(hass)

    assert await _has_care_photos(hass, hass_ws_client) is expected


# --- Access and errors ----------------------------------------------------


async def test_unknown_plant_is_not_found(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client)

    response = await call(plant_id="no-such-plant")

    assert response["error"]["code"] == "not_found"


async def test_admin_only(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
    hass_read_only_access_token: str,
) -> None:
    _seed(hass_storage)
    await _setup(hass)
    call = await _client(hass, hass_ws_client, access_token=hass_read_only_access_token)

    response = await call()

    assert response["error"]["code"] == "unauthorized"


async def test_not_loaded(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    entry, _manager = await _setup(hass)
    assert await hass.config_entries.async_unload(entry.entry_id)
    await hass.async_block_till_done()
    call = await _client(hass, hass_ws_client)

    response = await call()

    assert response["error"]["code"] == "integration_not_loaded"


async def test_a_manager_that_stopped_is_not_loaded(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    hass_ws_client: WebSocketGenerator,
) -> None:
    _seed(hass_storage)
    _entry, manager = await _setup(hass)
    call = await _client(hass, hass_ws_client)

    with patch.object(
        type(manager),
        "care_timeline",
        side_effect=SmartPlantsManagerUnavailableError("stopped"),
    ):
        response = await call()

    assert response["error"]["code"] == "integration_not_loaded"
