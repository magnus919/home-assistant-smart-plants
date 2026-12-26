"""
Admin-only WebSocket API for Smart Plants.

Command and response shapes (clients depend on these; change them only
compatibly):

Commands (all admin-only):

* ``smart_plants/plants/list`` -> ``{"plants": [PlantListView, ...],
  "archived_count", "has_care_photos", "photo_meta"}``; ``archived_count``
  is the number of retired plants, ``has_care_photos`` whether a care entry
  of a live or retired plant has a photo. ``PlantListView`` is a ``PlantView`` without
  ``care_events``: the care history comes from ``smart_plants/care/list``,
  the last watering from ``smart_plants/plants/overview``. ``photo_meta``
  is ``{image_id: {"thumbhash"}}`` for the photos in the reply whose
  placeholder is known (see below).
* ``smart_plants/plants/archive`` -> ``{"archived": ArchivedSummary}``;
  retires a plant: its device and entities are removed, its sensors are
  free, and a plain record with photo and care log stays.
* ``smart_plants/archive/list`` -> ``{"plants": [ArchivedSummary, ...],
  "photo_meta"}``, the most recently retired first; ``photo_meta`` as for
  ``smart_plants/plants/list``.
* ``smart_plants/archive/get`` -> ``{"plant": ArchivedView, "care_photos"}``;
  the summary plus ``events`` (care log, newest first), ``placement``,
  ``tags`` and ``sources`` (``{role: [entity_id, ...]}``). ``care_photos``
  as for ``smart_plants/care/list``.
* ``smart_plants/archive/restore_check`` -> ``{"name_taken",
  "suggested_name", "sources_in_use": [{"role", "entity_id", "plants"}],
  "sources_missing": [{"role", "entity_id"}], "area_missing", "blocked"}``;
  ``blocked`` is ``null``, ``"limit"`` or ``"busy"``.
* ``smart_plants/archive/restore`` -> ``{"plant": PlantView}``; sensors in
  use by other plants come back only with ``include_sources_in_use``.
* ``smart_plants/archive/delete`` -> ``{}``; deletes a retired plant and its
  photo for good.
* ``smart_plants/archive/card_info`` -> ``{"plant_id", "name", "image_id"}``
  for the retired plant whose removed device had ``device_id``. Any signed-in
  user may call it, like reading a plant photo, so a dashboard card can say
  the plant was retired.
* ``smart_plants/water/sources`` -> ``{"sources": [WaterSourceView, ...]}``;
  ``WaterSourceView`` is ``{"id", "kind", "name", "reading", "entity_id",
  "plant_mode", "plant_ids", "has_data", "no_data_since", "missing",
  "last_rain", "irrigation"}``. ``last_rain`` is ``{"date", "amount_mm"}`` or ``null``;
  ``no_data_since`` is an ISO timestamp or ``null``. ``plant_mode`` is
  ``"except"`` (all plants the water can reach but ``plant_ids``) or
  ``"only"``. ``irrigation`` is ``null`` for rain, otherwise ``{"on_since",
  "long_run", "last_run"}``: since when the entity is on without a break,
  whether that is too long for water to run, and ``{"start", "minutes"}`` of
  the latest run.
* ``smart_plants/water/check_rain_sensor`` -> ``{"error", "reading",
  "question", "days"}``; ``error`` says why an entity can't be used, or is
  ``null``. ``question`` lists the possible answers when only the user can
  say what the sensor shows. ``days`` is ``[{"date", "amount_mm",
  "estimated"}]`` for the days with rain in the last week, or ``null``
  without a history; ``amount_mm`` is ``null`` for rain without an amount.
* ``smart_plants/water/set_rain_sensor`` -> ``{"source": WaterSourceView}``;
  sets up the rain sensor, or changes the one with ``source_id``. An entity
  that can't be used fails with ``unsuitable_sensor`` and the reason as text,
  a second rain sensor with ``already_set_up``. A ``source_id`` that isn't a
  rain sensor's fails with ``not_found``.
* ``smart_plants/water/check_irrigation`` -> ``{"error", "on_since",
  "long_run", "runs", "last_run", "logged_plant_ids"}``; ``runs`` counts the
  runs of the last week, or is ``null`` without a history.
  ``logged_plant_ids`` are plants an automation logged a watering for at the
  time of a run; another irrigation may have run then as well.
* ``smart_plants/water/set_irrigation`` -> ``{"source": WaterSourceView}``;
  sets up an irrigation, or changes the one with ``source_id``. Errors as for
  the rain sensor; an entity of another irrigation fails with ``already_used``.
* ``smart_plants/water/remove_source`` -> ``{}``; its records stay.
* ``smart_plants/water/unclear`` -> ``{"rises": [Rise, ...]}``; the open
  questions of all plants from the last 7 days, newest first, each with
  ``plant_id`` and ``causes``.
* ``smart_plants/water/history`` -> ``{"rain": [RainDay, ...], "irrigation":
  [IrrigationDay, ...], "unclear": [Rise, ...], "logged_event_ids",
  "causes"}`` for one plant, newest first. ``RainDay`` is ``{"date",
  "amount_mm", "estimated", "late", "running", "moisture_before",
  "moisture_after", "rise_id", "record_ids"}``. ``amount_mm`` is ``null`` for
  rain without an amount, ``late`` means its time isn't known, and ``rise_id``
  is the record that raised the soil moisture, or ``null``. Days with less
  than 1 mm are left out. ``Rise`` is ``{"id", "at", "date", "reason",
  "moisture_before", "moisture_after"}``: the soil got wet and nobody knows
  why. ``reason`` is ``after_rain``, ``light_rain``, ``no_data``,
  ``after_irrigation``, ``long_run`` or ``no_irrigation_data``.
  ``IrrigationDay`` is ``{"date", "source_id", "name", "runs"}`` and a run
  ``{"id", "start", "end", "minutes", "running", "open_end", "long_run",
  "moisture_before", "moisture_after", "raised", "still_dry", "logged"}``. ``open_end``
  means that only the last time it was known to be on is known. ``logged``
  runs also have a watering an action logged; ``logged_event_ids`` lists those
  entries. ``causes`` are the kinds of water that can reach the plant.
* ``smart_plants/water/answer`` -> ``{}``; says what a record's rise of the
  soil moisture was: ``watering`` (adds a care entry), ``rain``,
  ``irrigation``, ``other``, or ``null`` to take the answer back.
* ``smart_plants/water/hide`` -> ``{}``; removes records from one plant's
  history, or brings them back with ``hidden`` false.
* ``smart_plants/plants/create`` -> ``{"plant": PlantView}``
* ``smart_plants/plants/update`` -> ``{"plant": PlantView}``
* ``smart_plants/plants/disable`` -> ``{"plant": PlantView}``
* ``smart_plants/plants/reenable`` -> ``{"plant": PlantView}``
* ``smart_plants/plants/set_area`` -> ``{"plant": PlantView}``
* ``smart_plants/plants/delete`` -> ``{}``
* ``smart_plants/plants/overview`` -> ``{"plants": [PlantOverview, ...]}``
* ``smart_plants/panel/info`` -> ``{"api_version", "schema_version",
  "providers", "bundle_version", "care_photo_limits"}``; ``bundle_version``
  identifies the panel bundle this process serves, so an open panel can tell
  that it is outdated. ``care_photo_limits`` is ``{"per_entry", "per_plant",
  "total"}``, the most photos a care entry, a plant and all plants keep.
* ``smart_plants/care/add_watering``, ``smart_plants/care/add`` and
  ``smart_plants/care/edit`` -> ``{"plant": PlantView, "event", "summary",
  "care_photos"}``; ``care_photos`` as for ``smart_plants/care/list``, for
  the photos of ``event``. A logged watering can carry photos at once: it
  takes over those of the detected watering it replaces.
* ``smart_plants/care/list`` -> ``{"revision", "events", "summary",
  "care_photos"}``; an event with photos names them in ``photos`` (photo
  ids in upload order). ``care_photos`` is ``{photo_id: {"w", "h",
  "thumbhash", "added_at", "v"}}`` for the photos whose metadata is known:
  the size of the stored copy, its placeholder, its upload time and the
  content hash to pass as ``v`` when the photo is fetched.
* ``smart_plants/care/timeline`` -> ``{"events", "care_photos",
  "next_cursor", "facets"}``; one page of the care entries of all live and
  retired plants, or of the one plant ``plant_id`` names (live or retired).
  ``events`` are ``smart_plants/care/list`` events plus ``plant_id`` and
  ``retired`` (bool), newest first by instant, entries at the same instant
  by ``id``. Optional ``kinds`` (care kinds, each at most once),
  ``with_photos`` (only entries with a photo) and ``photo_kinds`` (care
  kinds of which only entries with a photo are listed) filter them;
  ``limit`` (1 to 100, default 50) caps the page. ``care_photos`` as for
  ``smart_plants/care/list``, for the photos of this page. ``next_cursor``
  is ``null`` on the last page; otherwise pass it as ``cursor`` for the
  next one. A cursor marks a position, not an offset: entries added since
  do not shift later pages, but an entry whose time was edited in between
  can appear twice or not at all, so a client keeps one copy per ``id``.
  ``facets`` is ``{"kinds": [kind, ...], "has_photos", "water"}`` on the
  first page (no ``cursor``) and ``null`` on later ones: the kinds that occur
  and whether any entry has a photo, for the plant scope regardless of the
  filters. A malformed cursor is ``invalid_format``. Optional ``water``
  (``rain``, ``irrigation``) adds days with water to the same pages, and
  ``care`` false leaves the care entries out. The reply's ``water`` is
  ``[{"id", "kind", "date", "at", "amount_mm", "estimated", "name", "runs",
  "long_run", "minutes", "plant_ids"}]``: one entry per day for all plants the rain or
  that irrigation reached.
* ``smart_plants/roles/set_sources`` -> ``{"plant": PlantView}``
* ``smart_plants/roles/set_primary`` -> ``{"plant": PlantView}``
* ``smart_plants/roles/set_aggregation`` -> ``{"plant": PlantView}``
* ``smart_plants/roles/set_stale_after`` -> ``{"plant": PlantView}``
* ``smart_plants/care_tasks/create`` -> ``{"plant": PlantView, "task_id"}``;
  ``schedule`` is an ``interval``, ``yearly`` or ``reading`` schedule (see
  ``models.ReadingSchedule``), also for ``smart_plants/care_tasks/update``.
* ``smart_plants/care_tasks/update`` -> ``{"plant": PlantView}``
* ``smart_plants/care_tasks/delete`` -> ``{"plant": PlantView}``
* ``smart_plants/care_tasks/complete`` -> ``{"plant": PlantView, "event_id"}``;
  the logged care event can be removed again with ``smart_plants/care/delete``.
* ``smart_plants/care_tasks/skip`` -> ``{"plant": PlantView,
  "previous_skipped_on"}``; pass ``previous_skipped_on`` to
  ``smart_plants/care_tasks/undo_skip`` to restore the earlier skip date.
  Reading care tasks cannot be skipped (``invalid_format``).
* ``smart_plants/care_tasks/undo_skip`` -> ``{"plant": PlantView}``
* ``smart_plants/plants/set_rest_period`` -> ``{"plant": PlantView}``
* ``smart_plants/plants/set_winter_thresholds`` -> ``{"plant": PlantView}``
* ``smart_plants/plants/snooze`` -> ``{"plant": PlantView}``; ``until`` is an
  ISO timestamp with an offset, in the future and at most 366 days ahead,
  or ``null`` to end the snooze. ``PlantView.snoozed_until`` holds the end
  as a UTC timestamp, or ``null``.
* ``smart_plants/plants/snooze_many`` -> ``{"plants": [PlantView, ...],
  "previous": {plant_id: snoozed_until | null}}``; snoozes the plants in
  ``plant_ids`` (default: every active plant) until ``until``, or ends their
  snooze with ``null``. With ``keep_later`` (default true) a plant snoozed
  longer keeps its end. Paused plants are skipped. ``plants`` and
  ``previous`` list only the plants that changed; pass ``previous`` to
  ``smart_plants/plants/restore_snoozes`` as ``snoozes`` to undo.
* ``smart_plants/plants/restore_snoozes`` -> ``{"plants": [PlantView, ...],
  "skipped": [plant_id, ...]}``; sets each plant's snooze end from ``snoozes``
  (``{plant_id: until | null}``). An end that has passed counts as ``null``;
  paused plants are skipped. ``expected`` (``{plant_id: until | null}``, the
  ends ``snooze_many`` set, as its ``plants`` list them) guards an undo: a
  plant whose end is no longer the expected one was changed since and keeps
  it, and its id is listed in ``skipped``.

``photo_meta`` maps an image id to ``{"thumbhash"}``, the base64 ThumbHash of
that photo, from which a client can draw a blurred placeholder while the photo
loads. A photo whose placeholder is not computed yet has no entry, so the
object can be empty.

Both multi-plant snooze commands save once: if one plant fails validation or
the save fails, no plant changes.

The generic ``smart_plants/roles/*`` source commands take an additional
``role`` field and delegate to the same manager methods as the
``smart_plants/moisture/*`` commands (which remain as moisture-scoped
aliases). Error mapping, revision checks, and retained-missing source
semantics are identical across every role.

``PlantView`` is the storage shape plus a registered default config for every
source-accepting role the plant has not configured yet (``PlantRecord.as_view``).
The defaults are view-only; storage keeps only configured roles.

``PlantOverview`` summarizes one plant for the panel's overview in a single
call, derived on the server from the same evaluations the entities read:

* ``plant_id``, ``revision``, ``lifecycle_state``.
* ``status`` -- exactly one of ``paused``, ``needs_water``, ``too_wet``,
  ``problem``, ``stale``, ``no_sensors``, ``healthy``, chosen in that
  priority order (see ``plant_status.py``).
* ``problems`` -- ``[{"role", "kind"}, ...]`` for every active issue in the
  same priority order; the first entry matches ``status``. Kinds name the
  direction, for example ``needs_water``, ``too_wet``, ``too_cold``,
  ``too_hot``, ``too_dry``, ``too_humid``, ``low_light``,
  ``low_conductivity``, ``high_conductivity``, ``high_co2``,
  ``battery_low``, ``stale``, ``unavailable`` and ``no_sensors``.
* ``roles`` -- keyed by role, only for roles with at least one source:
  ``{"value", "unit", "state", "range", "last_reported", "sources"}``.
  ``state`` is ``ok``, ``low``, ``high``, ``stale`` or ``unavailable``;
  ``range`` is ``{"min", "target", "max"}`` from the effective thresholds
  (defaults, species values and overrides), ``null`` where a role has no
  such bound; ``last_reported`` is the ISO time of the newest valid source
  reading.
* ``last_watered_at`` -- the latest watering care event, or ``null``.
* ``last_irrigation`` -- ``{"at", "name"}`` of the last irrigation run that
  watered the plant, or ``null``. It is no care event.
* ``image`` -- ``{"id"}`` when the plant has a photo, otherwise ``null``.
* ``care`` -- one entry per care task: ``{"task_id", "type", "name",
  "status", "is_due", "next_due", "days", "window_end", "resume_on"}`` as
  computed by ``care_schedule.task_state`` for today's date in the Home
  Assistant time zone; dates are ISO dates or ``null``. Entries of reading
  care tasks (schedule kind ``reading``) also carry ``"reading"`` (the
  current value in the task's unit, or ``null``), ``"unit"``,
  ``"due_since"`` and ``"due_at"`` (ISO timestamps or ``null``),
  ``"forecast"`` (``low`` or ``high`` for a task that reads a weather
  forecast, otherwise ``null``) and ``"forecast_until"`` (how far the
  forecast covers the look-ahead window, an ISO timestamp or ``null``); their status
  is ``due``, ``waiting``, ``watching`` or ``no_reading`` and their date
  fields are ``null``. Overdue tasks come first, then due tasks, then waiting
  reading tasks, then watching reading tasks and reading tasks without a
  reading, then the rest by ``next_due``.
* ``rest_period`` -- ``{"start_month", "end_month"}`` or ``null``.
* ``moisture_rest`` -- ``{"needs_water_until", "too_wet_until"}``, until when
  these alerts stay off after a watering, irrigation or, for too wet, rain;
  ISO timestamps or ``null``.
* ``resting`` -- whether today lies inside the rest period.
* ``snoozed_until`` -- when the plant's alert snooze ends (UTC timestamp), or
  ``null``. A snooze never changes ``status``, ``problems`` or ``care``.

``smart_plants/wizard/create`` takes a required ``moisture`` configuration
and an optional ``roles`` object mapping any other source-accepting role to
``{"sources", "primary_entity_id"?, "aggregation"?, "stale_after_seconds"?}``.
Each field is validated exactly like its ``smart_plants/roles/*`` command,
everything is validated before anything is written, and the plant is created
with all roles at revision 1.

Error codes:

* ``integration_not_loaded`` -- the singleton entry is missing or unloaded.
* ``not_found`` -- the target ``plant_id`` does not exist.
* ``revision_conflict`` -- ``expected_revision`` did not match the current
  record.
* ``invalid_format`` -- a client-supplied field failed server validation
  (``SmartPlantsValidationError``).
* ``limit``, ``busy``, ``conflict`` -- a retire or restore cannot run now.
* ``storage_full`` -- the change would make the stored inventory too large;
  deleting old care log entries or notes frees space.
* ``pending_operations_full`` -- too many unfinished changes wait to be
  completed; a restart completes them.
* ``unsuitable_sensor`` -- the entity can't be used as a rain sensor.
* ``storage_failed`` -- the change could not be saved; nothing was changed.
* ``unknown_error`` -- an unhandled error surfaced from the manager;
  full detail is logged, only the message is returned.

``expected_revision`` is required on every mutation of an existing plant
(update, disable, reenable, delete, snooze, care and care task commands) and is
compared against
``PlantRecord.revision``. Handlers never trust client-supplied ids.
"""

