"""
Tests for photos on care entries.

Covers the stored copy and its metadata, the HTTP endpoints with their
limits, the low-disk reply and its override, what editing, deleting,
retiring and deleting plants do to the photos, the startup sweep, the
storage invariants and migration, the shared decode slot, the replies that
carry photo metadata and diagnostics.
"""

from __future__ import annotations

import asyncio
import copy
import errno
import hashlib
import io
import json
import os
import re
import threading
import time
from pathlib import Path
from typing import Any
from unittest.mock import patch

import custom_components.smart_plants as integration
import pytest
from aiohttp import FormData
from custom_components.smart_plants import http as http_module
from custom_components.smart_plants import manager as manager_module
from custom_components.smart_plants.care import (
    MAX_CARE_EVENTS,
    CareEvent,
    rotate_for_append,
)
from custom_components.smart_plants.const import (
    CARE_PHOTO_MAX_PER_ENTRY,
    CARE_PHOTO_MAX_PER_PLANT,
    CARE_PHOTO_MAX_TOTAL,
    DOMAIN,
    IMAGE_MAX_UPLOAD_BYTES,
    IMAGE_ORPHAN_GRACE_SECONDS,
    IMAGE_VARIANT_SIZES,
    PHOTO_META_STORAGE_KEY,
    SINGLETON_UNIQUE_ID,
    STORAGE_KEY,
)
from custom_components.smart_plants.diagnostics import (
    async_get_config_entry_diagnostics,
)
from custom_components.smart_plants.images import (
    care_plant_dirname,
    delete_variant_files,
    get_care_cache_dir,
    get_care_photos_dir,
    make_variant,
    process_care_photo,
    stored_image_thumbhash,
    sweep_care_photos,
    validate_and_reencode,
    write_care_photo,
)
from custom_components.smart_plants.manager import SmartPlantsManager
from custom_components.smart_plants.models import (
    InventorySnapshot,
    PlantRecord,
    care_photo_ids,
    check_care_photo_invariants,
)
from custom_components.smart_plants.photo_meta import (
    CarePhotoMeta,
    PhotoMetaStore,
    is_valid_thumbhash,
)
from custom_components.smart_plants.storage import (
    SmartPlantsInvalidStorageError,
    SmartPlantsStore,
)
from homeassistant.core import HomeAssistant
from PIL import Image
from pytest_homeassistant_custom_component.common import CLIENT_ID, MockConfigEntry
from pytest_homeassistant_custom_component.typing import (
    ClientSessionGenerator,
    WebSocketGenerator,
)

_PLENTY = 50 * 1024**3
_MB = 1024 * 1024
_WHEN = "2026-01-02T10:00:00+00:00"
_HEX32 = re.compile(r"[0-9a-f]{32}")


@pytest.fixture(autouse=True)
def free_disk() -> Any:
    """Report plenty of free space unless a test says otherwise."""
    free = {"bytes": _PLENTY}

    def _free_disk_bytes(_path: Path) -> int:
        return free["bytes"]

    with patch.object(manager_module, "free_disk_bytes", _free_disk_bytes):
        yield free


async def _setup(hass: HomeAssistant) -> tuple[MockConfigEntry, SmartPlantsManager]:
    entry = MockConfigEntry(domain=DOMAIN, data={}, unique_id=SINGLETON_UNIQUE_ID)
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    return entry, entry.runtime_data.manager


def _jpeg(width: int = 400, height: int = 300, colour: int = 90) -> bytes:
    buffer = io.BytesIO()
    Image.new("RGB", (width, height), (colour, 160, 70)).save(buffer, format="JPEG")
    return buffer.getvalue()


async def _plant_with_entry(
    manager: SmartPlantsManager,
    name: str = "Aloe",
    *,
    kind: str = "watering",
    payload: dict[str, Any] | None = None,
) -> tuple[PlantRecord, CareEvent]:
    plant = await manager.async_create_plant(name=name)
    return await manager.async_add_care_event(
        plant.id,
        expected_revision=plant.revision,
        kind=kind,
        occurred_at=_WHEN,
        payload=payload if payload is not None else {"note": None},
    )


def _photos_url(plant_id: str, event_id: str, query: str = "") -> str:
    return f"/api/smart_plants/plants/{plant_id}/care/{event_id}/photos{query}"


def _photo_url(plant_id: str, event_id: str, photo_id: str, query: str = "") -> str:
    return _photos_url(plant_id, event_id, f"/{photo_id}{query}")


async def _post(  # noqa: PLR0913
    client: Any,
    plant_id: str,
    event_id: str,
    revision: int,
    *,
    data: bytes | None = None,
    extra: str = "",
) -> Any:
    return await client.post(
        _photos_url(plant_id, event_id, f"?expected_revision={revision}{extra}"),
        data=data if data is not None else _jpeg(),
        headers={"Content-Type": "image/jpeg"},
    )


async def _upload(
    client: Any, plant_id: str, event_id: str, revision: int, **kwargs: Any
) -> dict[str, Any]:
    response = await _post(client, plant_id, event_id, revision, **kwargs)
    assert response.status == 200, await response.text()
    body: dict[str, Any] = await response.json()
    return body


async def _user_token(hass: HomeAssistant, group: str) -> str:
    user = await hass.auth.async_create_user("Test user", group_ids=[group])
    refresh_token = await hass.auth.async_create_refresh_token(
        user, CLIENT_ID, credential=None
    )
    return hass.auth.async_create_access_token(refresh_token)


def _large_path(hass: HomeAssistant, plant_id: str, photo_id: str) -> Path:
    return (
        get_care_photos_dir(hass)
        / care_plant_dirname(plant_id)
        / photo_id
        / "large.webp"
    )


def _cache_dir(hass: HomeAssistant, plant_id: str, photo_id: str) -> Path:
    return get_care_cache_dir(hass) / care_plant_dirname(plant_id) / photo_id


def _dimensions(data: bytes) -> tuple[int, int]:
    with Image.open(io.BytesIO(data)) as decoded:
        assert decoded.format == "WEBP"
        return decoded.size


async def _ws(hass: HomeAssistant, hass_ws_client: WebSocketGenerator) -> Any:
    client = await hass_ws_client(hass)

    async def call(payload: dict[str, Any]) -> dict[str, Any]:
        await client.send_json_auto_id(payload)
        response: dict[str, Any] = await client.receive_json()
        assert response["success"], response
        result: dict[str, Any] = response["result"]
        return result

    return call


# --- Stored copy --------------------------------------------------------------


def test_process_scales_to_the_large_size_and_hashes_the_file() -> None:
    processed = process_care_photo(_jpeg(2000, 1500), "image/jpeg")
    assert (processed.width, processed.height) == (1600, 1200)
    assert _dimensions(processed.data) == (1600, 1200)
    assert processed.v == hashlib.sha256(processed.data).hexdigest()[:16]
    assert is_valid_thumbhash(processed.thumbhash)
    assert re.fullmatch(r"[0-9a-f]{32}", processed.photo_id)


def test_process_never_enlarges_and_encodes_at_method_four() -> None:
    saved: list[dict[str, Any]] = []
    original = Image.Image.save

    def _spy(self: Image.Image, fp: Any, format: Any = None, **params: Any) -> None:  # noqa: A002
        saved.append({"format": format, **params})
        original(self, fp, format, **params)

    raw = _jpeg(400, 300)
    with patch.object(Image.Image, "save", _spy):
        processed = process_care_photo(raw, "image/jpeg")
    assert (processed.width, processed.height) == (400, 300)
    assert saved == [
        {"format": "WEBP", "quality": 80, "method": 4, "exact": False},
    ]


def test_process_keeps_the_upload_checks() -> None:
    with pytest.raises(ValueError, match="does not match"):
        process_care_photo(_jpeg(), "image/png")
    with pytest.raises(ValueError, match="exceed"):
        process_care_photo(_jpeg(2049, 100), "image/jpeg")


# --- Upload, read and remove over HTTP ----------------------------------------


