from __future__ import annotations

from collections.abc import Mapping
from types import MappingProxyType

DOMAIN = "smart_plants"
NAME = "Smart Plants"

# Oldest supported Home Assistant release. hacs.json and the test pin in
# requirements-dev.txt must name the same version; tests/test_manifest.py
# checks that they do.
MIN_HA_VERSION = "2026.8.0"

SINGLETON_UNIQUE_ID = "global"

CONF_PRESERVE_INVENTORY_ON_REMOVAL = "preserve_inventory_on_removal"
DEFAULT_PRESERVE_INVENTORY_ON_REMOVAL = False
# Minutes between the periodic forecast fetches of a watched weather entity.
# Weather providers rarely update forecasts more often than every 15 minutes,
# and a forecast older than 3 hours may miss a cold night.
CONF_FORECAST_REFRESH_MINUTES = "forecast_refresh_minutes"
DEFAULT_FORECAST_REFRESH_MINUTES = 30
MIN_FORECAST_REFRESH_MINUTES = 15
MAX_FORECAST_REFRESH_MINUTES = 180
CONF_OPENPLANTBOOK_ENABLED = "openplantbook_enabled"
CONF_OPENPLANTBOOK_CLIENT_ID = "openplantbook_client_id"
CONF_OPENPLANTBOOK_CLIENT_SECRET = "openplantbook_client_secret"  # noqa: S105

STORAGE_KEY = f"{DOMAIN}.inventory"
STORAGE_MAJOR_VERSION = 1
STORAGE_MINOR_VERSION = 25
# Runtime state of reading care tasks; kept apart from the inventory so
# sensor-driven changes never bump a plant revision.
READING_STATE_STORAGE_KEY = f"{DOMAIN}.reading_state"
READING_STATE_STORAGE_VERSION = 1
# Which entities measure rain or water plants; settings the user made.
WATER_SOURCES_STORAGE_KEY = f"{DOMAIN}.water_sources"
WATER_SOURCES_STORAGE_VERSION = 1
# When water arrived, with the last value of each source. Kept apart from the
# sources, because it grows on its own and can be lost without breaking setup.
WATER_LOG_STORAGE_KEY = f"{DOMAIN}.water_log"
WATER_LOG_STORAGE_VERSION = 1
# ThumbHash placeholders of the stored photos, plus size and content hash of
# the photos on care entries; a cache that is rebuilt from the photo files
# when it is missing. Version 2 added the care photo fields.
PHOTO_META_STORAGE_KEY = f"{DOMAIN}.photo_meta"
PHOTO_META_STORAGE_VERSION = 2
PHOTO_META_STORAGE_MINOR_VERSION = 1

OPENPLANTBOOK_PROVIDER = "openplantbook"
MANUAL_PROVIDER = "manual"

# --- Image lifecycle --------------------------------------------------------

# Directory under ``hass.config.path`` that holds the re-encoded WebP files.
# Kept outside ``custom_components/`` so an integration-directory replacement
# (HACS update, git checkout) never touches user image data.
IMAGE_STORAGE_DIRNAME = "smart_plants/images"

# Hard cap on the raw upload byte length before we ever look at the file.
IMAGE_MAX_UPLOAD_BYTES = 5 * 1024 * 1024

# Source and decoded dimension cap. Either axis above this is rejected.
IMAGE_MAX_DIMENSION = 2048

# Defense-in-depth ceiling on header-declared pixel count, checked BEFORE
# Pillow decodes the file. Rejects decompression-bomb PNGs whose headers
# claim absurd dimensions. Set well above modern smartphone sensors
# (48-50 MP) so ordinary photos pass, but well below Pillow's own 89 MP
# default so a crafted 100 MP+ file never reaches the decoder.
IMAGE_MAX_DECODE_PIXELS = 64_000_000

# Seconds an unreferenced file must sit on disk before the reconciler is
# allowed to delete it on startup. Long enough to survive a same-day
# debug session or manual snapshot recovery; short enough that leaks
# never accumulate.
IMAGE_ORPHAN_GRACE_SECONDS = 24 * 60 * 60

# Accepted input MIME types; every accepted upload is re-encoded to the
# single output type below.
IMAGE_ALLOWED_INPUT_TYPES: frozenset[str] = frozenset(
    ("image/jpeg", "image/png", "image/webp")
)
IMAGE_OUTPUT_CONTENT_TYPE = "image/webp"
IMAGE_OUTPUT_EXTENSION = ".webp"

# Smaller copies of each photo for avatars, by name and longest side in
# pixels; ``thumb2x`` serves screens with twice the pixel density. They are
# made on first request and kept under ``hass.config.cache_path``, which
# holds data that can be regenerated and is left out of backups.
IMAGE_THUMB_SIZE = 320
IMAGE_THUMB_2X_SIZE = 640
IMAGE_VARIANT_SIZES: Mapping[str, int] = MappingProxyType(
    {"thumb": IMAGE_THUMB_SIZE, "thumb2x": IMAGE_THUMB_2X_SIZE}
)
IMAGE_VARIANT_QUALITY = 75
# Folder under the cache path; the variants sit in its ``thumbs`` folder.
IMAGE_CACHE_DIRNAME = "smart_plants"
IMAGE_VARIANT_DIRNAME = "thumbs"

# --- Photos on care entries -------------------------------------------------

# Most photos one care entry, one plant (live or retired) and the whole
# integration keep. With at most 100 photo entries per plant, a full care
# history of 256 entries always has entries without photos to rotate out.
CARE_PHOTO_MAX_PER_ENTRY = 4
CARE_PHOTO_MAX_PER_PLANT = 100
CARE_PHOTO_MAX_TOTAL = 2000
# The stored copy of a care photo: at most this many pixels on the longer
# side, WebP at this quality.
CARE_PHOTO_LARGE_SIZE = 1600
CARE_PHOTO_LARGE_QUALITY = 80
# Smaller copies, made from the stored copy on first request and kept under
# the cache path like those of the plant photo.
CARE_PHOTO_VARIANT_SIZES: Mapping[str, int] = MappingProxyType(
    {"thumb": IMAGE_THUMB_SIZE, "thumb2x": IMAGE_THUMB_2X_SIZE}
)
CARE_PHOTO_SIZES: frozenset[str] = frozenset({"large", *CARE_PHOTO_VARIANT_SIZES})
# Folder under the images folder and under the cache folder that holds the
# care photos, one folder per plant and one per photo inside it.
CARE_PHOTO_DIRNAME = "care"
# Below this much free space on the config disk an upload is answered with
# ``disk_low``; Home Assistant needs room for backups and updates. The client
# may upload anyway by retrying with ``allow_low_disk=1``.
CARE_PHOTO_MIN_FREE_BYTES = 1024 * 1024 * 1024
# Below this much free space an upload is refused even with the override.
CARE_PHOTO_HARD_MIN_FREE_BYTES = 200 * 1024 * 1024

# Fired on the event bus when a retired plant is deleted for good. That change
# touches no registry, so open panels listen for this to refresh their count.
EVENT_ARCHIVE_UPDATED = "smart_plants_archive_updated"