from __future__ import annotations

import logging
import traceback
from collections.abc import Awaitable, Callable
from pathlib import Path
from typing import TYPE_CHECKING, Any

from homeassistant.components.websocket_api import async_register_command
from homeassistant.components.websocket_api.connection import ActiveConnection
from homeassistant.components.websocket_api.decorators import (
    async_response,
    require_admin,
    websocket_command,
)
from homeassistant.config_entries import ConfigEntryState
from homeassistant.core import callback
from homeassistant.helpers import config_validation as cv

from .api_errors import ERR_STORAGE_FAILED, storage_error_reply
from .care import (
    CARE_EVENT_KINDS,
    CARE_TASK_TYPES,
    care_summary,
    ordered_events,
    parse_timeline_cursor,
    utc_timestamp,
)
from .const import (
    CARE_PHOTO_MAX_PER_ENTRY,
    CARE_PHOTO_MAX_PER_PLANT,
    CARE_PHOTO_MAX_TOTAL,
    DOMAIN,
)
from .manager import (
    PlantChange,
    SmartPlantsArchiveBusyError,
    SmartPlantsArchiveFullError,
    SmartPlantsManager,
    SmartPlantsManagerUnavailableError,
    SmartPlantsPlantLimitError,
    SmartPlantsPlantNotFoundError,
    SmartPlantsRestoreConflictError,
    SmartPlantsRevisionConflictError,
    SmartPlantsValidationError,
    restore_snooze_change,
    restore_snooze_if_unchanged,
    snooze_change,
)
from .models import (
    CARE_TASK_INSTRUCTIONS_MAX_LEN,
    PLACEMENT_EXPOSURES,
    PLACEMENT_MODES,
    PLACEMENT_RAIN_EXPOSURES,
    WINTER_THRESHOLD_ROLES,
    ArchivedPlant,
    PlantPlacement,
    PlantRecord,
    PlantSpecies,
)
from .overview import plant_overview
from .panel import PANEL_BUNDLE_VERSION
from .provider import (
    ProviderAuthenticationError,
    ProviderDisabledError,
    ProviderError,
    ProviderMalformedResponseError,
    ProviderNotFoundError,
    ProviderOutageError,
    ProviderRateLimitError,
    ProviderTimeoutError,
    SpeciesPreview,
    SpeciesProviderService,
    validate_operation,
)
from .roles import role_definitions
from .schema_library import vol
from .water_history import last_rain
from .water_tracker import (
    RAIN_QUESTION,
    UnsuitableSensorError,
    WaterRecordNotFoundError,
    WaterSourceNotFoundError,
)

if TYPE_CHECKING:
    from datetime import datetime

    from homeassistant.core import HomeAssistant

    from .water import WaterSource
    from .water_tracker import WaterTracker

_LOGGER = logging.getLogger(__name__)

ERR_INTEGRATION_NOT_LOADED = "integration_not_loaded"
ERR_NOT_FOUND = "not_found"
ERR_REVISION_CONFLICT = "revision_conflict"
ERR_INVALID_FORMAT = "invalid_format"
ERR_UNKNOWN = "unknown_error"
ERR_PROVIDER_DISABLED = "provider_disabled"
ERR_BUSY = "busy"
ERR_CONFLICT = "conflict"
ERR_LIMIT = "limit"
ERR_UNSUITABLE_SENSOR = "unsuitable_sensor"
# These say nothing against the entity, so the panel has other words for them.
ERR_SOURCE_TAKEN = frozenset({"already_set_up", "already_used"})
ERR_PROVIDER_AUTH = "provider_authentication"
ERR_PROVIDER_RATE_LIMIT = "provider_rate_limit"
ERR_PROVIDER_TIMEOUT = "provider_timeout"
ERR_PROVIDER_OUTAGE = "provider_outage"
ERR_PROVIDER_MALFORMED = "provider_malformed_response"