async def test_upload_stores_the_photo_and_replies_with_it(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    hass_ws_client: WebSocketGenerator,
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()

    body = await _upload(client, plant.id, event.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    meta = body["care_photos"][photo_id]
    assert set(meta) == {"w", "h", "thumbhash", "added_at", "v"}
    assert (meta["w"], meta["h"]) == (400, 300)
    assert body["plant"]["revision"] == plant.revision + 1
    assert body["event"]["id"] == event.id
    stored = _large_path(hass, plant.id, photo_id).read_bytes()
    assert meta["v"] == hashlib.sha256(stored).hexdigest()[:16]
    # Only the large copy is made on upload.
    assert not _cache_dir(hass, plant.id, photo_id).exists()

    call = await _ws(hass, hass_ws_client)
    listed = await call({"type": "smart_plants/care/list", "plant_id": plant.id})
    assert listed["events"][0]["photos"] == [photo_id]
    assert listed["care_photos"] == {photo_id: meta}
    # Entries without photos keep their shape.
    other, _other_event = await _plant_with_entry(manager, "Fern")
    plain = await call({"type": "smart_plants/care/list", "plant_id": other.id})
    assert "photos" not in plain["events"][0]
    assert plain["care_photos"] == {}


async def test_get_serves_each_size_with_the_cache_rule(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    body = await _upload(
        client, plant.id, event.id, plant.revision, data=_jpeg(1800, 900)
    )
    photo_id = body["event"]["photos"][0]
    version = body["care_photos"][photo_id]["v"]

    response = await client.get(_photo_url(plant.id, event.id, photo_id))
    assert response.status == 200
    assert response.headers["Cache-Control"] == "no-store"
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.content_type == "image/webp"
    assert _dimensions(await response.read()) == (1600, 800)

    for size, expected in (("thumb", (320, 160)), ("thumb2x", (640, 320))):
        response = await client.get(
            _photo_url(plant.id, event.id, photo_id, f"?size={size}&v={version}")
        )
        assert response.status == 200
        assert response.headers["Cache-Control"] == (
            "private, max-age=31536000, immutable"
        )
        assert _dimensions(await response.read()) == expected
        assert (_cache_dir(hass, plant.id, photo_id) / f"{size}.webp").is_file()

    stale = await client.get(
        _photo_url(plant.id, event.id, photo_id, "?size=thumb&v=0000000000000000")
    )
    assert stale.headers["Cache-Control"] == "no-store"
    bad = await client.get(_photo_url(plant.id, event.id, photo_id, "?size=huge"))
    assert bad.status == 400


async def test_concurrent_thumbnail_requests_make_one_copy(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    entered = threading.Event()
    release = threading.Event()
    calls: list[int] = []
    real_make_variant = make_variant

    def _slow_variant(data: bytes, longest: int) -> bytes:
        calls.append(longest)
        entered.set()
        assert release.wait(timeout=10)
        return real_make_variant(data, longest)

    url = _photo_url(plant.id, event.id, photo_id, "?size=thumb2x")
    with patch.object(manager_module, "make_variant", _slow_variant):
        requests = [asyncio.ensure_future(client.get(url)) for _ in range(3)]
        assert await hass.async_add_executor_job(entered.wait, 10)
        for _ in range(500):
            if manager._variant_locks.get(photo_id, (None, 0))[1] == 3:
                break
            await asyncio.sleep(0.01)
        release.set()
        responses = await asyncio.gather(*requests)
    assert [response.status for response in responses] == [200, 200, 200]
    assert calls == [640]
    assert manager._variant_locks == {}


async def test_photo_under_the_wrong_plant_or_entry_is_not_found(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    other, other_event = await _plant_with_entry(manager, "Fern")
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    photo_id = body["event"]["photos"][0]

    for url in (
        _photo_url(other.id, other_event.id, photo_id),
        _photo_url(plant.id, other_event.id, photo_id),
        _photo_url(plant.id, event.id, "0" * 32),
        _photo_url("missing", event.id, photo_id),
    ):
        response = await client.get(url)
        assert response.status == 404, url
        assert (await response.json())["error"]["code"] == "not_found"
    missing = await _post(client, plant.id, "not-an-entry", plant.revision + 1)
    assert missing.status == 404


@pytest.mark.parametrize("group", ["system-users", "system-read-only"])
async def test_every_method_is_admin_only(
    hass: HomeAssistant, hass_client: ClientSessionGenerator, group: str
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    admin = await hass_client()
    body = await _upload(admin, plant.id, event.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    revision = body["plant"]["revision"]
    client = await hass_client(await _user_token(hass, group))

    get = await client.get(_photo_url(plant.id, event.id, photo_id))
    post = await _post(client, plant.id, event.id, revision)
    delete = await client.delete(
        _photo_url(plant.id, event.id, photo_id, f"?expected_revision={revision}")
    )
    assert [get.status, post.status, delete.status] == [401, 401, 401]
    assert manager.get_plant(plant.id).care_events[0].photos == (photo_id,)


async def test_upload_checks_the_revision(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    stale = await _post(client, plant.id, event.id, plant.revision - 1)
    assert stale.status == 409
    assert (await stale.json())["error"]["code"] == "revision_conflict"
    missing = await client.post(
        _photos_url(plant.id, event.id),
        data=_jpeg(),
        headers={"Content-Type": "image/jpeg"},
    )
    assert missing.status == 400
    assert not get_care_photos_dir(hass).exists()


async def test_delete_removes_the_photo_and_its_files(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    first = await _upload(client, plant.id, event.id, plant.revision)
    second = await _upload(
        client, plant.id, event.id, first["plant"]["revision"], data=_jpeg(colour=10)
    )
    keep, gone = second["event"]["photos"]
    await client.get(_photo_url(plant.id, event.id, gone, "?size=thumb"))
    assert _cache_dir(hass, plant.id, gone).is_dir()

    response = await client.delete(
        _photo_url(
            plant.id,
            event.id,
            gone,
            f"?expected_revision={second['plant']['revision']}",
        )
    )
    assert response.status == 200
    body = await response.json()
    assert body["event"]["photos"] == [keep]
    assert set(body["care_photos"]) == {keep}
    assert not _large_path(hass, plant.id, gone).parent.exists()
    assert not _cache_dir(hass, plant.id, gone).exists()
    assert _large_path(hass, plant.id, keep).is_file()
    assert manager.care_photo_version(gone) is None

    again = await client.delete(
        _photo_url(
            plant.id, event.id, gone, f"?expected_revision={body['plant']['revision']}"
        )
    )
    assert again.status == 404


async def test_retired_plant_photos_are_read_only(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    hass_ws_client: WebSocketGenerator,
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    archived = await manager.async_archive_plant(
        plant.id, expected_revision=body["plant"]["revision"]
    )
    await hass.async_block_till_done()

    response = await client.get(_photo_url(plant.id, event.id, photo_id))
    assert response.status == 200
    post = await _post(client, plant.id, event.id, archived.revision)
    delete = await client.delete(
        _photo_url(
            plant.id, event.id, photo_id, f"?expected_revision={archived.revision}"
        )
    )
    assert [post.status, delete.status] == [404, 404]

    call = await _ws(hass, hass_ws_client)
    got = await call({"type": "smart_plants/archive/get", "plant_id": plant.id})
    assert set(got["care_photos"]) == {photo_id}

    # Restoring brings the photo back with the entry.
    check = manager.restore_check(plant.id)
    restored = await manager.async_restore_plant(
        plant.id,
        expected_revision=archived.revision,
        name="Aloe",
        include_sources_in_use=False,
        expected_name_taken=check["name_taken"],
        expected_sources_in_use=[],
    )
    await hass.async_block_till_done()
    photos = [item for item in restored.care_events if item.photos]
    assert [item.photos for item in photos] == [(photo_id,)]
    assert _large_path(hass, plant.id, photo_id).is_file()


# --- Limits and disk space ----------------------------------------------------


async def test_entry_limit(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    revision = plant.revision
    for index in range(CARE_PHOTO_MAX_PER_ENTRY):
        body = await _upload(
            client, plant.id, event.id, revision, data=_jpeg(colour=index * 20)
        )
        revision = body["plant"]["revision"]
    response = await _post(client, plant.id, event.id, revision)
    assert response.status == 400
    error = (await response.json())["error"]
    assert error["code"] == "photo_limit"
    assert (error["scope"], error["max"]) == ("entry", CARE_PHOTO_MAX_PER_ENTRY)


@pytest.mark.parametrize(
    ("constant", "scope"),
    [("CARE_PHOTO_MAX_PER_PLANT", "plant"), ("CARE_PHOTO_MAX_TOTAL", "total")],
)
async def test_plant_and_total_limits(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    constant: str,
    scope: str,
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    plant = manager.get_plant(plant.id)
    second = await manager.async_add_care_event(
        plant.id,
        expected_revision=plant.revision,
        kind="watering",
        occurred_at=_WHEN,
        payload={"note": None},
    )
    target_plant, target_event = second
    if scope == "total":
        target_plant, target_event = await _plant_with_entry(manager, "Fern")
    with patch.object(manager_module, constant, 1):
        response = await _post(
            client, target_plant.id, target_event.id, target_plant.revision
        )
    assert response.status == 400
    error = (await response.json())["error"]
    assert (error["code"], error["scope"], error["max"]) == ("photo_limit", scope, 1)
    assert body["event"]["photos"]


async def test_low_disk_asks_and_accepts_the_override(
    hass: HomeAssistant, hass_client: ClientSessionGenerator, free_disk: Any
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    free_disk["bytes"] = 500 * _MB

    response = await _post(client, plant.id, event.id, plant.revision)
    assert response.status == 507
    error = (await response.json())["error"]
    assert error["code"] == "disk_low"
    assert error["free_bytes"] == 500 * _MB
    assert error["override_allowed"] is True
    assert manager.get_plant(plant.id).revision == plant.revision
    assert not get_care_photos_dir(hass).exists()

    body = await _upload(
        client, plant.id, event.id, plant.revision, extra="&allow_low_disk=1"
    )
    assert len(body["event"]["photos"]) == 1


async def test_very_low_disk_refuses_even_with_the_override(
    hass: HomeAssistant, hass_client: ClientSessionGenerator, free_disk: Any
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    free_disk["bytes"] = 150 * _MB

    for extra in ("", "&allow_low_disk=1"):
        response = await _post(client, plant.id, event.id, plant.revision, extra=extra)
        assert response.status == 507
        error = (await response.json())["error"]
        assert (error["code"], error["override_allowed"]) == ("disk_low", False)
        assert error["free_bytes"] == 150 * _MB

    # Without a hard minimum the override is accepted at any free space.
    with patch.object(manager_module, "CARE_PHOTO_HARD_MIN_FREE_BYTES", 0):
        body = await _upload(
            client, plant.id, event.id, plant.revision, extra="&allow_low_disk=1"
        )
    assert len(body["event"]["photos"]) == 1


async def test_a_full_disk_while_writing_leaves_no_file(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()

    def _full(_fd: int) -> None:
        raise OSError(errno.ENOSPC, os.strerror(errno.ENOSPC))

    with patch("custom_components.smart_plants.images.os.fsync", _full):
        response = await _post(client, plant.id, event.id, plant.revision)
    assert response.status == 507
    assert (await response.json())["error"]["code"] == "disk_full"
    assert manager.get_plant(plant.id).revision == plant.revision
    photos_dir = get_care_photos_dir(hass)
    leftovers = [path for path in photos_dir.rglob("*") if path.is_file()]
    assert leftovers == []


async def test_a_failed_save_removes_the_written_file(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    from custom_components.smart_plants.storage import (  # noqa: PLC0415
        SmartPlantsStorageError,
    )

    with patch.object(
        manager._store, "async_save", side_effect=SmartPlantsStorageError("boom")
    ):
        response = await _post(client, plant.id, event.id, plant.revision)
    assert response.status == 500
    assert (await response.json())["error"]["code"] == "storage_failed"
    leftovers = [
        path for path in get_care_photos_dir(hass).rglob("*") if path.is_file()
    ]
    assert leftovers == []
    assert manager.photo_meta_count == 0


# --- Entries, history and plants ----------------------------------------------


async def test_edit_keeps_photos_also_when_the_kind_changes(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    edited_plant, edited = await manager.async_edit_care_event(
        plant.id,
        expected_revision=body["plant"]["revision"],
        event_id=event.id,
        kind="pruning",
        occurred_at=_WHEN,
        payload={"part": None, "note": "Trimmed"},
    )
    assert edited.kind == "pruning"
    assert edited.photos == (photo_id,)
    assert edited_plant.care_events[0].photos == (photo_id,)


async def test_a_note_may_have_only_photos_but_not_lose_its_last(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(
        manager, kind="note", payload={"text": "New leaf"}
    )
    client = await hass_client()
    # A note without text and without photos is still refused.
    with pytest.raises(manager_module.SmartPlantsValidationError):
        await manager.async_edit_care_event(
            plant.id,
            expected_revision=plant.revision,
            event_id=event.id,
            kind="note",
            occurred_at=_WHEN,
            payload={"text": None},
        )
    body = await _upload(client, plant.id, event.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    textless, edited = await manager.async_edit_care_event(
        plant.id,
        expected_revision=body["plant"]["revision"],
        event_id=event.id,
        kind="note",
        occurred_at=_WHEN,
        payload={"text": None},
    )
    assert edited.payload["text"] is None
    response = await client.delete(
        _photo_url(
            plant.id, event.id, photo_id, f"?expected_revision={textless.revision}"
        )
    )
    assert response.status == 400
    assert (await response.json())["error"]["code"] == "note_needs_text"
    assert manager.get_plant(plant.id).care_events[0].photos == (photo_id,)


async def test_deleting_an_entry_deletes_its_photos(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    await manager.async_delete_care_event(
        plant.id, expected_revision=body["plant"]["revision"], event_id=event.id
    )
    assert not _large_path(hass, plant.id, photo_id).exists()
    assert manager.care_photo_version(photo_id) is None


@pytest.mark.parametrize("retire_first", [False, True])
async def test_deleting_a_plant_deletes_its_photos(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    retire_first: bool,  # noqa: FBT001
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    other, other_event = await _plant_with_entry(manager, "Fern")
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    kept = await _upload(client, other.id, other_event.id, other.revision)
    photo_id = body["event"]["photos"][0]
    revision = body["plant"]["revision"]
    if retire_first:
        archived = await manager.async_archive_plant(
            plant.id, expected_revision=revision
        )
        await hass.async_block_till_done()
        assert _large_path(hass, plant.id, photo_id).is_file()
        await manager.async_delete_archived(
            plant.id, expected_revision=archived.revision
        )
    else:
        await manager.async_delete_plant(plant.id, expected_revision=revision)
    await hass.async_block_till_done()
    assert not (get_care_photos_dir(hass) / care_plant_dirname(plant.id)).exists()
    assert manager.care_photo_version(photo_id) is None
    kept_id = kept["event"]["photos"][0]
    assert _large_path(hass, other.id, kept_id).is_file()


def _event(
    index: int, *, kind: str = "watering", photos: tuple[str, ...] = ()
) -> CareEvent:
    day = f"2025-{1 + index // 28 % 12:02d}-{1 + index % 28:02d}"
    stored: dict[str, Any] = {
        "schema_version": 2,
        "id": f"00000000-0000-4000-8000-{index:012d}",
        "kind": kind,
        "provenance": "manual",
        "task_id": None,
        "occurred_at": f"{day}T10:00:00+00:00",
        "local_date": day,
        "created_at": "2026-01-01T00:00:00Z",
        "updated_at": "2026-01-01T00:00:00Z",
        "payload": {"note": None},
    }
    if photos:
        stored["photos"] = list(photos)
    return CareEvent.from_storage(stored)


def test_rotation_never_drops_an_entry_with_photos() -> None:
    # The oldest waterings carry photos; rotation must skip them.
    events = tuple(
        _event(index, photos=(f"{index:032x}",) if index < 100 else ())
        for index in range(MAX_CARE_EVENTS)
    )
    remaining = rotate_for_append(events)
    assert len(remaining) == MAX_CARE_EVENTS - 1
    assert sum(1 for event in remaining if event.photos) == 100


def _detected(index: int, minute: int, photos: tuple[str, ...] = ()) -> CareEvent:
    """Return a detected watering on 2025-01-02 at 10:``minute``."""
    stored = _event(index, photos=photos).as_storage()
    stored.update(
        provenance="sensor",
        occurred_at=f"2025-01-02T10:{minute:02d}:00+00:00",
        local_date="2025-01-02",
    )
    return CareEvent.from_storage(stored)


def _plant_of(*events: CareEvent) -> PlantRecord:
    return PlantRecord(
        id="p",
        revision=1,
        name="Aloe",
        created_at="2026-01-01T00:00:00Z",
        care_events=events,
    )


def _log_watering(
    plant: PlantRecord, occurred_at: str, note: str | None = "Rain water"
) -> tuple[PlantRecord, CareEvent]:
    return manager_module._with_care_event(
        plant,
        kind="watering",
        occurred_at=occurred_at,
        payload={"note": note},
        provenance="manual",
        task_id=None,
    )


def _photo(index: int) -> str:
    return f"{index:032x}"


def test_photos_of_a_replaced_detected_watering_move_to_the_logged_one() -> None:
    other = _event(10, photos=(_photo(9),))
    detected = _detected(2, 0, (_photo(1), _photo(2)))
    plain = _detected(3, 10)
    later = _detected(4, 20, (_photo(3),))
    plant = _plant_of(other, detected, plain, later)

    updated, event = _log_watering(plant, "2025-01-02T10:30:00+00:00")

    # One watering is left: the logged one, with every detected photo in
    # stored order. The other entry keeps its photo.
    assert updated.care_events == (other, event)
    assert event.provenance == "manual"
    assert event.payload["note"] == "Rain water"
    assert event.photos == (_photo(1), _photo(2), _photo(3))
    assert updated.revision == plant.revision + 1
    assert sorted(care_photo_ids(updated.care_events)) == sorted(
        care_photo_ids(plant.care_events)
    )
    check_care_photo_invariants(
        InventorySnapshot(revision=1, plants={"p": updated}),
        per_plant=CARE_PHOTO_MAX_PER_PLANT,
        total=CARE_PHOTO_MAX_TOTAL,
    )
    # The stored event round-trips with the moved photos.
    assert CareEvent.from_storage(event.as_storage()) == event


def test_a_detected_watering_whose_photos_do_not_fit_stays() -> None:
    first = _detected(1, 0, (_photo(1), _photo(2), _photo(3)))
    too_many = _detected(2, 10, (_photo(4), _photo(5)))
    fits = _detected(3, 20, (_photo(6),))
    plant = _plant_of(first, too_many, fits)

    updated, event = _log_watering(plant, "2025-01-02T10:30:00+00:00")

    assert event.photos == (_photo(1), _photo(2), _photo(3), _photo(6))
    assert len(event.photos) == CARE_PHOTO_MAX_PER_ENTRY
    # The entry that did not fit is kept whole, not split.
    assert updated.care_events == (too_many, event)
    assert sorted(care_photo_ids(updated.care_events)) == sorted(
        care_photo_ids(plant.care_events)
    )


def test_photos_of_the_new_entry_count_toward_the_limit() -> None:
    detected = _detected(1, 0, (_photo(1), _photo(2), _photo(3)))
    plant = _plant_of(detected)
    logged = CareEvent.from_storage(
        {
            **_detected(2, 30, (_photo(4), _photo(5))).as_storage(),
            "provenance": "manual",
        }
    )

    kept, event = manager_module._without_detected_watering(plant, logged)

    assert kept is plant
    assert event is logged


def _noted(event: CareEvent, note: str) -> CareEvent:
    return CareEvent.from_storage({**event.as_storage(), "payload": {"note": note}})


def test_the_note_of_a_replaced_detected_watering_is_kept_with_its_photos() -> None:
    detected = _noted(_detected(1, 0, (_photo(1),)), "Leaves drooping")
    plant = _plant_of(detected, _detected(2, 10))

    updated, event = _log_watering(plant, "2025-01-02T10:30:00+00:00", note=None)

    assert updated.care_events == (event,)
    assert event.payload["note"] == "Leaves drooping"
    assert event.photos == (_photo(1),)
    assert CareEvent.from_storage(event.as_storage()) == event


def test_a_new_note_wins_over_the_notes_of_replaced_detected_waterings() -> None:
    plant = _plant_of(
        _noted(_detected(1, 0), "First"), _noted(_detected(2, 10), "Second")
    )

    updated, event = _log_watering(plant, "2025-01-02T10:30:00+00:00")

    assert updated.care_events == (event,)
    assert event.payload["note"] == "Rain water"


def test_a_second_detected_note_is_not_dropped() -> None:
    first = _noted(_detected(1, 0), "First")
    second = _noted(_detected(2, 10, (_photo(1),)), "Second")

    updated, event = _log_watering(
        _plant_of(first, second), "2025-01-02T10:30:00+00:00", note=None
    )

    # An entry holds one note, so the second detected watering stays whole.
    assert updated.care_events == (second, event)
    assert event.payload["note"] == "First"
    assert event.photos == ()


def test_a_detected_watering_outside_the_quiet_time_keeps_its_photos() -> None:
    detected = _detected(1, 0, (_photo(1),))
    plant = _plant_of(detected)

    updated, event = _log_watering(plant, "2025-01-02T17:00:00+00:00")

    assert updated.care_events == (detected, event)
    assert event.photos == ()


async def test_a_logged_watering_takes_the_photos_of_the_detected_one(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    hass_ws_client: WebSocketGenerator,
) -> None:
    entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    plant, detected = await manager.async_add_care_event(
        plant.id,
        expected_revision=plant.revision,
        kind="watering",
        occurred_at=_WHEN,
        payload={"note": None},
        provenance="sensor",
    )
    client = await hass_client()
    body = await _upload(client, plant.id, detected.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    meta = body["care_photos"][photo_id]

    call = await _ws(hass, hass_ws_client)
    result = await call(
        {
            "type": "smart_plants/care/add_watering",
            "plant_id": plant.id,
            "expected_revision": body["plant"]["revision"],
            "occurred_at": "2026-01-02T10:30:00+00:00",
            "note": None,
        }
    )
    event_id = result["event"]["id"]
    assert result["event"]["provenance"] == "manual"
    assert result["event"]["photos"] == [photo_id]
    assert result["care_photos"] == {photo_id: meta}
    listed = await call({"type": "smart_plants/care/list", "plant_id": plant.id})
    assert [item["id"] for item in listed["events"]] == [event_id]
    assert listed["care_photos"] == {photo_id: meta}

    moved = await client.get(_photo_url(plant.id, event_id, photo_id))
    assert moved.status == 200
    gone = await client.get(_photo_url(plant.id, detected.id, photo_id))
    assert gone.status == 404
    assert _large_path(hass, plant.id, photo_id).is_file()

    # A restart runs the sweep, which must not take the moved photo for an
    # orphan, and keeps its metadata.
    old = time.time() - IMAGE_ORPHAN_GRACE_SECONDS - 60
    folder = _large_path(hass, plant.id, photo_id).parent
    os.utime(folder, (old, old))
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    manager = entry.runtime_data.manager
    (stored,) = manager.get_plant(plant.id).care_events
    assert stored.id == event_id
    assert stored.photos == (photo_id,)
    assert _large_path(hass, plant.id, photo_id).is_file()
    assert manager.care_photos_for((stored,)) == {photo_id: meta}
    served = await client.get(_photo_url(plant.id, event_id, photo_id))
    assert served.status == 200


# --- Storage ------------------------------------------------------------------


def _stored_inventory(plants: list[dict[str, Any]], minor: int = 23) -> dict[str, Any]:
    return {
        "version": 1,
        "minor_version": minor,
        "key": STORAGE_KEY,
        "data": {
            "revision": 1,
            "plants": plants,
            "pending_operations": [],
            "tombstones": [],
            "archived_plants": [],
        },
    }


def _plant_storage(plant_id: str, events: list[CareEvent]) -> dict[str, Any]:
    return PlantRecord(
        id=plant_id,
        revision=1,
        name=plant_id,
        created_at="2026-01-01T00:00:00Z",
        care_events=tuple(events),
    ).as_storage()


async def test_storage_round_trips_photos(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    hass_storage[STORAGE_KEY] = _stored_inventory(
        [_plant_storage("p", [_event(1, photos=("a" * 32, "b" * 32))])]
    )
    snapshot = await SmartPlantsStore(hass).async_load()
    assert snapshot.plants["p"].care_events[0].photos == ("a" * 32, "b" * 32)


async def test_minor_22_migrates_and_refuses_photos(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    hass_storage[STORAGE_KEY] = _stored_inventory(
        [_plant_storage("p", [_event(1)])], minor=22
    )
    snapshot = await SmartPlantsStore(hass).async_load()
    assert snapshot.plants["p"].care_events[0].photos == ()
    assert hass_storage[STORAGE_KEY]["minor_version"] == 24

    hass_storage[STORAGE_KEY] = _stored_inventory(
        [_plant_storage("p", [_event(1, photos=("a" * 32,))])], minor=22
    )
    with pytest.raises(SmartPlantsInvalidStorageError, match="care photos"):
        await SmartPlantsStore(hass).async_load()


@pytest.mark.parametrize(
    "case",
    # The same photo on two plants, a duplicate within one entry, too many
    # on one entry, and a note without text and without photos.
    ["shared", "duplicate", "entry_limit", "textless_note"],
)
async def test_storage_refuses_broken_photo_lists(
    hass: HomeAssistant, hass_storage: dict[str, Any], case: str
) -> None:
    plants = [_plant_storage("p", [_event(1, photos=("a" * 32,))])]
    if case == "shared":
        plants.append(_plant_storage("q", [_event(2, photos=("a" * 32,))]))
    event = plants[0]["care_events"][0]
    if case == "duplicate":
        event["photos"] = ["a" * 32, "a" * 32]
    elif case == "entry_limit":
        event["photos"] = [
            f"{index:032x}" for index in range(CARE_PHOTO_MAX_PER_ENTRY + 1)
        ]
    elif case == "textless_note":
        event["kind"] = "note"
        event["payload"] = {"text": None}
        del event["photos"]
    hass_storage[STORAGE_KEY] = _stored_inventory(plants)
    with pytest.raises(SmartPlantsInvalidStorageError):
        await SmartPlantsStore(hass).async_load()


async def test_storage_refuses_more_photos_than_the_plant_limit(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    events = [
        _event(index, photos=(f"{index:032x}",))
        for index in range(CARE_PHOTO_MAX_PER_PLANT + 1)
    ]
    hass_storage[STORAGE_KEY] = _stored_inventory([_plant_storage("p", events)])
    with pytest.raises(SmartPlantsInvalidStorageError, match="photos"):
        await SmartPlantsStore(hass).async_load()


async def test_storage_refuses_a_care_photo_id_equal_to_a_plant_photo(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    plant = _plant_storage("p", [_event(1, photos=("a" * 32,))])
    plant["image"] = {
        "id": "a" * 32,
        "content_type": "image/webp",
        "width": 10,
        "height": 10,
        "created_at": "2026-01-01T00:00:00Z",
    }
    hass_storage[STORAGE_KEY] = _stored_inventory([plant])
    with pytest.raises(SmartPlantsInvalidStorageError, match="plant photo"):
        await SmartPlantsStore(hass).async_load()


def test_total_limit_is_checked() -> None:
    from custom_components.smart_plants.models import (  # noqa: PLC0415
        InventorySnapshot,
        check_care_photo_invariants,
    )

    plants = {
        plant_id: PlantRecord.from_storage(
            _plant_storage(plant_id, [_event(index, photos=(f"{index:032x}",))])
        )
        for index, plant_id in enumerate(("p", "q"))
    }
    snapshot = InventorySnapshot(revision=1, plants=plants)
    check_care_photo_invariants(snapshot, per_plant=1, total=2)
    with pytest.raises(ValueError, match="care photos"):
        check_care_photo_invariants(snapshot, per_plant=1, total=1)
    assert CARE_PHOTO_MAX_TOTAL == 2000


# --- Sweep and background pass ------------------------------------------------


def test_sweep_removes_old_unreferenced_folders_only(tmp_path: Path) -> None:
    photos = tmp_path / "care"
    cache = tmp_path / "cache"
    old = time.time() - IMAGE_ORPHAN_GRACE_SECONDS - 60
    names = {"kept": "a" * 32, "young": "b" * 32, "orphan": "c" * 32}
    for name, photo_id in names.items():
        folder = photos / "plant" / photo_id
        folder.mkdir(parents=True)
        (folder / "large.webp").write_bytes(b"x")
        (cache / "plant" / photo_id).mkdir(parents=True)
        if name != "young":
            os.utime(folder, (old, old))
    (photos / "plant" / "not-a-photo").mkdir()
    (photos / "empty").mkdir()
    os.utime(photos / "empty", (old, old))
    # An empty plant folder an upload may just have created stays.
    (photos / "fresh").mkdir()

    removed = sweep_care_photos(
        photos,
        cache,
        frozenset({names["kept"]}),
        older_than_seconds=IMAGE_ORPHAN_GRACE_SECONDS,
    )
    assert removed == 1
    assert sorted(path.name for path in (photos / "plant").iterdir()) == sorted(
        [names["kept"], names["young"], "not-a-photo"]
    )
    assert not (photos / "empty").exists()
    assert (photos / "fresh").is_dir()
    assert [path.name for path in (cache / "plant").iterdir()] == [names["kept"]]


async def test_background_pass_rebuilds_lost_metadata_and_sweeps(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    meta = body["care_photos"][photo_id]
    orphan = get_care_photos_dir(hass) / care_plant_dirname(plant.id) / ("d" * 32)
    orphan.mkdir()
    old = time.time() - IMAGE_ORPHAN_GRACE_SECONDS - 60
    os.utime(orphan, (old, old))

    manager._photo_meta.discard(photo_id)
    await manager._photo_meta.async_flush()
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    manager = entry.runtime_data.manager

    rebuilt = manager.care_photos_for(manager.get_plant(plant.id).care_events)
    # The placeholder is computed again from the stored copy, whose pixels
    # differ slightly from the upload, so only its shape is checked.
    assert is_valid_thumbhash(rebuilt[photo_id]["thumbhash"])
    assert {key: rebuilt[photo_id][key] for key in ("w", "h", "v")} == {
        key: meta[key] for key in ("w", "h", "v")
    }
    assert not orphan.exists()
    assert _large_path(hass, plant.id, photo_id).is_file()


async def test_maintenance_starts_once_home_assistant_has_started(
    hass: HomeAssistant,
) -> None:
    calls: list[Any] = []

    def _at_started(hass_arg: HomeAssistant, job: Any) -> Any:
        calls.append(job)
        return lambda: None

    with patch.object(integration, "async_at_started", _at_started):
        _entry, manager = await _setup(hass)
    assert len(calls) == 1
    assert manager._photo_task is None
    calls[0](hass)
    task: Any = manager._photo_task
    assert task is not None
    await hass.async_block_till_done(wait_background_tasks=True)


# --- Decode slot --------------------------------------------------------------


async def test_two_uploads_never_decode_at_once(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    photo_plant = await manager.async_create_plant(name="Fern")
    client = await hass_client()
    spans: list[tuple[str, float, float]] = []
    first_started = threading.Event()
    release = threading.Event()

    def _span(name: str, work: Any) -> Any:
        def run(raw: bytes, content_type: str) -> Any:
            start = time.monotonic()
            if name == "care":
                first_started.set()
                assert release.wait(timeout=10)
            result = work(raw, content_type)
            spans.append((name, start, time.monotonic()))
            return result

        return run

    with (
        patch.object(
            manager_module, "process_care_photo", _span("care", process_care_photo)
        ),
        patch.object(
            manager_module,
            "validate_and_reencode",
            _span("plant", validate_and_reencode),
        ),
    ):
        care = asyncio.ensure_future(_post(client, plant.id, event.id, plant.revision))
        assert await hass.async_add_executor_job(first_started.wait, 10)
        upload = asyncio.ensure_future(
            client.post(
                f"/api/smart_plants/plants/{photo_plant.id}/image"
                f"?expected_revision={photo_plant.revision}",
                data=_jpeg(),
                headers={"Content-Type": "image/jpeg"},
            )
        )
        await asyncio.sleep(0.2)
        # The plant photo waits for the slot the care photo holds.
        assert [name for name, *_ in spans] == []
        release.set()
        responses = await asyncio.gather(care, upload)
    assert [response.status for response in responses] == [200, 200]
    (first, _, first_end), (second, second_start, _) = spans
    assert (first, second) == ("care", "plant")
    assert second_start >= first_end


async def test_the_placeholder_pass_takes_the_decode_slot(
    hass: HomeAssistant,
) -> None:
    _entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    plant = await manager.async_upsert_image(
        plant.id,
        expected_revision=plant.revision,
        raw_bytes=_jpeg(),
        declared_content_type="image/jpeg",
    )
    assert plant.image is not None
    manager._photo_meta.discard(plant.image.id)
    calls: list[str] = []
    real = stored_image_thumbhash

    def _counting(images_dir: Path, image_id: str) -> str:
        calls.append(image_id)
        return real(images_dir, image_id)

    with patch.object(manager_module, "stored_image_thumbhash", _counting):
        await manager._decode_slot.acquire()
        task = hass.async_create_task(manager._async_backfill_placeholders())
        await asyncio.sleep(0.1)
        assert calls == []
        manager._decode_slot.release()
        await task
    assert calls == [plant.image.id]
    assert manager.photo_meta_for([plant.image.id])


# --- Replies and diagnostics --------------------------------------------------


async def test_panel_info_lists_and_overview(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    hass_ws_client: WebSocketGenerator,
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    await _upload(client, plant.id, event.id, plant.revision)
    call = await _ws(hass, hass_ws_client)
    info = await call({"type": "smart_plants/panel/info"})
    assert info["care_photo_limits"] == {
        "per_entry": CARE_PHOTO_MAX_PER_ENTRY,
        "per_plant": CARE_PHOTO_MAX_PER_PLANT,
        "total": CARE_PHOTO_MAX_TOTAL,
    }
    for command in ("smart_plants/plants/list", "smart_plants/plants/overview"):
        result = await call({"type": command})
        rendered = json.dumps(result)
        assert '"photos"' not in rendered
        assert '"care_photos"' not in rendered
        if command == "smart_plants/plants/list":
            assert result["has_care_photos"] is True


async def test_diagnostics_count_care_photos_without_ids(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    other, other_event = await _plant_with_entry(manager, "Fern")
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    await _upload(
        client, plant.id, event.id, body["plant"]["revision"], data=_jpeg(colour=1)
    )
    await _upload(client, other.id, other_event.id, other.revision)
    await manager.async_archive_plant(
        other.id, expected_revision=manager.get_plant(other.id).revision
    )
    await hass.async_block_till_done()

    diagnostics = await async_get_config_entry_diagnostics(hass, entry)
    inventory = diagnostics["inventory"]
    assert inventory["care_photo_count"] == 2
    assert inventory["archived_care_photo_count"] == 1
    assert inventory["care_entries_with_photos"] == 2
    assert inventory["care_photo_meta_count"] == 3
    rendered = json.dumps(diagnostics)
    assert not _HEX32.search(rendered)
    assert "thumbhash" not in rendered


# --- Photo metadata store -----------------------------------------------------

_HASH = "3wcKNZqAh4eAiHeIeHiHiICACPh3"


async def test_meta_store_rebuilds_a_corrupt_file_without_a_repair(
    hass: HomeAssistant,
    hass_storage: dict[str, Any],
    caplog: pytest.LogCaptureFixture,
) -> None:
    from homeassistant.helpers import issue_registry as ir  # noqa: PLC0415

    store = PhotoMetaStore(hass)
    path = Path(hass.config.path(".storage", PHOTO_META_STORAGE_KEY))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text('{"version": 2, "data": {"photos": {', encoding="utf-8")

    await store.async_load()
    assert len(store) == 0
    assert "computed again" in caplog.text
    assert not path.exists()
    assert ir.async_get(hass).issues == {}
    store.set("a" * 32, _HASH)
    await store.async_flush()
    assert hass_storage[PHOTO_META_STORAGE_KEY]["data"] == {
        "photos": {"a" * 32: {"thumbhash": _HASH}}
    }


@pytest.mark.parametrize(("version", "minor"), [(3, 1), (2, 2)])
async def test_meta_store_never_overwrites_a_newer_file(
    hass: HomeAssistant, hass_storage: dict[str, Any], version: int, minor: int
) -> None:
    newer = {
        "version": version,
        "minor_version": minor,
        "key": PHOTO_META_STORAGE_KEY,
        "data": {"photos": {"a" * 32: {"thumbhash": _HASH, "later": True}}},
    }
    hass_storage[PHOTO_META_STORAGE_KEY] = copy.deepcopy(newer)
    store = PhotoMetaStore(hass)
    await store.async_load()
    assert store.read_only
    # What is understood is used for the session.
    assert store.get("a" * 32) == _HASH
    store.set("b" * 32, _HASH)
    store.discard("a" * 32)
    await store.async_flush()
    await store.async_close()
    await hass.async_block_till_done()
    assert hass_storage[PHOTO_META_STORAGE_KEY] == newer


async def test_meta_store_reads_version_one_and_keeps_care_fields(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    hass_storage[PHOTO_META_STORAGE_KEY] = {
        "version": 1,
        "minor_version": 1,
        "key": PHOTO_META_STORAGE_KEY,
        "data": {"photos": {"a" * 32: {"thumbhash": _HASH}}},
    }
    store = PhotoMetaStore(hass)
    await store.async_load()
    assert store.get("a" * 32) == _HASH
    meta = CarePhotoMeta(
        w=1600, h=1200, thumbhash=_HASH, added_at="2026-01-01T00:00:00Z", v="0" * 16
    )
    store.set_care("b" * 32, meta)
    await store.async_flush()
    saved = hass_storage[PHOTO_META_STORAGE_KEY]
    assert saved["version"] == 2
    assert saved["data"]["photos"]["b" * 32] == meta.as_view()

    reloaded = PhotoMetaStore(hass)
    await reloaded.async_load()
    assert reloaded.get_care("b" * 32) == meta
    assert reloaded.get_care("a" * 32) is None
    assert reloaded.for_care_photos(["b" * 32, "c" * 32]) == {"b" * 32: meta.as_view()}


def test_variant_removal_continues_after_an_error(tmp_path: Path) -> None:
    image_id = "a" * 32
    for size in IMAGE_VARIANT_SIZES:
        (tmp_path / f"{image_id}-{size}.webp").write_bytes(b"x")
    real_unlink = Path.unlink
    tried: list[str] = []

    def _unlink(self: Path, missing_ok: bool = False) -> None:  # noqa: FBT001, FBT002
        tried.append(self.name)
        if self.name == f"{image_id}-thumb.webp":
            raise PermissionError(errno.EACCES, "denied")
        real_unlink(self, missing_ok=missing_ok)

    with (
        patch.object(Path, "unlink", _unlink),
        pytest.raises(PermissionError),
    ):
        delete_variant_files(tmp_path, image_id)
    assert f"{image_id}-thumb2x.webp" in tried
    assert not (tmp_path / f"{image_id}-thumb2x.webp").exists()
    assert (tmp_path / f"{image_id}-thumb.webp").exists()


# --- Review follow-ups --------------------------------------------------------


async def test_a_photo_through_another_entry_of_the_plant_is_not_found(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, first = await _plant_with_entry(manager)
    plant, second = await manager.async_add_care_event(
        plant.id,
        expected_revision=plant.revision,
        kind="watering",
        occurred_at=_WHEN,
        payload={"note": None},
    )
    client = await hass_client()
    body = await _upload(client, plant.id, first.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    revision = body["plant"]["revision"]

    get = await client.get(_photo_url(plant.id, second.id, photo_id))
    delete = await client.delete(
        _photo_url(plant.id, second.id, photo_id, f"?expected_revision={revision}")
    )
    assert [get.status, delete.status] == [404, 404]
    assert manager.get_plant(plant.id).revision == revision
    assert _large_path(hass, plant.id, photo_id).is_file()


async def test_care_upload_over_the_cap_is_refused(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()

    async def _stream() -> Any:
        chunk = b"\x00" * (64 * 1024)
        for _ in range(IMAGE_MAX_UPLOAD_BYTES // len(chunk) + 2):
            yield chunk

    declared = await _post(
        client,
        plant.id,
        event.id,
        plant.revision,
        data=b"\x00" * (IMAGE_MAX_UPLOAD_BYTES + 1),
    )
    chunked = await client.post(
        _photos_url(plant.id, event.id, f"?expected_revision={plant.revision}"),
        data=_stream(),
        headers={"Content-Type": "image/jpeg"},
    )
    for response in (declared, chunked):
        assert response.status == 413
        assert (await response.json())["error"]["code"] == "invalid_format"
    assert manager.get_plant(plant.id).revision == plant.revision


@pytest.mark.parametrize(
    "bad_id",
    ["..%2F..%2Fsecrets.yaml", "A" * 32, "a" * 32 + "%0A", "%2E%2E"],
    ids=["encoded_parent", "uppercase", "trailing_newline", "encoded_dots"],
)
async def test_care_photo_ids_cannot_reach_other_files(
    hass: HomeAssistant, hass_client: ClientSessionGenerator, bad_id: str
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    revision = body["plant"]["revision"]
    secret = Path(hass.config.path("secrets.yaml"))
    secret.write_text("not for the client", encoding="utf-8")

    get = await client.get(_photo_url(plant.id, event.id, bad_id, "?size=large"))
    assert get.status in (400, 404, 405)
    assert b"not for the client" not in await get.read()
    delete = await client.delete(
        _photo_url(plant.id, event.id, bad_id, f"?expected_revision={revision}")
    )
    assert delete.status in (400, 404, 405)
    assert secret.is_file()
    assert manager.get_plant(plant.id).revision == revision


async def test_a_delete_during_a_thumbnail_request_leaves_no_files(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    body = await _upload(client, plant.id, event.id, plant.revision)
    photo_id = body["event"]["photos"][0]
    entered = threading.Event()
    release = threading.Event()
    real_make_variant = make_variant

    def _slow_variant(data: bytes, longest: int) -> bytes:
        entered.set()
        assert release.wait(timeout=10)
        return real_make_variant(data, longest)

    with patch.object(manager_module, "make_variant", _slow_variant):
        request = asyncio.ensure_future(
            client.get(_photo_url(plant.id, event.id, photo_id, "?size=thumb"))
        )
        assert await hass.async_add_executor_job(entered.wait, 10)
        await manager.async_delete_care_photo(
            plant.id,
            event_id=event.id,
            photo_id=photo_id,
            expected_revision=body["plant"]["revision"],
        )
        release.set()
        response = await request
    assert response.status == 200
    await hass.async_block_till_done()
    assert not _large_path(hass, plant.id, photo_id).parent.exists()
    assert not _cache_dir(hass, plant.id, photo_id).exists()


async def test_low_disk_is_answered_before_the_decode(
    hass: HomeAssistant, hass_client: ClientSessionGenerator, free_disk: Any
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    free_disk["bytes"] = 500 * _MB
    decodes: list[int] = []

    def _counting(raw: bytes, content_type: str) -> Any:
        decodes.append(1)
        return process_care_photo(raw, content_type)

    with patch.object(manager_module, "process_care_photo", _counting):
        response = await _post(client, plant.id, event.id, plant.revision)
        assert response.status == 507
        assert decodes == []
        await _upload(
            client, plant.id, event.id, plant.revision, extra="&allow_low_disk=1"
        )
    assert decodes == [1]


async def test_a_change_while_waiting_for_the_decode_slot_skips_the_decode(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    decodes: list[int] = []

    def _counting(raw: bytes, content_type: str) -> Any:
        decodes.append(1)
        return process_care_photo(raw, content_type)

    with patch.object(manager_module, "process_care_photo", _counting):
        await manager._decode_slot.acquire()
        try:
            request = asyncio.ensure_future(
                _post(client, plant.id, event.id, plant.revision)
            )
            for _ in range(100):
                if manager._decode_slot._waiters:
                    break
                await asyncio.sleep(0.01)
            assert manager._decode_slot._waiters
            await manager.async_add_care_event(
                plant.id,
                expected_revision=plant.revision,
                kind="watering",
                occurred_at=_WHEN,
                payload={"note": None},
            )
        finally:
            manager._decode_slot.release()
        response = await request
    assert response.status == 409
    assert decodes == []


def test_an_upload_survives_the_sweep_removing_its_new_plant_folder(
    tmp_path: Path,
) -> None:
    real_mkdir = Path.mkdir
    failures = [1]

    def _mkdir(self: Path, *args: Any, **kwargs: Any) -> None:
        if failures and self.name == "b" * 32:
            failures.pop()
            # The sweep removed the empty plant folder just made.
            raise FileNotFoundError(errno.ENOENT, "gone")
        real_mkdir(self, *args, **kwargs)

    with patch.object(Path, "mkdir", _mkdir):
        write_care_photo(tmp_path, "plant", "b" * 32, b"data")
    assert (tmp_path / "plant" / ("b" * 32) / "large.webp").read_bytes() == b"data"


@pytest.mark.parametrize(
    "content",
    [b'{"version": 2, "data": {"photos": {}}, "x": NaN}', b'{"v": "\\ud800"}'],
    ids=["nan", "lone_surrogate"],
)
async def test_meta_store_treats_what_home_assistant_rejects_as_corrupt(
    hass: HomeAssistant, hass_storage: dict[str, Any], content: bytes
) -> None:
    from homeassistant.helpers import issue_registry as ir  # noqa: PLC0415

    path = Path(hass.config.path(".storage", PHOTO_META_STORAGE_KEY))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(content)
    store = PhotoMetaStore(hass)
    await store.async_load()
    assert not path.exists()
    assert not store.read_only
    assert ir.async_get(hass).issues == {}


async def test_meta_store_keeps_a_file_it_cannot_read(
    hass: HomeAssistant, hass_storage: dict[str, Any]
) -> None:
    path = Path(hass.config.path(".storage", PHOTO_META_STORAGE_KEY))
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text('{"version": 9, "data": {}}', encoding="utf-8")
    real_read_bytes = Path.read_bytes

    def _read_bytes(self: Path) -> bytes:
        if self == path:
            raise PermissionError(errno.EACCES, "denied")
        return real_read_bytes(self)

    store = PhotoMetaStore(hass)
    with patch.object(Path, "read_bytes", _read_bytes):
        await store.async_load()
    assert store.read_only
    assert len(store) == 0
    store.set("a" * 32, _HASH)
    assert store.get("a" * 32) == _HASH
    await store.async_close()
    await hass.async_block_till_done()
    assert path.read_text(encoding="utf-8") == '{"version": 9, "data": {}}'
    assert PHOTO_META_STORAGE_KEY not in hass_storage


def _note_url(plant_id: str) -> str:
    return f"/api/smart_plants/plants/{plant_id}/care/photos"


def _note_form(
    revision: int,
    *,
    text: str | None = None,
    photo: bytes | None = None,
    occurred_at: str = _WHEN,
    allow_low_disk: bool = False,
) -> FormData:
    form = FormData()
    form.add_field(
        "photo",
        photo if photo is not None else _jpeg(),
        filename="leaf.jpg",
        content_type="image/jpeg",
    )
    form.add_field("expected_revision", str(revision))
    form.add_field("occurred_at", occurred_at)
    if text is not None:
        form.add_field("text", text)
    if allow_low_disk:
        form.add_field("allow_low_disk", "1")
    return form


async def _post_note(
    client: Any, plant: PlantRecord, revision: int | None = None, **kwargs: Any
) -> Any:
    return await client.post(
        _note_url(plant.id),
        data=_note_form(plant.revision if revision is None else revision, **kwargs),
    )


@pytest.mark.parametrize(("text", "stored"), [("", None), ("  New leaf ", "New leaf")])
async def test_a_photo_note_is_logged_with_its_first_photo(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    text: str,
    stored: str | None,
) -> None:
    entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    client = await hass_client()

    response = await _post_note(client, plant, text=text)
    assert response.status == 201, await response.text()
    body = await response.json()
    event = body["event"]
    assert (event["kind"], event["provenance"]) == ("note", "manual")
    assert event["payload"] == {"text": stored}
    assert event["occurred_at"] == _WHEN
    [photo_id] = event["photos"]
    assert set(body["care_photos"]) == {photo_id}
    assert body["plant"]["revision"] == plant.revision + 1
    assert _large_path(hass, plant.id, photo_id).is_file()

    # More photos go to the note as usual.
    more = await _upload(client, plant.id, event["id"], body["plant"]["revision"])
    assert more["event"]["photos"][0] == photo_id

    # The note comes back as it was stored after Home Assistant loads it again.
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    reloaded = entry.runtime_data.manager.get_plant(plant.id).care_events
    assert [(e.id, e.kind, e.payload, len(e.photos)) for e in reloaded] == [
        (event["id"], "note", {"text": stored}, 2)
    ]


async def test_a_failed_photo_note_creates_nothing(
    hass: HomeAssistant, hass_client: ClientSessionGenerator, free_disk: Any
) -> None:
    _entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    client = await hass_client()

    def unchanged() -> None:
        current = manager.get_plant(plant.id)
        assert current.revision == plant.revision
        assert current.care_events == ()

    bad = await _post_note(client, plant, photo=b"not an image")
    assert bad.status == 400
    assert (await bad.json())["error"]["code"] == "invalid_format"
    unchanged()

    stale = await _post_note(client, plant, plant.revision + 1)
    assert stale.status == 409
    assert (await stale.json())["error"]["code"] == "revision_conflict"
    unchanged()

    future = await _post_note(client, plant, occurred_at="2999-01-01T00:00:00+00:00")
    assert future.status == 400
    unchanged()

    free_disk["bytes"] = 500 * _MB
    low = await _post_note(client, plant)
    assert low.status == 507
    assert (await low.json())["error"]["override_allowed"] is True
    unchanged()
    free_disk["bytes"] = 150 * _MB
    very_low = await _post_note(client, plant, allow_low_disk=True)
    assert very_low.status == 507
    unchanged()
    free_disk["bytes"] = 500 * _MB
    accepted = await _post_note(client, plant, allow_low_disk=True)
    assert accepted.status == 201
    assert len(manager.get_plant(plant.id).care_events) == 1


async def test_a_photo_note_has_a_well_formed_form(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    client = await hass_client()

    missing = FormData()
    missing.add_field("expected_revision", str(plant.revision))
    missing.add_field("occurred_at", _WHEN)
    unknown = _note_form(plant.revision)
    unknown.add_field("kind", "watering")
    no_time = FormData()
    no_time.add_field("photo", _jpeg(), filename="a.jpg", content_type="image/jpeg")
    no_time.add_field("expected_revision", str(plant.revision))
    for form in (missing, unknown, no_time):
        response = await client.post(_note_url(plant.id), data=form)
        assert response.status == 400
        assert (await response.json())["error"]["code"] == "invalid_format"
    raw = await client.post(
        _note_url(plant.id), data=_jpeg(), headers={"Content-Type": "image/jpeg"}
    )
    assert raw.status == 400
    too_large = await _post_note(
        client, plant, photo=b"\xff" * (IMAGE_MAX_UPLOAD_BYTES + 1)
    )
    assert too_large.status == 413
    missing_plant = await client.post(
        _note_url("missing"), data=_note_form(plant.revision)
    )
    assert missing_plant.status == 404
    assert manager.get_plant(plant.id).care_events == ()
    assert not get_care_photos_dir(hass).exists()


@pytest.mark.parametrize(
    ("constant", "scope"),
    [("CARE_PHOTO_MAX_PER_PLANT", "plant"), ("CARE_PHOTO_MAX_TOTAL", "total")],
)
async def test_a_photo_note_keeps_to_the_plant_and_total_limits(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    constant: str,
    scope: str,
) -> None:
    _entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    target = plant
    if scope == "total":
        target = await manager.async_create_plant(name="Fern")
    client = await hass_client()
    assert (await _post_note(client, plant)).status == 201
    target = manager.get_plant(target.id)
    with patch.object(manager_module, constant, 1):
        response = await _post_note(client, target)
    assert response.status == 400
    error = (await response.json())["error"]
    assert (error["code"], error["scope"], error["max"]) == ("photo_limit", scope, 1)
    assert manager.get_plant(target.id).revision == target.revision
    expected = 1 if scope == "plant" else 0
    assert len(manager.get_plant(target.id).care_events) == expected


@pytest.mark.parametrize("group", ["system-users", "system-read-only"])
async def test_a_photo_note_is_admin_only(
    hass: HomeAssistant, hass_client: ClientSessionGenerator, group: str
) -> None:
    _entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    client = await hass_client(await _user_token(hass, group))
    response = await _post_note(client, plant)
    assert response.status == 401
    assert manager.get_plant(plant.id).care_events == ()


@pytest.mark.parametrize(
    ("content_type", "body"),
    [
        ("multipart/form-data", b"--x"),
        ("multipart/form-data; boundary=x", b"--x\r\nbroken header\r\n\r\n"),
        ("multipart/form-data; boundary=x", b"--x\r\nContent-Disposition: form-data"),
        ("multipart/form-data; boundary=x", b"not a form at all"),
    ],
)
async def test_a_malformed_photo_note_form_is_refused(
    hass: HomeAssistant,
    hass_client: ClientSessionGenerator,
    content_type: str,
    body: bytes,
) -> None:
    _entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    client = await hass_client()
    response = await client.post(
        _note_url(plant.id), data=body, headers={"Content-Type": content_type}
    )
    assert response.status == 400, await response.text()
    assert (await response.json())["error"]["code"] == "invalid_format"
    assert manager.get_plant(plant.id).care_events == ()


_KEY = "ab" * 16
_OTHER_KEY = "cd" * 16


async def test_a_photo_key_makes_an_entry_upload_safe_to_retry(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    first = await _upload(
        client, plant.id, event.id, plant.revision, extra=f"&photo_key={_KEY}"
    )
    assert first["event"]["photos"] == [_KEY]
    assert _large_path(hass, plant.id, _KEY).is_file()
    stored = manager.get_plant(plant.id)

    # The answer was lost; the retry still names the revision of the first try.
    with patch.object(manager_module, "process_care_photo") as decode:
        replay = await _post(
            client, plant.id, event.id, plant.revision, extra=f"&photo_key={_KEY}"
        )
    assert replay.status == 200
    body = await replay.json()
    assert body["event"]["photos"] == [_KEY]
    assert set(body["care_photos"]) == {_KEY}
    assert body["plant"]["revision"] == stored.revision
    decode.assert_not_called()
    assert manager.get_plant(plant.id).revision == stored.revision

    # After another change the replay is still recognized.
    await manager.async_add_care_event(
        plant.id,
        expected_revision=stored.revision,
        kind="watering",
        occurred_at=_WHEN,
        payload={"note": None},
    )
    later = await _post(
        client, plant.id, event.id, plant.revision, extra=f"&photo_key={_KEY}"
    )
    assert later.status == 200
    entry = next(e for e in manager.get_plant(plant.id).care_events if e.id == event.id)
    assert entry.photos == (_KEY,)


async def test_a_photo_key_makes_a_photo_note_safe_to_retry(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    client = await hass_client()
    url = f"{_note_url(plant.id)}?photo_key={_KEY}"
    first = await client.post(url, data=_note_form(plant.revision))
    assert first.status == 201
    note = (await first.json())["event"]
    assert note["photos"] == [_KEY]
    replay = await client.post(url, data=_note_form(plant.revision, text="Changed"))
    assert replay.status == 200
    assert (await replay.json())["event"] == note
    assert [e.id for e in manager.get_plant(plant.id).care_events] == [note["id"]]


async def test_a_photo_key_in_use_elsewhere_is_refused(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    other, other_event = await _plant_with_entry(manager, "Fern")
    client = await hass_client()
    key = f"&photo_key={_KEY}"
    await _upload(client, plant.id, event.id, plant.revision, extra=key)
    plant = manager.get_plant(plant.id)
    second, second_event = await manager.async_add_care_event(
        plant.id,
        expected_revision=plant.revision,
        kind="watering",
        occurred_at=_WHEN,
        payload={"note": None},
    )
    for target, entry in ((second, second_event), (other, other_event)):
        response = await _post(
            client, target.id, entry.id, target.revision, extra=f"&photo_key={_KEY}"
        )
        assert response.status == 409
        assert (await response.json())["error"]["code"] == "photo_key_conflict"
        assert manager.get_plant(target.id).revision == target.revision
    # The note endpoint takes only a key of one of the plant's notes.
    note = await client.post(
        f"{_note_url(second.id)}?photo_key={_KEY}", data=_note_form(second.revision)
    )
    assert note.status == 409
    assert len(manager.get_plant(second.id).care_events) == 2


@pytest.mark.parametrize("key", ["AB" * 16, "ab" * 15, "g" * 32, ""])
async def test_a_malformed_photo_key_is_refused(
    hass: HomeAssistant, hass_client: ClientSessionGenerator, key: str
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    response = await _post(
        client, plant.id, event.id, plant.revision, extra=f"&photo_key={key}"
    )
    assert response.status == 400
    assert (await response.json())["error"]["code"] == "invalid_format"
    note = await client.post(
        f"{_note_url(plant.id)}?photo_key={key}", data=_note_form(plant.revision)
    )
    assert note.status == 400
    assert manager.get_plant(plant.id).care_events[0].photos == ()


async def test_two_uploads_with_one_key_store_one_photo(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    responses = await asyncio.gather(
        *(
            _post(client, plant.id, event.id, plant.revision, extra=f"&photo_key={key}")
            for key in (_KEY, _KEY)
        )
    )
    assert sorted(response.status for response in responses) == [200, 200]
    assert manager.get_plant(plant.id).care_events[0].photos == (_KEY,)
    assert manager.get_plant(plant.id).revision == plant.revision + 1
    note_responses = await asyncio.gather(
        *(
            client.post(
                f"{_note_url(plant.id)}?photo_key={_OTHER_KEY}",
                data=_note_form(plant.revision + 1),
            )
            for _ in range(2)
        )
    )
    assert sorted(response.status for response in note_responses) == [200, 201]
    notes = [e for e in manager.get_plant(plant.id).care_events if e.kind == "note"]
    assert [note.photos for note in notes] == [(_OTHER_KEY,)]


async def test_a_refused_note_time_names_its_field(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    client = await hass_client()
    for when in ("2999-01-01T00:00:00+00:00", "yesterday"):
        response = await _post_note(client, plant, occurred_at=when)
        assert response.status == 400
        error = (await response.json())["error"]
        assert (error["code"], error["field"]) == ("invalid_format", "occurred_at")


async def test_replay_only_asks_for_a_stored_note_without_storing(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    url = _note_url(plant.id)

    unknown = await client.post(f"{url}?photo_key={_KEY}&replay_only=1")
    assert unknown.status == 404
    assert (await unknown.json())["error"]["code"] == "not_found"
    no_key = await client.post(f"{url}?replay_only=1")
    assert no_key.status == 400
    assert manager.get_plant(plant.id).care_events == (event,)

    created = await client.post(
        f"{url}?photo_key={_KEY}", data=_note_form(plant.revision)
    )
    note = (await created.json())["event"]
    found = await client.post(f"{url}?photo_key={_KEY}&replay_only=1")
    assert found.status == 200
    assert (await found.json())["event"] == note

    # A key on another kind of entry is not a note's.
    await _upload(
        client,
        plant.id,
        event.id,
        manager.get_plant(plant.id).revision,
        extra=f"&photo_key={_OTHER_KEY}",
    )
    other = await client.post(f"{url}?photo_key={_OTHER_KEY}&replay_only=1")
    assert other.status == 409
    assert len(manager.get_plant(plant.id).care_events) == 2


async def test_a_photo_key_equal_to_a_plant_photo_is_refused(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    image = await client.post(
        f"/api/smart_plants/plants/{plant.id}/image?expected_revision={plant.revision}",
        data=_jpeg(),
        headers={"Content-Type": "image/jpeg"},
    )
    assert image.status == 200
    image_id = (await image.json())["plant"]["image"]["id"]
    plant = manager.get_plant(plant.id)
    response = await _post(
        client, plant.id, event.id, plant.revision, extra=f"&photo_key={image_id}"
    )
    assert response.status == 409
    assert (await response.json())["error"]["code"] == "photo_key_conflict"
    assert manager.get_plant(plant.id).care_events[0].photos == ()


async def test_a_photo_key_after_its_photo_or_entry_went(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    key = f"&photo_key={_KEY}"
    body = await _upload(client, plant.id, event.id, plant.revision, extra=key)
    removed = await client.delete(
        _photo_url(
            plant.id, event.id, _KEY, f"?expected_revision={body['plant']['revision']}"
        )
    )
    assert removed.status == 200
    assert not _large_path(hass, plant.id, _KEY).exists()

    # The photo is gone, so the same key stores it anew.
    plant = manager.get_plant(plant.id)
    again = await _upload(client, plant.id, event.id, plant.revision, extra=key)
    assert again["event"]["photos"] == [_KEY]
    assert _large_path(hass, plant.id, _KEY).is_file()

    # Once the entry is gone, a retry for it is not found.
    plant = manager.get_plant(plant.id)
    await manager.async_delete_care_event(
        plant.id, expected_revision=plant.revision, event_id=event.id
    )
    gone = await _post(client, plant.id, event.id, plant.revision + 1, extra=key)
    assert gone.status == 404
    assert not _large_path(hass, plant.id, _KEY).exists()


async def test_a_photo_key_of_a_retired_plant_is_refused(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    other, other_event = await _plant_with_entry(manager, "Fern")
    client = await hass_client()
    key = f"&photo_key={_KEY}"
    await _upload(client, plant.id, event.id, plant.revision, extra=key)
    await manager.async_archive_plant(
        plant.id, expected_revision=manager.get_plant(plant.id).revision
    )
    response = await _post(client, other.id, other_event.id, other.revision, extra=key)
    assert response.status == 409
    assert (await response.json())["error"]["code"] == "photo_key_conflict"
    assert manager.get_plant(other.id).care_events[0].photos == ()


async def test_a_photo_named_again_keeps_its_files(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    key = f"&photo_key={_KEY}"
    await _upload(client, plant.id, event.id, plant.revision, extra=key)
    # A removal that comes late for a photo an entry names again keeps it.
    async with manager._mutation_lock:
        await manager._async_remove_care_photo_files(plant.id, (_KEY,))
    assert _large_path(hass, plant.id, _KEY).is_file()


async def test_a_second_upload_with_the_key_is_caught_under_the_lock(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    real_decode = process_care_photo
    real_write = write_care_photo
    second_decoded = threading.Event()
    decodes: list[int] = []
    writes: list[str] = []

    def decode(raw: bytes, content_type: str) -> Any:
        result = real_decode(raw, content_type)
        decodes.append(1)
        if len(decodes) == 2:
            second_decoded.set()
        return result

    def write(photos_dir: Path, plant_id: str, photo_id: str, data: bytes) -> None:
        # The first upload stores only once the second has passed its checks
        # before the lock and decoded: only the check under the lock can
        # catch it.
        if not writes:
            assert second_decoded.wait(10)
        writes.append(photo_id)
        real_write(photos_dir, plant_id, photo_id, data)

    with (
        patch.object(manager_module, "process_care_photo", decode),
        patch.object(manager_module, "write_care_photo", write),
    ):
        responses = await asyncio.gather(
            *(
                _post(
                    client,
                    plant.id,
                    event.id,
                    plant.revision,
                    extra=f"&photo_key={_KEY}",
                )
                for _ in range(2)
            )
        )
    assert [response.status for response in responses] == [200, 200]
    assert len(decodes) == 2
    assert writes == [_KEY]
    assert manager.get_plant(plant.id).care_events[0].photos == (_KEY,)


async def test_replay_only_waits_for_an_upload_still_running(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant = await manager.async_create_plant(name="Aloe")
    client = await hass_client()
    url = _note_url(plant.id)
    release = threading.Event()
    started = threading.Event()

    def slow_decode(raw: bytes, content_type: str) -> Any:
        started.set()
        assert release.wait(10)
        return process_care_photo(raw, content_type)

    with patch.object(manager_module, "process_care_photo", slow_decode):
        upload = asyncio.ensure_future(
            client.post(f"{url}?photo_key={_KEY}", data=_note_form(plant.revision))
        )
        await hass.async_add_executor_job(started.wait, 10)
        running = await client.post(f"{url}?photo_key={_KEY}&replay_only=1")
        assert running.status == 409
        assert (await running.json())["error"]["code"] == "upload_in_progress"
        assert manager.get_plant(plant.id).care_events == ()
        release.set()
        assert (await upload).status == 201
    done = await client.post(f"{url}?photo_key={_KEY}&replay_only=1")
    assert done.status == 200
    assert (await done.json())["event"]["photos"] == [_KEY]


async def test_a_failed_keyed_upload_is_not_running_any_more(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    bad = await _post(
        client,
        plant.id,
        event.id,
        plant.revision,
        data=b"not an image",
        extra=f"&photo_key={_KEY}",
    )
    assert bad.status == 400
    note = await client.post(
        f"{_note_url(plant.id)}?photo_key={_OTHER_KEY}",
        data=_note_form(plant.revision, photo=b"not an image"),
    )
    assert note.status == 400
    for key in (_KEY, _OTHER_KEY):
        lookup = await client.post(
            f"{_note_url(plant.id)}?photo_key={key}&replay_only=1"
        )
        assert lookup.status == 404


async def test_a_stalled_upload_ends_and_frees_its_key(
    hass: HomeAssistant, hass_client: ClientSessionGenerator
) -> None:
    _entry, manager = await _setup(hass)
    plant, event = await _plant_with_entry(manager)
    client = await hass_client()
    data = _jpeg()

    async def stalled() -> Any:
        yield data[:100]
        await asyncio.sleep(2)
        yield data[100:]

    with patch.object(http_module, "_BODY_READ_TIMEOUT", 0.2):
        response = await _post(
            client,
            plant.id,
            event.id,
            plant.revision,
            data=stalled(),
            extra=f"&photo_key={_KEY}",
        )
    assert response.status == 408
    assert (await response.json())["error"]["code"] == "upload_timeout"
    lookup = await client.post(f"{_note_url(plant.id)}?photo_key={_KEY}&replay_only=1")
    assert lookup.status == 404
    assert manager.get_plant(plant.id).care_events[0].photos == ()