_UNKNOWN_ERROR_MESSAGE = "internal error"
_PACKAGE_DIR = Path(__file__).parent
_PLANT_ID_MAX_LEN = 200
_SHORT_TEXT_MAX_LEN = 500
_PROVIDER_KEY_MAX_LEN = 60
_WS_LIST_MAX_COUNT = 50
_TIMELINE_DEFAULT_LIMIT = 50
_TIMELINE_MAX_LIMIT = 100
_TIMELINE_CURSOR_MAX_LEN = 128


def _positive_int(value: Any) -> int:
    """
    Accept only strictly-positive integers.

    ``bool`` is a subclass of ``int`` in Python, so a naive ``int`` schema
    would accept ``True``/``False`` and coerce them to 1/0. Zero and
    negative revisions are never valid: ``PlantRecord.revision`` starts at
    1 and is monotonically increasing, so any non-positive
    ``expected_revision`` is a client bug that must be refused with
    ``invalid_format`` before it reaches the manager.
    """
    if isinstance(value, bool) or not isinstance(value, int) or value < 1:
        raise vol.Invalid("must be a positive integer")
    return int(value)


def _plant_id(value: Any) -> str:
    if not isinstance(value, str):
        raise vol.Invalid("plant_id must be a string")
    stripped = value.strip()
    if not stripped:
        raise vol.Invalid("plant_id must not be empty")
    if len(stripped) > _PLANT_ID_MAX_LEN:
        raise vol.Invalid(f"plant_id must be at most {_PLANT_ID_MAX_LEN} characters")
    if stripped != value:
        raise vol.Invalid("plant_id must not contain surrounding whitespace")
    return value


# --- Schema fragments -----------------------------------------------------


_SPECIES_SCHEMA = vol.Schema(
    {
        vol.Required("provider"): vol.All(str, vol.Length(min=1, max=60)),
        vol.Required("snapshot"): dict,
    }
)

_PLACEMENT_SCHEMA = vol.Schema(
    {
        vol.Required("mode"): str,
        vol.Optional("exposure"): vol.Any(str, None),
        vol.Optional("rain_exposure"): vol.Any(str, None),
        vol.Optional("container"): vol.Any(bool, None),
    }
)


def _plant_view(plant: PlantRecord) -> dict[str, Any]:
    """Serialize a PlantRecord into the PlantView the panel consumes."""
    return plant.as_view()


def _current_manager(hass: HomeAssistant) -> SmartPlantsManager | None:
    """
    Resolve the currently loaded Smart Plants manager, if any.

    Handlers must call this per request rather than caching a reference:
    an unload between registration and the request must surface as
    ``integration_not_loaded``, never as a write to a stale manager.
    """
    entries = hass.config_entries.async_entries(DOMAIN)
    for entry in entries:
        if entry.state is ConfigEntryState.LOADED and entry.runtime_data is not None:
            manager: SmartPlantsManager = entry.runtime_data.manager
            if manager.available:
                return manager
    return None


def _current_provider_service(hass: HomeAssistant) -> SpeciesProviderService | None:
    entries = hass.config_entries.async_entries(DOMAIN)
    for entry in entries:
        if entry.state is ConfigEntryState.LOADED and entry.runtime_data is not None:
            service: SpeciesProviderService | None = entry.runtime_data.provider_service
            if service is not None and entry.runtime_data.manager.available:
                return service
    return None


def _reply_not_loaded(connection: ActiveConnection, msg_id: int) -> None:
    connection.send_error(
        msg_id,
        ERR_INTEGRATION_NOT_LOADED,
        "Smart Plants is not loaded",
    )


def _manager_error(err: Exception) -> tuple[str, str] | None:
    """
    Return the WebSocket error code and message for a typed manager error.

    Failed saves map through ``storage_error_reply``, shared with the HTTP
    photo endpoints. ``None`` means the error is not one the manager raises on purpose.
    """
    result: tuple[str, str] | None = None
    if isinstance(err, SmartPlantsPlantNotFoundError):
        result = (ERR_NOT_FOUND, "plant not found")
    elif isinstance(err, SmartPlantsRevisionConflictError):
        result = (ERR_REVISION_CONFLICT, str(err))
    elif isinstance(err, SmartPlantsArchiveBusyError):
        result = (ERR_BUSY, str(err))
    elif isinstance(err, SmartPlantsRestoreConflictError):
        result = (ERR_CONFLICT, str(err))
    elif isinstance(err, (SmartPlantsArchiveFullError, SmartPlantsPlantLimitError)):
        result = (ERR_LIMIT, str(err))
    elif isinstance(err, UnsuitableSensorError):
        taken = err.reason in ERR_SOURCE_TAKEN
        result = (err.reason if taken else ERR_UNSUITABLE_SENSOR, str(err))
    elif isinstance(err, WaterSourceNotFoundError):
        result = (ERR_NOT_FOUND, "source not found")
    elif isinstance(err, WaterRecordNotFoundError):
        result = (ERR_NOT_FOUND, "record not found")
    elif isinstance(err, SmartPlantsValidationError):
        result = (ERR_INVALID_FORMAT, str(err))
    else:
        result = storage_error_reply(err)
    return result


def _send_manager_error(
    connection: ActiveConnection, msg: dict[str, Any], err: Exception
) -> None:
    """Reply to a failed write with the error code the panel can explain."""
    if isinstance(err, SmartPlantsManagerUnavailableError):
        _reply_not_loaded(connection, msg["id"])
        return
    mapped = _manager_error(err)
    if mapped is None:
        _LOGGER.error("Unhandled error in %s", msg["type"], exc_info=err)
        mapped = (ERR_UNKNOWN, _UNKNOWN_ERROR_MESSAGE)
    elif mapped[0] == ERR_STORAGE_FAILED:
        # Nothing was saved and the panel only says to check the log, so
        # the log needs the cause.
        _LOGGER.error("Could not save %s", msg["type"], exc_info=err)
    connection.send_error(msg["id"], *mapped)


def _species_from_msg(value: Any) -> PlantSpecies | None:
    """Convert an inbound species payload, mapping ValueError to invalid_format."""
    if value is None:
        return None
    try:
        species = PlantSpecies.from_storage(value)
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err
    if species.snapshot.source_status == "provider":
        raise SmartPlantsValidationError(
            "provider species require preview and explicit apply"
        )
    return species


def _require_refreshable_species(plant: PlantRecord) -> tuple[PlantSpecies, str]:
    species = plant.species
    if species is None or species.snapshot.provider_ref is None:
        raise SmartPlantsValidationError("plant has no refreshable provider species")
    return species, species.snapshot.provider_ref


def _preview_view(preview: SpeciesPreview) -> dict[str, Any]:
    return {
        "preview_token": preview.token,
        "provider": preview.provider,
        "operation": preview.operation,
        "snapshot": preview.profile.snapshot.as_storage(),
        "diff": {key: dict(value) for key, value in preview.diff.items()},
    }


def _provider_error(connection: ActiveConnection, msg_id: int, err: Exception) -> None:
    if isinstance(err, ProviderDisabledError):
        code, message = ERR_PROVIDER_DISABLED, "provider is not configured"
    elif isinstance(err, ProviderAuthenticationError):
        code, message = ERR_PROVIDER_AUTH, "provider authentication failed"
    elif isinstance(err, ProviderRateLimitError):
        code, message = ERR_PROVIDER_RATE_LIMIT, "provider rate limit exceeded"
    elif isinstance(err, ProviderTimeoutError):
        code, message = ERR_PROVIDER_TIMEOUT, "provider request timed out"
    elif isinstance(err, ProviderOutageError):
        code, message = ERR_PROVIDER_OUTAGE, "provider is unavailable"
    elif isinstance(err, ProviderMalformedResponseError):
        code, message = ERR_PROVIDER_MALFORMED, "provider response was malformed"
    elif isinstance(err, ProviderNotFoundError):
        code, message = ERR_NOT_FOUND, "species not found"
    else:
        code, message = ERR_UNKNOWN, _UNKNOWN_ERROR_MESSAGE
    if isinstance(err, ProviderRateLimitError) and err.retry_after is not None:
        message = f"{message}; retry_after={err.retry_after}"
    connection.send_error(msg_id, code, message)


def _placement_from_msg(
    value: Any, stored: PlantPlacement | None = None
) -> PlantPlacement | None:
    """
    Convert an inbound placement payload, mapping ValueError to invalid_format.

    Only values Smart Plants knows are accepted. A plant can hold another one
    from before this was checked; sending ``stored`` back unchanged still
    works, so the rest of the plant stays editable.
    """
    if value is None:
        return None
    try:
        placement = PlantPlacement.from_storage(value)
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err
    for field, known in (
        ("mode", PLACEMENT_MODES),
        ("exposure", PLACEMENT_EXPOSURES),
        ("rain_exposure", PLACEMENT_RAIN_EXPOSURES),
    ):
        sent = getattr(placement, field)
        if sent is None or sent in known:
            continue
        if stored is None or sent != getattr(stored, field):
            raise SmartPlantsValidationError(
                f"plant placement {field} is not a known value"
            )
    return placement


# --- Command handlers -----------------------------------------------------


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/list",
    }
)
@require_admin
@async_response
async def _handle_list(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    plants = manager.list_plants()
    connection.send_result(
        msg["id"],
        {
            "plants": [plant.as_list_view() for plant in plants],
            "archived_count": len(manager.list_archived()),
            "has_care_photos": manager.has_care_photos,
            "photo_meta": manager.photo_meta_for(
                plant.image.id for plant in plants if plant.image is not None
            ),
        },
    )


_CREATE_FIELDS: dict[vol.Marker | str, Any] = {
    vol.Required("name"): str,
    vol.Optional("acquired_at"): vol.Any(str, None),
    vol.Optional("species"): vol.Any(_SPECIES_SCHEMA, None),
    vol.Optional("placement"): vol.Any(_PLACEMENT_SCHEMA, None),
    vol.Optional("tags"): vol.All(
        [vol.All(str, vol.Length(min=1, max=60))], vol.Length(max=32)
    ),
    vol.Optional("category"): vol.Any(str, None),
    vol.Optional("area_id"): vol.Any(str, None),
    # ``image`` is intentionally NOT accepted here: image ids and
    # metadata are server-authored through the dedicated HTTP endpoints
    # (POST/DELETE /api/smart_plants/plants/{id}/image) so the client
    # cannot forge or reuse another plant's image record via plant CRUD.
}


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/create",
        **_CREATE_FIELDS,
    }
)
@require_admin
@async_response
async def _handle_create(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = await manager.async_create_plant(
            name=msg["name"],
            acquired_at=msg.get("acquired_at"),
            species=_species_from_msg(msg.get("species")),
            placement=_placement_from_msg(msg.get("placement")),
            tags=msg.get("tags", ()),
            category=msg.get("category"),
            area_id=msg.get("area_id"),
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"plant": _plant_view(plant)})


_UPDATE_FIELDS: dict[vol.Marker | str, Any] = {
    vol.Required("plant_id"): _plant_id,
    vol.Required("expected_revision"): _positive_int,
    vol.Optional("name"): str,
    vol.Optional("acquired_at"): vol.Any(str, None),
    vol.Optional("species"): vol.Any(_SPECIES_SCHEMA, None),
    vol.Optional("placement"): vol.Any(_PLACEMENT_SCHEMA, None),
    vol.Optional("tags"): vol.All(
        [vol.All(str, vol.Length(min=1, max=60))], vol.Length(max=32)
    ),
    vol.Optional("category"): vol.Any(str, None),
    # ``None`` follows the placement; ``True`` or ``False`` is the plant's own.
    vol.Optional("watering_detection"): vol.Any(bool, None),
    # ``area_id`` is intentionally NOT accepted here; use
    # ``smart_plants/plants/set_area`` to change or clear the device area
    # so the intent is durable and idempotent across restarts.
    # ``image`` is intentionally NOT accepted here; use the dedicated
    # image HTTP endpoints so the id/metadata stays server-authored.
}


# Sentinel object so we can distinguish "field omitted" from "field is None"
# when forwarding to the manager, which uses its own private _UNSET sentinel.
_ABSENT = object()


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/update",
        **_UPDATE_FIELDS,
    }
)
@require_admin
@async_response
async def _handle_update(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return

    kwargs: dict[str, Any] = {"expected_revision": msg["expected_revision"]}
    for key in (
        "name",
        "acquired_at",
        "tags",
        "category",
        "watering_detection",
    ):
        if key in msg:
            kwargs[key] = msg[key]
    try:
        if "species" in msg:
            kwargs["species"] = _species_from_msg(msg["species"])
        if "placement" in msg:
            kwargs["placement"] = _placement_from_msg(
                msg["placement"], manager.get_plant(msg["plant_id"]).placement
            )
        plant = await manager.async_update_plant(msg["plant_id"], **kwargs)
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"plant": _plant_view(plant)})


def _make_lifecycle_handler(
    command_type: str,
    method_name: str,
) -> Any:
    @websocket_command(
        {
            vol.Required("type"): command_type,
            vol.Required("plant_id"): _plant_id,
            vol.Required("expected_revision"): _positive_int,
        }
    )
    @require_admin
    @async_response
    async def _handler(
        hass: HomeAssistant,
        connection: ActiveConnection,
        msg: dict[str, Any],
    ) -> None:
        manager = _current_manager(hass)
        if manager is None:
            _reply_not_loaded(connection, msg["id"])
            return
        method = getattr(manager, method_name)
        try:
            plant = await method(
                msg["plant_id"], expected_revision=msg["expected_revision"]
            )
        except Exception as err:  # noqa: BLE001
            _send_manager_error(connection, msg, err)
            return
        connection.send_result(msg["id"], {"plant": _plant_view(plant)})

    return _handler


_handle_disable = _make_lifecycle_handler(
    "smart_plants/plants/disable", "async_disable_plant"
)
_handle_reenable = _make_lifecycle_handler(
    "smart_plants/plants/reenable", "async_reenable_plant"
)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care/list",
        vol.Required("plant_id"): _plant_id,
    }
)
@require_admin
@async_response
async def _handle_care_list(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        result = manager.care_history(msg["plant_id"])
    except SmartPlantsPlantNotFoundError:
        connection.send_error(msg["id"], ERR_NOT_FOUND, "plant not found")
        return
    except SmartPlantsManagerUnavailableError:
        _reply_not_loaded(connection, msg["id"])
        return
    connection.send_result(msg["id"], result)


def _timeline_limit(value: Any) -> int:
    if (
        isinstance(value, bool)
        or not isinstance(value, int)
        or not 1 <= value <= _TIMELINE_MAX_LIMIT
    ):
        raise vol.Invalid(f"limit must be an integer from 1 to {_TIMELINE_MAX_LIMIT}")
    return int(value)


def _timeline_kinds(value: Any) -> list[str]:
    if (
        not isinstance(value, list)
        or not value
        or not all(isinstance(kind, str) and kind in CARE_EVENT_KINDS for kind in value)
        or len(set(value)) != len(value)
    ):
        raise vol.Invalid("kinds must name care kinds, each at most once")
    return value


def _timeline_cursor(value: Any) -> tuple[datetime, str]:
    if not isinstance(value, str) or len(value) > _TIMELINE_CURSOR_MAX_LEN:
        raise vol.Invalid("invalid cursor")
    try:
        return parse_timeline_cursor(value)
    except ValueError as err:
        raise vol.Invalid("invalid cursor") from err


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care/timeline",
        vol.Optional("plant_id"): _plant_id,
        vol.Optional("kinds"): _timeline_kinds,
        vol.Optional("with_photos", default=False): bool,
        vol.Optional("photo_kinds"): _timeline_kinds,
        vol.Optional("care", default=True): bool,
        vol.Optional("water", default=[]): [vol.In(("rain", "irrigation"))],
        vol.Optional("limit", default=_TIMELINE_DEFAULT_LIMIT): _timeline_limit,
        vol.Optional("cursor"): _timeline_cursor,
    }
)
@require_admin
@async_response
async def _handle_care_timeline(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        result = manager.care_timeline(
            plant_id=msg.get("plant_id"),
            kinds=msg.get("kinds") if msg["care"] else (),
            with_photos=msg["with_photos"],
            photo_kinds=msg.get("photo_kinds", ()),
            water=msg["water"],
            limit=msg["limit"],
            after=msg.get("cursor"),
        )
    except SmartPlantsPlantNotFoundError:
        connection.send_error(msg["id"], ERR_NOT_FOUND, "plant not found")
        return
    except SmartPlantsValidationError as err:
        connection.send_error(msg["id"], ERR_INVALID_FORMAT, str(err))
        return
    except SmartPlantsManagerUnavailableError:
        _reply_not_loaded(connection, msg["id"])
        return
    connection.send_result(msg["id"], result)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care/add_watering",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("occurred_at"): vol.All(str, vol.Length(min=20, max=64)),
        vol.Required("note"): vol.Any(vol.All(str, vol.Length(min=1, max=500)), None),
    }
)
@require_admin
@async_response
async def _handle_care_add_watering(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant, event = await manager.async_add_watering(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            occurred_at=msg["occurred_at"],
            note=msg["note"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
    else:
        connection.send_result(
            msg["id"],
            {
                "plant": _plant_view(plant),
                "event": event.as_storage(),
                "summary": plant.care_summary(),
                "care_photos": manager.care_photos_for((event,)),
            },
        )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care/add",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("kind"): vol.In(
            (
                "watering",
                "fertilizing",
                "pruning",
                "repotting",
                "pest_control",
                "note",
            )
        ),
        vol.Required("occurred_at"): vol.All(str, vol.Length(min=20, max=64)),
        vol.Required("payload"): dict,
    }
)
@require_admin
@async_response
async def _handle_care_add(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant, event = await manager.async_add_care_event(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            kind=msg["kind"],
            occurred_at=msg["occurred_at"],
            payload=msg["payload"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
    else:
        connection.send_result(
            msg["id"],
            {
                "plant": _plant_view(plant),
                "event": event.as_storage(),
                "summary": plant.care_summary(),
                "care_photos": manager.care_photos_for((event,)),
            },
        )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care/edit",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("event_id"): vol.All(str, vol.Length(min=36, max=36)),
        vol.Required("kind"): vol.In(
            (
                "watering",
                "fertilizing",
                "pruning",
                "repotting",
                "pest_control",
                "note",
                "task",
            )
        ),
        vol.Required("occurred_at"): vol.All(str, vol.Length(min=20, max=64)),
        vol.Required("payload"): dict,
    }
)
@require_admin
@async_response
async def _handle_care_edit(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant, event = await manager.async_edit_care_event(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            event_id=msg["event_id"],
            kind=msg["kind"],
            occurred_at=msg["occurred_at"],
            payload=msg["payload"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
    else:
        connection.send_result(
            msg["id"],
            {
                "plant": _plant_view(plant),
                "event": event.as_storage(),
                "summary": plant.care_summary(),
                "care_photos": manager.care_photos_for((event,)),
            },
        )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care/delete",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("event_id"): vol.All(str, vol.Length(min=36, max=36)),
    }
)
@require_admin
@async_response
async def _handle_care_delete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = await manager.async_delete_care_event(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            event_id=msg["event_id"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
    else:
        connection.send_result(
            msg["id"],
            {"plant": _plant_view(plant), "summary": plant.care_summary()},
        )


# --- Care tasks and rest period -------------------------------------------


_TASK_ID_SCHEMA = vol.All(str, vol.Length(min=32, max=32))
_ISO_DATE_SCHEMA = vol.All(str, vol.Length(min=10, max=10))
_TASK_NAME_SCHEMA = vol.Any(vol.All(str, vol.Length(min=1, max=60)), None)
# The reading schedule has the most keys; the manager validates the exact
# key set of each kind.
_TASK_SCHEDULE_SCHEMA = vol.All(dict, vol.Length(max=7))
_TASK_INSTRUCTIONS_SCHEMA = vol.Any(
    vol.All(str, vol.Length(min=1, max=CARE_TASK_INSTRUCTIONS_MAX_LEN)), None
)
_REST_PERIOD_SCHEMA = vol.Any(
    vol.Schema({vol.Required("start_month"): int, vol.Required("end_month"): int}),
    None,
)


async def _run_mutation(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
    mutate: Callable[[SmartPlantsManager], Awaitable[dict[str, Any]]],
) -> None:
    """Run one plant mutation and map manager errors to WebSocket errors."""
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        result = await mutate(manager)
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
    else:
        connection.send_result(msg["id"], result)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care_tasks/create",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("task_type"): vol.In(CARE_TASK_TYPES),
        vol.Required("name"): _TASK_NAME_SCHEMA,
        vol.Required("schedule"): _TASK_SCHEDULE_SCHEMA,
        vol.Required("instructions"): _TASK_INSTRUCTIONS_SCHEMA,
        vol.Required("baseline_done_on"): vol.Any(_ISO_DATE_SCHEMA, None),
    }
)
@require_admin
@async_response
async def _handle_care_task_create(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        plant, task = await manager.async_create_care_task(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            task_type=msg["task_type"],
            name=msg["name"],
            schedule=msg["schedule"],
            instructions=msg["instructions"],
            baseline_done_on=msg["baseline_done_on"],
        )
        return {"plant": _plant_view(plant), "task_id": task.id}

    await _run_mutation(hass, connection, msg, mutate)


_TASK_UPDATE_FIELDS = ("name", "schedule", "instructions", "baseline_done_on")


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care_tasks/update",
        vol.Required("plant_id"): _plant_id,
        vol.Required("task_id"): _TASK_ID_SCHEMA,
        vol.Required("expected_revision"): _positive_int,
        vol.Optional("name"): _TASK_NAME_SCHEMA,
        vol.Optional("schedule"): _TASK_SCHEDULE_SCHEMA,
        vol.Optional("instructions"): _TASK_INSTRUCTIONS_SCHEMA,
        vol.Optional("baseline_done_on"): vol.Any(_ISO_DATE_SCHEMA, None),
    }
)
@require_admin
@async_response
async def _handle_care_task_update(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        plant = await manager.async_update_care_task(
            msg["plant_id"],
            msg["task_id"],
            expected_revision=msg["expected_revision"],
            **{key: msg[key] for key in _TASK_UPDATE_FIELDS if key in msg},
        )
        return {"plant": _plant_view(plant)}

    await _run_mutation(hass, connection, msg, mutate)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care_tasks/delete",
        vol.Required("plant_id"): _plant_id,
        vol.Required("task_id"): _TASK_ID_SCHEMA,
        vol.Required("expected_revision"): _positive_int,
    }
)
@require_admin
@async_response
async def _handle_care_task_delete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        plant = await manager.async_delete_care_task(
            msg["plant_id"], msg["task_id"], expected_revision=msg["expected_revision"]
        )
        return {"plant": _plant_view(plant)}

    await _run_mutation(hass, connection, msg, mutate)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care_tasks/complete",
        vol.Required("plant_id"): _plant_id,
        vol.Required("task_id"): _TASK_ID_SCHEMA,
        vol.Required("expected_revision"): _positive_int,
        vol.Optional("occurred_at"): vol.All(str, vol.Length(min=20, max=64)),
        vol.Optional("note"): vol.Any(
            vol.All(str, vol.Length(min=1, max=_SHORT_TEXT_MAX_LEN)), None
        ),
    }
)
@require_admin
@async_response
async def _handle_care_task_complete(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        plant, event = await manager.async_complete_care_task(
            msg["plant_id"],
            msg["task_id"],
            expected_revision=msg["expected_revision"],
            occurred_at=msg.get("occurred_at"),
            note=msg.get("note"),
        )
        return {"plant": _plant_view(plant), "event_id": event.id}

    await _run_mutation(hass, connection, msg, mutate)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care_tasks/skip",
        vol.Required("plant_id"): _plant_id,
        vol.Required("task_id"): _TASK_ID_SCHEMA,
        vol.Required("expected_revision"): _positive_int,
    }
)
@require_admin
@async_response
async def _handle_care_task_skip(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        plant, previous = await manager.async_skip_care_task(
            msg["plant_id"], msg["task_id"], expected_revision=msg["expected_revision"]
        )
        return {"plant": _plant_view(plant), "previous_skipped_on": previous}

    await _run_mutation(hass, connection, msg, mutate)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/care_tasks/undo_skip",
        vol.Required("plant_id"): _plant_id,
        vol.Required("task_id"): _TASK_ID_SCHEMA,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("previous_skipped_on"): vol.Any(_ISO_DATE_SCHEMA, None),
    }
)
@require_admin
@async_response
async def _handle_care_task_undo_skip(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        plant = await manager.async_undo_skip_care_task(
            msg["plant_id"],
            msg["task_id"],
            expected_revision=msg["expected_revision"],
            previous_skipped_on=msg["previous_skipped_on"],
        )
        return {"plant": _plant_view(plant)}

    await _run_mutation(hass, connection, msg, mutate)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/set_rest_period",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("rest_period"): _REST_PERIOD_SCHEMA,
    }
)
@require_admin
@async_response
async def _handle_set_rest_period(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        plant = await manager.async_set_rest_period(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            rest_period=msg["rest_period"],
        )
        return {"plant": _plant_view(plant)}

    await _run_mutation(hass, connection, msg, mutate)


_WINTER_THRESHOLDS_SCHEMA = vol.Any(
    None,
    vol.Schema(
        {vol.In(WINTER_THRESHOLD_ROLES): vol.Schema({str: vol.Any(int, float)})}
    ),
)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/set_winter_thresholds",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("winter_thresholds"): _WINTER_THRESHOLDS_SCHEMA,
    }
)
@require_admin
@async_response
async def _handle_set_winter_thresholds(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        plant = await manager.async_set_winter_thresholds(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            winter_thresholds=msg["winter_thresholds"],
        )
        return {"plant": _plant_view(plant)}

    await _run_mutation(hass, connection, msg, mutate)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/snooze",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("until"): vol.Any(vol.All(str, vol.Length(min=1, max=64)), None),
    }
)
@require_admin
@async_response
async def _handle_snooze(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        plant = await manager.async_snooze_plant(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            until=msg["until"],
        )
        return {"plant": _plant_view(plant)}

    await _run_mutation(hass, connection, msg, mutate)


_SNOOZE_UNTIL_SCHEMA = vol.Any(vol.All(str, vol.Length(min=1, max=64)), None)


async def _async_change_snoozes(
    manager: SmartPlantsManager, changes: dict[str, PlantChange]
) -> tuple[list[PlantRecord], dict[str, str | None]]:
    """
    Apply snooze changes to several plants with one save.

    Paused plants are skipped. Return the changed plants and each one's
    snooze end before the change.
    """
    previous: dict[str, str | None] = {}

    def tracked(plant_id: str, change: PlantChange) -> PlantChange:
        def apply(current: PlantRecord) -> PlantRecord:
            if current.lifecycle_state != "active":
                return current
            updated = change(current)
            if updated is not current:
                previous[plant_id] = current.snoozed_until
            return updated

        return apply

    await manager.async_apply_plant_changes(
        [(plant_id, tracked(plant_id, change)) for plant_id, change in changes.items()]
    )
    plants = manager.snapshot.plants
    return [plants[plant_id] for plant_id in previous if plant_id in plants], previous


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/snooze_many",
        vol.Required("until"): _SNOOZE_UNTIL_SCHEMA,
        vol.Optional("plant_ids"): [_plant_id],
        vol.Optional("keep_later", default=True): bool,
    }
)
@require_admin
@async_response
async def _handle_snooze_many(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        plant_ids = msg.get("plant_ids")
        if plant_ids is None:
            plant_ids = [
                plant.id
                for plant in manager.snapshot.plants.values()
                if plant.lifecycle_state == "active"
            ]
        # Ending every snooze has no earlier end to keep.
        change = snooze_change(
            msg["until"], keep_later=msg["keep_later"] and msg["until"] is not None
        )
        plants, previous = await _async_change_snoozes(
            manager, dict.fromkeys(plant_ids, change)
        )
        return {
            "plants": [_plant_view(plant) for plant in plants],
            "previous": previous,
        }

    await _run_mutation(hass, connection, msg, mutate)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/restore_snoozes",
        vol.Required("snoozes"): {_plant_id: _SNOOZE_UNTIL_SCHEMA},
        vol.Optional("expected"): {_plant_id: _SNOOZE_UNTIL_SCHEMA},
    }
)
@require_admin
@async_response
async def _handle_restore_snoozes(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    expected: dict[str, str | None] = msg.get("expected", {})

    async def mutate(manager: SmartPlantsManager) -> dict[str, Any]:
        skipped: list[str] = []

        def change(plant_id: str, until: str | None) -> PlantChange:
            if plant_id not in expected:
                return restore_snooze_change(until)
            return restore_snooze_if_unchanged(
                until,
                expected=expected[plant_id],
                on_skip=lambda: skipped.append(plant_id),
            )

        plants, _previous = await _async_change_snoozes(
            manager,
            {
                plant_id: change(plant_id, until)
                for plant_id, until in msg["snoozes"].items()
            },
        )
        return {
            "plants": [_plant_view(plant) for plant in plants],
            "skipped": skipped,
        }

    await _run_mutation(hass, connection, msg, mutate)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/set_area",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        # ``area_id`` may be a non-empty string (set the area) or null
        # (clear the area). The manager rejects the empty string.
        vol.Required("area_id"): vol.Any(str, None),
    }
)
@require_admin
@async_response
async def _handle_set_area(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = await manager.async_set_plant_area(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            area_id=msg["area_id"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"plant": _plant_view(plant)})


_MOISTURE_SOURCE_SCHEMA = vol.Schema(
    {
        vol.Required("entity_id"): str,
        vol.Optional("registry_id"): vol.Any(str, None),
    }
)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/roles/list",
    }
)
@require_admin
@async_response
async def _handle_roles_list(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    if _current_manager(hass) is None:
        _reply_not_loaded(connection, msg["id"])
        return
    connection.send_result(
        msg["id"],
        {
            "roles": [
                {
                    "role": definition.key,
                    "source_domain": definition.source_domain,
                    "aggregations": sorted(definition.aggregations),
                    "thresholds": [
                        {
                            "key": threshold.key,
                            "entity_role": threshold.entity_role,
                            "translation_key": threshold.translation_key,
                        }
                        for threshold in definition.thresholds
                    ],
                    "entities": [
                        {
                            "role": entity.role,
                            "platform": entity.platform,
                            "translation_key": entity.translation_key,
                        }
                        for entity in definition.entities
                    ],
                }
                for definition in role_definitions()
            ]
        },
    )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/roles/set_threshold_overrides",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("role"): vol.All(str, vol.Length(min=1, max=60)),
        vol.Required("values"): vol.All(dict, vol.Length(max=32)),
    }
)
@require_admin
@async_response
async def _handle_role_set_threshold_overrides(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = await manager.async_set_role_threshold_overrides(
            msg["plant_id"],
            role=msg["role"],
            expected_revision=msg["expected_revision"],
            values=msg["values"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"plant": _plant_view(plant)})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/roles/set_sources",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("role"): vol.All(str, vol.Length(min=1, max=60)),
        vol.Required("sources"): vol.All([_MOISTURE_SOURCE_SCHEMA], vol.Length(max=32)),
    }
)
@require_admin
@async_response
async def _handle_role_set_sources(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = await manager.async_set_role_sources(
            msg["plant_id"],
            role=msg["role"],
            expected_revision=msg["expected_revision"],
            sources=msg["sources"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"plant": _plant_view(plant)})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/roles/set_primary",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("role"): vol.All(str, vol.Length(min=1, max=60)),
        vol.Required("primary_entity_id"): vol.Any(str, None),
    }
)
@require_admin
@async_response
async def _handle_role_set_primary(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = await manager.async_set_role_primary(
            msg["plant_id"],
            role=msg["role"],
            expected_revision=msg["expected_revision"],
            primary_entity_id=msg["primary_entity_id"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"plant": _plant_view(plant)})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/roles/set_aggregation",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("role"): vol.All(str, vol.Length(min=1, max=60)),
        vol.Required("aggregation"): vol.In(("primary", "average", "min", "max")),
    }
)
@require_admin
@async_response
async def _handle_role_set_aggregation(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = await manager.async_set_role_aggregation(
            msg["plant_id"],
            role=msg["role"],
            expected_revision=msg["expected_revision"],
            aggregation=msg["aggregation"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"plant": _plant_view(plant)})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/roles/set_stale_after",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("role"): vol.All(str, vol.Length(min=1, max=60)),
        vol.Required("stale_after_seconds"): _positive_int,
    }
)
@require_admin
@async_response
async def _handle_role_set_stale_after(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = await manager.async_set_role_stale_after(
            msg["plant_id"],
            role=msg["role"],
            expected_revision=msg["expected_revision"],
            stale_after_seconds=msg["stale_after_seconds"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"plant": _plant_view(plant)})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/moisture/evaluation",
        vol.Required("plant_id"): _plant_id,
    }
)
@require_admin
@async_response
async def _handle_moisture_evaluation(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    controller = manager.get_moisture_controller(msg["plant_id"])
    if controller is None:
        connection.send_error(msg["id"], ERR_NOT_FOUND, "plant not found")
        return
    result = controller.current_evaluation
    connection.send_result(
        msg["id"],
        {
            "evaluation": {
                "computed_percent": result.computed_percent,
                "health_score": result.health_score,
                "needs_water": result.needs_water,
                "too_wet": result.too_wet,
                "sensor_stale": result.sensor_stale,
                "computed_available": result.computed_available,
                "reasons": list(result.reasons),
            }
        },
    )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/health",
        vol.Required("plant_id"): _plant_id,
    }
)
@require_admin
@async_response
async def _handle_plant_health(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    from .health_evaluator import (  # noqa: PLC0415
        CONTRIBUTOR_ORDER,
        HealthInputs,
        evaluate,
    )

    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = manager.get_plant(msg["plant_id"])
    except SmartPlantsPlantNotFoundError:
        connection.send_error(msg["id"], ERR_NOT_FOUND, "plant not found")
        return
    snapshots: dict[str, Any] = {}
    for role_key in CONTRIBUTOR_ORDER:
        controller = manager.get_role_controller(plant.id, role_key)
        snapshots[role_key] = (
            controller.current_evaluation if controller is not None else None
        )
    result = evaluate(
        HealthInputs(
            plant=plant,
            moisture=snapshots["moisture"],
            temperature=snapshots["temperature"],
            humidity=snapshots["humidity"],
            illuminance=snapshots["illuminance"],
            conductivity=snapshots["conductivity"],
            soil_temperature=snapshots["soil_temperature"],
            co2=snapshots["co2"],
        )
    )
    connection.send_result(
        msg["id"],
        {
            "evaluation": {
                "health_score": result.health_score,
                "available": result.available,
                "confidence": result.confidence,
                "confidence_label": result.confidence_label,
                "contributors": list(result.contributors),
                "configured": list(result.configured),
                "reasons": list(result.reasons),
            }
        },
    )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/overview",
    }
)
@require_admin
@async_response
async def _handle_plants_overview(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    connection.send_result(
        msg["id"],
        {"plants": [plant_overview(manager, plant) for plant in manager.list_plants()]},
    )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/delete",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
    }
)
@require_admin
@async_response
async def _handle_delete(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        await manager.async_delete_plant(
            msg["plant_id"], expected_revision=msg["expected_revision"]
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/species/search",
        vol.Required("provider"): vol.All(
            str, vol.Length(min=1, max=_PROVIDER_KEY_MAX_LEN)
        ),
        vol.Required("query"): vol.All(str, vol.Length(min=3, max=100)),
        vol.Required("locale"): vol.All(str, vol.Length(min=2, max=5)),
        vol.Optional("limit", default=20): int,
    }
)
@require_admin
@async_response
async def _handle_species_search(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    service = _current_provider_service(hass)
    if service is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        results = await service.async_search(
            msg["provider"], msg["query"], msg["locale"], msg["limit"]
        )
    except ValueError as err:
        connection.send_error(msg["id"], ERR_INVALID_FORMAT, str(err))
        return
    except (
        ProviderDisabledError,
        ProviderAuthenticationError,
        ProviderRateLimitError,
        ProviderTimeoutError,
        ProviderOutageError,
        ProviderMalformedResponseError,
        ProviderNotFoundError,
    ) as err:
        _provider_error(connection, msg["id"], err)
        return
    except Exception:
        _LOGGER.exception("Unhandled error in smart_plants/species/search")
        connection.send_error(msg["id"], ERR_UNKNOWN, _UNKNOWN_ERROR_MESSAGE)
        return
    connection.send_result(
        msg["id"],
        {
            "results": [
                {
                    "provider": result.provider,
                    "provider_ref": result.provider_ref,
                    "common_name": result.common_name,
                    "latin_name": result.latin_name,
                    "category": result.category,
                    "attribution": result.attribution,
                }
                for result in results
            ]
        },
    )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/species/preview",
        vol.Required("provider"): vol.All(
            str, vol.Length(min=1, max=_PROVIDER_KEY_MAX_LEN)
        ),
        vol.Required("provider_ref"): vol.All(str, vol.Length(min=1, max=100)),
        vol.Required("locale"): vol.All(str, vol.Length(min=2, max=5)),
        vol.Required("plant_id"): _plant_id,
    }
)
@require_admin
@async_response
async def _handle_species_preview(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    service = _current_provider_service(hass)
    if service is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        preview = await service.async_preview(
            msg["provider"],
            msg["provider_ref"],
            msg["locale"],
            plant_id=msg["plant_id"],
        )
    except SmartPlantsPlantNotFoundError:
        connection.send_error(msg["id"], ERR_NOT_FOUND, "plant not found")
        return
    except ValueError as err:
        connection.send_error(msg["id"], ERR_INVALID_FORMAT, str(err))
        return
    except (
        ProviderDisabledError,
        ProviderAuthenticationError,
        ProviderRateLimitError,
        ProviderTimeoutError,
        ProviderOutageError,
        ProviderMalformedResponseError,
        ProviderNotFoundError,
    ) as err:
        _provider_error(connection, msg["id"], err)
        return
    except Exception:
        _LOGGER.exception("Unhandled error in smart_plants/species/preview")
        connection.send_error(msg["id"], ERR_UNKNOWN, _UNKNOWN_ERROR_MESSAGE)
        return
    connection.send_result(msg["id"], _preview_view(preview))


@websocket_command(
    {
        vol.Required("type"): "smart_plants/species/refresh_preview",
        vol.Required("plant_id"): _plant_id,
        vol.Required("locale"): vol.All(str, vol.Length(min=2, max=5)),
    }
)
@require_admin
@async_response
async def _handle_species_refresh_preview(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    service = _current_provider_service(hass)
    if manager is None or service is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        species, provider_ref = _require_refreshable_species(
            manager.get_plant(msg["plant_id"])
        )
        preview = await service.async_preview(
            species.provider,
            provider_ref,
            msg["locale"],
            plant_id=msg["plant_id"],
            force_refresh=True,
        )
    except SmartPlantsPlantNotFoundError:
        connection.send_error(msg["id"], ERR_NOT_FOUND, "plant not found")
        return
    except (SmartPlantsValidationError, ValueError) as err:
        connection.send_error(msg["id"], ERR_INVALID_FORMAT, str(err))
        return
    except (
        ProviderDisabledError,
        ProviderAuthenticationError,
        ProviderRateLimitError,
        ProviderTimeoutError,
        ProviderOutageError,
        ProviderMalformedResponseError,
        ProviderNotFoundError,
    ) as err:
        _provider_error(connection, msg["id"], err)
        return
    except Exception:
        _LOGGER.exception("Unhandled error in smart_plants/species/refresh_preview")
        connection.send_error(msg["id"], ERR_UNKNOWN, _UNKNOWN_ERROR_MESSAGE)
        return
    connection.send_result(msg["id"], _preview_view(preview))


@websocket_command(
    {
        vol.Required("type"): "smart_plants/species/apply",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("preview_token"): vol.All(str, vol.Length(min=32, max=128)),
        vol.Required("provider"): vol.All(
            str, vol.Length(min=1, max=_PROVIDER_KEY_MAX_LEN)
        ),
        vol.Required("operation"): validate_operation,
        vol.Required("confirmed"): bool,
    }
)
@require_admin
@async_response
async def _handle_species_apply(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    service = _current_provider_service(hass)
    if service is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = await service.async_apply(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            preview_token=msg["preview_token"],
            provider=msg["provider"],
            operation=msg["operation"],
            confirmed=msg["confirmed"],
        )
    except SmartPlantsPlantNotFoundError:
        connection.send_error(msg["id"], ERR_NOT_FOUND, "plant not found")
        return
    except SmartPlantsRevisionConflictError as err:
        connection.send_error(msg["id"], ERR_REVISION_CONFLICT, str(err))
        return
    except (SmartPlantsValidationError, ValueError) as err:
        connection.send_error(msg["id"], ERR_INVALID_FORMAT, str(err))
        return
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"plant": _plant_view(plant)})


_REGISTRATION_FLAG = f"{DOMAIN}_websocket_registered"


def _zero_revision(value: Any) -> int:
    if type(value) is not int or value != 0:
        raise vol.Invalid("draft expected_revision must be zero")
    return 0


_DRAFT_FIELDS: dict[vol.Marker | str, Any] = {
    vol.Required("draft_id"): vol.All(str, vol.Length(min=36, max=36)),
    vol.Required("draft_token"): vol.All(str, vol.Length(min=43, max=43)),
    vol.Required("expected_revision"): _zero_revision,
}
_MOISTURE_CONFIG_SCHEMA = vol.Schema(
    {
        vol.Required("sources"): vol.All([_MOISTURE_SOURCE_SCHEMA], vol.Length(max=32)),
        vol.Required("primary_entity_id"): vol.Any(_plant_id, None),
        vol.Required("aggregation"): vol.In(("primary", "average", "min", "max")),
        vol.Required("stale_after_seconds"): _positive_int,
        vol.Required("threshold_overrides"): {
            vol.Required("min"): vol.Any(_positive_int, None),
            vol.Required("target"): vol.Any(_positive_int, None),
            vol.Required("max"): vol.Any(_positive_int, None),
        },
    }
)
_ROLE_SOURCE_CONFIG_SCHEMA = vol.Schema(
    {
        vol.Required("sources"): vol.All([_MOISTURE_SOURCE_SCHEMA], vol.Length(max=32)),
        vol.Optional("primary_entity_id"): vol.Any(_plant_id, None),
        vol.Optional("aggregation"): vol.In(("primary", "average", "min", "max")),
        vol.Optional("stale_after_seconds"): _positive_int,
    }
)
_WIZARD_ROLES_SCHEMA = vol.All(
    {vol.All(str, vol.Length(min=1, max=60)): _ROLE_SOURCE_CONFIG_SCHEMA},
    vol.Length(max=16),
)
_ACCEPTED_PREVIEW_SCHEMA = vol.Schema(
    {
        vol.Required("preview_token"): vol.All(str, vol.Length(min=32, max=128)),
        vol.Required("provider"): vol.All(str, vol.Length(min=1, max=60)),
        vol.Required("operation"): "select",
    }
)


async def _execute_panel_command(
    hass: HomeAssistant, msg: dict[str, Any]
) -> dict[str, Any]:
    manager = _current_manager(hass)
    if manager is None:
        raise SmartPlantsManagerUnavailableError
    command = msg["type"]
    if command == "smart_plants/wizard/start":
        return manager.wizard_start()
    if command == "smart_plants/moisture/configure":
        plant = await manager.async_configure_moisture(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            moisture=msg["moisture"],
        )
        return {"plant": _plant_view(plant)}
    service = _current_provider_service(hass)
    if service is None:
        raise SmartPlantsManagerUnavailableError
    if command == "smart_plants/panel/info":
        return {
            **service.panel_info(),
            "bundle_version": PANEL_BUNDLE_VERSION,
            "care_photo_limits": {
                "per_entry": CARE_PHOTO_MAX_PER_ENTRY,
                "per_plant": CARE_PHOTO_MAX_PER_PLANT,
                "total": CARE_PHOTO_MAX_TOTAL,
            },
        }
    if command == "smart_plants/wizard/preview":
        preview = await service.async_wizard_preview(
            msg["draft_id"],
            msg["draft_token"],
            expected_revision=msg["expected_revision"],
            provider=msg["provider"],
            provider_ref=msg["provider_ref"],
            locale=msg["locale"],
        )
        if not manager.available:
            raise SmartPlantsManagerUnavailableError
        return {**_preview_view(preview), "draft_id": msg["draft_id"], "revision": 0}
    fields = {
        key: msg[key]
        for key in ("name", "acquired_at", "tags", "category", "area_id")
        if key in msg
    }
    fields["species"] = _species_from_msg(msg.get("species"))
    fields["placement"] = _placement_from_msg(msg.get("placement"))
    plant = await service.async_wizard_create(
        msg["draft_id"],
        msg["draft_token"],
        expected_revision=msg["expected_revision"],
        confirmed=msg["confirmed"],
        moisture=msg["moisture"],
        accepted_preview=msg.get("accepted_preview"),
        roles=msg.get("roles"),
        **fields,
    )
    return {"plant": _plant_view(plant)}


def _error_origin(err: BaseException) -> str:
    """
    Name the innermost frame of this integration that the error passed.

    Returns ``file.py, function(), line N`` and nothing from the frame's
    values, so it can be logged without the request data. Frames outside
    the integration (Home Assistant, libraries) are skipped; their names
    say little without the message.
    """
    origin = "unknown location"
    # walk_tb, unlike extract_tb, reads no source lines, so nothing blocks
    # the event loop on file access.
    for frame, line in traceback.walk_tb(err.__traceback__):
        path = Path(frame.f_code.co_filename)
        if path.is_relative_to(_PACKAGE_DIR):
            origin = f"{path.name}, {frame.f_code.co_name}(), line {line}"
    return origin


def _panel_handler(command: str, fields: dict[vol.Marker | str, Any]) -> Any:
    @websocket_command({vol.Required("type"): command, **fields})
    @require_admin
    @async_response
    async def handler(
        hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
    ) -> None:
        try:
            result = await _execute_panel_command(hass, msg)
        except SmartPlantsManagerUnavailableError:
            _reply_not_loaded(connection, msg["id"])
        except SmartPlantsPlantNotFoundError:
            connection.send_error(msg["id"], ERR_NOT_FOUND, "plant not found")
        except SmartPlantsRevisionConflictError as err:
            connection.send_error(msg["id"], ERR_REVISION_CONFLICT, str(err))
        except ValueError as err:
            connection.send_error(msg["id"], ERR_INVALID_FORMAT, str(err))
        except ProviderError as err:
            if _current_manager(hass) is None:
                _reply_not_loaded(connection, msg["id"])
            else:
                _provider_error(connection, msg["id"], err)
        except Exception as err:  # noqa: BLE001
            mapped = _manager_error(err)
            if mapped is None:
                # Do not log request fields, capabilities, or provider
                # exception bodies: an exception message can quote user text.
                # The type and where it was raised point to the cause.
                _LOGGER.error(  # noqa: TRY400
                    "Unhandled error in %s: %s raised in %s",
                    command,
                    type(err).__name__,
                    _error_origin(err),
                )
                mapped = (ERR_UNKNOWN, _UNKNOWN_ERROR_MESSAGE)
            elif mapped[0] == ERR_STORAGE_FAILED:
                # Name only the error type, as above.
                _LOGGER.error(  # noqa: TRY400
                    "Could not save %s: %s", command, type(err).__name__
                )
            connection.send_error(msg["id"], *mapped)
        else:
            connection.send_result(msg["id"], result)

    return handler


_PANEL_HANDLERS = (
    _panel_handler("smart_plants/panel/info", {}),
    _panel_handler("smart_plants/wizard/start", {}),
    _panel_handler(
        "smart_plants/wizard/preview",
        {
            **_DRAFT_FIELDS,
            vol.Required("provider"): vol.All(str, vol.Length(min=1, max=60)),
            vol.Required("provider_ref"): vol.All(str, vol.Length(min=1, max=100)),
            vol.Required("locale"): vol.All(str, vol.Length(min=2, max=5)),
        },
    ),
    _panel_handler(
        "smart_plants/wizard/create",
        {
            **_CREATE_FIELDS,
            **_DRAFT_FIELDS,
            vol.Required("name"): vol.All(str, vol.Length(min=1, max=200)),
            vol.Required("confirmed"): bool,
            vol.Required("moisture"): _MOISTURE_CONFIG_SCHEMA,
            vol.Optional("accepted_preview"): _ACCEPTED_PREVIEW_SCHEMA,
            vol.Optional("roles"): _WIZARD_ROLES_SCHEMA,
        },
    ),
    _panel_handler(
        "smart_plants/moisture/configure",
        {
            vol.Required("plant_id"): _plant_id,
            vol.Required("expected_revision"): _positive_int,
            vol.Required("moisture"): _MOISTURE_CONFIG_SCHEMA,
        },
    ),
)


# --- Retired plants -------------------------------------------------------


def _archived_summary(record: ArchivedPlant) -> dict[str, Any]:
    """Serialize a retired plant for the archive list."""
    return {
        "id": record.id,
        "revision": record.revision,
        "name": record.name,
        "created_at": record.created_at,
        "acquired_at": record.acquired_at,
        "archived_at": record.archived_at,
        "species": record.species.as_storage() if record.species else None,
        "category": record.category,
        "image": record.image.as_storage() if record.image else None,
        "area_name": record.area_name,
        "event_count": len(record.care_events),
    }


def _archived_view(record: ArchivedPlant) -> dict[str, Any]:
    """Serialize a retired plant with its care log for its own page."""
    return {
        **_archived_summary(record),
        "placement": record.placement.as_storage() if record.placement else None,
        "tags": list(record.tags),
        "sources": {
            role: [source.entity_id for source in items]
            for role, items in record.sources.items()
        },
        "events": [event.as_storage() for event in ordered_events(record.care_events)],
        "summary": care_summary(record.care_events),
    }


@websocket_command(
    {
        vol.Required("type"): "smart_plants/plants/archive",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
    }
)
@require_admin
@async_response
async def _handle_archive(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        record = await manager.async_archive_plant(
            msg["plant_id"], expected_revision=msg["expected_revision"]
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"archived": _archived_summary(record)})


@websocket_command({vol.Required("type"): "smart_plants/archive/list"})
@require_admin
@async_response
async def _handle_archive_list(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    archived = manager.list_archived()
    connection.send_result(
        msg["id"],
        {
            "plants": [_archived_summary(item) for item in archived],
            "photo_meta": manager.photo_meta_for(
                item.image.id for item in archived if item.image is not None
            ),
        },
    )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/archive/get",
        vol.Required("plant_id"): _plant_id,
    }
)
@require_admin
@async_response
async def _handle_archive_get(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        record = manager.get_archived(msg["plant_id"])
    except SmartPlantsPlantNotFoundError:
        connection.send_error(msg["id"], ERR_NOT_FOUND, "plant not found")
        return
    connection.send_result(
        msg["id"],
        {
            "plant": _archived_view(record),
            "care_photos": manager.care_photos_for(record.care_events),
        },
    )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/archive/restore_check",
        vol.Required("plant_id"): _plant_id,
    }
)
@require_admin
@async_response
async def _handle_archive_restore_check(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        result = manager.restore_check(msg["plant_id"])
    except SmartPlantsPlantNotFoundError:
        connection.send_error(msg["id"], ERR_NOT_FOUND, "plant not found")
        return
    connection.send_result(msg["id"], result)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/archive/restore",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
        vol.Required("name"): str,
        vol.Optional("include_sources_in_use", default=False): bool,
        # What the restore check showed; a different answer now is refused.
        vol.Required("expected_name_taken"): bool,
        vol.Required("expected_sources_in_use"): vol.All(
            [vol.All(str, vol.Length(min=1, max=255))], vol.Length(max=100)
        ),
    }
)
@require_admin
@async_response
async def _handle_archive_restore(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        plant = await manager.async_restore_plant(
            msg["plant_id"],
            expected_revision=msg["expected_revision"],
            name=msg["name"],
            include_sources_in_use=msg["include_sources_in_use"],
            expected_name_taken=msg["expected_name_taken"],
            expected_sources_in_use=msg["expected_sources_in_use"],
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {"plant": _plant_view(plant)})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/archive/delete",
        vol.Required("plant_id"): _plant_id,
        vol.Required("expected_revision"): _positive_int,
    }
)
@require_admin
@async_response
async def _handle_archive_delete(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        await manager.async_delete_archived(
            msg["plant_id"], expected_revision=msg["expected_revision"]
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/archive/card_info",
        vol.Required("device_id"): vol.All(str, vol.Length(min=1, max=200)),
    }
)
@async_response
async def _handle_archive_card_info(
    hass: HomeAssistant,
    connection: ActiveConnection,
    msg: dict[str, Any],
) -> None:
    # Not admin-only: a dashboard card shows its plant to every signed-in
    # user, and this returns no more than the card showed before.
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    record = manager.archived_by_device(msg["device_id"])
    if record is None:
        connection.send_error(msg["id"], ERR_NOT_FOUND, "no retired plant")
        return
    connection.send_result(
        msg["id"],
        {
            "plant_id": record.id,
            "name": record.name,
            "image_id": record.image.id if record.image else None,
        },
    )


def _water_source_view(water: WaterTracker, source: WaterSource) -> dict[str, Any]:
    return {
        "id": source.id,
        "kind": source.kind,
        "name": source.name,
        "reading": source.reading,
        "entity_id": source.entity.entity_id,
        "plant_mode": source.plant_mode,
        "plant_ids": list(source.plant_ids),
        "has_data": water.has_data(source.id),
        "no_data_since": water.no_data_since(source.id),
        "missing": water.is_missing(source),
        "last_rain": last_rain(water.log.records) if source.kind == "rain" else None,
        "irrigation": (
            water.irrigation_view(source.id) if source.kind == "irrigation" else None
        ),
    }


@websocket_command({vol.Required("type"): "smart_plants/water/sources"})
@require_admin
@callback
def _handle_water_sources(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    water = manager.water
    connection.send_result(
        msg["id"],
        {"sources": [_water_source_view(water, source) for source in water.sources]},
    )


_RAIN_SENSOR_FIELDS: dict[vol.Marker | str, Any] = {
    vol.Required("entity_id"): cv.entity_id,
    vol.Optional("answer"): vol.In(RAIN_QUESTION),
}


@websocket_command(
    {
        vol.Required("type"): "smart_plants/water/check_rain_sensor",
        **_RAIN_SENSOR_FIELDS,
    }
)
@require_admin
@async_response
async def _handle_check_rain_sensor(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    result: dict[str, Any] = {
        "error": None,
        "reading": None,
        "question": None,
        "days": None,
    }
    try:
        check = await manager.water.async_check_rain_sensor(
            msg["entity_id"], msg.get("answer")
        )
    except UnsuitableSensorError as err:
        # An answer to the question that was asked, not a failed command.
        connection.send_result(msg["id"], {**result, "error": err.reason})
        return
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    result["reading"] = check.reading
    if check.reading is None:
        result["question"] = list(RAIN_QUESTION)
    if check.days is not None:
        result["days"] = [
            {
                "date": day.day.isoformat(),
                "amount_mm": day.amount_mm,
                "estimated": day.estimated,
            }
            for day in check.days
        ]
    connection.send_result(msg["id"], result)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/water/set_rain_sensor",
        **_RAIN_SENSOR_FIELDS,
        vol.Optional("source_id"): vol.All(str, vol.Length(min=1, max=64)),
        vol.Required("excluded_plant_ids"): [_plant_id],
    }
)
@require_admin
@async_response
async def _handle_set_rain_sensor(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        source = await manager.water.async_set_rain_source(
            msg["entity_id"],
            answer=msg.get("answer"),
            excluded_plant_ids=msg["excluded_plant_ids"],
            source_id=msg.get("source_id"),
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(
        msg["id"], {"source": _water_source_view(manager.water, source)}
    )


@websocket_command(
    {
        vol.Required("type"): "smart_plants/water/check_irrigation",
        vol.Required("entity_id"): cv.entity_id,
    }
)
@require_admin
@async_response
async def _handle_check_irrigation(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    result: dict[str, Any] = {
        "error": None,
        "on_since": None,
        "long_run": False,
        "runs": None,
        "last_run": None,
        "logged_plant_ids": [],
    }
    try:
        check = await manager.water.async_check_irrigation(msg["entity_id"])
    except UnsuitableSensorError as err:
        connection.send_result(msg["id"], {**result, "error": err.reason})
        return
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    if check.on_since is not None:
        result["on_since"] = utc_timestamp(check.on_since)
        result["long_run"] = check.long_run
    result["logged_plant_ids"] = check.logged_plant_ids
    if check.runs is not None:
        result["runs"] = len(check.runs)
        if check.runs:
            start, end = check.runs[-1]
            result["last_run"] = {
                "start": utc_timestamp(start),
                "minutes": max(1, round((end - start).total_seconds() / 60)),
            }
    connection.send_result(msg["id"], result)


@websocket_command(
    {
        vol.Required("type"): "smart_plants/water/set_irrigation",
        vol.Required("entity_id"): cv.entity_id,
        vol.Required("name"): vol.All(str, vol.Strip, vol.Length(min=1, max=60)),
        vol.Required("plant_ids"): [_plant_id],
        vol.Optional("source_id"): vol.All(str, vol.Length(min=1, max=64)),
    }
)
@require_admin
@async_response
async def _handle_set_irrigation(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        source = await manager.water.async_set_irrigation(
            msg["entity_id"],
            name=msg["name"],
            plant_ids=msg["plant_ids"],
            source_id=msg.get("source_id"),
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(
        msg["id"], {"source": _water_source_view(manager.water, source)}
    )


@websocket_command({vol.Required("type"): "smart_plants/water/unclear"})
@require_admin
@callback
def _handle_unclear_rises(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    connection.send_result(msg["id"], {"rises": manager.water.unclear_rises()})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/water/remove_source",
        vol.Required("source_id"): vol.All(str, vol.Length(min=1, max=64)),
    }
)
@require_admin
@async_response
async def _handle_remove_water_source(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        await manager.water.async_remove_source(msg["source_id"])
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/water/history",
        vol.Required("plant_id"): _plant_id,
    }
)
@require_admin
@callback
def _handle_water_history(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    connection.send_result(msg["id"], manager.water.history(msg["plant_id"]))


_RECORD_ID = vol.All(str, vol.Length(min=1, max=64))


@websocket_command(
    {
        vol.Required("type"): "smart_plants/water/answer",
        vol.Required("plant_id"): _plant_id,
        vol.Required("record_id"): _RECORD_ID,
        vol.Required("answer"): vol.Any(
            "watering", "rain", "irrigation", "other", None
        ),
    }
)
@require_admin
@async_response
async def _handle_water_answer(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        await manager.water.async_answer(
            msg["plant_id"], msg["record_id"], msg["answer"]
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {})


@websocket_command(
    {
        vol.Required("type"): "smart_plants/water/hide",
        vol.Required("plant_id"): _plant_id,
        vol.Required("record_ids"): vol.All([_RECORD_ID], vol.Length(min=1, max=200)),
        vol.Required("hidden"): bool,
    }
)
@require_admin
@callback
def _handle_water_hide(
    hass: HomeAssistant, connection: ActiveConnection, msg: dict[str, Any]
) -> None:
    manager = _current_manager(hass)
    if manager is None:
        _reply_not_loaded(connection, msg["id"])
        return
    try:
        manager.water.set_hidden(
            msg["plant_id"], msg["record_ids"], hidden=msg["hidden"]
        )
    except Exception as err:  # noqa: BLE001
        _send_manager_error(connection, msg, err)
        return
    connection.send_result(msg["id"], {})


def async_register(hass: HomeAssistant) -> None:  # noqa: PLR0915
    """
    Register every Smart Plants WebSocket command exactly once per process.

    Called from ``async_setup``. Safe to call again after an entry unload;
    the flag on ``hass.data`` keeps HA's registry idempotent.
    """
    if hass.data.get(_REGISTRATION_FLAG):
        return
    async_register_command(hass, _handle_list)
    async_register_command(hass, _handle_care_list)
    async_register_command(hass, _handle_care_timeline)
    async_register_command(hass, _handle_care_add_watering)
    async_register_command(hass, _handle_care_add)
    async_register_command(hass, _handle_care_edit)
    async_register_command(hass, _handle_care_delete)
    async_register_command(hass, _handle_care_task_create)
    async_register_command(hass, _handle_care_task_update)
    async_register_command(hass, _handle_care_task_delete)
    async_register_command(hass, _handle_care_task_complete)
    async_register_command(hass, _handle_care_task_skip)
    async_register_command(hass, _handle_care_task_undo_skip)
    async_register_command(hass, _handle_set_rest_period)
    async_register_command(hass, _handle_set_winter_thresholds)
    async_register_command(hass, _handle_snooze)
    async_register_command(hass, _handle_snooze_many)
    async_register_command(hass, _handle_restore_snoozes)
    async_register_command(hass, _handle_create)
    async_register_command(hass, _handle_update)
    async_register_command(hass, _handle_disable)
    async_register_command(hass, _handle_reenable)
    async_register_command(hass, _handle_set_area)
    async_register_command(hass, _handle_delete)
    async_register_command(hass, _handle_moisture_evaluation)
    async_register_command(hass, _handle_plant_health)
    async_register_command(hass, _handle_plants_overview)
    async_register_command(hass, _handle_roles_list)
    async_register_command(hass, _handle_role_set_sources)
    async_register_command(hass, _handle_role_set_primary)
    async_register_command(hass, _handle_role_set_aggregation)
    async_register_command(hass, _handle_role_set_stale_after)
    async_register_command(hass, _handle_role_set_threshold_overrides)
    async_register_command(hass, _handle_species_search)
    async_register_command(hass, _handle_species_preview)
    async_register_command(hass, _handle_species_refresh_preview)
    async_register_command(hass, _handle_species_apply)
    async_register_command(hass, _handle_archive)
    async_register_command(hass, _handle_archive_list)
    async_register_command(hass, _handle_archive_get)
    async_register_command(hass, _handle_archive_restore_check)
    async_register_command(hass, _handle_archive_restore)
    async_register_command(hass, _handle_archive_delete)
    async_register_command(hass, _handle_archive_card_info)
    async_register_command(hass, _handle_water_sources)
    async_register_command(hass, _handle_check_rain_sensor)
    async_register_command(hass, _handle_set_rain_sensor)
    async_register_command(hass, _handle_remove_water_source)
    async_register_command(hass, _handle_check_irrigation)
    async_register_command(hass, _handle_set_irrigation)
    async_register_command(hass, _handle_unclear_rises)
    async_register_command(hass, _handle_water_history)
    async_register_command(hass, _handle_water_answer)
    async_register_command(hass, _handle_water_hide)
    for handler in _PANEL_HANDLERS:
        async_register_command(hass, handler)
    hass.data[_REGISTRATION_FLAG] = True
