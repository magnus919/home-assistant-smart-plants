from __future__ import annotations

import asyncio
import contextlib
import contextvars
import errno
import hashlib
import inspect
import logging
import secrets
import time
from collections import Counter, OrderedDict, deque
from collections.abc import (
    Callable,
    Collection,
    Iterable,
    Iterator,
    Mapping,
    Sequence,
)
from dataclasses import replace
from datetime import UTC, date, datetime, timedelta
from functools import partial
from typing import TYPE_CHECKING, Any
from uuid import uuid4

from homeassistant.core import CALLBACK_TYPE, callback, valid_entity_id
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.event import (
    async_call_later,
    async_track_point_in_utc_time,
    async_track_time_change,
)
from homeassistant.util import dt as dt_util

from .care import (
    CARE_EVENT_KINDS,
    CARE_PROVENANCES,
    CARE_TASK_TYPES,
    CareEvent,
    clean_note,
    event_instant,
    kind_for_task_type,
    minimal_care_payload,
    newest_matching_occurred_at,
    ordered_events,
    parse_occurred_at,
    parse_utc_timestamp,
    rotate_for_append,
    task_matches_event,
    timeline_cursor,
    utc_timestamp,
)
from .const import (
    CARE_PHOTO_HARD_MIN_FREE_BYTES,
    CARE_PHOTO_MAX_PER_ENTRY,
    CARE_PHOTO_MAX_PER_PLANT,
    CARE_PHOTO_MAX_TOTAL,
    CARE_PHOTO_MIN_FREE_BYTES,
    CARE_PHOTO_SIZES,
    CARE_PHOTO_VARIANT_SIZES,
    DOMAIN,
    EVENT_ARCHIVE_UPDATED,
    IMAGE_ORPHAN_GRACE_SECONDS,
    IMAGE_VARIANT_SIZES,
)
from .events import (
    EventCallback,
    PlantAddedEvent,
    PlantDeletedEvent,
    PlantEvent,
    PlantLifecycleChangedEvent,
    PlantUpdatedEvent,
    Unsubscribe,
)
from .forecast_reader import REFRESH_INTERVAL
from .images import (
    ImageNotFoundError,
    ImageValidationError,
    care_plant_dirname,
    content_hash,
    delete_care_photo,
    delete_care_photos_of_plant,
    delete_image_and_variants,
    delete_variant_files,
    describe_care_photo,
    ensure_images_dir,
    free_disk_bytes,
    get_care_cache_dir,
    get_care_photos_dir,
    get_images_dir,
    get_variants_dir,
    list_variant_image_ids,
    make_variant,
    process_care_photo,
    read_care_photo,
    read_care_variant,
    read_image_file,
    read_variant_file,
    stored_image_thumbhash,
    sweep_care_photos,
    validate_and_reencode,
    write_care_photo,
    write_care_variant,
    write_image_file,
    write_variant_file,
)
from .models import (
    ARCHIVED_AREA_NAME_MAX_LEN,
    CARE_TASK_MAX_COUNT,
    COLLECTION_MAX_COUNT,
    ArchivedPlant,
    CareTask,
    IntervalSchedule,
    InventorySnapshot,
    MoistureConfig,
    PendingOperation,
    PlantImage,
    PlantOperationKind,
    PlantPlacement,
    PlantRecord,
    PlantSpecies,
    ReadingSchedule,
    RestPeriod,
    SensorSource,
    Tombstone,
    YearlySchedule,
    archived_image_ids,
    care_photo_ids,
    normalize_acquired_at,
    parse_care_schedule,
    parse_winter_thresholds,
    referenced_care_photo_ids,
    referenced_file_ids,
    referenced_image_ids,
    require_iso_date,
    validate_care_task_instructions,
    validate_care_task_name,
    validate_care_tasks,
)
from .photo_meta import CarePhotoMeta, PhotoMetaStore
from .reading_tracker import ReadingTracker
from .roles import (
    keep_species_thresholds,
    require_role,
    role_definitions,
    with_species_threshold_defaults,
)
from .storage import (
    SmartPlantsDiskFullError,
    SmartPlantsStorageError,
    SmartPlantsStore,
    _utcnow_iso,
)
from .water_effect import is_untouched_detection
from .water_history import WaterDay
from .water_tracker import WaterTracker
from .watering_detector import DETECTION_QUIET, watered_near
from .winter import (
    effective_thresholds,
    winter_config,
    winter_reason,
    winter_values_apply,
)

if TYPE_CHECKING:
    from homeassistant.core import HomeAssistant

    from .device import SmartPlantsDeviceReconciler
    from .roles import RoleDefinition


_LOGGER = logging.getLogger(__name__)


_UNSET: Any = object()


class _Subscription:
    """
    Token wrapping an event callback for identity-based unsubscribe.

    Two subscribers may share the same underlying callable — identity is
    tracked on the token so the unsubscribe returned by ``subscribe``
    removes exactly the subscription it minted.
    """

    __slots__ = ("callback",)

    def __init__(self, callback: EventCallback) -> None:
        self.callback = callback


class _EventDelivery:
    """
    One committed event on its way to the subscribers.

    ``done`` resolves once the event was delivered or skipped, so a caller can
    wait for it without owning the delivery.
    """

    __slots__ = ("done", "event", "nested", "started")

    def __init__(
        self, event: PlantEvent, done: asyncio.Future[None], *, nested: bool
    ) -> None:
        self.event = event
        self.done = done
        self.nested = nested
        self.started = False


# The delivery whose subscribers are running in this context. Tasks started by
# a subscriber copy it, so it is only trusted while that delivery is running.
_ACTIVE_DELIVERY: contextvars.ContextVar[_EventDelivery | None] = (
    contextvars.ContextVar("smart_plants_active_delivery", default=None)
)


_TAG_MAX_LEN = 60
_NAME_MAX_LEN = 200
_CATEGORY_MAX_LEN = 60
_AREA_ID_MAX_LEN = 200
# How far a care event may lie ahead of the server clock before it counts as
# "in the future"; covers browsers and phones whose clocks drift.
CARE_CLOCK_SKEW = timedelta(minutes=5)
# Longest alert snooze, counted from the moment it is set.
SNOOZE_MAX_AHEAD = timedelta(days=366)
_SNOOZE_TIMESTAMP_MAX_LEN = 64
# Saving the end of a snooze is retried after a storage failure, first after
# this delay and then after twice the previous delay, up to the maximum.
SNOOZE_END_RETRY_FIRST = timedelta(seconds=30)
SNOOZE_END_RETRY_MAX = timedelta(hours=1)
WIZARD_MAX_DRAFTS = 64
WIZARD_MAX_AGE = 600
WIZARD_ID_LENGTH = 36
WIZARD_TOKEN_LENGTH = 43


class SmartPlantsManagerUnavailableError(RuntimeError):
    """Raised when a mutation is attempted on an unloaded manager."""


class SmartPlantsValidationError(ValueError):
    """Raised when a caller-supplied field fails server validation."""


class SmartPlantsPlantLimitError(HomeAssistantError, SmartPlantsValidationError):
    """Raised when a new plant would exceed the number of plants storage holds."""

    def __init__(self) -> None:
        super().__init__(
            f"Smart Plants manages at most {COLLECTION_MAX_COUNT} plants",
            translation_domain=DOMAIN,
            translation_key="plant_limit",
            translation_placeholders={"max": str(COLLECTION_MAX_COUNT)},
        )


class SmartPlantsArchiveFullError(HomeAssistantError, SmartPlantsValidationError):
    """Raised when retiring a plant would exceed the retired plants storage holds."""

    def __init__(self) -> None:
        super().__init__(
            f"Smart Plants keeps at most {COLLECTION_MAX_COUNT} retired plants",
            translation_domain=DOMAIN,
            translation_key="archive_limit",
            translation_placeholders={"max": str(COLLECTION_MAX_COUNT)},
        )


class SmartPlantsArchiveBusyError(RuntimeError):
    """Raised while an unfinished change of the plant still has to complete."""

    def __init__(self, plant_id: str) -> None:
        super().__init__(f"plant {plant_id} has an unfinished change")
        self.plant_id = plant_id


class SmartPlantsRestoreConflictError(RuntimeError):
    """
    Raised when what a restore would do differs from the check the user saw.

    Another plant may have taken the name or a sensor since then. The caller
    checks again and asks the user once more.
    """

    def __init__(self, plant_id: str) -> None:
        super().__init__(f"restore of {plant_id} changed since it was checked")
        self.plant_id = plant_id


class SmartPlantsPlantNotFoundError(LookupError):
    """Raised when a targeted plant id is not present in the inventory."""


class SmartPlantsCareEventNotFoundError(LookupError):
    """Raised when a care entry is not part of the plant's history."""


class SmartPlantsCarePhotoNotFoundError(LookupError):
    """Raised when a photo id is not one of the care entry's photos."""


class SmartPlantsCarePhotoLimitError(SmartPlantsValidationError):
    """
    Raised when one more photo would exceed a care photo limit.

    Only the HTTP API raises it; it answers with the scope and the limit,
    and the panel shows its own text.
    """

    def __init__(self, scope: str, maximum: int) -> None:
        super().__init__(f"care photo limit reached ({scope}: at most {maximum})")
        self.scope = scope
        self.maximum = maximum


class SmartPlantsNoteNeedsTextError(SmartPlantsValidationError):
    """Raised when removing the last photo would leave a note without text."""

    def __init__(self) -> None:
        super().__init__("add a text or delete the note")


class SmartPlantsPhotoKeyConflictError(SmartPlantsValidationError):
    """Raised when a care photo key already names a photo somewhere else."""

    def __init__(self, photo_key: str) -> None:
        super().__init__("the photo key is already in use")
        self.photo_key = photo_key


class SmartPlantsUploadInProgressError(RuntimeError):
    """Raised when a photo key's upload is still running."""


class SmartPlantsCareTimeError(SmartPlantsValidationError):
    """Raised when a care entry's time is not a time or lies in the future."""


class SmartPlantsDiskLowError(RuntimeError):
    """
    Raised when the config disk has less free space than a photo upload needs.

    Home Assistant needs free space for backups and updates. Below the floor
    the client may upload anyway (``override_allowed``) by asking again with
    the override; below the hard minimum it may not.
    """

    def __init__(self, free_bytes: int, *, override_allowed: bool) -> None:
        super().__init__(f"only {free_bytes} bytes are free on the disk")
        self.free_bytes = free_bytes
        self.override_allowed = override_allowed


class SmartPlantsRevisionConflictError(RuntimeError):
    """
    Raised when a caller's ``expected_revision`` is stale.

    Callers should re-read the plant and retry with the new revision if the
    intended change is still meaningful.
    """

    def __init__(self, plant_id: str, expected: int, actual: int) -> None:
        super().__init__(
            f"revision conflict for {plant_id}: expected {expected}, actual {actual}"
        )
        self.plant_id = plant_id
        self.expected = expected
        self.actual = actual


class SmartPlantsManager:
    def __init__(
        self,
        hass: HomeAssistant,
        *,
        reconciler: SmartPlantsDeviceReconciler | None = None,
        forecast_refresh_interval: timedelta = REFRESH_INTERVAL,
    ) -> None:
        self._hass = hass
        self._forecast_refresh_interval = forecast_refresh_interval
        self._store = SmartPlantsStore(hass)
        self._mutation_lock = asyncio.Lock()
        self._snapshot = InventorySnapshot.empty()
        self._loaded = False
        self._closing = False
        self._unavailable = False
        # ``reconciler`` is optional so that pure-storage tests can construct
        # a manager without a running device registry. When set (from
        # async_setup_entry with the config entry id), every plant-level
        # mutation is followed by an idempotent device reconciliation
        # bracketed by a typed PendingOperation for crash recovery.
        self._reconciler = reconciler
        # Feeds reading care tasks from their sensors; created on load.
        self._reading_tracker: ReadingTracker | None = None
        # Reads the rain sensor and irrigation, if there are any; created on load.
        self._water: WaterTracker | None = None
        # ThumbHash placeholders of the stored photos, and the background
        # pass that fills in missing ones and drops unused ones after setup.
        self._photo_meta = PhotoMetaStore(hass)
        self._photo_task: asyncio.Task[None] | None = None
        # Uploading a photo, making a smaller copy and computing a missing
        # placeholder each decode up to 2048 x 2048 pixels. One decode at a
        # time keeps a small device responsive when a list asks for many
        # copies at once or two uploads arrive together; the per-photo lock
        # makes concurrent requests for the same photo share one copy.
        # Photo keys whose upload is running, with how many requests run it.
        self._photo_keys_in_flight: Counter[str] = Counter()
        self._decode_slot = asyncio.Semaphore(1)
        self._variant_locks: dict[str, tuple[asyncio.Lock, int]] = {}
        # Stored photos no smaller copy can be made of. They are served as
        # they are, without decoding them again on every request.
        self._uncopyable_photos: set[str] = set()
        # Ordered list of live event subscribers. A callback added later
        # is fired later, so a consumer can rely on prior subscribers
        # having observed the event before it runs. Unsubscribe uses the
        # object identity of the token returned to the subscriber so
        # duplicate callables can be tracked independently.
        self._subscribers: list[_Subscription] = []
        # Committed events wait here in commit order. One manager-owned task
        # delivers them, so a caller that is cancelled while it waits cannot
        # strand the events behind its own.
        self._event_queue: deque[_EventDelivery] = deque()
        self._event_worker: asyncio.Task[None] | None = None
        # Undelivered events by ``id(event)`` so a caller can wait for its own.
        self._event_deliveries: dict[int, _EventDelivery] = {}
        # Tasks delivering an event committed by a subscriber while its own
        # event was still being delivered; see ``_queue_event``.
        self._nested_tasks: set[asyncio.Task[None]] = set()
        # plant_id -> the record the plant's controllers were last synced to.
        # A nested event can be delivered before an older queued event of the
        # same plant; this keeps the older one from rolling controllers back.
        self._synced_plants: dict[str, PlantRecord] = {}
        # Platform → plant_id → role → entity. Populated by SmartPlantsEntity
        # on ``async_added_to_hass`` and cleared on removal so lookups
        # never return a detached HA entity handle.
        self._entity_index: dict[str, dict[str, dict[str, Any]]] = {}
        # entity_registry rename/remove tracking. Populated
        # in ``async_load`` from HA's bus listener. The unsubscribe callable
        # is called in ``async_unload`` so a config-entry reload never
        # leaks a stale listener into the next runtime.
        self._unsub_registry: Callable[[], None] | None = None
        self._registry_subscribers: list[Callable[[], None]] = []
        self._registry_tasks: set[asyncio.Task[Any]] = set()
        self._detected_watering_tasks: set[asyncio.Task[Any]] = set()
        # plant_id -> registered role -> controller. Role metadata owns
        # construction and configuration; adding a role never adds a manager map.
        self._controllers: dict[str, dict[str, Any]] = {}
        self._wizard_drafts: OrderedDict[str, float] = OrderedDict()
        # plant_id -> (snoozed_until, cancel) for the timer that ends each
        # alert snooze, kept in step with the snapshot by
        # ``_sync_snooze_timers``.
        self._snooze_timers: dict[str, tuple[str, CALLBACK_TYPE]] = {}
        self._snooze_tasks: set[asyncio.Task[None]] = set()
        # plant_id -> (snoozed_until, attempt, cancel) for a snooze that ended
        # but whose cleared record could not be saved yet.
        self._snooze_retries: dict[str, tuple[str, int, CALLBACK_TYPE]] = {}
        # plant_id -> role -> the config its controller was last given. With
        # winter values that differs from the stored config while winter
        # applies, so a new day can change it without a plant change.
        self._controller_configs: dict[str, dict[str, Any]] = {}
        # plant_id -> roles whose controller currently evaluates winter values.
        self._winter_roles: dict[str, set[str]] = {}
        # plant_id -> why winter values applied when its controllers were last
        # synced, so the nightly check notices a change even for a role whose
        # config stays the same.
        self._winter_reasons: dict[str, str | None] = {}
        self._unsub_winter_check: CALLBACK_TYPE | None = None

    def wizard_start(self) -> dict[str, Any]:
        """Reserve a bounded capability without writing inventory or registries."""
        self._raise_if_unavailable()
        draft_id, token = str(uuid4()), secrets.token_urlsafe(32)
        identity = self.wizard_identity(draft_id, token)
        self._expire_wizard_drafts()
        self._wizard_drafts[identity] = time.monotonic()
        while len(self._wizard_drafts) > WIZARD_MAX_DRAFTS:
            self._wizard_drafts.popitem(last=False)
        return {
            "draft_id": draft_id,
            "draft_token": token,
            "revision": 0,
            "expires_in": WIZARD_MAX_AGE,
        }

    @staticmethod
    def wizard_identity(draft_id: str, draft_token: str) -> str:
        """One-way durable identity; knowing a plant ID cannot forge its draft."""
        if (
            not isinstance(draft_id, str)
            or not isinstance(draft_token, str)
            or len(draft_id) != WIZARD_ID_LENGTH
            or len(draft_token) != WIZARD_TOKEN_LENGTH
        ):
            raise SmartPlantsValidationError("invalid draft credentials")
        return hashlib.sha256(
            f"smart_plants:wizard:v1:{draft_id}:{draft_token}".encode()
        ).hexdigest()

    def require_wizard_draft(self, draft_id: str, draft_token: str) -> str:
        self._raise_if_unavailable()
        identity = self.wizard_identity(draft_id, draft_token)
        self._expire_wizard_drafts()
        if identity not in self._wizard_drafts:
            raise SmartPlantsValidationError("draft is missing or expired")
        return identity

    def _expire_wizard_drafts(self) -> None:
        cutoff = time.monotonic() - WIZARD_MAX_AGE
        while self._wizard_drafts:
            identity, created = next(iter(self._wizard_drafts.items()))
            if created > cutoff:
                break
            self._wizard_drafts.pop(identity)

    @property
    def reconciler(self) -> SmartPlantsDeviceReconciler | None:
        return self._reconciler

    @property
    def mutation_lock(self) -> asyncio.Lock:
        return self._mutation_lock

    @property
    def snapshot(self) -> InventorySnapshot:
        return self._snapshot

    @property
    def available(self) -> bool:
        return self._loaded and not self._closing and not self._unavailable

    @property
    def reading_tracker(self) -> ReadingTracker | None:
        """Return the reading care task tracker while the manager is loaded."""
        return self._reading_tracker

    @property
    def water(self) -> WaterTracker:
        """Return the rain and irrigation of a loaded manager."""
        if self._water is None:
            raise SmartPlantsManagerUnavailableError("manager is not loaded")
        return self._water

    # --- Event subscription ----------------------------------------------

    def subscribe(self, callback: EventCallback) -> Unsubscribe:
        """
        Register ``callback`` for typed plant lifecycle events.

        Callbacks may be sync or async. The manager awaits async
        callbacks in subscription order and catches per-subscriber
        exceptions so one failing subscriber never blocks another
        from observing the same event.

        The returned callable removes exactly the subscription created
        by this call, even if the same callable is subscribed more than
        once — identity is tracked by the ``_Subscription`` token, not
        the underlying callback object.
        """
        subscription = _Subscription(callback)
        self._subscribers.append(subscription)

        def _unsubscribe() -> None:
            # Removing an already-removed subscription is a no-op so a
            # late unsubscribe call after ``async_unload`` cannot raise.
            with contextlib.suppress(ValueError):
                self._subscribers.remove(subscription)

        return _unsubscribe

    async def _dispatch_event(self, event: PlantEvent) -> None:
        """
        Wait until ``event``, committed by this caller, reached the subscribers.

        Delivery does not depend on this wait: cancelling the caller only
        stops the waiting, the event and every event committed after it are
        still delivered in order.
        """
        delivery = self._event_deliveries.get(id(event))
        if delivery is None or delivery.event is not event:
            # Already delivered, or skipped because the manager unloaded.
            return
        await asyncio.shield(delivery.done)

    def _queue_event(self, event: PlantEvent) -> None:
        """
        Hand a committed event to ordered delivery; call under the lock.

        A subscriber may write while its event is being delivered and wait for
        that write. Its event cannot wait in the queue behind the event the
        subscriber is handling, so it gets a delivery task of its own instead.
        A task that a subscriber merely started and that writes after that
        delivery finished uses the queue like any other caller.
        """
        active = _ACTIVE_DELIVERY.get()
        nested = (active is not None and not active.done.done()) or (
            self._event_worker is not None
            and asyncio.current_task() is self._event_worker
        )
        delivery = _EventDelivery(event, self._hass.loop.create_future(), nested=nested)
        self._event_deliveries[id(event)] = delivery
        if self._unavailable:
            self._finish_delivery(delivery)
        elif nested:
            task = self._hass.async_create_task(
                self._async_deliver(delivery),
                "smart_plants nested event delivery",
                eager_start=False,
            )
            self._nested_tasks.add(task)
            task.add_done_callback(self._nested_tasks.discard)
        else:
            self._event_queue.append(delivery)
            if self._event_worker is None:
                self._event_worker = self._hass.async_create_task(
                    self._async_run_event_queue(),
                    "smart_plants event delivery",
                    eager_start=False,
                )

    def _prepare_event(self, event: PlantEvent) -> None:
        self._queue_event(event)

    def _finish_delivery(self, delivery: _EventDelivery) -> None:
        delivery.started = True
        if self._event_deliveries.get(id(delivery.event)) is delivery:
            del self._event_deliveries[id(delivery.event)]
        if not delivery.done.done():
            delivery.done.set_result(None)

    async def _async_run_event_queue(self) -> None:
        """Deliver queued events one after another until the queue is empty."""
        try:
            while self._event_queue:
                await self._async_deliver(self._event_queue[0])
                self._event_queue.popleft()
        finally:
            self._event_worker = None
            # The loop ends early only when this task itself is cancelled,
            # which happens when Home Assistant stops. Release the waiters.
            while self._event_queue:
                self._finish_delivery(self._event_queue.popleft())

    async def _async_deliver(self, delivery: _EventDelivery) -> None:
        delivery.started = True
        try:
            await self._async_apply_event(delivery)
        finally:
            self._finish_delivery(delivery)

    async def _async_apply_event(self, delivery: _EventDelivery) -> None:
        if self._closing or self._unavailable:
            return
        event = delivery.event
        # The change is already durable; a failed controller or tracker update
        # is logged and the subscribers still get the event.
        try:
            self._sync_controllers_for(event)
        except Exception:
            _LOGGER.exception(
                "Smart Plants failed to update controllers for %s", event.kind
            )
        if self._reading_tracker is not None:
            try:
                self._reading_tracker.handle_event(event)
            except Exception:
                _LOGGER.exception(
                    "Smart Plants failed to update reading tasks for %s", event.kind
                )
        if self._water is not None:
            try:
                await self._water.async_handle_event(event)
            except Exception:
                _LOGGER.exception(
                    "Smart Plants failed to update rain and irrigation for %s",
                    event.kind,
                )
        token = _ACTIVE_DELIVERY.set(delivery)
        try:
            await self._async_notify_subscribers(event)
        finally:
            _ACTIVE_DELIVERY.reset(token)

    async def _async_notify_subscribers(self, event: PlantEvent) -> None:
        # Snapshot the subscriber list before iterating so an
        # unsubscribe from within a callback does not shift the loop.
        # A subscriber added during dispatch is intentionally NOT
        # notified for this event: it observed a lifecycle change it
        # was not yet listening for. This matches HA's own dispatcher
        # semantics.
        if not self._subscribers:
            return
        for subscription in list(self._subscribers):
            try:
                result = subscription.callback(event)
                if inspect.isawaitable(result):
                    await result
            except asyncio.CancelledError:
                task = asyncio.current_task()
                if task is not None and task.cancelling():
                    raise
                # Something the subscriber awaited was cancelled, not this
                # delivery; the remaining subscribers still get the event.
                _LOGGER.exception(
                    "Smart Plants event subscriber was cancelled for %s", event.kind
                )
            except Exception:
                _LOGGER.exception(
                    "Smart Plants event subscriber raised for %s", event.kind
                )

    # --- Entity index ----------------------------------------------------

    def register_entity(
        self, platform: str, plant_id: str, role: str, entity: Any
    ) -> None:
        """
        Record a live entity keyed by ``(platform, plant_id, role)``.

        Called from ``SmartPlantsEntity.async_added_to_hass``. Duplicate
        registration of the same triple is a programmer error and
        replaces the previous entry so a late race cannot pin a stale
        HA entity handle indefinitely.
        """
        by_plant = self._entity_index.setdefault(platform, {})
        by_role = by_plant.setdefault(plant_id, {})
        by_role[role] = entity

    def unregister_entity(
        self, platform: str, plant_id: str, role: str, entity: Any
    ) -> None:
        """Remove an index entry only when ``entity`` still owns that slot."""
        by_plant = self._entity_index.get(platform)
        if by_plant is None:
            return
        by_role = by_plant.get(plant_id)
        if by_role is None:
            return
        if by_role.get(role) is not entity:
            return
        by_role.pop(role)
        if not by_role:
            by_plant.pop(plant_id, None)
        if not by_plant:
            self._entity_index.pop(platform, None)

    def get_entity(self, platform: str, plant_id: str, role: str) -> Any | None:
        return self._entity_index.get(platform, {}).get(plant_id, {}).get(role)

    def entities_for_plant(self, plant_id: str) -> tuple[Any, ...]:
        collected: list[Any] = []
        for by_plant in self._entity_index.values():
            collected.extend(by_plant.get(plant_id, {}).values())
        return tuple(collected)

    def entities_for_plant_on_platform(
        self, platform: str, plant_id: str
    ) -> tuple[Any, ...]:
        return tuple(self._entity_index.get(platform, {}).get(plant_id, {}).values())

    async def async_load(self) -> None:
        """Load and start all manager resources as one transaction."""
        try:
            self._snapshot = await self._store.async_load()
            await self._photo_meta.async_load()
            await self._async_clear_ended_snoozes()
            await self._async_canonicalize_registered_sources()
            self._start_registry_tracking()
            for plant in self._snapshot.plants.values():
                self._create_controllers(plant, start=plant.lifecycle_state == "active")
            tracker = ReadingTracker(
                self._hass,
                self,
                forecast_refresh_interval=self._forecast_refresh_interval,
            )
            self._reading_tracker = tracker
            await tracker.async_load()
            tracker.start()
            self._water = WaterTracker(self._hass, self)
            await self._water.async_setup()
            self._sync_snooze_timers()
            self._sync_winter_check()
            self._loaded = True
        except BaseException:
            self._cancel_snooze_timers()
            self._stop_winter_check()
            if self._unsub_registry is not None:
                self._unsub_registry()
                self._unsub_registry = None
            await self._async_close_water()
            if self._reading_tracker is not None:
                await self._reading_tracker.async_close()
                self._reading_tracker = None
            self._close_all_controllers()
            self._loaded = False
            raise

    def get_role_controller(self, plant_id: str, role: str) -> Any | None:
        """Return a controller only for a registered role."""
        require_role(role)
        return self._controllers.get(plant_id, {}).get(role)

    def get_moisture_controller(self, plant_id: str) -> Any | None:
        """Return the moisture controller; kept for moisture-only callers."""
        return self.get_role_controller(plant_id, "moisture")

    def _create_controllers(self, plant: PlantRecord, *, start: bool) -> None:
        self._synced_plants[plant.id] = plant
        self._winter_reasons[plant.id] = _winter_state(plant, _local_date())
        by_role = self._controllers.setdefault(plant.id, {})
        for definition in role_definitions():
            self._create_controller(by_role, definition, plant, start=start)

    def _create_controller(
        self,
        by_role: dict[str, Any],
        definition: RoleDefinition,
        plant: PlantRecord,
        *,
        start: bool,
    ) -> None:
        """
        Create the role's controller once the plant has configured the role.

        An optional role that was never configured has no sensor and no
        entities, so it gets no controller (and no source subscriptions) until
        a configuration is saved; readers treat a missing controller as an
        unconfigured role. Moisture always has one.
        """
        if not definition.always_present and plant.role_config(definition.key) is None:
            return
        config = winter_config(definition, plant, _local_date())
        if config is None or not isinstance(config, definition.config_type):
            return
        self._controller_configs.setdefault(plant.id, {})[definition.key] = config
        winter_roles = self._winter_roles.setdefault(plant.id, set())
        if winter_values_apply(definition, plant, _local_date()):
            winter_roles.add(definition.key)
        else:
            winter_roles.discard(definition.key)
        controller = definition.controller_factory(
            self._hass,
            plant.id,
            config,
            definition.measurement_adapter,
        )
        if definition.key == "moisture":
            set_care_events = getattr(controller, "set_care_events", None)
            if callable(set_care_events):
                set_care_events(plant.care_events)
            set_detection = getattr(controller, "set_watering_detection", None)
            if plant.detects_waterings() and callable(set_detection):
                set_detection(self._handle_detected_watering)
        by_role[definition.key] = controller
        if start:
            controller.start()

    def _close_all_controllers(self) -> None:
        for by_role in self._controllers.values():
            for controller in by_role.values():
                controller.close()
        self._controllers.clear()
        self._controller_configs.clear()
        self._winter_roles.clear()
        self._winter_reasons.clear()

    def _sync_controllers_for(self, event: PlantEvent) -> None:
        """
        Update controllers to reflect ``event``.

        Runs on the event-dispatch path so entity listeners see a
        controller state that matches the plant record they will read
        immediately afterwards. Changes are taken against the record the
        controllers were last synced to, so an event delivered after a newer
        one of the same plant is skipped instead of rolling them back.
        """
        if isinstance(event, PlantAddedEvent):
            if event.plant.lifecycle_state != "active":
                return
            if event.plant.id in self._controllers:
                return
            self._create_controllers(event.plant, start=True)
        elif isinstance(event, PlantDeletedEvent):
            self._synced_plants.pop(event.plant_id, None)
            self._controller_configs.pop(event.plant_id, None)
            self._winter_roles.pop(event.plant_id, None)
            self._winter_reasons.pop(event.plant_id, None)
            deleted = self._controllers.pop(event.plant_id, {})
            for controller in deleted.values():
                controller.close()
        elif isinstance(event, (PlantLifecycleChangedEvent, PlantUpdatedEvent)):
            plant = event.plant
            synced = self._synced_plants.get(plant.id)
            if synced is not None and synced.revision > plant.revision:
                return
            if synced is not None:
                base = synced
            elif isinstance(event, PlantUpdatedEvent):
                base = event.previous
            else:
                base = plant
            self._synced_plants[plant.id] = plant
            if (
                isinstance(event, PlantLifecycleChangedEvent)
                or base.lifecycle_state != plant.lifecycle_state
            ) and self._sync_controller_lifecycle(plant):
                return
            self._sync_controller_configs(base, plant)

    def _sync_controller_lifecycle(self, plant: PlantRecord) -> bool:
        """Start or stop the plant's controllers; ``True`` if newly created."""
        existing = self._controllers.get(plant.id)
        if plant.lifecycle_state == "disabled":
            for controller in (existing or {}).values():
                controller.stop()
        elif plant.lifecycle_state == "active":
            if existing is None:
                self._create_controllers(plant, start=True)
                return True
            for controller in existing.values():
                controller.start()
        return False

    def _sync_controller_configs(self, base: PlantRecord, plant: PlantRecord) -> None:
        existing = self._controllers.get(plant.id)
        if existing is None:
            # Controllers are only missing for a plant that was never active.
            return
        today = _local_date()
        self._winter_reasons[plant.id] = _winter_state(plant, today)
        moisture_controller = existing.get("moisture")
        if moisture_controller is not None and base.care_events != plant.care_events:
            moisture_controller.set_care_events(plant.care_events)
        if (
            moisture_controller is not None
            and base.detects_waterings() != plant.detects_waterings()
        ):
            moisture_controller.set_watering_detection(
                self._handle_detected_watering if plant.detects_waterings() else None
            )
        for definition in role_definitions():
            controller = existing.get(definition.key)
            if controller is None:
                self._create_controller(
                    existing,
                    definition,
                    plant,
                    start=plant.lifecycle_state == "active",
                )
                continue
            self._reconfigure_controller(plant, definition, controller, today)

    def _reconfigure_controller(
        self,
        plant: PlantRecord,
        definition: RoleDefinition,
        controller: Any,
        today: date,
    ) -> bool:
        """
        Hand the role's config for ``today`` to its controller, if it changed.

        When winter values take over, end, or change while they apply, the
        thresholds the alert latched on no longer hold, so the controller
        evaluates once without the latch. A plant at 5 °C that was Too cold
        below 10 °C must not stay Too cold all winter because the winter
        clear value is never reached. Edits of the normal thresholds keep the
        latch, as before.
        """
        role = definition.key
        config = winter_config(definition, plant, today)
        configs = self._controller_configs.setdefault(plant.id, {})
        previous = configs.get(role)
        # Track the winter state even when the config stays the same, for
        # example when the normal values equal the winter values.
        winter_roles = self._winter_roles.setdefault(plant.id, set())
        was_winter = role in winter_roles
        is_winter = winter_values_apply(definition, plant, today)
        if is_winter:
            winter_roles.add(role)
        else:
            winter_roles.discard(role)
        if previous == config:
            return False
        clear_alert = (
            (was_winter or is_winter)
            and previous is not None
            and effective_thresholds(previous) != effective_thresholds(config)
        )
        configs[role] = config
        controller.reconfigure(config, clear_alert=clear_alert)
        return True

    def _sync_winter_check(self) -> None:
        """
        Re-check winter values each night, when a rest period may start or end.

        The check only runs while at least one plant has winter values.
        """
        if self._closing or not any(
            plant.winter_thresholds is not None
            for plant in self._snapshot.plants.values()
        ):
            self._stop_winter_check()
            return
        if self._unsub_winter_check is not None:
            return

        @callback
        def _check(_now: datetime) -> None:
            if not self._closing:
                self._sync_winter_configs()

        self._unsub_winter_check = async_track_time_change(
            self._hass, _check, hour=0, minute=0, second=5
        )

    def _stop_winter_check(self) -> None:
        if self._unsub_winter_check is not None:
            self._unsub_winter_check()
            self._unsub_winter_check = None

    def _sync_winter_configs(self) -> None:
        """
        Give controllers the thresholds that apply today.

        Only plants with winter values can change here. When one of their
        roles switches between winter and normal values, every role of the
        plant re-evaluates, so all its entities report the new winter state.
        """
        today = _local_date()
        for plant in self._snapshot.plants.values():
            if plant.winter_thresholds is None or plant.lifecycle_state != "active":
                continue
            by_role = self._controllers.get(plant.id)
            if not by_role:
                continue
            state = _winter_state(plant, today)
            reason_changed = self._winter_reasons.get(plant.id) != state
            self._winter_reasons[plant.id] = state
            changed: set[str] = set()
            for definition in role_definitions():
                controller = by_role.get(definition.key)
                if controller is not None and self._reconfigure_controller(
                    plant, definition, controller, today
                ):
                    changed.add(definition.key)
            if not changed and not reason_changed:
                continue
            # The other roles only need to report the new winter state; their
            # config is the same, so their state (such as the watering
            # detector) stays.
            for role, controller in by_role.items():
                if role not in changed:
                    controller.refresh()

    async def _async_close_water(self) -> None:
        if self._water is None:
            return
        try:
            await self._water.async_close()
        except Exception:
            _LOGGER.exception("Smart Plants could not save rain and irrigation")
        self._water = None

    async def async_unload(self) -> None:
        # Close admission before waiting so queued mutations cannot overtake
        # unload and write through a stale manager reference.
        self._closing = True
        self._wizard_drafts.clear()
        self._cancel_snooze_timers()
        await self._async_stop_photo_task()
        self._stop_winter_check()
        if self._unsub_registry is not None:
            try:
                self._unsub_registry()
            except Exception:
                _LOGGER.exception("Smart Plants registry unsubscribe failed")
            self._unsub_registry = None
        # Wait for the durable portion of every already-admitted mutation.
        # Such a mutation may create/restart a controller and reserve an event
        # before releasing this lock, so resource teardown must happen later.
        async with self._mutation_lock:
            self._unavailable = True
            self._loaded = False

        tasks = [
            *self._registry_tasks,
            *self._snooze_tasks,
            *self._detected_watering_tasks,
        ]
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)
        self._registry_tasks.clear()
        self._snooze_tasks.clear()
        self._detected_watering_tasks.clear()
        # Drain event delivery. Every committed event is owned by the queue
        # or by a nested delivery task, so this wait is finite: the events
        # that have not started yet are skipped now that the manager closes.
        current = asyncio.current_task()
        worker = self._event_worker
        if worker is not None and worker is not current:
            await asyncio.wait({worker})
        nested_tasks = [task for task in self._nested_tasks if task is not current]
        if nested_tasks:
            await asyncio.wait(nested_tasks)
        # Detach controllers so their source-state subscriptions do not
        # outlive the unload; entity teardown then runs against a manager
        # that is already quiescent.
        if self._reading_tracker is not None:
            try:
                await self._reading_tracker.async_close()
            except Exception:
                _LOGGER.exception("Smart Plants reading task tracker close failed")
            self._reading_tracker = None
        await self._async_close_water()
        try:
            self._close_all_controllers()
        except Exception:
            _LOGGER.exception("Smart Plants role controller close failed")
        try:
            await self._photo_meta.async_close()
        except Exception:
            _LOGGER.exception("Smart Plants could not save its photo placeholders")
        self._event_deliveries.clear()
        self._synced_plants.clear()
        self._subscribers.clear()
        self._registry_subscribers.clear()
        self._entity_index.clear()

    # --- entity_registry rename/remove tracking --------------------------

    def _start_registry_tracking(self) -> None:
        """
        Subscribe to HA's entity_registry updated event.

        The listener translates entity_id renames into moisture-source
        record updates so a stored ``(registry_id, entity_id)`` pair keeps
        the current entity_id after a native HA edit. Registry removals
        preserve the assignment as-is (``repairs.py`` raises a repair issue).
        """
        from homeassistant.helpers.entity_registry import (  # noqa: PLC0415
            EVENT_ENTITY_REGISTRY_UPDATED,
        )

        if self._unsub_registry is not None:
            return

        def _schedule(event: Any) -> None:
            self._hass.loop.call_soon_threadsafe(self._create_registry_task, event)

        self._unsub_registry = self._hass.bus.async_listen(
            EVENT_ENTITY_REGISTRY_UPDATED, _schedule
        )

    @callback
    def _handle_detected_watering(self, plant_id: str, when: datetime) -> bool:
        """Log a watering the soil moisture showed; return whether it will be."""
        if self._closing or self._unavailable:
            return False
        # Not eager: the controller is still evaluating the reading and starts
        # the watering's grace once this returns, so the save and its result
        # must come after that.
        task = self._hass.async_create_task(
            self._async_log_detected_watering(plant_id, when), eager_start=False
        )
        self._detected_watering_tasks.add(task)
        task.add_done_callback(self._detected_watering_tasks.discard)
        return True

    async def _async_log_detected_watering(self, plant_id: str, when: datetime) -> None:
        try:
            self._raise_if_unavailable()
            async with self._mutation_lock:
                self._raise_if_unavailable()
                current = self._require_plant(plant_id)
                # Someone may have logged the same watering by hand since the
                # reading arrived; that entry wins.
                logged = watered_near(current.care_events, when)
                if not logged:
                    updated, _event = _with_care_event(
                        current,
                        kind="watering",
                        # Local time in whole seconds, like every other entry,
                        # so the watering's local date is the day it happened.
                        occurred_at=dt_util.as_local(when)
                        .replace(microsecond=0)
                        .isoformat(),
                        payload={"note": None},
                        provenance="sensor",
                        task_id=None,
                    )
                    change = await self._async_publish_plant_change(current, updated)
            if logged:
                self._discard_detected_watering(plant_id)
                return
            await self._dispatch_event(change)
        except Exception as err:  # noqa: BLE001
            # A detected watering is a convenience; failing to save it, for
            # example while the storage is full, must not disturb the sensor.
            _LOGGER.warning(
                "Could not log the watering detected for plant %s: %s", plant_id, err
            )
            if self._closing:
                return
            # Without the logged watering there is no grace either.
            self._discard_detected_watering(plant_id)
        else:
            _LOGGER.debug("Logged a watering detected for plant %s", plant_id)

    @callback
    def take_back_detected_waterings(
        self, plant_id: str, event_ids: Collection[str]
    ) -> None:
        """Remove detected waterings that turned out to be rain or irrigation."""
        if self._closing or self._unavailable:
            return
        task = self._hass.async_create_task(
            self._async_take_back_detected_waterings(plant_id, frozenset(event_ids)),
            eager_start=False,
        )
        self._detected_watering_tasks.add(task)
        task.add_done_callback(self._detected_watering_tasks.discard)

    async def _async_take_back_detected_waterings(
        self, plant_id: str, event_ids: frozenset[str]
    ) -> None:
        try:
            self._raise_if_unavailable()
            async with self._mutation_lock:
                self._raise_if_unavailable()
                current = self._require_plant(plant_id)
                # An entry that got a note or a photo meanwhile stays.
                removed = tuple(
                    event
                    for event in current.care_events
                    if event.id in event_ids and is_untouched_detection(event)
                )
                if not removed:
                    return
                events = tuple(
                    event for event in current.care_events if event not in removed
                )
                updated = current.with_next_revision(
                    care_events=events,
                    care_tasks=_recompute_last_done(
                        current.care_tasks, events, removed
                    ),
                )
                change = await self._async_publish_plant_change(current, updated)
            await self._dispatch_event(change)
        except Exception as err:  # noqa: BLE001
            _LOGGER.warning(
                "Could not take back a watering of plant %s that was rain or "
                "irrigation: %s",
                plant_id,
                err,
            )

    @callback
    def _discard_detected_watering(self, plant_id: str) -> None:
        """End the grace of a detected watering that isn't logged."""
        controller = self.get_moisture_controller(plant_id)
        discard = getattr(controller, "discard_detected_watering", None)
        if callable(discard):
            discard()

    @callback
    def _create_registry_task(self, event: Any) -> None:
        if self._closing or self._unavailable:
            return
        task = self._hass.async_create_task(self._async_handle_registry_event(event))
        self._registry_tasks.add(task)
        task.add_done_callback(self._registry_tasks.discard)

    async def _async_handle_registry_event(self, event: Any) -> None:
        data = getattr(event, "data", None) or {}
        events: tuple[PlantUpdatedEvent, ...] = ()
        try:
            async with self._mutation_lock:
                if self._closing or self._unavailable or not self._loaded:
                    return
                if data.get("action") == "update":
                    changes = data.get("changes") or {}
                    old_entity_id = changes.get("entity_id")
                    new_entity_id = data.get("entity_id")
                    registry_id = data.get("registry_entry_id")
                    if isinstance(new_entity_id, str) and not isinstance(
                        registry_id, str
                    ):
                        from homeassistant.helpers import (  # noqa: PLC0415
                            entity_registry as er,
                        )

                        entry = er.async_get(self._hass).async_get(new_entity_id)
                        registry_id = entry.id if entry is not None else None
                    if (
                        isinstance(old_entity_id, str)
                        and isinstance(new_entity_id, str)
                        and (isinstance(registry_id, str) or registry_id is None)
                    ):
                        events = await self._async_apply_registry_rename_locked(
                            registry_id=registry_id,
                            old_entity_id=old_entity_id,
                            new_entity_id=new_entity_id,
                        )
            for plant_event in events:
                await self._dispatch_event(plant_event)
        except Exception:
            _LOGGER.exception("Smart Plants failed to process entity registry event")
        if self._water is not None:
            try:
                await self._water.async_handle_registry_change()
            except Exception:
                _LOGGER.exception(
                    "Smart Plants failed to follow its rain sensor and irrigation"
                )
        for subscriber in list(self._registry_subscribers):
            try:
                subscriber()
            except Exception:
                _LOGGER.exception("Smart Plants registry subscriber raised")

    def subscribe_registry(self, callback_fn: Callable[[], None]) -> Unsubscribe:
        """Notify a loop-local consumer after any registry mutation settles."""
        self._registry_subscribers.append(callback_fn)

        def _unsubscribe() -> None:
            with contextlib.suppress(ValueError):
                self._registry_subscribers.remove(callback_fn)

        return _unsubscribe

    def subscribe_required(self, callback: EventCallback) -> Unsubscribe:
        """
        Register lifecycle work before ordinary observers.

        Callback failures are isolated because the mutation is already durable.
        Platform consumers must make their event handling idempotent and resync
        from a later event instead of reporting a false mutation failure.
        """
        subscription = _Subscription(callback)
        self._subscribers.insert(0, subscription)

        def _unsubscribe() -> None:
            with contextlib.suppress(ValueError):
                self._subscribers.remove(subscription)

        return _unsubscribe

    async def _async_apply_registry_rename(
        self,
        *,
        registry_id: str | None,
        old_entity_id: str,
        new_entity_id: str,
    ) -> None:
        """
        Update every stored moisture source whose id matches the rename.

        Matches by ``registry_id`` first (strongest guarantee), falling
        back to the previous ``entity_id`` for unregistered assignments.
        Preserves ``primary_entity_id`` when it pointed at the renamed
        source. Runs under the mutation lock so a concurrent user write
        cannot observe a partially-renamed record.
        """
        try:
            events: tuple[PlantUpdatedEvent, ...]
            async with self._mutation_lock:
                if self._closing or self._unavailable or not self._loaded:
                    return
                events = await self._async_apply_registry_rename_locked(
                    registry_id=registry_id,
                    old_entity_id=old_entity_id,
                    new_entity_id=new_entity_id,
                )
            for event in events:
                await self._dispatch_event(event)
        except SmartPlantsStorageError:
            _LOGGER.exception("Smart Plants failed to persist entity rename update")
        except Exception:
            _LOGGER.exception("Smart Plants failed to apply entity_registry rename")

    async def _async_apply_registry_rename_locked(
        self,
        *,
        registry_id: str | None,
        old_entity_id: str,
        new_entity_id: str,
    ) -> tuple[PlantUpdatedEvent, ...]:
        touched: dict[str, tuple[PlantRecord, PlantRecord]] = {}
        for plant in self._snapshot.plants.values():
            updated = _apply_rename_to_plant(
                plant,
                registry_id=registry_id,
                old_entity_id=old_entity_id,
                new_entity_id=new_entity_id,
            )
            if updated is not None:
                touched[plant.id] = (plant, updated)
        if not touched:
            return ()
        snapshot = self._snapshot
        for _previous, plant in touched.values():
            snapshot = snapshot.with_plant(plant)
        await self._async_publish(snapshot, reserve=True)
        events = tuple(
            PlantUpdatedEvent(kind="plant_updated", plant=updated, previous=previous)
            for previous, updated in touched.values()
        )
        for event in events:
            self._prepare_event(event)
        return events

    async def _async_canonicalize_registered_sources(self) -> None:
        from homeassistant.helpers import entity_registry as er  # noqa: PLC0415

        registry = er.async_get(self._hass)
        snapshot = self._snapshot
        changed = False
        for plant in self._snapshot.plants.values():
            updated = _canonicalize_plant_sources(plant, registry)
            if updated is not None:
                snapshot = snapshot.with_plant(updated)
                changed = True
        if changed:
            await self._async_publish(snapshot, reserve=True)

    def list_plants(self) -> tuple[PlantRecord, ...]:
        return tuple(self._snapshot.plants.values())

    def get_plant(self, plant_id: str) -> PlantRecord:
        plant_id = _validate_plant_id(plant_id)
        try:
            return self._snapshot.plants[plant_id]
        except KeyError as err:
            raise SmartPlantsPlantNotFoundError(plant_id) from err

    def care_history(self, plant_id: str) -> dict[str, Any]:
        self._raise_if_unavailable()
        plant = self.get_plant(plant_id)
        return {
            "revision": plant.revision,
            "events": [
                event.as_storage() for event in ordered_events(plant.care_events)
            ],
            "summary": plant.care_summary(),
            "care_photos": self.care_photos_for(plant.care_events),
        }

    def care_timeline(  # noqa: PLR0913
        self,
        *,
        plant_id: str | None = None,
        kinds: Collection[str] | None = None,
        with_photos: bool = False,
        photo_kinds: Collection[str] = (),
        water: Collection[str] = (),
        limit: int = 50,
        after: tuple[datetime, str] | None = None,
    ) -> dict[str, Any]:
        """
        Return one page of the care entries of live and retired plants.

        Entries come in ``ordered_events`` order across all plants: newest
        first by instant, entries at the same instant by ``id``. ``after`` is
        a parsed ``timeline_cursor``: the page starts right after that
        position, so entries added since the previous page do not shift it.
        Of the kinds in ``photo_kinds`` only entries with a photo are listed.
        ``water`` adds days of rain or irrigation, one entry for all plants
        together, in the same order and counted by the same limit.
        ``facets`` (the kinds present, those of water too, and whether any
        entry has photos, in the plant scope, regardless of the filters) comes
        with the first page only.
        """
        self._raise_if_unavailable()
        records: list[tuple[PlantRecord | ArchivedPlant, bool]]
        if plant_id is None:
            records = [
                *((plant, False) for plant in self._snapshot.plants.values()),
                *((record, True) for record in self._snapshot.archived_plants.values()),
            ]
        else:
            record = self._care_photo_record(plant_id)
            records = [(record, isinstance(record, ArchivedPlant))]
        present: set[str] = set()
        any_photos = False
        matches: list[tuple[datetime, str, CareEvent | WaterDay, str, bool]] = []
        for record, retired in records:
            for event in record.care_events:
                present.add(event.kind)
                any_photos = any_photos or bool(event.photos)
                if kinds is not None and event.kind not in kinds:
                    continue
                if not event.photos and (with_photos or event.kind in photo_kinds):
                    continue
                instant = event_instant(event)
                if after is not None and (
                    instant > after[0] or (instant == after[0] and event.id <= after[1])
                ):
                    continue
                matches.append((instant, event.id, event, record.id, retired))
        # One more shows that there is another page.
        days = self.water.days(plant_id, water, after=after, limit=limit + 1)
        matches.extend((day.at, day.id, day, "", False) for day in days)
        matches.sort(key=lambda match: match[1])
        matches.sort(key=lambda match: match[0], reverse=True)
        page = matches[:limit]
        events = [match[2] for match in page if isinstance(match[2], CareEvent)]
        result: dict[str, Any] = {
            "events": [
                {**event.as_storage(), "plant_id": owner, "retired": retired}
                for _instant, _id, event, owner, retired in page
                if isinstance(event, CareEvent)
            ],
            "water": [
                match[2].as_view() for match in page if isinstance(match[2], WaterDay)
            ],
            "care_photos": self.care_photos_for(events),
            "next_cursor": (
                timeline_cursor(page[-1][0], page[-1][1])
                if len(matches) > limit
                else None
            ),
            "facets": None,
        }
        if after is None:
            result["facets"] = {
                "kinds": [kind for kind in CARE_EVENT_KINDS if kind in present],
                "has_photos": any_photos,
                "water": self.water.kinds_seen(plant_id),
            }
        return result

    @property
    def has_care_photos(self) -> bool:
        """Whether a care entry of a live or retired plant has a photo."""
        return bool(referenced_care_photo_ids(self._snapshot))

    async def async_add_watering(  # noqa: PLR0913
        self,
        plant_id: str,
        *,
        expected_revision: int | None,
        occurred_at: str,
        note: str | None,
        provenance: str = "manual",
        task_id: str | None = None,
    ) -> tuple[PlantRecord, CareEvent]:
        try:
            cleaned_note = clean_note(note)
        except ValueError as err:
            raise SmartPlantsValidationError(str(err)) from err
        return await self._async_append_care_event(
            plant_id,
            expected_revision=expected_revision,
            kind="watering",
            occurred_at=occurred_at,
            payload={"note": cleaned_note},
            provenance=provenance,
            task_id=task_id,
        )

    async def async_add_care_event(  # noqa: PLR0913
        self,
        plant_id: str,
        *,
        expected_revision: int | None,
        kind: str,
        occurred_at: str,
        payload: Mapping[str, Any],
        provenance: str = "manual",
        task_id: str | None = None,
        replace_detected: bool = True,
    ) -> tuple[PlantRecord, CareEvent]:
        """
        Validate and durably append any supported care event.

        ``replace_detected``: a watering takes the place of a detected one within
        a few hours. Not for one that is known to be another watering.
        """
        return await self._async_append_care_event(
            plant_id,
            expected_revision=expected_revision,
            kind=kind,
            occurred_at=occurred_at,
            payload=payload,
            provenance=provenance,
            task_id=task_id,
            replace_detected=replace_detected,
        )

    async def _async_append_care_event(  # noqa: PLR0913
        self,
        plant_id: str,
        *,
        expected_revision: int | None,
        kind: str,
        occurred_at: str,
        payload: Mapping[str, Any],
        provenance: str,
        task_id: str | None,
        replace_detected: bool = True,
    ) -> tuple[PlantRecord, CareEvent]:
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_optional_expected_revision(current, expected_revision)
            updated, event = _with_care_event(
                current,
                kind=kind,
                occurred_at=occurred_at,
                payload=payload,
                provenance=provenance,
                task_id=task_id,
                replace_detected=replace_detected,
            )
            change = await self._async_publish_plant_change(current, updated)
        await self._dispatch_event(change)
        return updated, event

    async def async_edit_care_event(  # noqa: PLR0913
        self,
        plant_id: str,
        *,
        expected_revision: int,
        event_id: str,
        kind: str,
        occurred_at: str,
        payload: Mapping[str, Any],
    ) -> tuple[PlantRecord, CareEvent]:
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            existing = next(
                (event for event in current.care_events if event.id == event_id), None
            )
            if existing is None:
                raise SmartPlantsValidationError("care event not found")
            # An event that completes a task, or a generic task event, keeps
            # its kind: changing it would detach the event from the task it
            # records or produce a task event without a matching task.
            if kind != existing.kind and (
                existing.task_id is not None or "task" in (kind, existing.kind)
            ):
                raise SmartPlantsValidationError("care event kind cannot change")
            edited = _build_care_event(
                kind=kind,
                occurred_at=occurred_at,
                payload=payload,
                provenance=existing.provenance,
                task_id=existing.task_id,
                existing=existing,
            )
            events = tuple(
                edited if event.id == event_id else event
                for event in current.care_events
            )
            updated = current.with_next_revision(
                care_events=events,
                care_tasks=_recompute_last_done(
                    current.care_tasks, events, (existing, edited)
                ),
            )
            change = await self._async_publish_plant_change(current, updated)
        await self._dispatch_event(change)
        return updated, edited

    async def async_delete_care_event(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        event_id: str,
    ) -> PlantRecord:
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            existing = next(
                (event for event in current.care_events if event.id == event_id), None
            )
            if existing is None:
                raise SmartPlantsValidationError("care event not found")
            events = tuple(
                event for event in current.care_events if event.id != event_id
            )
            updated = current.with_next_revision(
                care_events=events,
                care_tasks=_recompute_last_done(
                    current.care_tasks, events, (existing,)
                ),
            )
            change = await self._async_publish_plant_change(current, updated)
            # The entry's photos go with it, once no saved entry names them;
            # under the lock, so a re-upload with the same key can't come in
            # between and lose its file.
            await self._async_remove_care_photo_files(current.id, existing.photos)
        await self._dispatch_event(change)
        return updated

    async def async_create_care_task(  # noqa: PLR0913
        self,
        plant_id: str,
        *,
        expected_revision: int,
        task_type: str,
        name: str | None,
        schedule: Mapping[str, Any],
        instructions: str | None,
        baseline_done_on: str | None,
    ) -> tuple[PlantRecord, CareTask]:
        if task_type not in CARE_TASK_TYPES:
            raise SmartPlantsValidationError("care task type is not supported")
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            if len(current.care_tasks) >= CARE_TASK_MAX_COUNT:
                raise SmartPlantsValidationError(
                    f"a plant can have at most {CARE_TASK_MAX_COUNT} care tasks"
                )
            task = CareTask(
                id=uuid4().hex,
                type=task_type,
                name=_validate_task_name(task_type, name),
                schedule=_validate_task_schedule(schedule),
                instructions=_validate_task_instructions(instructions),
                baseline_done_on=_validate_past_date(
                    baseline_done_on, "baseline_done_on"
                ),
                last_done_at=None,
                last_skipped_on=None,
                created_on=_local_today(),
            )
            task = replace(
                task,
                last_done_at=newest_matching_occurred_at(task, current.care_events),
            )
            updated = current.with_next_revision(
                care_tasks=_checked_tasks((*current.care_tasks, task))
            )
            change = await self._async_publish_plant_change(current, updated)
        await self._dispatch_event(change)
        return updated, task

    async def async_update_care_task(  # noqa: PLR0913
        self,
        plant_id: str,
        task_id: str,
        *,
        expected_revision: int,
        name: str | None = _UNSET,
        schedule: Mapping[str, Any] = _UNSET,
        instructions: str | None = _UNSET,
        baseline_done_on: str | None = _UNSET,
    ) -> PlantRecord:
        def change(task: CareTask) -> CareTask:
            changes: dict[str, Any] = {}
            if name is not _UNSET:
                changes["name"] = _validate_task_name(task.type, name)
            if schedule is not _UNSET:
                changes["schedule"] = _validate_task_schedule(schedule)
            if instructions is not _UNSET:
                changes["instructions"] = _validate_task_instructions(instructions)
            if baseline_done_on is not _UNSET:
                changes["baseline_done_on"] = _validate_past_date(
                    baseline_done_on, "baseline_done_on"
                )
            return replace(task, **changes)

        updated, _previous = await self._async_change_care_task(
            plant_id, task_id, expected_revision=expected_revision, change=change
        )
        return updated

    async def async_delete_care_task(
        self, plant_id: str, task_id: str, *, expected_revision: int
    ) -> PlantRecord:
        # Care events keep their task link so the history stays intact; a link
        # to a deleted task simply matches no task any more.
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            _require_care_task(current, task_id)
            updated = current.with_next_revision(
                care_tasks=tuple(
                    task for task in current.care_tasks if task.id != task_id
                )
            )
            change = await self._async_publish_plant_change(current, updated)
        await self._dispatch_event(change)
        return updated

    async def async_complete_care_task(  # noqa: PLR0913
        self,
        plant_id: str,
        task_id: str,
        *,
        expected_revision: int | None,
        occurred_at: str | None = None,
        note: str | None = None,
        provenance: str = "manual",
    ) -> tuple[PlantRecord, CareEvent]:
        """Log a care event that marks ``task_id`` as done."""
        try:
            cleaned_note = clean_note(note)
        except ValueError as err:
            raise SmartPlantsValidationError(str(err)) from err
        task = _require_care_task(self._require_plant(plant_id), task_id)
        kind = kind_for_task_type(task.type)
        return await self._async_append_care_event(
            plant_id,
            expected_revision=expected_revision,
            kind=kind,
            occurred_at=occurred_at
            if occurred_at is not None
            else dt_util.now().replace(microsecond=0).isoformat(),
            payload=minimal_care_payload(kind, cleaned_note),
            provenance=provenance,
            task_id=task_id,
        )

    async def async_skip_care_task(
        self, plant_id: str, task_id: str, *, expected_revision: int | None
    ) -> tuple[PlantRecord, str | None]:
        """Skip the current occurrence; return the previous skip date for undo."""
        today = _local_today()
        return await self._async_change_care_task(
            plant_id,
            task_id,
            expected_revision=expected_revision,
            change=lambda task: _skipped_task(task, today),
        )

    async def async_undo_skip_care_task(
        self,
        plant_id: str,
        task_id: str,
        *,
        expected_revision: int,
        previous_skipped_on: str | None,
    ) -> PlantRecord:
        try:
            previous = (
                None
                if previous_skipped_on is None
                else require_iso_date(previous_skipped_on, "previous_skipped_on")
            )
        except ValueError as err:
            raise SmartPlantsValidationError(str(err)) from err
        updated, _previous = await self._async_change_care_task(
            plant_id,
            task_id,
            expected_revision=expected_revision,
            change=lambda task: replace(task, last_skipped_on=previous),
        )
        return updated

    async def async_set_rest_period(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        rest_period: Mapping[str, int] | None,
    ) -> PlantRecord:
        try:
            parsed = (
                None
                if rest_period is None
                else RestPeriod.from_storage(dict(rest_period))
            )
        except (TypeError, ValueError) as err:
            raise SmartPlantsValidationError(str(err)) from err
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            updated = current.with_next_revision(rest_period=parsed)
            change = await self._async_publish_plant_change(current, updated)
        await self._dispatch_event(change)
        return updated

    async def async_set_winter_thresholds(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        winter_thresholds: Mapping[str, Mapping[str, object]] | None,
    ) -> PlantRecord:
        """Replace the plant's winter values; ``None`` removes them."""
        try:
            parsed = parse_winter_thresholds(
                None
                if winter_thresholds is None
                else {role: dict(values) for role, values in winter_thresholds.items()}
            )
        except (TypeError, ValueError) as err:
            raise SmartPlantsValidationError(str(err)) from err
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            updated = current.with_next_revision(winter_thresholds=parsed)
            change = await self._async_publish_plant_change(current, updated)
        await self._dispatch_event(change)
        return updated

    async def async_snooze_plant(
        self,
        plant_id: str,
        *,
        expected_revision: int | None,
        until: datetime | str | None,
    ) -> PlantRecord:
        """
        Mute a plant's alerts until ``until``, or end the snooze with ``None``.

        Entities keep their real states while a plant is snoozed; their
        ``snoozed`` attribute lets automations stay quiet. Snoozing again
        replaces the end. Actions pass ``expected_revision=None``.
        """
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_optional_expected_revision(current, expected_revision)
            updated = _with_snooze(current, until)
            if updated is current:
                return current
            change = await self._async_publish_plant_change(current, updated)
        await self._dispatch_event(change)
        return updated

    async def async_unsnooze_plant(
        self, plant_id: str, *, expected_revision: int | None
    ) -> PlantRecord:
        return await self.async_snooze_plant(
            plant_id, expected_revision=expected_revision, until=None
        )

    async def _async_clear_ended_snoozes(self) -> None:
        """Clear snoozes that ended while Home Assistant was not running."""
        now = dt_util.utcnow()
        snapshot = self._snapshot
        for plant in self._snapshot.plants.values():
            if _snooze_ended(plant, now):
                snapshot = snapshot.with_plant(
                    plant.with_next_revision(snoozed_until=None)
                )
        if snapshot is not self._snapshot:
            await self._async_publish(snapshot, reserve=True)

    def _sync_snooze_timers(self) -> None:
        """Arm one end timer per snoozed plant and cancel stale ones."""
        if self._closing:
            return
        plants = self._snapshot.plants
        for plant_id, (until, cancel) in tuple(self._snooze_timers.items()):
            plant = plants.get(plant_id)
            if plant is None or plant.snoozed_until != until:
                cancel()
                del self._snooze_timers[plant_id]
        # A retry only saves the exact end it was armed for; a newer snooze,
        # or a save that already cleared it, makes it obsolete.
        for plant_id, (until, _attempt, cancel) in tuple(self._snooze_retries.items()):
            plant = plants.get(plant_id)
            if plant is None or plant.snoozed_until != until:
                cancel()
                del self._snooze_retries[plant_id]
        for plant in plants.values():
            snoozed_until = plant.snoozed_until
            if snoozed_until is None or plant.id in self._snooze_timers:
                continue
            cancel = async_track_point_in_utc_time(
                self._hass,
                self._make_snooze_end_callback(plant.id, snoozed_until),
                parse_utc_timestamp(snoozed_until, "plant snoozed_until"),
            )
            self._snooze_timers[plant.id] = (snoozed_until, cancel)

    def _cancel_snooze_timers(self) -> None:
        for _until, cancel in self._snooze_timers.values():
            cancel()
        self._snooze_timers.clear()
        for _until, _attempt, cancel in self._snooze_retries.values():
            cancel()
        self._snooze_retries.clear()

    def _make_snooze_end_callback(
        self, plant_id: str, until: str
    ) -> Callable[[datetime], None]:
        @callback
        def _ended(_now: datetime) -> None:
            timer = self._snooze_timers.get(plant_id)
            if timer is not None and timer[0] == until:
                del self._snooze_timers[plant_id]
            if self._closing:
                return
            task = self._hass.async_create_task(
                self._async_end_snooze(plant_id, until),
                f"smart_plants snooze end {plant_id}",
            )
            self._snooze_tasks.add(task)
            task.add_done_callback(self._snooze_tasks.discard)

        return _ended

    async def _async_end_snooze(self, plant_id: str, until: str) -> None:
        try:
            self._raise_if_unavailable()
            async with self._mutation_lock:
                self._raise_if_unavailable()
                current = self._snapshot.plants.get(plant_id)
                if current is None or current.snoozed_until != until:
                    return
                if not _snooze_ended(current, dt_util.utcnow()):
                    # The timer fired early; arm it again.
                    self._sync_snooze_timers()
                    return
                updated = current.with_next_revision(snoozed_until=None)
                change = await self._async_publish_plant_change(
                    current, updated, reserve=True
                )
        except SmartPlantsManagerUnavailableError:
            return
        except SmartPlantsStorageError as err:
            self._snooze_end_not_saved(plant_id, until, err)
            return
        await self._dispatch_event(change)

    def _snooze_end_not_saved(
        self, plant_id: str, until: str, err: SmartPlantsStorageError
    ) -> None:
        """
        Publish an ended snooze whose save failed, and retry the save later.

        Entities read the snooze against the clock, so writing their state
        shows that it ended even though the stored record still has the end.
        """
        previous = self._snooze_retries.pop(plant_id, None)
        attempt = 1
        if previous is not None:
            previous[2]()
            if previous[0] == until:
                attempt = previous[1] + 1
        delay = min(SNOOZE_END_RETRY_FIRST * 2 ** (attempt - 1), SNOOZE_END_RETRY_MAX)
        if attempt == 1:
            _LOGGER.error(
                "Smart Plants could not save the end of a snooze (%s); retrying in %s",
                err,
                delay,
            )
        else:
            _LOGGER.warning(
                "Smart Plants still could not save the end of a snooze (%s); "
                "retrying in %s",
                err,
                delay,
            )
        for entity in self.entities_for_plant_on_platform("binary_sensor", plant_id):
            try:
                entity.async_write_ha_state()
            except Exception:
                _LOGGER.exception("Smart Plants could not update an alert entity")
        if self._closing:
            return
        cancel = async_call_later(
            self._hass, delay, self._make_snooze_end_callback(plant_id, until)
        )
        self._snooze_retries[plant_id] = (until, attempt, cancel)

    async def _async_change_care_task(
        self,
        plant_id: str,
        task_id: str,
        *,
        expected_revision: int | None,
        change: Callable[[CareTask], CareTask],
    ) -> tuple[PlantRecord, str | None]:
        """Replace one task; return the new record and the old skip date."""
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_optional_expected_revision(current, expected_revision)
            task = _require_care_task(current, task_id)
            updated = _with_task_change(current, task, change)
            plant_change = await self._async_publish_plant_change(current, updated)
        await self._dispatch_event(plant_change)
        return updated, task.last_skipped_on

    async def async_apply_plant_changes(
        self, changes: Sequence[tuple[str, PlantChange]]
    ) -> None:
        """
        Apply changes to one or more plants with a single save.

        Each change receives the plant as the earlier changes left it and
        returns it unchanged to leave it out. If a change raises or the save
        fails, none of the changes is published.
        """
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            snapshot = self._snapshot
            steps: list[tuple[PlantRecord, PlantRecord]] = []
            for plant_id, change in changes:
                current = snapshot.plants.get(plant_id)
                if current is None:
                    raise SmartPlantsPlantNotFoundError(plant_id)
                updated = change(current)
                if updated is not current:
                    snapshot = snapshot.with_plant(updated)
                    steps.append((current, updated))
            if not steps:
                return
            await self._async_publish(snapshot)
            events = [
                PlantUpdatedEvent(kind="plant_updated", plant=updated, previous=current)
                for current, updated in steps
            ]
            for event in events:
                self._prepare_event(event)
        for event in events:
            await self._dispatch_event(event)

    async def _async_publish_plant_change(
        self, current: PlantRecord, updated: PlantRecord, *, reserve: bool = False
    ) -> PlantUpdatedEvent:
        """Persist ``updated`` and queue its change event; call under the lock."""
        await self._async_publish(self._snapshot.with_plant(updated), reserve=reserve)
        change = PlantUpdatedEvent(
            kind="plant_updated", plant=updated, previous=current
        )
        self._prepare_event(change)
        return change

    async def async_create_plant(  # noqa: PLR0913
        self,
        *,
        name: str,
        acquired_at: str | None = None,
        species: PlantSpecies | None = None,
        placement: PlantPlacement | None = None,
        tags: Iterable[str] = (),
        category: str | None = None,
        area_id: str | None = None,
        _wizard: tuple[str, str] | None = None,
        _moisture: Mapping[str, Any] | None = None,
        _roles: Mapping[str, Any] | None = None,
        _accepted_provider: bool = False,
    ) -> PlantRecord:
        # ``image`` is deliberately absent: image ids and metadata are
        # server-authored through the dedicated image endpoints
        # (``async_upsert_image`` / ``async_delete_image``) so a client
        # cannot forge or reuse another plant's image id via generic
        # plant CRUD.
        cleaned_name = _validate_name(name)
        cleaned_tags = _validate_tags(tags)
        cleaned_category = _validate_optional_short_string(
            category, "category", _CATEGORY_MAX_LEN
        )
        cleaned_acquired_at = _validate_acquired_at(acquired_at)
        cleaned_area_id = _validate_optional_area_id(area_id)
        cleaned_species = _validate_species(species, allow_provider=_accepted_provider)
        cleaned_placement = _validate_placement(placement)

        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            if len(self._snapshot.plants) >= COLLECTION_MAX_COUNT:
                raise SmartPlantsPlantLimitError
            identity = str(uuid4())
            if _wizard is not None:
                identity = self.require_wizard_draft(*_wizard)
            now = _utcnow_iso()
            plant = PlantRecord(
                id=identity,
                revision=1,
                name=cleaned_name,
                created_at=now,
                acquired_at=cleaned_acquired_at,
                species=cleaned_species,
                placement=cleaned_placement,
                tags=cleaned_tags,
                category=cleaned_category,
            )
            if _moisture is not None:
                plant = replace(
                    plant,
                    moisture=self._configure_moisture(
                        plant.moisture, _moisture, species=cleaned_species
                    ),
                )
            if _roles:
                plant = self._configure_wizard_roles(plant, _roles)
            # Validate the complete record before the first durable intent.
            if _wizard is not None:
                plant = PlantRecord.from_storage(plant.as_storage(), require_roles=True)
            try:
                await self._async_apply_with_reconciliation(
                    target_snapshot=self._snapshot.with_plant(plant),
                    kind="create_plant",
                    plant_id=plant.id,
                    requested_at=now,
                    expected_revision=None,
                    area_id=cleaned_area_id,
                    side_effect=self._make_present_side_effect(plant, cleaned_area_id),
                )
            finally:
                if _wizard is not None and plant.id in self._snapshot.plants:
                    self._wizard_drafts.pop(plant.id, None)
            event = PlantAddedEvent(kind="plant_added", plant=plant)
            self._prepare_event(event)
        await self._dispatch_event(event)
        return plant

    async def async_update_plant(  # noqa: PLR0913
        self,
        plant_id: str,
        *,
        expected_revision: int,
        name: str = _UNSET,
        acquired_at: str | None = _UNSET,
        species: PlantSpecies | None = _UNSET,
        placement: PlantPlacement | None = _UNSET,
        tags: Iterable[str] = _UNSET,
        category: str | None = _UNSET,
        watering_detection: bool | None = _UNSET,
    ) -> PlantRecord:
        # ``area_id`` is deliberately absent here: the device area is
        # authoritative on HA's registry once the device exists, so any
        # explicit change goes through ``async_set_plant_area``. Routine
        # updates never touch the area, which is what makes them safe to
        # replay without stomping a later native HA edit.
        # ``image`` is also deliberately absent: image ids and metadata
        # flow only through ``async_upsert_image`` / ``async_delete_image``
        # so client-controlled plant CRUD cannot forge, share, or wipe
        # an image record.
        changes: dict[str, Any] = {}
        if name is not _UNSET:
            changes["name"] = _validate_name(name)
        if acquired_at is not _UNSET:
            changes["acquired_at"] = _validate_acquired_at(acquired_at)
        if species is not _UNSET:
            changes["species"] = _validate_species(species)
        if placement is not _UNSET:
            changes["placement"] = _validate_placement(placement)
        if tags is not _UNSET:
            changes["tags"] = _validate_tags(tags)
        if category is not _UNSET:
            changes["category"] = _validate_optional_short_string(
                category, "category", _CATEGORY_MAX_LEN
            )
        if watering_detection is not _UNSET:
            changes["watering_detection"] = _validate_watering_detection(
                watering_detection
            )

        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            if not changes:
                # Nothing to change; skip the revision bump and disk write.
                return current
            updated = current.with_next_revision(**changes)
            if "species" in changes and changes["species"] != current.species:
                # Values a provider species supplied stay, as the plant's own,
                # instead of claiming to come from a species it no longer has.
                for definition in role_definitions():
                    if definition.species_threshold_defaults is None:
                        continue
                    configured = updated.role_config(definition.key)
                    if configured is not None:
                        updated = updated.with_role_config(
                            definition.key, keep_species_thresholds(configured)
                        )
            await self._async_apply_with_reconciliation(
                target_snapshot=self._snapshot.with_plant(updated),
                kind="update_plant",
                plant_id=plant_id,
                requested_at=_utcnow_iso(),
                expected_revision=updated.revision,
                area_id=None,
                side_effect=self._make_present_side_effect(updated, None),
            )
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def async_set_plant_area(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        area_id: str | None,
    ) -> PlantRecord:
        """
        Explicitly set or clear the device area for ``plant_id``.

        This is the only path that ever writes ``area_id`` back to the HA
        device registry after the initial device creation. Routine
        reconciliation of ``create_plant`` / ``update_plant`` operations
        never touches ``area_id``, so a native HA edit made after the
        last explicit intent is preserved across restarts and replays.

        Set ``area_id=None`` to clear the area. Advances the plant's
        revision so the caller sees a fresh optimistic-concurrency token,
        and enforces ``expected_revision`` against the current record.
        """
        cleaned_area_id = _validate_optional_area_id(area_id)

        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            updated = current.with_next_revision()
            pending_op = PendingOperation(
                op_id=str(uuid4()),
                kind="update_area",
                plant_id=plant_id,
                requested_at=_utcnow_iso(),
                expected_revision=updated.revision,
                payload={"target_area_id": cleaned_area_id},
            )
            intent_snapshot = replace(
                self._snapshot.with_plant(updated),
                pending_operations=(
                    *_without_area_operations(
                        self._snapshot.pending_operations, plant_id
                    ),
                    pending_op,
                ),
            )
            await self._async_publish(intent_snapshot)

            if self._reconciler is not None:
                applied = await self._reconciler.async_apply_area(
                    plant_id, cleaned_area_id
                )
                if not applied:
                    await self._reconciler.async_reconcile_present(current)
                    applied = await self._reconciler.async_apply_area(
                        plant_id, cleaned_area_id
                    )
                if not applied:
                    raise RuntimeError("plant device could not be reconciled")

            cleared = tuple(
                op
                for op in self._snapshot.pending_operations
                if op.op_id != pending_op.op_id
            )
            cleared_snapshot = replace(self._snapshot, pending_operations=cleared)
            await self._async_publish(cleared_snapshot, reserve=True)
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    # --- Moisture assignment mutations ----------------------------------

    def _configure_moisture(
        self,
        current: MoistureConfig,
        values: Mapping[str, Any],
        *,
        species: PlantSpecies | None = None,
    ) -> MoistureConfig:
        """Validate the final combination, never invalid intermediate thresholds."""
        from homeassistant.helpers import entity_registry as er  # noqa: PLC0415

        expected = {
            "sources",
            "primary_entity_id",
            "aggregation",
            "stale_after_seconds",
            "threshold_overrides",
        }
        if not isinstance(values, Mapping) or set(values) != expected:
            raise SmartPlantsValidationError(
                "moisture requires all configuration fields"
            )
        if not isinstance(values["sources"], (list, tuple)):
            raise SmartPlantsValidationError("moisture sources must be a list")
        defaults = current.as_storage()["threshold_defaults"]
        if species is not None and species.snapshot.source_status == "provider":
            definition = require_role("moisture")
            for threshold in definition.thresholds:
                value = species.snapshot.threshold_defaults.get("moisture", {}).get(
                    threshold.key
                )
                if value is not None:
                    defaults[threshold.key] = {
                        "value": value,
                        "source": "provider",
                        "provider": species.provider,
                        "provider_ref": species.snapshot.provider_ref,
                    }
        try:
            candidate = MoistureConfig.from_storage(
                {**values, "threshold_defaults": defaults}
            )
        except ValueError as err:
            raise SmartPlantsValidationError(str(err)) from err
        registry = er.async_get(self._hass)
        sources: list[SensorSource] = []
        for source in candidate.sources:
            if not valid_entity_id(source.entity_id) or not source.entity_id.startswith(
                "sensor."
            ):
                raise SmartPlantsValidationError(
                    "moisture source must be a sensor entity"
                )
            registered = registry.async_get(source.registry_id or source.entity_id)
            # A removed registry entry remains an assigned, repairable source.
            # Only the exact stored pair may survive a missing UUID lookup;
            # never resolve its entity_id to a replacement with a different UUID.
            if (
                source.registry_id is not None
                and registered is None
                and source in current.sources
            ):
                sources.append(source)
                continue
            if source.registry_id is not None and (
                registered is None or registered.entity_id != source.entity_id
            ):
                raise SmartPlantsValidationError(
                    "source registry identity does not match"
                )
            sources.append(
                SensorSource(registered.entity_id, registered.id)
                if registered is not None
                else source
            )
        self._refuse_own_sources("moisture", sources, current.sources)
        return replace(
            candidate,
            sources=tuple(sources),
            primary_entity_id=_single_source_primary(
                sources, candidate.primary_entity_id
            ),
        )

    async def async_configure_moisture(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        moisture: Mapping[str, Any],
    ) -> PlantRecord:
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            candidate = self._configure_moisture(current.moisture, moisture)
            if candidate == current.moisture:
                return current
            updated = current.with_next_revision(moisture=candidate)
            await self._async_publish(self._snapshot.with_plant(updated))
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def async_wizard_result(
        self, draft_id: str, draft_token: str
    ) -> PlantRecord | None:
        """Recover an admitted create, completing only its pending reconciliation."""
        identity = self.wizard_identity(draft_id, draft_token)
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            plant = self._snapshot.plants.get(identity)
            if plant is None:
                return None
            pending = tuple(
                op
                for op in self._snapshot.pending_operations
                if op.plant_id == identity and op.kind == "create_plant"
            )
            if not pending:
                return plant
            for op in pending:
                effect = self._make_present_side_effect(
                    plant, op.payload.get("area_id")
                )
                if effect is not None:
                    await effect()
            await self._async_publish(
                replace(
                    self._snapshot,
                    pending_operations=tuple(
                        op
                        for op in self._snapshot.pending_operations
                        if op not in pending
                    ),
                )
            )
            event = PlantAddedEvent(kind="plant_added", plant=plant)
            self._prepare_event(event)
        await self._dispatch_event(event)
        return plant

    def _resolve_role_sources(  # noqa: PLR0912
        self,
        definition: RoleDefinition,
        config: Any,
        sources: Iterable[Mapping[str, Any]],
    ) -> tuple[SensorSource, ...]:
        """
        Validate and canonicalize a requested source list for one role.

        Shared by ``async_set_role_sources`` and wizard creation so both apply
        the same entity, registry-identity and uniqueness rules.
        """
        from homeassistant.helpers import entity_registry as er  # noqa: PLC0415

        role = definition.key
        registry = er.async_get(self._hass)
        missing_by_entity = {
            source.entity_id: source
            for source in config.sources
            if source.registry_id is not None
            and registry.async_get(source.registry_id) is None
        }
        parsed: list[SensorSource] = []
        seen_entity_ids: set[str] = set()
        seen_keys: set[str] = set()
        for src in sources:
            if not isinstance(src, Mapping):
                raise SmartPlantsValidationError(f"{role} source must be an object")
            try:
                source = SensorSource.from_storage(dict(src))
            except ValueError as err:
                raise SmartPlantsValidationError(str(err)) from err
            if not valid_entity_id(source.entity_id) or not source.entity_id.startswith(
                f"{definition.source_domain}."
            ):
                raise SmartPlantsValidationError(
                    f"{role} source entity_id must be a valid "
                    f"{definition.source_domain} entity id"
                )
            missing = missing_by_entity.get(source.entity_id)
            if missing is not None and source != missing:
                raise SmartPlantsValidationError(
                    f"{role} missing source requires its assigned registry identity"
                )
            if source.registry_id is not None:
                by_uuid = registry.async_get(source.registry_id)
                if by_uuid is None:
                    if source != missing:
                        raise SmartPlantsValidationError(
                            f"{role} source registry_id does not exist"
                        )
                elif by_uuid.entity_id != source.entity_id:
                    raise SmartPlantsValidationError(
                        f"{role} source entity_id and registry_id do not match"
                    )
                else:
                    source = SensorSource(by_uuid.entity_id, by_uuid.id)
            else:
                by_entity = registry.async_get(source.entity_id)
                if by_entity is not None:
                    source = SensorSource(by_entity.entity_id, by_entity.id)
            key = source.registry_id or source.entity_id
            if source.entity_id in seen_entity_ids or key in seen_keys:
                raise SmartPlantsValidationError(
                    f"{role} sources must be unique by entity and registry id"
                )
            seen_entity_ids.add(source.entity_id)
            seen_keys.add(key)
            parsed.append(source)
        if role == "water_presence":
            if len(parsed) > 1:
                raise SmartPlantsValidationError(
                    "Water presence accepts a single source"
                )
            for item in parsed:
                state = self._hass.states.get(item.entity_id)
                if item not in config.sources and (
                    state is None or state.attributes.get("device_class") != "moisture"
                ):
                    raise SmartPlantsValidationError("Choose a binary moisture sensor")
        self._refuse_own_sources(role, parsed, config.sources)
        return tuple(parsed)

    def _refuse_own_sources(
        self,
        role: str,
        sources: Iterable[SensorSource],
        assigned: Iterable[SensorSource],
    ) -> None:
        """
        Refuse Smart Plants' own entities as new sources of ``role``.

        A plant's sensors are computed from its sources, so one of them as a
        source makes a plant read its own or another plant's output. A source
        the role already stores is kept, so saving other changes still works
        until the user replaces it.
        """
        from homeassistant.helpers import entity_registry as er  # noqa: PLC0415

        registry = er.async_get(self._hass)
        assigned = tuple(assigned)
        for source in sources:
            entry = registry.async_get(source.registry_id or source.entity_id)
            if (
                entry is not None
                and entry.platform == DOMAIN
                and not _already_assigned(source, assigned)
            ):
                raise SmartPlantsValidationError(
                    f"{role} source must not be a Smart Plants entity"
                )

    def _configure_wizard_roles(
        self, plant: PlantRecord, roles: Mapping[str, Any]
    ) -> PlantRecord:
        """
        Apply the wizard's non-moisture source configurations to ``plant``.

        Every role is validated with the same rules as the individual
        ``roles/*`` commands and nothing is persisted here, so any error
        leaves storage untouched.
        """
        if not isinstance(roles, Mapping):
            raise SmartPlantsValidationError("roles must be an object")
        allowed = {"sources", "primary_entity_id", "aggregation", "stale_after_seconds"}
        for role, values in roles.items():
            if role == "moisture":
                raise SmartPlantsValidationError(
                    "moisture is configured through the moisture field"
                )
            try:
                definition = require_role(role)
            except ValueError as err:
                raise SmartPlantsValidationError(str(err)) from err
            if definition.replace_sources is None:
                raise SmartPlantsValidationError(
                    f"role {role!r} does not accept sources"
                )
            if not isinstance(values, Mapping) or "sources" not in values:
                raise SmartPlantsValidationError(f"{role} requires a sources list")
            if not set(values) <= allowed:
                raise SmartPlantsValidationError(
                    f"{role} configuration has unsupported fields"
                )
            if not isinstance(values["sources"], (list, tuple)):
                raise SmartPlantsValidationError(f"{role} sources must be a list")
            config = definition.config_for(plant)
            parsed = self._resolve_role_sources(definition, config, values["sources"])
            primary = values.get("primary_entity_id")
            _validate_primary_shape(primary)
            if primary is not None and primary not in {s.entity_id for s in parsed}:
                raise SmartPlantsValidationError(
                    "primary_entity_id must reference an assigned source"
                )
            config = definition.replace_sources(
                config, parsed, _single_source_primary(parsed, primary)
            )
            if "aggregation" in values:
                aggregation = values["aggregation"]
                config = _validate_role_aggregation(definition, aggregation)(
                    config, aggregation
                )
            if "stale_after_seconds" in values:
                stale_after = values["stale_after_seconds"]
                config = _validate_role_stale_after(definition, stale_after)(
                    config, stale_after
                )
            plant = plant.with_role_config(role, config)
        return plant

    async def async_set_moisture_sources(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        sources: Iterable[Mapping[str, Any]],
    ) -> PlantRecord:
        return await self.async_set_role_sources(
            plant_id,
            role="moisture",
            expected_revision=expected_revision,
            sources=sources,
        )

    async def async_set_role_sources(
        self,
        plant_id: str,
        *,
        role: str,
        expected_revision: int,
        sources: Iterable[Mapping[str, Any]],
    ) -> PlantRecord:
        """
        Replace the source list for ``role`` on ``plant_id``.

        ``sources`` is an iterable of {'entity_id', 'registry_id'?} dicts.
        Sources are validated for uniqueness by entity_id and for shape.
        If the current ``primary_entity_id`` is no longer among the
        supplied sources, it is cleared silently. A single remaining source
        then becomes the primary; with several, callers must set the primary
        explicitly via ``async_set_role_primary`` afterwards.
        """
        try:
            definition = require_role(role)
        except ValueError as err:
            raise SmartPlantsValidationError(str(err)) from err
        if definition.replace_sources is None:
            raise SmartPlantsValidationError(f"role {role!r} does not accept sources")

        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            config = definition.config_for(current)
            if config is None:
                raise SmartPlantsValidationError(f"role {role!r} is not configured")
            parsed = self._resolve_role_sources(definition, config, sources)
            seen_entity_ids = {source.entity_id for source in parsed}
            new_primary = getattr(config, "primary_entity_id", None)
            if new_primary is not None and new_primary not in seen_entity_ids:
                new_primary = None
            new_config = definition.replace_sources(
                config,
                tuple(parsed),
                _single_source_primary(parsed, new_primary),
            )
            if new_config == config:
                return current
            updated = current.with_role_config(role, new_config).with_next_revision()
            await self._async_publish(self._snapshot.with_plant(updated))
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def async_set_moisture_primary(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        primary_entity_id: str | None,
    ) -> PlantRecord:
        return await self.async_set_role_primary(
            plant_id,
            role="moisture",
            expected_revision=expected_revision,
            primary_entity_id=primary_entity_id,
        )

    async def async_set_role_primary(
        self,
        plant_id: str,
        *,
        role: str,
        expected_revision: int,
        primary_entity_id: str | None,
    ) -> PlantRecord:
        """
        Select or clear the primary source of ``role``.

        ``primary_entity_id`` must reference an entity_id currently in the
        plant's source list, or be ``None`` to clear the selection. A role
        with a single source keeps that source as its primary.
        """
        try:
            definition = require_role(role)
        except ValueError as err:
            raise SmartPlantsValidationError(str(err)) from err
        if definition.replace_sources is None:
            raise SmartPlantsValidationError(f"role {role!r} does not accept sources")
        _validate_primary_shape(primary_entity_id)

        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            if primary_entity_id is not None:
                config = definition.config_for(current)
                source_ids = {s.entity_id for s in getattr(config, "sources", ())}
                if primary_entity_id not in source_ids:
                    raise SmartPlantsValidationError(
                        "primary_entity_id must reference an assigned source"
                    )
            config = definition.config_for(current)
            sources = tuple(getattr(config, "sources", ()))
            primary_entity_id = _single_source_primary(sources, primary_entity_id)
            if getattr(config, "primary_entity_id", None) == primary_entity_id:
                return current
            new_config = definition.replace_sources(
                config,
                sources,
                primary_entity_id,
            )
            updated = current.with_role_config(role, new_config).with_next_revision()
            await self._async_publish(self._snapshot.with_plant(updated))
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def async_set_moisture_aggregation(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        aggregation: str,
    ) -> PlantRecord:
        return await self.async_set_role_aggregation(
            plant_id,
            role="moisture",
            expected_revision=expected_revision,
            aggregation=aggregation,
        )

    async def async_set_role_aggregation(
        self,
        plant_id: str,
        *,
        role: str,
        expected_revision: int,
        aggregation: str,
    ) -> PlantRecord:
        try:
            definition = require_role(role)
        except ValueError as err:
            raise SmartPlantsValidationError(str(err)) from err
        replace_aggregation = _validate_role_aggregation(definition, aggregation)
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            config = definition.config_for(current)
            if getattr(config, "aggregation", None) == aggregation:
                return current
            new_config = replace_aggregation(config, aggregation)
            updated = current.with_role_config(role, new_config).with_next_revision()
            await self._async_publish(self._snapshot.with_plant(updated))
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def async_set_stale_after(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        stale_after_seconds: int,
    ) -> PlantRecord:
        return await self.async_set_role_stale_after(
            plant_id,
            role="moisture",
            expected_revision=expected_revision,
            stale_after_seconds=stale_after_seconds,
        )

    async def async_set_role_stale_after(
        self,
        plant_id: str,
        *,
        role: str,
        expected_revision: int,
        stale_after_seconds: int,
    ) -> PlantRecord:
        try:
            definition = require_role(role)
        except ValueError as err:
            raise SmartPlantsValidationError(str(err)) from err
        replace_stale_after = _validate_role_stale_after(
            definition, stale_after_seconds
        )
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            config = definition.config_for(current)
            if getattr(config, "stale_after_seconds", None) == stale_after_seconds:
                return current
            new_config = replace_stale_after(config, stale_after_seconds)
            updated = current.with_role_config(role, new_config).with_next_revision()
            await self._async_publish(self._snapshot.with_plant(updated))
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def async_set_moisture_thresholds(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        moisture_min: int | None,
        moisture_target: int | None,
        moisture_max: int | None,
    ) -> PlantRecord:
        """
        Atomically set the moisture thresholds.

        All three fields are validated together against the documented
        ordering rule (0 < min < target < max < 100 with ``max - min >=
        4``) so a partial write can never leave the record in an
        inconsistent state.
        """
        return await self.async_set_role_threshold_overrides(
            plant_id,
            role="moisture",
            expected_revision=expected_revision,
            values={
                "min": moisture_min,
                "target": moisture_target,
                "max": moisture_max,
            },
        )

    async def async_set_role_threshold_overrides(
        self,
        plant_id: str,
        *,
        role: str,
        expected_revision: int,
        values: Mapping[str, object],
    ) -> PlantRecord:
        try:
            definition = require_role(role)
        except ValueError as err:
            raise SmartPlantsValidationError(str(err)) from err
        apply = definition.apply_threshold_overrides
        if apply is None:
            raise SmartPlantsValidationError(f"role {role!r} has no thresholds")
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            config = definition.config_for(current)
            try:
                candidate = apply(config, values)
            except ValueError as err:
                raise SmartPlantsValidationError(str(err)) from err
            if candidate == config:
                return current
            updated = current.with_role_config(role, candidate).with_next_revision()
            await self._async_publish(self._snapshot.with_plant(updated))
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def async_reconcile_moisture_threshold_defaults(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        defaults: Mapping[str, Any],
    ) -> PlantRecord:
        """Replace inherited evidence while preserving every local override."""
        return await self.async_reconcile_role_threshold_defaults(
            plant_id,
            role="moisture",
            expected_revision=expected_revision,
            defaults=defaults,
        )

    async def async_reconcile_role_threshold_defaults(
        self,
        plant_id: str,
        *,
        role: str,
        expected_revision: int,
        defaults: Mapping[str, object],
    ) -> PlantRecord:
        try:
            definition = require_role(role)
        except ValueError as err:
            raise SmartPlantsValidationError(str(err)) from err
        apply = definition.apply_threshold_defaults
        if apply is None:
            raise SmartPlantsValidationError(f"role {role!r} has no thresholds")
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            config = definition.config_for(current)
            try:
                candidate = apply(config, defaults)
            except ValueError as err:
                raise SmartPlantsValidationError(str(err)) from err
            if candidate == config:
                return current
            updated = current.with_role_config(role, candidate).with_next_revision()
            await self._async_publish(self._snapshot.with_plant(updated))
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def async_apply_species_snapshot(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        species: PlantSpecies,
    ) -> PlantRecord:
        """Atomically accept species evidence and compatible role defaults."""
        cleaned_species = _validate_species(species, allow_provider=True)
        if cleaned_species is None:
            raise SmartPlantsValidationError("species snapshot is required")
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            updated = current
            for definition in role_definitions():
                apply = definition.apply_threshold_defaults
                if apply is None:
                    continue
                if definition.species_threshold_defaults is not None:
                    # A role without a sensor stays unconfigured; it picks up
                    # the species values when it gets its first sensor.
                    configured = updated.role_config(definition.key)
                    if configured is None:
                        continue
                    updated = updated.with_role_config(
                        definition.key,
                        with_species_threshold_defaults(
                            definition, configured, cleaned_species
                        ),
                    )
                    continue
                supplied = cleaned_species.snapshot.threshold_defaults.get(
                    definition.key, {}
                )
                config = definition.config_for(updated)
                defaults = {
                    key: value.as_storage()
                    for key, value in getattr(config, "threshold_defaults", {}).items()
                }
                builtin_defaults = getattr(
                    definition.default_config(), "threshold_defaults", {}
                )
                for key, value in tuple(defaults.items()):
                    if value.get("source") != "provider":
                        continue
                    if key not in builtin_defaults:
                        raise SmartPlantsValidationError(
                            "provider default has no registered built-in replacement"
                        )
                    defaults[key] = builtin_defaults[key].as_storage()
                for key, value in supplied.items():
                    if key in defaults:
                        defaults[key] = {
                            "value": value,
                            "source": "provider",
                            "provider": cleaned_species.provider,
                            "provider_ref": cleaned_species.snapshot.provider_ref,
                        }
                try:
                    candidate = apply(config, defaults)
                except ValueError as err:
                    raise SmartPlantsValidationError(
                        "provider defaults conflict with the preserved local overrides"
                    ) from err
                updated = updated.with_role_config(definition.key, candidate)
            updated = updated.with_next_revision(species=cleaned_species)
            await self._async_publish(self._snapshot.with_plant(updated))
            if self._reconciler is not None:
                # The device model follows the species name. The startup
                # inventory scan re-applies it if this write is interrupted.
                await self._reconciler.async_reconcile_present(updated)
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def async_disable_plant(
        self, plant_id: str, *, expected_revision: int
    ) -> PlantRecord:
        return await self._async_set_lifecycle_state(
            plant_id, expected_revision=expected_revision, lifecycle_state="disabled"
        )

    async def async_reenable_plant(
        self, plant_id: str, *, expected_revision: int
    ) -> PlantRecord:
        return await self._async_set_lifecycle_state(
            plant_id, expected_revision=expected_revision, lifecycle_state="active"
        )

    async def async_delete_plant(
        self, plant_id: str, *, expected_revision: int
    ) -> None:
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            tombstone = Tombstone(
                plant_id=plant_id,
                deleted_at=_utcnow_iso(),
                payload={
                    "image_id": current.image.id if current.image else None,
                    "cleanup_phase": "pending",
                },
            )
            snapshot = self._snapshot.without_plant(plant_id)
            snapshot = replace(
                snapshot,
                tombstones=(*_tombstones_with_room(snapshot.tombstones), tombstone),
            )
            await self._async_publish(snapshot)
            event = PlantDeletedEvent(
                kind="plant_deleted", plant_id=plant_id, previous=current
            )
            self._prepare_event(event)
            # Emit the deletion event as soon as the plant is durably
            # absent from the live snapshot, before non-transactional
            # side effects (device removal, image unlink) run. Entity
            # listeners use this signal to detach themselves ahead of
            # the device removal that follows.
        await self._dispatch_event(event)
        if self.entities_for_plant(plant_id):
            raise RuntimeError("plant entities remain attached after deletion dispatch")
        try:
            await self._async_finish_removal(
                plant_id,
                tombstone,
                current.image.id if current.image is not None else None,
            )
        finally:
            await self._async_remove_plant_care_photos(
                plant_id, care_photo_ids(current.care_events)
            )

    async def _async_finish_removal(
        self, plant_id: str, tombstone: Tombstone, image_id: str | None
    ) -> None:
        """
        Remove a gone plant's device and entities, then its photo file.

        Used after a delete, a retire and a delete of a retired plant. Every
        step is repeated by the startup replay of the tombstone if it does
        not finish here.
        """
        async with self._mutation_lock:
            if self._closing or self._unavailable:
                return
            # The side effect and the tombstone drop run only when a
            # reconciler is attached; tests without one leave the tombstone
            # in place to exercise tombstone persistence.
            if self._reconciler is not None:
                known_plant_ids = {
                    *self._snapshot.plants,
                    *(item.plant_id for item in self._snapshot.tombstones),
                    *self._snapshot.archived_plants,
                }
                await self._reconciler.async_reconcile_absent(
                    plant_id, known_plant_ids=known_plant_ids
                )
                if not self._reconciler.cleanup_complete(
                    plant_id, known_plant_ids=known_plant_ids
                ):
                    return
                persisted_tombstone = replace(
                    tombstone,
                    payload={
                        **dict(tombstone.payload),
                        "cleanup_phase": "registry_persisted",
                    },
                )
                phase_snapshot = replace(
                    self._snapshot,
                    revision=self._snapshot.revision + 1,
                    tombstones=tuple(
                        persisted_tombstone if item.plant_id == plant_id else item
                        for item in self._snapshot.tombstones
                    ),
                )
                await self._async_publish(phase_snapshot, reserve=True)
                await self._reconciler.async_reconcile_absent(
                    plant_id, known_plant_ids=known_plant_ids
                )
                if not self._reconciler.cleanup_complete(
                    plant_id, known_plant_ids=known_plant_ids
                ):
                    return
                # Image file cleanup MUST complete before the tombstone is
                # dropped: the tombstone is the only durable record that
                # authorizes deleting a shared/reused image id after cross-
                # record validation, so clearing it before the unlink would
                # leak the file until orphan cleanup finally reaped it.
                if image_id is not None:
                    images_dir = await self._hass.async_add_executor_job(
                        get_images_dir, self._hass
                    )
                    if _is_image_still_referenced(
                        image_id, self._snapshot, exclude_plant_id=plant_id
                    ):
                        # Shared id — leave the file alone; the tombstone
                        # can be cleared safely because another plant is
                        # authoritative for the same image.
                        pass
                    else:
                        await self._async_delete_photo(images_dir, image_id)
                remaining = tuple(
                    t for t in self._snapshot.tombstones if t.plant_id != plant_id
                )
                cleared = replace(self._snapshot, tombstones=remaining)
                await self._async_publish(cleared, reserve=True)

    # --- Retired plants --------------------------------------------------

    def list_archived(self) -> tuple[ArchivedPlant, ...]:
        """Retired plants, the most recently retired first."""
        return tuple(
            sorted(
                self._snapshot.archived_plants.values(),
                key=lambda record: record.archived_at,
                reverse=True,
            )
        )

    def get_archived(self, plant_id: str) -> ArchivedPlant:
        record = self._snapshot.archived_plants.get(plant_id)
        if record is None:
            raise SmartPlantsPlantNotFoundError(plant_id)
        return record

    async def async_archive_plant(
        self, plant_id: str, *, expected_revision: int
    ) -> ArchivedPlant:
        """
        Retire a plant: keep a plain record, remove everything live.

        The plant leaves the live inventory in the same save that stores the
        record and a tombstone. The tombstone then drives the removal of the
        device and every entity, exactly as a delete does, but without
        touching the photo. Its sensors are free for another plant at once.
        """
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            if any(op.plant_id == plant_id for op in self._snapshot.pending_operations):
                raise SmartPlantsArchiveBusyError(plant_id)
            if len(self._snapshot.archived_plants) >= COLLECTION_MAX_COUNT:
                raise SmartPlantsArchiveFullError
            now = _utcnow_iso()
            noted, _ = _with_care_event(
                current,
                kind="note",
                occurred_at=_local_iso(now),
                payload={
                    "text": _lifecycle_note(self._hass.config.language, "retired")
                },
                provenance="manual",
                task_id=None,
            )
            device_id, area_id, area_name = self._device_area(plant_id)
            archived = ArchivedPlant.from_plant(
                noted,
                archived_at=now,
                area_id=area_id,
                area_name=area_name,
                device_id=device_id,
            )
            tombstone = Tombstone(
                plant_id=plant_id,
                deleted_at=now,
                payload={"image_id": None, "cleanup_phase": "pending"},
            )
            snapshot = self._snapshot.without_plant(plant_id)
            snapshot = replace(
                snapshot.with_archived(archived),
                tombstones=(*_tombstones_with_room(snapshot.tombstones), tombstone),
            )
            await self._async_publish(snapshot)
            event = PlantDeletedEvent(
                kind="plant_deleted", plant_id=plant_id, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        if self.entities_for_plant(plant_id):
            raise RuntimeError("plant entities remain attached after retiring")
        await self._async_finish_removal(plant_id, tombstone, None)
        return archived

    def restore_check(self, plant_id: str) -> dict[str, Any]:
        """
        Describe what restoring a retired plant would run into.

        The panel shows this before the user confirms: a name now used by a
        live plant, sensors that another plant uses now or that no longer
        exist, an area that was deleted, and whether restoring is blocked.
        """
        record = self.get_archived(plant_id)
        return self._restore_conflicts(record)

    async def async_restore_plant(  # noqa: PLR0913
        self,
        plant_id: str,
        *,
        expected_revision: int,
        name: str,
        include_sources_in_use: bool,
        expected_name_taken: bool,
        expected_sources_in_use: Collection[str],
    ) -> PlantRecord:
        """
        Bring a retired plant back as a live plant with the same id.

        Name, species, photo, care log, dates, area and the sensors that are
        still there come back. Sensors another plant uses now come back only
        with ``include_sources_in_use``. Thresholds follow the species, as for
        a new plant; care tasks and custom thresholds were not kept.

        ``expected_name_taken`` and ``expected_sources_in_use`` are what the
        restore check told the user. When the check now gives a different
        answer, or another plant has the chosen name, the restore is refused
        so nothing is shared or renamed without the user being asked.
        """
        cleaned_name = _validate_name(name)
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            record = self.get_archived(plant_id)
            if record.revision != expected_revision:
                raise SmartPlantsRevisionConflictError(
                    plant_id, expected_revision, record.revision
                )
            conflicts = self._restore_conflicts(record)
            if conflicts["blocked"] == "limit":
                raise SmartPlantsPlantLimitError
            if conflicts["blocked"] == "busy":
                raise SmartPlantsArchiveBusyError(plant_id)
            in_use_now = {item["entity_id"] for item in conflicts["sources_in_use"]}
            names = {plant.name.casefold() for plant in self._snapshot.plants.values()}
            if (
                conflicts["name_taken"] != expected_name_taken
                or in_use_now != set(expected_sources_in_use)
                or cleaned_name.casefold() in names
            ):
                raise SmartPlantsRestoreConflictError(plant_id)
            skipped = {
                (item["role"], item["entity_id"])
                for item in conflicts["sources_missing"]
            }
            if not include_sources_in_use:
                skipped.update(
                    (item["role"], item["entity_id"])
                    for item in conflicts["sources_in_use"]
                )
            sources = {
                role: [
                    source
                    for source in self._resolved_sources(items)
                    if (role, source.entity_id) not in skipped
                ]
                for role, items in record.sources.items()
            }
            now = _utcnow_iso()
            plant = PlantRecord(
                id=record.id,
                revision=record.revision + 1,
                name=cleaned_name,
                created_at=record.created_at,
                acquired_at=record.acquired_at,
                species=record.species,
                placement=record.placement,
                tags=record.tags,
                category=record.category,
                image=record.image,
                care_events=record.care_events,
                watering_detection=record.watering_detection,
            )
            moisture_values = {
                key: value
                for key, value in MoistureConfig().as_storage().items()
                if key
                in (
                    "aggregation",
                    "stale_after_seconds",
                    "threshold_overrides",
                )
            }
            moisture_sources = sources.pop("moisture", [])
            plant = replace(
                plant,
                moisture=self._configure_moisture(
                    plant.moisture,
                    {
                        **moisture_values,
                        "sources": [item.as_storage() for item in moisture_sources],
                        "primary_entity_id": moisture_sources[0].entity_id
                        if moisture_sources
                        else None,
                    },
                    species=record.species,
                ),
            )
            roles = {
                role: {
                    "sources": [item.as_storage() for item in items],
                    "primary_entity_id": items[0].entity_id,
                }
                for role, items in sources.items()
                if items
            }
            if roles:
                plant = self._configure_wizard_roles(plant, roles)
            plant = plant.with_next_revision(
                **_care_append_changes(
                    plant,
                    _build_care_event(
                        kind="note",
                        occurred_at=_local_iso(now),
                        payload={
                            "text": _lifecycle_note(
                                self._hass.config.language, "restored"
                            )
                        },
                        provenance="manual",
                        task_id=None,
                    ),
                )
            )
            try:
                plant = PlantRecord.from_storage(plant.as_storage(), require_roles=True)
            except ValueError as err:
                raise SmartPlantsValidationError(str(err)) from err
            area_id = None if conflicts["area_missing"] else record.area_id
            await self._async_apply_with_reconciliation(
                target_snapshot=self._snapshot.without_archived(plant_id).with_plant(
                    plant
                ),
                kind="create_plant",
                plant_id=plant.id,
                requested_at=now,
                expected_revision=None,
                area_id=area_id,
                side_effect=self._make_present_side_effect(plant, area_id),
            )
            event = PlantAddedEvent(kind="plant_added", plant=plant)
            self._prepare_event(event)
        await self._dispatch_event(event)
        return plant

    async def async_delete_archived(
        self, plant_id: str, *, expected_revision: int
    ) -> None:
        """Delete a retired plant for good, photo included."""
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            record = self.get_archived(plant_id)
            if record.revision != expected_revision:
                raise SmartPlantsRevisionConflictError(
                    plant_id, expected_revision, record.revision
                )
            if any(item.plant_id == plant_id for item in self._snapshot.tombstones):
                raise SmartPlantsArchiveBusyError(plant_id)
            image_id = record.image.id if record.image is not None else None
            tombstone = Tombstone(
                plant_id=plant_id,
                deleted_at=_utcnow_iso(),
                payload={"image_id": image_id, "cleanup_phase": "pending"},
            )
            snapshot = self._snapshot.without_archived(plant_id)
            snapshot = replace(
                snapshot,
                tombstones=(*_tombstones_with_room(snapshot.tombstones), tombstone),
            )
            await self._async_publish(snapshot)
        try:
            await self._async_finish_removal(plant_id, tombstone, image_id)
            if self._water is not None:
                await self._water.async_forget_plant(plant_id)
        finally:
            await self._async_remove_plant_care_photos(
                plant_id, care_photo_ids(record.care_events)
            )
        self._hass.bus.async_fire(EVENT_ARCHIVE_UPDATED, {"plant_id": plant_id})

    def _restore_conflicts(self, record: ArchivedPlant) -> dict[str, Any]:
        from homeassistant.helpers import area_registry as ar  # noqa: PLC0415

        live = self._snapshot.plants
        names = {plant.name.casefold() for plant in live.values()}
        users: dict[str, list[str]] = {}
        for plant in live.values():
            for definition in role_definitions():
                config = plant.role_config(definition.key)
                for source in getattr(config, "sources", ()) or ():
                    users.setdefault(source.entity_id, []).append(plant.name)
        in_use: list[dict[str, Any]] = []
        missing: list[dict[str, Any]] = []
        for role, items in record.sources.items():
            for source in items:
                current = self._resolved_source(source)
                if current is None:
                    missing.append({"role": role, "entity_id": source.entity_id})
                elif current.entity_id in users:
                    in_use.append(
                        {
                            "role": role,
                            "entity_id": current.entity_id,
                            "plants": sorted(set(users[current.entity_id])),
                        }
                    )
        blocked: str | None = None
        if any(item.plant_id == record.id for item in self._snapshot.tombstones):
            blocked = "busy"
        elif len(live) >= COLLECTION_MAX_COUNT:
            blocked = "limit"
        area_missing = (
            record.area_id is not None
            and ar.async_get(self._hass).async_get_area(record.area_id) is None
        )
        return {
            "name_taken": record.name.casefold() in names,
            "suggested_name": _free_name(record.name, names),
            "sources_in_use": in_use,
            "sources_missing": missing,
            "area_missing": area_missing,
            "blocked": blocked,
        }

    def _resolved_source(self, source: SensorSource) -> SensorSource | None:
        """
        Return ``source`` as it is called now, or ``None`` when it is gone.

        A registered sensor is followed through renames by its registry id.
        An unregistered one counts as present while it has a state.
        """
        from homeassistant.helpers import entity_registry as er  # noqa: PLC0415

        registry = er.async_get(self._hass)
        if source.registry_id is not None:
            entry = registry.async_get(source.registry_id)
            if entry is None:
                return None
            return SensorSource(entry.entity_id, entry.id)
        entry = registry.async_get(source.entity_id)
        if entry is not None:
            return SensorSource(entry.entity_id, entry.id)
        if self._hass.states.get(source.entity_id) is None:
            return None
        return source

    def _resolved_sources(
        self, sources: Iterable[SensorSource]
    ) -> tuple[SensorSource, ...]:
        """Present sources under their current ids, each entity once."""
        resolved: list[SensorSource] = []
        seen: set[str] = set()
        for source in sources:
            current = self._resolved_source(source)
            if current is None or current.entity_id in seen:
                continue
            seen.add(current.entity_id)
            resolved.append(current)
        return tuple(resolved)

    def _device_area(self, plant_id: str) -> tuple[str | None, str | None, str | None]:
        """Return the device id, and its area id and name, of a plant."""
        from homeassistant.helpers import area_registry as ar  # noqa: PLC0415

        # Without a reconciler there is no config entry, and so no plant device.
        device = (
            self._reconciler.find_device(plant_id)
            if self._reconciler is not None
            else None
        )
        if device is None:
            return None, None, None
        area = (
            ar.async_get(self._hass).async_get_area(device.area_id)
            if device.area_id is not None
            else None
        )
        if area is None:
            return device.id, None, None
        name = area.name.strip()[:ARCHIVED_AREA_NAME_MAX_LEN].strip()
        return device.id, area.id, name or None

    def archived_by_device(self, device_id: str) -> ArchivedPlant | None:
        """Return the retired plant whose removed device had ``device_id``."""
        return next(
            (
                record
                for record in self._snapshot.archived_plants.values()
                if record.device_id == device_id
            ),
            None,
        )

    async def _async_set_lifecycle_state(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        lifecycle_state: str,
    ) -> PlantRecord:
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            if current.lifecycle_state == lifecycle_state:
                return current
            changes: dict[str, Any] = {"lifecycle_state": lifecycle_state}
            if lifecycle_state == "disabled":
                # A disabled plant reports nothing, so its snooze ends too.
                changes["snoozed_until"] = None
            updated = current.with_next_revision(**changes)
            await self._async_publish(self._snapshot.with_plant(updated))
            event = PlantLifecycleChangedEvent(
                kind="plant_lifecycle_changed",
                plant=updated,
                previous_state=current.lifecycle_state,
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def async_record_pending_operation(
        self, operation: PendingOperation
    ) -> InventorySnapshot:
        """
        Append a typed pending-operation record without touching plant state.

        The device reconciler uses this to persist intent before
        non-transactional device or area side effects. Kept on the manager
        (not the store) so the write goes through the mutation lock and the
        published snapshot flow.
        """
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            snapshot = replace(
                self._snapshot,
                revision=self._snapshot.revision + 1,
                pending_operations=(*self._snapshot.pending_operations, operation),
            )
            await self._async_publish(snapshot)
            return snapshot

    async def async_clear_pending_operation(self, op_id: str) -> InventorySnapshot:
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            remaining = tuple(
                op for op in self._snapshot.pending_operations if op.op_id != op_id
            )
            if len(remaining) == len(self._snapshot.pending_operations):
                return self._snapshot
            snapshot = replace(
                self._snapshot,
                revision=self._snapshot.revision + 1,
                pending_operations=remaining,
            )
            await self._async_publish(snapshot, reserve=True)
            return snapshot

    async def async_replay_pending(self) -> None:
        """
        Replay any pending operations and tombstones on startup.

        Called from ``async_setup_entry`` after the manager has loaded so
        an interrupted create/update/delete resumes idempotently. No-op
        when no reconciler is attached (pure-storage tests).
        """
        if self._reconciler is None:
            return
        while True:
            read_plants = dict(self._snapshot.plants)
            (
                completed_ops,
                completed_tombstones,
                plant_updates,
            ) = await self._reconciler.async_replay(
                plants=read_plants,
                pending_operations=self._snapshot.pending_operations,
                tombstones=self._snapshot.tombstones,
                archived_image_ids=archived_image_ids(
                    self._snapshot.archived_plants.values()
                ),
                archived_plant_ids=tuple(self._snapshot.archived_plants),
            )
            if not completed_ops and not completed_tombstones and not plant_updates:
                pending_cleanup = tuple(
                    tombstone
                    for tombstone in self._snapshot.tombstones
                    if tombstone.payload.get("cleanup_phase") == "pending"
                )
                if not pending_cleanup:
                    return
            else:
                pending_cleanup = tuple(
                    tombstone
                    for tombstone in self._snapshot.tombstones
                    if tombstone.payload.get("cleanup_phase") == "pending"
                )
            async with self._mutation_lock:
                self._raise_if_unavailable()
                # Replay ran outside the lock on the plants read above. A
                # plant saved in the meantime (for example a photo upload)
                # must not be overwritten by that older copy: skip its
                # update, keep its operations pending and replay it again
                # against the saved plant on the next pass.
                stale_plant_ids = {
                    plant_id
                    for plant_id in plant_updates
                    if plant_id in self._snapshot.plants
                    and self._snapshot.plants[plant_id].revision
                    != read_plants[plant_id].revision
                }
                remaining_ops = tuple(
                    op
                    for op in self._snapshot.pending_operations
                    if op.op_id not in completed_ops or op.plant_id in stale_plant_ids
                )
                remaining_tombstones = tuple(
                    replace(
                        t,
                        payload={
                            **dict(t.payload),
                            "cleanup_phase": "registry_persisted",
                        },
                    )
                    if t in pending_cleanup
                    else t
                    for t in self._snapshot.tombstones
                    if t.plant_id not in completed_tombstones
                )
                merged_plants = dict(self._snapshot.plants)
                for plant_id, plant in plant_updates.items():
                    if plant_id in merged_plants and plant_id not in stale_plant_ids:
                        merged_plants[plant_id] = plant
                progressed = replace(
                    self._snapshot,
                    revision=self._snapshot.revision + 1,
                    plants=merged_plants,
                    pending_operations=remaining_ops,
                    tombstones=remaining_tombstones,
                )
                await self._async_publish(progressed, reserve=True)
            if not plant_updates and not pending_cleanup:
                return

    # --- Image lifecycle -------------------------------------------------

    async def async_upsert_image(
        self,
        plant_id: str,
        *,
        expected_revision: int,
        raw_bytes: bytes,
        declared_content_type: str,
    ) -> PlantRecord:
        """
        Attach a new image to ``plant_id``, replacing any existing one.

        Two-phase publish:

        1. Validate + re-encode the upload (CPU work, off the event loop).
        2. Publish the intent snapshot: pending op appended, plant record
           unchanged so a crash before the file is on disk rolls back.
        3. Write the WebP file atomically. When that fails, drop the
           intent again. A full or read-only disk is reported as such,
           whichever step it fails.
        4. Publish the target snapshot: plant.image points at the new
           record, revision bumps, pending op is cleared.
        5. Delete the previous file (orphan cleanup on crash).
        """
        async with self._decode_slot:
            processed = await self._hass.async_add_executor_job(
                validate_and_reencode, raw_bytes, declared_content_type
            )

        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            previous_image_id = current.image.id if current.image is not None else None
            kind: PlantOperationKind = (
                "replace_image" if previous_image_id is not None else "create_image"
            )
            new_image = PlantImage(
                id=processed.image_id,
                content_type=processed.content_type,
                width=processed.width,
                height=processed.height,
                created_at=_utcnow_iso(),
            )
            pending_op = PendingOperation(
                op_id=str(uuid4()),
                kind=kind,
                plant_id=plant_id,
                requested_at=_utcnow_iso(),
                expected_revision=current.revision,
                payload={
                    "new_image": new_image.as_storage(),
                    "previous_image_id": previous_image_id,
                },
            )
            intent_snapshot = replace(
                self._snapshot,
                revision=self._snapshot.revision + 1,
                pending_operations=(
                    *_without_image_operations(
                        self._snapshot.pending_operations, plant_id
                    ),
                    pending_op,
                ),
            )
            await self._async_publish_photo(intent_snapshot)

            try:
                images_dir = await self._hass.async_add_executor_job(
                    ensure_images_dir, self._hass
                )
                await self._hass.async_add_executor_job(
                    write_image_file, images_dir, processed.image_id, processed.data
                )
            except Exception as err:
                await self._async_discard_unwritten_image(pending_op)
                if _disk_unwritable(err):
                    raise SmartPlantsDiskFullError(
                        "the photo could not be written to disk"
                    ) from err
                raise

            updated = current.with_next_revision(image=new_image)
            cleared_ops = tuple(
                op
                for op in self._snapshot.pending_operations
                if op.op_id != pending_op.op_id
            )
            target_snapshot = replace(
                self._snapshot.with_plant(updated),
                pending_operations=cleared_ops,
            )
            await self._async_publish_photo(target_snapshot, reserve=True)
            try:
                self._photo_meta.set(processed.image_id, processed.thumbhash)
            except ValueError:
                # The upload is saved by now and must not fail. A placeholder
                # that cannot be stored is computed again after the next start.
                _LOGGER.debug("Smart Plants could not store a photo placeholder")

            if previous_image_id is not None and not _is_image_still_referenced(
                previous_image_id,
                self._snapshot,
                exclude_plant_id=plant_id,
            ):
                await self._async_delete_photo(images_dir, previous_image_id)
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def _async_publish_photo(
        self, snapshot: InventorySnapshot, *, reserve: bool = False
    ) -> None:
        """
        Publish a step of a photo upload, naming a full or read-only disk.

        The inventory file lives on the same disk as the photos, so a full
        or read-only disk usually fails this save before the photo itself is
        written. The panel then says so instead of reporting a failed save.
        Like ``_async_publish``, a failed save leaves the in-memory snapshot
        as it was.
        """
        try:
            await self._async_publish(snapshot, reserve=reserve)
        except SmartPlantsDiskFullError:
            raise
        except SmartPlantsStorageError as err:
            if _disk_unwritable(err):
                raise SmartPlantsDiskFullError(
                    "the photo could not be saved to disk"
                ) from err
            raise

    async def _async_discard_unwritten_image(
        self, pending_op: PendingOperation
    ) -> None:
        """
        Drop the intent of a photo whose file could not be written.

        The plant record never pointed at the new file, so removing the
        operation leaves the plant exactly as it was, without waiting for
        replay at the next start. A full disk can fail this save as well;
        the operation then stays pending and replay rolls it back, because
        its file is missing.
        """
        remaining = tuple(
            op
            for op in self._snapshot.pending_operations
            if op.op_id != pending_op.op_id
        )
        try:
            await self._async_publish(
                replace(
                    self._snapshot,
                    revision=self._snapshot.revision + 1,
                    pending_operations=remaining,
                ),
                reserve=True,
            )
        except SmartPlantsStorageError:
            _LOGGER.warning(
                "Could not drop the unfinished photo change of %s; it is "
                "rolled back at the next start",
                pending_op.plant_id,
            )

    async def async_delete_image(
        self, plant_id: str, *, expected_revision: int
    ) -> PlantRecord:
        """
        Detach the image from ``plant_id`` and remove the file.

        Two-phase publish: intent (pending op only, record unchanged) →
        target (record clears image, op removed) → filesystem delete.
        A crash between any two steps is idempotently resolved by
        ``async_replay_pending`` on the next startup.
        """
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current = self._require_plant(plant_id)
            self._require_expected_revision(current, expected_revision)
            if current.image is None:
                # Nothing to delete; return the current record without
                # touching disk or storage.
                return current
            previous_image_id = current.image.id
            pending_op = PendingOperation(
                op_id=str(uuid4()),
                kind="delete_image",
                plant_id=plant_id,
                requested_at=_utcnow_iso(),
                expected_revision=current.revision,
                payload={"previous_image_id": previous_image_id},
            )
            intent_snapshot = replace(
                self._snapshot,
                revision=self._snapshot.revision + 1,
                pending_operations=(
                    *_without_image_operations(
                        self._snapshot.pending_operations, plant_id
                    ),
                    pending_op,
                ),
            )
            await self._async_publish(intent_snapshot)

            updated = current.with_next_revision(image=None)
            cleared_ops = tuple(
                op
                for op in self._snapshot.pending_operations
                if op.op_id != pending_op.op_id
            )
            target_snapshot = replace(
                self._snapshot.with_plant(updated),
                pending_operations=cleared_ops,
            )
            await self._async_publish(target_snapshot, reserve=True)

            images_dir = await self._hass.async_add_executor_job(
                get_images_dir, self._hass
            )
            if not _is_image_still_referenced(
                previous_image_id,
                self._snapshot,
                exclude_plant_id=plant_id,
            ):
                await self._async_delete_photo(images_dir, previous_image_id)
            event = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(event)
        await self._dispatch_event(event)
        return updated

    async def _async_delete_photo(self, images_dir: Any, image_id: str) -> None:
        """
        Remove a photo no record needs any more, with its cached data.

        The placeholder and the smaller copies are only a cache; failing to
        remove one is logged and never fails the change that removed the
        photo.
        """
        self._photo_meta.discard(image_id)
        self._uncopyable_photos.discard(image_id)
        await self._hass.async_add_executor_job(
            delete_image_and_variants,
            images_dir,
            get_variants_dir(self._hass),
            image_id,
        )

    # --- Photo placeholders and smaller copies ----------------------------

    @property
    def photo_meta_count(self) -> int:
        """How many photos have a stored placeholder."""
        return len(self._photo_meta)

    def photo_meta_for(self, image_ids: Iterable[str]) -> dict[str, dict[str, str]]:
        """Return ``{image_id: {"thumbhash": ...}}`` for the ids that have one."""
        return self._photo_meta.for_images(image_ids)

    def start_photo_maintenance(self) -> None:
        """
        Fill in missing placeholders and drop unused cache data, in the background.

        Called once setup has replayed unfinished changes, so the inventory
        it reads is the settled one. Setup does not wait for it.
        """
        if self._photo_task is not None or self._closing or self._unavailable:
            return
        self._photo_task = self._hass.async_create_background_task(
            self._async_maintain_photos(), name="smart_plants photo placeholders"
        )

    async def _async_stop_photo_task(self) -> None:
        task, self._photo_task = self._photo_task, None
        if task is None or task.done():
            return
        task.cancel()
        with contextlib.suppress(asyncio.CancelledError):
            await task

    async def _async_maintain_photos(self) -> None:
        try:
            await self._async_backfill_placeholders()
            await self._async_backfill_care_photo_meta()
            await self._async_prune_photo_cache()
            await self._async_sweep_care_photos()
            await self._photo_meta.async_flush()
        except asyncio.CancelledError:
            raise
        except Exception:
            _LOGGER.exception("Smart Plants could not update its photo placeholders")

    async def _async_backfill_placeholders(self) -> None:
        """Compute the placeholder of each needed photo that has none, one by one."""
        images_dir = get_images_dir(self._hass)
        for image_id in sorted(referenced_image_ids(self._snapshot)):
            if self._closing:
                return
            if self._photo_meta.get(image_id) is not None:
                continue
            try:
                # Shares the slot of the smaller copies: a decode of a full
                # photo either way, and one at a time keeps a small device
                # responsive.
                async with self._decode_slot:
                    thumbhash = await self._hass.async_add_executor_job(
                        stored_image_thumbhash, images_dir, image_id
                    )
            except ImageNotFoundError:
                # An unfinished upload, or a file lost outside Home Assistant.
                continue
            except ImageValidationError, OSError:
                _LOGGER.debug("Smart Plants could not read a photo for its placeholder")
                continue
            # The photo may have been replaced while it was decoded, or an
            # unfinished upload may have finished and stored the hash of
            # its own pixels, which is kept.
            still_needed = image_id in referenced_image_ids(self._snapshot)
            if still_needed and self._photo_meta.get(image_id) is None:
                self._photo_meta.set(image_id, thumbhash)

    async def _async_prune_photo_cache(self) -> None:
        """
        Drop placeholders and smaller copies of photos no record needs.

        This also catches what an interrupted change or the startup cleanup of
        photo files left behind.
        """
        self._photo_meta.prune(referenced_file_ids(self._snapshot))
        variants_dir = get_variants_dir(self._hass)
        cached = await self._hass.async_add_executor_job(
            list_variant_image_ids, variants_dir
        )
        for image_id in sorted(cached - referenced_image_ids(self._snapshot)):
            if self._closing:
                return
            try:
                await self._hass.async_add_executor_job(
                    delete_variant_files, variants_dir, image_id
                )
            except OSError:
                _LOGGER.debug("Smart Plants could not remove a cached photo copy")

    async def async_image_variant(self, image_id: str, size: str) -> bytes:
        """
        Return the smaller copy ``size`` of the stored photo ``image_id``.

        A cached copy is served as is. Otherwise the copy is made from the
        stored photo and cached; when the cache cannot be written (a full or
        read-only disk), the copy is still returned. Raises
        ``ImageNotFoundError`` when the stored photo is missing.
        """
        longest = IMAGE_VARIANT_SIZES[size]
        variants_dir = get_variants_dir(self._hass)
        cached = await self._async_read_variant(variants_dir, image_id, size)
        if cached is not None:
            return cached
        lock, users = self._variant_locks.get(image_id, (asyncio.Lock(), 0))
        self._variant_locks[image_id] = (lock, users + 1)
        try:
            async with lock:
                # Another request may have made the copy while this one waited.
                cached = await self._async_read_variant(variants_dir, image_id, size)
                if cached is not None:
                    return cached
                if image_id in self._uncopyable_photos:
                    return await self._hass.async_add_executor_job(
                        read_image_file, get_images_dir(self._hass), image_id
                    )
                async with self._decode_slot:
                    stored = await self._hass.async_add_executor_job(
                        read_image_file, get_images_dir(self._hass), image_id
                    )
                    try:
                        variant = await self._hass.async_add_executor_job(
                            make_variant, stored, longest
                        )
                    except ImageValidationError:
                        # A damaged file on disk. Serving it as it is gives the
                        # same result as asking for the photo without a size,
                        # and the warning is written once, not on every request.
                        self._uncopyable_photos.add(image_id)
                        _LOGGER.warning(
                            "Smart Plants could not make a smaller copy of a stored "
                            "plant photo and serves the stored photo instead; the "
                            "file may be damaged"
                        )
                        return stored
                await self._async_cache_variant(variants_dir, image_id, size, variant)
                return variant
        finally:
            lock, users = self._variant_locks[image_id]
            if users <= 1:
                del self._variant_locks[image_id]
            else:
                self._variant_locks[image_id] = (lock, users - 1)

    async def _async_read_variant(
        self, variants_dir: Any, image_id: str, size: str
    ) -> bytes | None:
        try:
            return await self._hass.async_add_executor_job(
                read_variant_file, variants_dir, image_id, size
            )
        except OSError:
            # An unreadable cache entry is made again.
            return None

    async def _async_cache_variant(
        self, variants_dir: Any, image_id: str, size: str, variant: bytes
    ) -> None:
        try:
            await self._hass.async_add_executor_job(
                write_variant_file, variants_dir, image_id, size, variant
            )
        except OSError:
            _LOGGER.debug("Smart Plants could not cache a smaller photo copy")
            return
        # The photo may have been removed while its copy was made; the copy
        # would then outlive it until the next start.
        if image_id not in referenced_image_ids(self._snapshot):
            with contextlib.suppress(OSError):
                await self._hass.async_add_executor_job(
                    delete_variant_files, variants_dir, image_id
                )

    # --- Photos on care entries ------------------------------------------

    def care_photos_for(self, events: Iterable[CareEvent]) -> dict[str, dict[str, Any]]:
        """Return ``{photo_id: {w, h, thumbhash, added_at, v}}`` for ``events``."""
        return self._photo_meta.for_care_photos(care_photo_ids(events))

    def care_photo_version(self, photo_id: str) -> str | None:
        """Return the content hash that names the current copy of a photo."""
        meta = self._photo_meta.get_care(photo_id)
        return meta.v if meta is not None else None

    @property
    def care_photo_meta_count(self) -> int:
        """How many care photos have stored metadata."""
        return sum(
            1
            for photo_id in referenced_care_photo_ids(self._snapshot)
            if self._photo_meta.get_care(photo_id) is not None
        )

    def _care_photo_record(self, plant_id: str) -> PlantRecord | ArchivedPlant:
        """Return the live plant, else the retired plant, with ``plant_id``."""
        plant_id = _validate_plant_id(plant_id)
        record: PlantRecord | ArchivedPlant | None = self._snapshot.plants.get(
            plant_id
        ) or self._snapshot.archived_plants.get(plant_id)
        if record is None:
            raise SmartPlantsPlantNotFoundError(plant_id)
        return record

    @staticmethod
    def _require_care_event(
        record: PlantRecord | ArchivedPlant, event_id: object
    ) -> CareEvent:
        event = next((item for item in record.care_events if item.id == event_id), None)
        if event is None:
            raise SmartPlantsCareEventNotFoundError(record.id)
        return event

    def _check_care_photo_room(
        self, plant: PlantRecord, event: CareEvent | None
    ) -> None:
        """Refuse a photo the entry (``None``: a new one), plant or total can't take."""
        if event is not None and len(event.photos) >= CARE_PHOTO_MAX_PER_ENTRY:
            raise SmartPlantsCarePhotoLimitError("entry", CARE_PHOTO_MAX_PER_ENTRY)
        if len(care_photo_ids(plant.care_events)) >= CARE_PHOTO_MAX_PER_PLANT:
            raise SmartPlantsCarePhotoLimitError("plant", CARE_PHOTO_MAX_PER_PLANT)
        if len(referenced_care_photo_ids(self._snapshot)) >= CARE_PHOTO_MAX_TOTAL:
            raise SmartPlantsCarePhotoLimitError("total", CARE_PHOTO_MAX_TOTAL)

    def _require_live_care_event(
        self, plant_id: str, event_id: str
    ) -> tuple[PlantRecord, CareEvent]:
        current = self._require_plant(plant_id)
        return current, self._require_care_event(current, event_id)

    async def async_add_care_photo(  # noqa: PLR0913
        self,
        plant_id: str,
        *,
        event_id: str,
        expected_revision: int,
        raw_bytes: bytes,
        declared_content_type: str,
        allow_low_disk: bool = False,
        photo_key: str | None = None,
    ) -> tuple[PlantRecord, CareEvent]:
        """
        Attach an uploaded photo to a care entry of a live plant.

        With ``photo_key`` the photo is stored under that id, and a retry of an
        upload that was stored already returns the entry as it is.
        """

        def check(current: PlantRecord) -> CareEvent:
            event = self._require_care_event(current, event_id)
            self._require_expected_revision(current, expected_revision)
            self._check_care_photo_room(current, event)
            return event

        def place(
            current: PlantRecord, event: CareEvent, photo_id: str
        ) -> tuple[PlantRecord, CareEvent]:
            edited = _care_event_with_photos(event, (*event.photos, photo_id))
            return current.with_next_revision(
                care_events=_replace_event(current.care_events, edited)
            ), edited

        plant, event, _stored = await self._async_store_care_photo(
            plant_id,
            raw_bytes=raw_bytes,
            declared_content_type=declared_content_type,
            allow_low_disk=allow_low_disk,
            check=check,
            place=place,
            photo_key=photo_key,
            holds=lambda event: event.id == event_id,
        )
        return plant, event

    async def async_add_photo_note(  # noqa: PLR0913
        self,
        plant_id: str,
        *,
        expected_revision: int,
        occurred_at: str,
        text: str | None,
        raw_bytes: bytes,
        declared_content_type: str,
        allow_low_disk: bool = False,
        photo_key: str | None = None,
    ) -> tuple[PlantRecord, CareEvent, bool]:
        """
        Log a note together with its first photo, in one save.

        The note may have no text, because it has the photo from the start;
        a failed upload creates nothing, so no note without text and without
        photos is ever stored. Further photos go to the note as usual. The
        flag says whether the note was created now: with ``photo_key``, a
        retry of an upload that was stored already returns the note that
        holds the photo.
        """

        def build(photo_id: str) -> CareEvent:
            return _build_care_event(
                kind="note",
                occurred_at=occurred_at,
                payload={"text": text},
                provenance="manual",
                task_id=None,
                photos=(photo_id,),
            )

        def check(current: PlantRecord) -> None:
            self._require_expected_revision(current, expected_revision)
            _check_care_time(occurred_at)
            # The note is checked before the slow decode, with a stand-in id.
            build("0" * 32)
            self._check_care_photo_room(current, None)

        def place(
            current: PlantRecord, _checked: None, photo_id: str
        ) -> tuple[PlantRecord, CareEvent]:
            event = build(photo_id)
            return current.with_next_revision(
                **_care_append_changes(current, event)
            ), event

        return await self._async_store_care_photo(
            plant_id,
            raw_bytes=raw_bytes,
            declared_content_type=declared_content_type,
            allow_low_disk=allow_low_disk,
            check=check,
            place=place,
            photo_key=photo_key,
            holds=lambda event: event.kind == "note",
        )

    @contextlib.contextmanager
    def photo_key_in_flight(self, photo_key: str | None) -> Iterator[None]:
        """Mark an upload with ``photo_key`` as running while the block runs."""
        if photo_key is None:
            yield
            return
        self._photo_keys_in_flight[photo_key] += 1
        try:
            yield
        finally:
            self._photo_keys_in_flight[photo_key] -= 1
            if self._photo_keys_in_flight[photo_key] <= 0:
                del self._photo_keys_in_flight[photo_key]

    def photo_note_for_key(
        self, plant_id: str, photo_key: str
    ) -> tuple[PlantRecord, CareEvent]:
        """
        Return the plant and its note that hold the photo with ``photo_key``.

        For a client that lost the answer to a note upload and wants to know
        whether the note was stored, without storing one. An unknown key is
        not found; a key held by anything else is a conflict; a key whose
        upload still runs can't be answered yet.
        """
        self._raise_if_unavailable()
        if self._photo_keys_in_flight.get(photo_key):
            raise SmartPlantsUploadInProgressError(photo_key)
        stored = self._stored_under_key(
            plant_id, photo_key, lambda event: event.kind == "note"
        )
        if stored is None:
            raise SmartPlantsCarePhotoNotFoundError(photo_key)
        return stored

    def _care_photo_holder(self, photo_id: str) -> tuple[str, CareEvent] | None:
        """Return the plant id and the entry that name a care photo, if any."""
        records: Iterable[PlantRecord | ArchivedPlant] = (
            *self._snapshot.plants.values(),
            *self._snapshot.archived_plants.values(),
        )
        for record in records:
            for event in record.care_events:
                if photo_id in event.photos:
                    return record.id, event
        return None

    def _stored_under_key(
        self, plant_id: str, photo_key: str | None, holds: Callable[[CareEvent], bool]
    ) -> tuple[PlantRecord, CareEvent] | None:
        """
        Return the plant and entry an earlier upload with ``photo_key`` went to.

        ``None`` when no photo has that id yet. A photo with that id on another
        plant or another entry (``holds`` says which entries count) is a
        conflict, as is a plant photo with that id.
        """
        if photo_key is None:
            return None
        holder = self._care_photo_holder(photo_key)
        if holder is None:
            if photo_key in referenced_image_ids(self._snapshot):
                raise SmartPlantsPhotoKeyConflictError(photo_key)
            return None
        current = self._require_plant(plant_id)
        holder_id, event = holder
        if holder_id != current.id or not holds(event):
            raise SmartPlantsPhotoKeyConflictError(photo_key)
        return current, event

    async def _async_store_care_photo[T](  # noqa: PLR0913
        self,
        plant_id: str,
        *,
        raw_bytes: bytes,
        declared_content_type: str,
        allow_low_disk: bool,
        check: Callable[[PlantRecord], T],
        place: Callable[[PlantRecord, T, str], tuple[PlantRecord, CareEvent]],
        photo_key: str | None,
        holds: Callable[[CareEvent], bool],
    ) -> tuple[PlantRecord, CareEvent, bool]:
        """
        Store an uploaded care photo and save the entry that names it.

        ``check`` refuses a plant the photo can't go to, at a revision other
        than the expected one or without room; ``place`` returns the plant
        and the entry naming the new photo. The photo is decoded, checked and
        encoded before the mutation lock, in the decode slot every photo
        upload shares. Under the lock the plant, the revision, the limits and
        the free disk space are checked; then the file is written and the
        plant is saved naming it. A failed save removes the file again, and a
        crash in between leaves a file no entry names, which the startup
        sweep removes later.

        With ``photo_key`` the photo gets that id. When an entry that
        ``holds`` accepts already names it, the upload was stored before (a
        retry after a lost answer): nothing is decoded or stored, the
        revision is not checked, and the plant and that entry come back with
        ``False``. The check runs again under the lock, so two uploads with
        one key store one photo.
        """
        self._raise_if_unavailable()

        def target() -> tuple[PlantRecord, T]:
            current = self._require_plant(plant_id)
            return current, check(current)

        if (stored := self._stored_under_key(plant_id, photo_key, holds)) is not None:
            return (*stored, False)
        # Refuse what is known to fail before the decode, which is the slow
        # part on a small device: a low-disk answer must not cost a decode
        # that the retry with the override repeats. Waiting for the slot can
        # take a while, so the target is checked again once it is taken, and
        # everything once more under the lock.
        target()
        await self._async_check_free_disk(allow_low_disk=allow_low_disk)
        async with self._decode_slot:
            self._raise_if_unavailable()
            if (
                stored := self._stored_under_key(plant_id, photo_key, holds)
            ) is not None:
                return (*stored, False)
            target()
            processed = await self._hass.async_add_executor_job(
                process_care_photo, raw_bytes, declared_content_type
            )
        photo_id = photo_key or processed.photo_id

        async with self._mutation_lock:
            self._raise_if_unavailable()
            if (
                stored := self._stored_under_key(plant_id, photo_key, holds)
            ) is not None:
                return (*stored, False)
            current, checked = target()
            photos_dir = await self._async_check_free_disk(
                allow_low_disk=allow_low_disk
            )
            try:
                await self._hass.async_add_executor_job(
                    write_care_photo,
                    photos_dir,
                    current.id,
                    photo_id,
                    processed.data,
                )
            except Exception as err:
                if _disk_unwritable(err):
                    raise SmartPlantsDiskFullError(
                        "the photo could not be written to disk"
                    ) from err
                raise
            try:
                updated, edited = place(current, checked, photo_id)
                await self._async_publish_photo(self._snapshot.with_plant(updated))
            except Exception:
                # Nothing names the file; a cancelled save leaves it to the
                # startup sweep.
                await self._async_remove_care_photo_files(current.id, (photo_id,))
                raise
            # The metadata is a cache that is rebuilt from the file, so it is
            # stored once the entry names the photo.
            with contextlib.suppress(ValueError):
                self._photo_meta.set_care(
                    photo_id,
                    CarePhotoMeta(
                        w=processed.width,
                        h=processed.height,
                        thumbhash=processed.thumbhash,
                        added_at=_utcnow_iso(),
                        v=processed.v,
                    ),
                )
            change = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(change)
        await self._dispatch_event(change)
        return updated, edited, True

    async def _async_check_free_disk(self, *, allow_low_disk: bool) -> Any:
        """Raise ``SmartPlantsDiskLowError`` unless a photo may be written."""
        photos_dir = get_care_photos_dir(self._hass)
        free = await self._hass.async_add_executor_job(free_disk_bytes, photos_dir)
        if free < CARE_PHOTO_HARD_MIN_FREE_BYTES:
            raise SmartPlantsDiskLowError(free, override_allowed=False)
        if free < CARE_PHOTO_MIN_FREE_BYTES and not allow_low_disk:
            raise SmartPlantsDiskLowError(free, override_allowed=True)
        return photos_dir

    async def async_delete_care_photo(
        self,
        plant_id: str,
        *,
        event_id: str,
        photo_id: str,
        expected_revision: int,
    ) -> tuple[PlantRecord, CareEvent]:
        """
        Remove one photo from a care entry of a live plant, then its files.

        A note without text consists of its photos, so its last photo can
        only go with the note itself.
        """
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            current, event = self._require_live_care_event(plant_id, event_id)
            self._require_expected_revision(current, expected_revision)
            if photo_id not in event.photos:
                raise SmartPlantsCarePhotoNotFoundError(photo_id)
            remaining = tuple(item for item in event.photos if item != photo_id)
            if (
                event.kind == "note"
                and event.payload.get("text") is None
                and not remaining
            ):
                raise SmartPlantsNoteNeedsTextError
            edited = _care_event_with_photos(event, remaining)
            updated = current.with_next_revision(
                care_events=_replace_event(current.care_events, edited)
            )
            await self._async_publish(self._snapshot.with_plant(updated))
            change = PlantUpdatedEvent(
                kind="plant_updated", plant=updated, previous=current
            )
            self._prepare_event(change)
            # Under the lock, so a re-upload with the same key can't come in
            # between and lose its file.
            await self._async_remove_care_photo_files(current.id, (photo_id,))
        await self._dispatch_event(change)
        return updated, edited

    async def async_care_photo(
        self, plant_id: str, event_id: str, photo_id: str, size: str
    ) -> bytes:
        """
        Return the WebP bytes of a care photo of a live or retired plant.

        ``size`` is ``large`` for the stored copy or the name of a smaller
        copy, which is made from the stored copy on first request and
        cached. A photo id under the wrong plant or entry is not found.
        """
        if size not in CARE_PHOTO_SIZES:
            raise SmartPlantsValidationError("image size is not supported")
        record = self._care_photo_record(plant_id)
        event = self._require_care_event(record, event_id)
        if photo_id not in event.photos:
            raise SmartPlantsCarePhotoNotFoundError(photo_id)
        photos_dir = get_care_photos_dir(self._hass)
        if size == "large":
            return await self._hass.async_add_executor_job(
                read_care_photo, photos_dir, record.id, photo_id
            )
        cache_dir = get_care_cache_dir(self._hass)
        cached = await self._async_read_care_variant(
            cache_dir, record.id, photo_id, size
        )
        if cached is not None:
            return cached
        lock, users = self._variant_locks.get(photo_id, (asyncio.Lock(), 0))
        self._variant_locks[photo_id] = (lock, users + 1)
        try:
            async with lock:
                # Another request may have made the copy while this one waited.
                cached = await self._async_read_care_variant(
                    cache_dir, record.id, photo_id, size
                )
                if cached is not None:
                    return cached
                if photo_id in self._uncopyable_photos:
                    return await self._hass.async_add_executor_job(
                        read_care_photo, photos_dir, record.id, photo_id
                    )
                async with self._decode_slot:
                    stored = await self._hass.async_add_executor_job(
                        read_care_photo, photos_dir, record.id, photo_id
                    )
                    try:
                        variant = await self._hass.async_add_executor_job(
                            make_variant, stored, CARE_PHOTO_VARIANT_SIZES[size]
                        )
                    except ImageValidationError:
                        self._uncopyable_photos.add(photo_id)
                        _LOGGER.warning(
                            "Smart Plants could not make a smaller copy of a stored "
                            "care photo and serves the stored photo instead; the "
                            "file may be damaged"
                        )
                        return stored
                await self._async_cache_care_variant(
                    cache_dir, record.id, photo_id, size, variant
                )
                return variant
        finally:
            lock, users = self._variant_locks[photo_id]
            if users <= 1:
                del self._variant_locks[photo_id]
            else:
                self._variant_locks[photo_id] = (lock, users - 1)

    async def _async_read_care_variant(
        self, cache_dir: Any, plant_id: str, photo_id: str, size: str
    ) -> bytes | None:
        try:
            return await self._hass.async_add_executor_job(
                read_care_variant, cache_dir, plant_id, photo_id, size
            )
        except OSError:
            return None

    async def _async_cache_care_variant(
        self, cache_dir: Any, plant_id: str, photo_id: str, size: str, data: bytes
    ) -> None:
        try:
            await self._hass.async_add_executor_job(
                write_care_variant, cache_dir, plant_id, photo_id, size, data
            )
        except OSError:
            _LOGGER.debug("Smart Plants could not cache a smaller care photo copy")
            return
        # The photo may have been removed while its copy was made. The lock is
        # taken only then, so a thumbnail never waits on a save.
        if photo_id in referenced_care_photo_ids(self._snapshot):
            return
        async with self._mutation_lock:
            await self._async_remove_care_photo_files(plant_id, (photo_id,))

    async def _async_remove_care_photo_files(
        self, plant_id: str, photo_ids: Iterable[str]
    ) -> None:
        """
        Remove care photos no entry names any more; never raises.

        A photo an entry names again (a re-upload with the same key) is kept.
        Callers hold the mutation lock, so no upload stores one in between.
        """
        referenced = referenced_care_photo_ids(self._snapshot)
        photo_ids = tuple(item for item in photo_ids if item not in referenced)
        if not photo_ids:
            return
        for photo_id in photo_ids:
            self._photo_meta.discard(photo_id)
            self._uncopyable_photos.discard(photo_id)
        try:
            photos_dir = get_care_photos_dir(self._hass)
            cache_dir = get_care_cache_dir(self._hass)
            for photo_id in photo_ids:
                await self._hass.async_add_executor_job(
                    delete_care_photo, photos_dir, cache_dir, plant_id, photo_id
                )
        except OSError:
            # The startup sweep removes what is left.
            _LOGGER.warning("Smart Plants could not remove the files of a care photo")

    async def _async_remove_plant_care_photos(
        self, plant_id: str, photo_ids: Iterable[str]
    ) -> None:
        """Remove every care photo of a plant that is gone for good; never raises."""
        for photo_id in photo_ids:
            self._photo_meta.discard(photo_id)
            self._uncopyable_photos.discard(photo_id)
        try:
            await self._hass.async_add_executor_job(
                delete_care_photos_of_plant,
                get_care_photos_dir(self._hass),
                get_care_cache_dir(self._hass),
                plant_id,
            )
        except OSError:
            _LOGGER.warning("Smart Plants could not remove the care photos of a plant")

    async def _async_backfill_care_photo_meta(self) -> None:
        """Rebuild the metadata of each named care photo that has none."""
        photos_dir = get_care_photos_dir(self._hass)
        records: list[PlantRecord | ArchivedPlant] = [
            *self._snapshot.plants.values(),
            *self._snapshot.archived_plants.values(),
        ]
        for record in records:
            for photo_id in care_photo_ids(record.care_events):
                if self._closing:
                    return
                if self._photo_meta.get_care(photo_id) is not None:
                    continue
                try:
                    async with self._decode_slot:
                        meta = await self._hass.async_add_executor_job(
                            _describe_stored_care_photo, photos_dir, record.id, photo_id
                        )
                except ImageNotFoundError:
                    continue
                except ImageValidationError, OSError, ValueError:
                    _LOGGER.debug("Smart Plants could not read a care photo")
                    continue
                if photo_id in referenced_care_photo_ids(self._snapshot):
                    self._photo_meta.set_care(photo_id, meta)

    async def _async_sweep_care_photos(self) -> None:
        """Remove care photo folders no entry names, past the grace period."""
        await self._hass.async_add_executor_job(
            partial(
                sweep_care_photos,
                get_care_photos_dir(self._hass),
                get_care_cache_dir(self._hass),
                referenced_care_photo_ids(self._snapshot),
                older_than_seconds=IMAGE_ORPHAN_GRACE_SECONDS,
            )
        )

    async def async_create_internal_record(self, name: str) -> PlantRecord:
        """Back-compat shim for name-only callers; forwards to async_create_plant."""
        return await self.async_create_plant(name=name)

    async def async_mutate_for_test(
        self, mutate: Callable[[InventorySnapshot], InventorySnapshot]
    ) -> InventorySnapshot:
        self._raise_if_unavailable()
        async with self._mutation_lock:
            self._raise_if_unavailable()
            snapshot = mutate(self._snapshot)
            await self._async_publish(snapshot)
            return snapshot

    def _require_plant(self, plant_id: str) -> PlantRecord:
        plant_id = _validate_plant_id(plant_id)
        try:
            return self._snapshot.plants[plant_id]
        except KeyError as err:
            raise SmartPlantsPlantNotFoundError(plant_id) from err

    @staticmethod
    def _require_expected_revision(current: PlantRecord, expected: int) -> None:
        if isinstance(expected, bool) or not isinstance(expected, int) or expected < 1:
            raise SmartPlantsValidationError(
                "expected_revision must be a positive integer"
            )
        if current.revision != expected:
            raise SmartPlantsRevisionConflictError(
                current.id, expected, current.revision
            )

    @classmethod
    def _require_optional_expected_revision(
        cls, current: PlantRecord, expected: int | None
    ) -> None:
        """Check ``expected`` unless it is ``None`` (callers that cannot know it)."""
        if expected is not None:
            cls._require_expected_revision(current, expected)

    def _raise_if_unavailable(self) -> None:
        if self._closing or self._unavailable:
            raise SmartPlantsManagerUnavailableError(
                "Smart Plants manager is unloaded; mutation rejected"
            )

    def _make_present_side_effect(
        self, plant: PlantRecord, area_id: str | None
    ) -> Callable[[], Any] | None:
        if self._reconciler is None:
            return None
        reconciler = self._reconciler

        async def run() -> None:
            await reconciler.async_reconcile_present(plant, requested_area_id=area_id)

        return run

    async def _async_apply_with_reconciliation(  # noqa: PLR0913
        self,
        *,
        target_snapshot: InventorySnapshot,
        kind: str,
        plant_id: str,
        requested_at: str,
        expected_revision: int | None,
        area_id: str | None,
        side_effect: Callable[[], Any] | None,
    ) -> None:
        """
        Publish, run the side effect, and publish again with the op cleared.

        The two-phase publish keeps the storage snapshot durable across a
        crash: on restart, ``async_replay_pending`` re-drives any
        pending op or tombstone the reconciler had not yet resolved.

        When no reconciler is attached (tests without device wiring) the
        side effect is skipped and we never append the pending op, so
        pure-storage tests keep the single-write behavior they had before.
        """
        if side_effect is None:
            await self._async_publish(target_snapshot)
            return

        pending_op = PendingOperation(
            op_id=str(uuid4()),
            kind=kind,  # type: ignore[arg-type]
            plant_id=plant_id,
            requested_at=requested_at,
            expected_revision=expected_revision,
            payload={"area_id": area_id} if area_id is not None else {},
        )
        intent_snapshot = replace(
            target_snapshot,
            pending_operations=(
                *target_snapshot.pending_operations,
                pending_op,
            ),
        )
        await self._async_publish(intent_snapshot)
        await side_effect()
        # Clearing a completed pending op is bookkeeping, not a
        # user-observable plant-state change; keep the same revision so
        # callers do not have to invent a second synthetic edit.
        cleared = tuple(
            op
            for op in self._snapshot.pending_operations
            if op.op_id != pending_op.op_id
        )
        cleared_snapshot = replace(
            self._snapshot,
            pending_operations=cleared,
        )
        await self._async_publish(cleared_snapshot, reserve=True)

    async def _async_publish(
        self, snapshot: InventorySnapshot, *, reserve: bool = False
    ) -> None:
        # Only mark the mutation durable if the underlying Store write
        # returned without raising. HA Store.async_save propagates write
        # failures; keeping the assignment on the happy path ensures the
        # in-memory snapshot never advances past what is on disk.
        # ``reserve`` marks bookkeeping that finishes an accepted change or
        # keeps storage consistent with Home Assistant; it may use the size
        # reserve so it cannot get stuck when storage is over its limit.
        try:
            await self._store.async_save(snapshot, reserve=reserve)
        except SmartPlantsStorageError:
            raise
        except Exception as err:
            raise SmartPlantsStorageError(
                "Smart Plants failed to persist snapshot"
            ) from err
        self._snapshot = snapshot
        self._sync_snooze_timers()
        self._sync_winter_check()


_IMAGE_OPERATION_KINDS = frozenset({"create_image", "replace_image", "delete_image"})

# Write errors that mean the disk is full (ENOSPC, or EDQUOT for a quota)
# or mounted read-only (EROFS); freeing space or remounting is the fix.
_DISK_UNWRITABLE_ERRNOS = frozenset({errno.ENOSPC, errno.EDQUOT, errno.EROFS})


def _disk_unwritable(err: BaseException) -> bool:
    """
    Return whether ``err`` or an error it was raised from is a disk error.

    Home Assistant's store wraps the ``OSError`` of a failed write in its own
    error, which ``SmartPlantsStore`` wraps again, so the chain is walked.
    """
    seen: set[int] = set()
    current: BaseException | None = err
    while current is not None and id(current) not in seen:
        seen.add(id(current))
        if isinstance(current, OSError) and current.errno in _DISK_UNWRITABLE_ERRNOS:
            return True
        current = current.__cause__ or current.__context__
    return False


def _without_image_operations(
    operations: tuple[PendingOperation, ...], plant_id: str
) -> tuple[PendingOperation, ...]:
    """
    Drop the unfinished photo operations of ``plant_id``.

    A photo operation stays pending when its final save fails. The plant
    record still shows the photo from before it, and the next photo change
    starts from that record, so it supersedes the unfinished operation.
    Replaying the older one later would bring back a photo the user
    already replaced or removed. A file the dropped operation wrote is no
    longer referenced and is removed by orphan cleanup.
    """
    return tuple(
        op
        for op in operations
        if op.plant_id != plant_id or op.kind not in _IMAGE_OPERATION_KINDS
    )


def _without_area_operations(
    operations: tuple[PendingOperation, ...], plant_id: str
) -> tuple[PendingOperation, ...]:
    """
    Drop the unfinished area intents of ``plant_id``.

    An area intent stays pending when the save that clears it fails, even
    though the device already moved. A newer area change for the same
    plant supersedes it. Replaying the older one after a restart would
    move the device back to an area the user already left.
    """
    return tuple(
        op for op in operations if op.plant_id != plant_id or op.kind != "update_area"
    )


def _tombstones_with_room(tombstones: tuple[Tombstone, ...]) -> tuple[Tombstone, ...]:
    """
    Return ``tombstones`` with room for one more within the storage limit.

    A tombstone only finishes the cleanup of a plant that is already gone
    from the inventory, so dropping one never loses plant data. Refusing a
    deletion instead would leave the user unable to delete any plant once
    cleanup has failed often enough. The oldest tombstone whose registry
    cleanup is already saved goes first, because only its photo file is
    left, and orphan cleanup removes that file anyway. Otherwise the oldest
    tombstone goes, and its device may stay in the device registry.
    """
    if len(tombstones) < COLLECTION_MAX_COUNT:
        return tombstones
    victim = next(
        (
            tombstone
            for tombstone in tombstones
            if tombstone.payload.get("cleanup_phase") == "registry_persisted"
        ),
        tombstones[0],
    )
    _LOGGER.warning(
        "Smart Plants holds %s deleted plants whose cleanup has not finished; "
        "dropping the oldest cleanup record",
        len(tombstones),
    )
    kept = [tombstone for tombstone in tombstones if tombstone is not victim]
    return _tombstones_with_room(tuple(kept))


_LIFECYCLE_NOTES: dict[str, dict[str, str]] = {
    "en": {"retired": "Retired", "restored": "Restored"},
    "de": {"retired": "Archiviert", "restored": "Wiederhergestellt"},
}


def _lifecycle_note(language: str | None, key: str) -> str:
    """Care note text for a retire or a restore, in the Home Assistant language."""
    texts = _LIFECYCLE_NOTES[
        "de" if (language or "").lower().startswith("de") else "en"
    ]
    return texts[key]


def _free_name(name: str, taken: set[str]) -> str:
    """Return ``name``, or ``name 2``, ``name 3``... when a live plant uses it."""
    if name.casefold() not in taken:
        return name
    for number in range(2, COLLECTION_MAX_COUNT + 2):
        suffix = f" {number}"
        candidate = f"{name[: _NAME_MAX_LEN - len(suffix)].rstrip()}{suffix}"
        if candidate.casefold() not in taken:
            return candidate
    return name


def _snooze_ended(plant: PlantRecord, now: datetime) -> bool:
    return plant.snoozed_until is not None and plant.active_snoozed_until(now) is None


def _validate_snooze_until(value: object, now: datetime) -> str | None:
    """Return a snooze end as a UTC timestamp, or ``None`` to end a snooze."""
    if value is None:
        return None
    if isinstance(value, str):
        if len(value) > _SNOOZE_TIMESTAMP_MAX_LEN or value != value.strip():
            raise SmartPlantsValidationError("until must be an ISO timestamp")
        try:
            value = datetime.fromisoformat(value)
        except ValueError as err:
            raise SmartPlantsValidationError("until must be an ISO timestamp") from err
    if not isinstance(value, datetime):
        raise SmartPlantsValidationError("until must be an ISO timestamp")
    if value.utcoffset() is None:
        raise SmartPlantsValidationError("until requires a time zone offset")
    until = value.astimezone(UTC).replace(microsecond=0)
    if until <= now:
        raise SmartPlantsValidationError("until must be in the future")
    if until > now + SNOOZE_MAX_AHEAD:
        raise SmartPlantsValidationError("until must be at most 366 days ahead")
    return utc_timestamp(until)


PlantChange = Callable[[PlantRecord], PlantRecord]


def care_event_change(
    *,
    kind: str,
    occurred_at: str,
    payload: Mapping[str, Any],
    provenance: str = "manual",
) -> PlantChange:
    """Return a change for ``async_apply_plant_changes`` that logs care."""
    return lambda current: _with_care_event(
        current,
        kind=kind,
        occurred_at=occurred_at,
        payload=payload,
        provenance=provenance,
        task_id=None,
    )[0]


def watering_change(
    *, occurred_at: str, note: str | None, provenance: str = "manual"
) -> PlantChange:
    """Return a change for ``async_apply_plant_changes`` that logs a watering."""

    def change(current: PlantRecord) -> PlantRecord:
        return _with_care_event(
            current,
            kind="watering",
            occurred_at=occurred_at,
            payload={"note": _clean_care_note(note)},
            provenance=provenance,
            task_id=None,
        )[0]

    return change


def complete_task_change(
    task_id: str,
    *,
    occurred_at: str,
    note: str | None,
    provenance: str = "manual",
) -> PlantChange:
    """Return a change for ``async_apply_plant_changes`` that marks a task done."""

    def change(current: PlantRecord) -> PlantRecord:
        kind = kind_for_task_type(_require_care_task(current, task_id).type)
        return _with_care_event(
            current,
            kind=kind,
            occurred_at=occurred_at,
            payload=minimal_care_payload(kind, _clean_care_note(note)),
            provenance=provenance,
            task_id=task_id,
        )[0]

    return change


def skip_task_change(task_id: str) -> PlantChange:
    """Return a change for ``async_apply_plant_changes`` that skips a task."""
    today = _local_today()
    return lambda current: _with_task_change(
        current,
        _require_care_task(current, task_id),
        lambda task: _skipped_task(task, today),
    )


def snooze_change(
    until: datetime | str | None, *, keep_later: bool = False
) -> PlantChange:
    """
    Return a change for ``async_apply_plant_changes`` that sets a snooze.

    With ``keep_later``, a plant already snoozed past ``until`` keeps its end.
    """
    return lambda current: _with_snooze(current, until, keep_later=keep_later)


def restore_snooze_change(until: str | None) -> PlantChange:
    """
    Return a change that puts back an earlier snooze end.

    An end that has passed since ends the snooze instead, so an undo never
    fails because time moved on.
    """

    def change(current: PlantRecord) -> PlantRecord:
        end: str | None = until
        if end is not None and _timestamp_passed(end, dt_util.utcnow()):
            end = None
        return _with_snooze(current, end)

    return change


def restore_snooze_if_unchanged(
    until: str | None, *, expected: str | None, on_skip: Callable[[], None]
) -> PlantChange:
    """
    Return a change that undoes a snooze change unless the plant moved on.

    ``expected`` is the end the undone change set. A plant whose end is a
    different one now was snoozed or resumed since; it keeps that end and
    ``on_skip`` is called. An expected end that has passed and been cleared
    counts as unchanged only when the end to restore has passed too, so the
    undo changes nothing; a snooze resumed on purpose never comes back.
    """
    restore = restore_snooze_change(until)

    def change(current: PlantRecord) -> PlantRecord:
        if not _same_snooze_end(current.snoozed_until, expected, until):
            on_skip()
            return current
        return restore(current)

    return change


def _same_snooze_end(
    current: str | None, expected: str | None, restoring: str | None
) -> bool:
    """Return whether a stored snooze end is ``expected``, compared as instants."""
    if current is None and expected is not None:
        now = dt_util.utcnow()
        return _timestamp_passed(expected, now) and (
            restoring is None or _timestamp_passed(restoring, now)
        )
    if current is None or expected is None:
        return current == expected
    try:
        return datetime.fromisoformat(current) == datetime.fromisoformat(expected)
    except ValueError:
        return current == expected


def _timestamp_passed(value: str, now: datetime) -> bool:
    """Return whether an ISO timestamp with an offset lies at or before ``now``."""
    try:
        parsed = datetime.fromisoformat(value)
    except ValueError:
        # Not a timestamp; the snooze validation reports it.
        return False
    return parsed.utcoffset() is not None and parsed <= now


def _clean_care_note(note: str | None) -> str | None:
    try:
        return clean_note(note)
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err


def _with_care_event(  # noqa: PLR0913
    current: PlantRecord,
    *,
    kind: str,
    occurred_at: str,
    payload: Mapping[str, Any],
    provenance: str,
    task_id: str | None,
    replace_detected: bool = True,
) -> tuple[PlantRecord, CareEvent]:
    """Return the plant with a validated care event appended, and the event."""
    if provenance not in CARE_PROVENANCES:
        raise SmartPlantsValidationError("care event provenance is not supported")
    if task_id is not None:
        task = _require_care_task(current, task_id)
        if kind_for_task_type(task.type) != kind:
            raise SmartPlantsValidationError(
                "care event kind does not match the care task"
            )
    event = _build_care_event(
        kind=kind,
        occurred_at=occurred_at,
        payload=payload,
        provenance=provenance,
        task_id=task_id,
    )
    # Every way of logging a watering (the panel, the card, the Watered
    # button and the log_care action) passes here, so each replaces a
    # detected watering the same way.
    base = current
    if replace_detected and event.kind == "watering" and event.provenance != "sensor":
        base, event = _without_detected_watering(current, event)
    updated = base.with_next_revision(**_care_append_changes(base, event))
    return updated, event


def _with_task_change(
    current: PlantRecord, task: CareTask, change: Callable[[CareTask], CareTask]
) -> PlantRecord:
    replacement = change(task)
    return current.with_next_revision(
        care_tasks=_checked_tasks(
            tuple(
                replacement if item.id == task.id else item
                for item in current.care_tasks
            )
        )
    )


def _skipped_task(task: CareTask, today: str) -> CareTask:
    if isinstance(task.schedule, ReadingSchedule):
        raise SmartPlantsValidationError(
            "a care task that follows a sensor reading cannot be skipped; "
            "mark it as done instead"
        )
    return replace(task, last_skipped_on=today)


def _with_snooze(
    current: PlantRecord, until: datetime | str | None, *, keep_later: bool = False
) -> PlantRecord:
    """Return the plant with a new snooze end, or unchanged if it is the same."""
    snoozed_until = _validate_snooze_until(until, dt_util.utcnow())
    if snoozed_until is not None and current.lifecycle_state != "active":
        raise SmartPlantsValidationError("a disabled plant cannot be snoozed")
    if snoozed_until == current.snoozed_until:
        return current
    if (
        keep_later
        and snoozed_until is not None
        and current.snoozed_until is not None
        and parse_utc_timestamp(current.snoozed_until, "snoozed_until")
        > parse_utc_timestamp(snoozed_until, "snoozed_until")
    ):
        return current
    return current.with_next_revision(snoozed_until=snoozed_until)


def _local_today() -> str:
    return dt_util.now().date().isoformat()


def _local_iso(timestamp: str) -> str:
    """
    Return a UTC timestamp in the Home Assistant time zone.

    A care entry's local date comes from the offset of its time, so entries
    Smart Plants writes itself need local time to land on the right day.
    """
    return dt_util.as_local(parse_utc_timestamp(timestamp, "timestamp")).isoformat()


def _require_care_task(plant: PlantRecord, task_id: object) -> CareTask:
    task = plant.care_task(task_id) if isinstance(task_id, str) else None
    if task is None:
        raise SmartPlantsValidationError("care task not found")
    return task


def _checked_tasks(tasks: tuple[CareTask, ...]) -> tuple[CareTask, ...]:
    try:
        validate_care_tasks(tasks)
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err
    return tasks


def _clean_task_text(value: object) -> object:
    """Trim submitted task text; blank text means "not set"."""
    if isinstance(value, str):
        return value.strip() or None
    return value


def _validate_task_name(task_type: str, name: object) -> str | None:
    try:
        return validate_care_task_name(task_type, _clean_task_text(name))
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err


def _validate_task_instructions(value: object) -> str | None:
    try:
        return validate_care_task_instructions(_clean_task_text(value))
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err


def _validate_task_schedule(
    value: object,
) -> IntervalSchedule | YearlySchedule | ReadingSchedule:
    try:
        return parse_care_schedule(dict(value) if isinstance(value, Mapping) else value)
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err


def _validate_past_date(value: object, field_name: str) -> str | None:
    if value is None:
        return None
    try:
        result = require_iso_date(value, field_name)
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err
    if result > _local_today():
        raise SmartPlantsValidationError(f"{field_name} cannot be in the future")
    return result


def _check_care_time(occurred_at: str) -> None:
    """Refuse a care time that is no time or lies in the future, by itself."""
    try:
        occurred = parse_occurred_at(occurred_at)
    except (TypeError, ValueError) as err:
        raise SmartPlantsCareTimeError(str(err)) from err
    now = parse_utc_timestamp(_utcnow_iso(), "now")
    if occurred.astimezone(UTC) > now + CARE_CLOCK_SKEW:
        raise SmartPlantsCareTimeError("care event cannot be in the future")


def _build_care_event(  # noqa: PLR0913
    *,
    kind: str,
    occurred_at: str,
    payload: Mapping[str, Any],
    provenance: str,
    task_id: str | None,
    existing: CareEvent | None = None,
    photos: tuple[str, ...] = (),
) -> CareEvent:
    """
    Validate a new or edited care event; edits keep identity and creation.

    ``photos`` names the photos a new event starts with; an edit keeps those
    of ``existing``.
    """
    try:
        occurred = parse_occurred_at(occurred_at)
        now = _utcnow_iso()
        now_at = parse_utc_timestamp(now, "now")
        if occurred.astimezone(UTC) > now_at + CARE_CLOCK_SKEW:
            raise SmartPlantsValidationError("care event cannot be in the future")
        # The panel stamps quick actions with the browser's clock, which can run
        # slightly ahead of the server's. Such an event means "now": store the
        # server's time in the caller's offset so the local date stays theirs.
        if occurred.astimezone(UTC) > now_at:
            occurred = now_at.astimezone(occurred.tzinfo).replace(microsecond=0)
            occurred_at = occurred.isoformat()
        stored: dict[str, Any] = {
            "schema_version": 2,
            "id": existing.id if existing is not None else str(uuid4()),
            "kind": kind,
            "provenance": provenance,
            "task_id": task_id,
            "occurred_at": occurred_at,
            "local_date": occurred.date().isoformat(),
            "created_at": existing.created_at if existing is not None else now,
            "updated_at": now,
            "payload": dict(payload),
        }
        # An edit keeps the entry's photos, also when its kind changes.
        if existing is not None and existing.photos:
            stored["photos"] = list(existing.photos)
        elif existing is None and photos:
            stored["photos"] = list(photos)
        event = CareEvent.from_storage(stored)
    except (TypeError, ValueError) as err:
        raise SmartPlantsValidationError(str(err)) from err
    return event


def _care_event_with_photos(event: CareEvent, photos: tuple[str, ...]) -> CareEvent:
    """Return ``event`` naming ``photos``, validated as stored."""
    stored = event.as_storage()
    stored.pop("photos", None)
    if photos:
        stored["photos"] = list(photos)
    now = _utcnow_iso()
    # A clock set back must not make the entry look changed before it was.
    if parse_utc_timestamp(now, "now") > parse_utc_timestamp(
        event.updated_at, "updated_at"
    ):
        stored["updated_at"] = now
    try:
        return CareEvent.from_storage(stored)
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err


def _replace_event(
    events: tuple[CareEvent, ...], edited: CareEvent
) -> tuple[CareEvent, ...]:
    return tuple(edited if event.id == edited.id else event for event in events)


def _describe_stored_care_photo(
    photos_dir: Any, plant_id: str, photo_id: str
) -> CarePhotoMeta:
    """
    Rebuild the metadata of a stored care photo from its file. Blocking.

    The upload time is not in the file; the time the file was written is
    the closest record of it.
    """
    data = read_care_photo(photos_dir, plant_id, photo_id)
    width, height, thumbhash = describe_care_photo(data)
    path = photos_dir / care_plant_dirname(plant_id) / photo_id
    written = datetime.fromtimestamp(path.stat().st_mtime, UTC).replace(microsecond=0)
    return CarePhotoMeta(
        w=width,
        h=height,
        thumbhash=thumbhash,
        added_at=utc_timestamp(written),
        v=content_hash(data),
    )


def _validate_watering_detection(value: object) -> bool | None:
    """Return a plant's watering detection choice: on, off or None for placement."""
    if value is not None and not isinstance(value, bool):
        raise SmartPlantsValidationError("watering_detection must be a boolean or null")
    return value


def _without_detected_watering(
    current: PlantRecord, event: CareEvent
) -> tuple[PlantRecord, CareEvent]:
    """
    Return the plant without the detected watering a logged one replaces.

    A watering logged within the detector's quiet time of one Smart Plants
    detected is the same watering, so the logged ``event``, with its time
    and note, takes the detected one's place instead of adding a second.
    One entry stands for one watering: with two detected waterings in reach,
    only the one closest in time is replaced, the later one when both are
    equally close.
    A note the user added to the detected watering moves to ``event`` when
    that has none of its own; otherwise the note of ``event`` wins.
    The photos of the replaced watering move to ``event``, which is returned
    with them. Photo files and metadata belong to the plant and the photo id,
    not to the entry, so they stay where they are. A detected watering whose
    photos no longer fit within ``CARE_PHOTO_MAX_PER_ENTRY`` stays as it is
    instead of being split.
    """
    when = dt_util.parse_datetime(event.occurred_at)
    if when is None:
        return current, event
    in_reach = [
        (abs(when - detected), -detected.timestamp(), index)
        for index, existing in enumerate(current.care_events)
        if existing.kind == "watering"
        and existing.provenance == "sensor"
        and (detected := dt_util.parse_datetime(existing.occurred_at)) is not None
        and abs(when - detected) < DETECTION_QUIET
    ]
    if not in_reach:
        return current, event
    closest = min(in_reach)[2]
    replaced = current.care_events[closest]
    if len(event.photos) + len(replaced.photos) > CARE_PHOTO_MAX_PER_ENTRY:
        return current, event
    if event.note is None and replaced.note is not None:
        event = replace(event, payload={**event.payload, "note": replaced.note})
    if replaced.photos:
        event = _care_event_with_photos(event, (*event.photos, *replaced.photos))
    kept = tuple(
        existing
        for index, existing in enumerate(current.care_events)
        if index != closest
    )
    return replace(current, care_events=kept), event


def _care_append_changes(current: PlantRecord, event: CareEvent) -> dict[str, Any]:
    """
    Return the record changes that append ``event`` to a plant's history.

    A full history drops one old event first instead of refusing the new one.
    Tasks the new event completes move ``last_done_at`` forward; a dropped
    event never moves it back.
    """
    events = (*rotate_for_append(current.care_events), event)
    tasks = tuple(
        _later_done(task, newest_matching_occurred_at(task, events))
        if task_matches_event(task, event)
        else task
        for task in current.care_tasks
    )
    return {"care_events": events, "care_tasks": tasks}


def _later_done(task: CareTask, candidate: str | None) -> CareTask:
    if candidate is None:
        return task
    if task.last_done_at is not None and parse_utc_timestamp(
        task.last_done_at, "last_done_at"
    ) >= parse_utc_timestamp(candidate, "last_done_at"):
        return task
    return replace(task, last_done_at=candidate)


def _recompute_last_done(
    tasks: tuple[CareTask, ...],
    events: tuple[CareEvent, ...],
    changed: tuple[CareEvent, ...],
) -> tuple[CareTask, ...]:
    """Recompute ``last_done_at`` for tasks an edited or deleted event touched."""
    return tuple(
        replace(task, last_done_at=newest_matching_occurred_at(task, events))
        if any(task_matches_event(task, event) for event in changed)
        else task
        for task in tasks
    )


def _validate_primary_shape(primary_entity_id: object) -> None:
    if primary_entity_id is not None and (
        not isinstance(primary_entity_id, str) or not primary_entity_id
    ):
        raise SmartPlantsValidationError(
            "primary_entity_id must be a non-empty string or null"
        )


def _single_source_primary(
    sources: Sequence[SensorSource], primary_entity_id: str | None
) -> str | None:
    """
    Return the primary to store with ``sources``.

    A role's only source becomes its primary when none is set. The ``primary``
    aggregation gives no value without one, so a single working sensor would
    otherwise never report. With several sources the primary stays the
    user's choice, and nothing picks or replaces it automatically.
    """
    if primary_entity_id is None and len(sources) == 1:
        return sources[0].entity_id
    return primary_entity_id


def _already_assigned(source: SensorSource, assigned: Iterable[SensorSource]) -> bool:
    """Whether ``assigned`` holds ``source``, by registry id when it has one."""
    return any(
        source.registry_id == stored.registry_id
        if stored.registry_id is not None
        else source.entity_id == stored.entity_id
        for stored in assigned
    )


def _validate_role_aggregation(
    definition: RoleDefinition, aggregation: object
) -> Callable[[Any, str], Any]:
    """Validate ``aggregation`` for ``definition`` and return its replacer."""
    role = definition.key
    replace_aggregation = definition.replace_aggregation
    if replace_aggregation is None:
        raise SmartPlantsValidationError(f"role {role!r} does not accept aggregation")
    if aggregation not in definition.aggregations:
        raise SmartPlantsValidationError(
            f"{role} aggregation {aggregation!r} is not supported"
        )
    return replace_aggregation


def _validate_role_stale_after(
    definition: RoleDefinition, stale_after_seconds: object
) -> Callable[[Any, int], Any]:
    """Validate ``stale_after_seconds`` for ``definition`` and return its replacer."""
    role = definition.key
    replace_stale_after = definition.replace_stale_after
    if replace_stale_after is None:
        raise SmartPlantsValidationError(
            f"role {role!r} does not accept staleness configuration"
        )
    stale_range = definition.stale_after_range
    if stale_range is None:
        raise SmartPlantsValidationError(f"role {role!r} has no staleness range")
    if (
        isinstance(stale_after_seconds, bool)
        or not isinstance(stale_after_seconds, int)
        or stale_after_seconds < stale_range[0]
        or stale_after_seconds > stale_range[1]
    ):
        raise SmartPlantsValidationError(
            "stale_after_seconds must be an integer within "
            f"[{stale_range[0]}, {stale_range[1]}]"
        )
    return replace_stale_after


def _validate_name(name: object) -> str:
    if not isinstance(name, str):
        raise SmartPlantsValidationError("plant name must be a string")
    cleaned = name.strip()
    if not cleaned:
        raise SmartPlantsValidationError("plant name must not be empty")
    if len(cleaned) > _NAME_MAX_LEN:
        raise SmartPlantsValidationError(
            f"plant name must be at most {_NAME_MAX_LEN} characters"
        )
    return cleaned


def _validate_tags(tags: object) -> tuple[str, ...]:
    if isinstance(tags, str) or not isinstance(tags, Iterable):
        raise SmartPlantsValidationError("plant tags must be an iterable of strings")
    cleaned: list[str] = []
    seen: set[str] = set()
    for tag in tags:
        if not isinstance(tag, str):
            raise SmartPlantsValidationError("plant tags must be strings")
        value = tag.strip()
        if not value:
            raise SmartPlantsValidationError("plant tags must not be empty")
        if len(value) > _TAG_MAX_LEN:
            raise SmartPlantsValidationError(
                f"plant tag {value!r} exceeds {_TAG_MAX_LEN} characters"
            )
        if value in seen:
            raise SmartPlantsValidationError(f"duplicate plant tag {value!r}")
        seen.add(value)
        cleaned.append(value)
    return tuple(cleaned)


def _validate_optional_short_string(
    value: object, field_name: str, max_len: int
) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise SmartPlantsValidationError(f"plant {field_name} must be a string")
    cleaned = value.strip()
    if not cleaned:
        raise SmartPlantsValidationError(f"plant {field_name} must not be empty")
    if len(cleaned) > max_len:
        raise SmartPlantsValidationError(
            f"plant {field_name} must be at most {max_len} characters"
        )
    return cleaned


def _validate_optional_area_id(value: object) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise SmartPlantsValidationError("plant area_id must be a string")
    cleaned = value.strip()
    if not cleaned:
        raise SmartPlantsValidationError("plant area_id must not be empty")
    if len(cleaned) > _AREA_ID_MAX_LEN:
        raise SmartPlantsValidationError(
            f"plant area_id must be at most {_AREA_ID_MAX_LEN} characters"
        )
    return cleaned


def _validate_plant_id(value: object) -> str:
    if not isinstance(value, str):
        raise SmartPlantsValidationError("plant_id must be a string")
    if value != value.strip() or not value:
        raise SmartPlantsValidationError(
            "plant_id must be non-empty without surrounding whitespace"
        )
    if len(value) > _NAME_MAX_LEN:
        raise SmartPlantsValidationError(
            f"plant_id must be at most {_NAME_MAX_LEN} characters"
        )
    return value


def _validate_species(
    value: object, *, allow_provider: bool = False
) -> PlantSpecies | None:
    if value is None:
        return None
    if not isinstance(value, PlantSpecies):
        raise SmartPlantsValidationError("plant species must be a PlantSpecies")
    if value.snapshot.source_status == "provider" and not allow_provider:
        raise SmartPlantsValidationError(
            "provider species must be accepted through the preview workflow"
        )
    try:
        return PlantSpecies.from_storage(value.as_storage())
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err


def _winter_state(plant: PlantRecord, today: date) -> str | None:
    """Return why ``plant``'s winter values apply today, or ``None``."""
    if plant.winter_thresholds is None:
        return None
    return winter_reason(plant, today)


def _local_date() -> date:
    """Return today's date in Home Assistant's time zone."""
    return dt_util.now().date()


def _validate_placement(value: object) -> PlantPlacement | None:
    if value is None:
        return None
    if not isinstance(value, PlantPlacement):
        raise SmartPlantsValidationError("plant placement must be a PlantPlacement")
    try:
        return PlantPlacement.from_storage(value.as_storage())
    except ValueError as err:
        raise SmartPlantsValidationError(str(err)) from err


def _apply_rename_to_plant(
    plant: PlantRecord,
    *,
    registry_id: str | None,
    old_entity_id: str,
    new_entity_id: str,
) -> PlantRecord | None:
    """
    Return an updated PlantRecord if the rename touched any moisture source.

    A registered source matches by ``registry_id`` (strongest guarantee).
    An unregistered source (``registry_id is None`` on the stored record)
    matches only when ``old_entity_id`` matches the stored entity_id, per
    the documented weaker guarantee. Returns ``None`` when nothing on the
    plant needs to change so the manager can skip a wasted publish.
    """
    updated = plant
    changed_any = False
    for definition in role_definitions():
        config = definition.config_for(updated)
        sources = getattr(config, "sources", None)
        primary_entity_id = getattr(config, "primary_entity_id", None)
        if sources is None:
            continue
        primary_source = next(
            (source for source in sources if source.entity_id == primary_entity_id),
            None,
        )
        primary_key = (
            primary_source.registry_id or primary_source.entity_id
            if primary_source is not None
            else None
        )
        changed = False
        new_sources: list[SensorSource] = []
        matched_registry_id: str | None = None
        for source in sources:
            matches = (
                registry_id is not None and source.registry_id == registry_id
            ) or (
                source.registry_id is None
                and registry_id is None
                and source.entity_id == old_entity_id
            )
            if matches and source.entity_id != new_entity_id:
                new_sources.append(replace(source, entity_id=new_entity_id))
                matched_registry_id = source.registry_id
                changed = True
            else:
                new_sources.append(source)
        if not changed:
            continue
        if matched_registry_id is not None:
            # The registry UUID owns its canonical destination. A weaker
            # entity-id-only assignment at that destination is removed rather
            # than leaving duplicate IDs or following the renamed UUID at its
            # stale old ID.
            new_sources = [
                source
                for source in new_sources
                if source.entity_id != new_entity_id
                or source.registry_id == matched_registry_id
            ]
        if primary_key is not None:
            primary_entity_id = next(
                (
                    source.entity_id
                    for source in new_sources
                    if (source.registry_id or source.entity_id) == primary_key
                ),
                None,
            )
        updated = updated.with_role_config(
            definition.key,
            definition.replace_sources(
                config,
                tuple(new_sources),
                _single_source_primary(new_sources, primary_entity_id),
            )
            if definition.replace_sources is not None
            else config,
        )
        changed_any = True
    return updated.with_next_revision() if changed_any else None


def _canonicalize_plant_sources(
    plant: PlantRecord, registry: Any
) -> PlantRecord | None:
    """
    Canonicalize UUID-backed IDs without corrupting collision cases.

    Also gives a role whose only source is not its primary that source as
    primary. Earlier versions could store that state, in which the
    ``primary`` aggregation never has a value.
    """
    updated = plant
    changed_any = False
    for definition in role_definitions():
        config = definition.config_for(updated)
        configured_sources = getattr(config, "sources", None)
        if configured_sources is None:
            continue
        primary = next(
            (
                source
                for source in configured_sources
                if source.entity_id == getattr(config, "primary_entity_id", None)
            ),
            None,
        )
        primary_key = primary.registry_id or primary.entity_id if primary else None
        sources: list[SensorSource] = []
        resolved: list[bool] = []
        changed = False
        for source in configured_sources:
            entry = (
                registry.async_get(source.registry_id) if source.registry_id else None
            )
            canonical = (
                SensorSource(entity_id=entry.entity_id, registry_id=entry.id)
                if entry is not None
                else source
            )
            changed |= canonical != source
            sources.append(canonical)
            resolved.append(entry is not None)
        if not changed:
            stored_primary = getattr(config, "primary_entity_id", None)
            repaired = _single_source_primary(configured_sources, stored_primary)
            if repaired != stored_primary and definition.replace_sources is not None:
                updated = updated.with_role_config(
                    definition.key,
                    definition.replace_sources(
                        config, tuple(configured_sources), repaired
                    ),
                )
                changed_any = True
            continue
        deduplicated: list[SensorSource] = []
        deduplicated_resolved: list[bool] = []
        for source, is_resolved in zip(sources, resolved, strict=True):
            collision = next(
                (
                    index
                    for index, existing in enumerate(deduplicated)
                    if existing.entity_id == source.entity_id
                ),
                None,
            )
            if collision is None:
                deduplicated.append(source)
                deduplicated_resolved.append(is_resolved)
            elif is_resolved and not deduplicated_resolved[collision]:
                deduplicated[collision] = source
                deduplicated_resolved[collision] = True
        sources = deduplicated
        primary_entity_id = next(
            (
                source.entity_id
                for source in sources
                if (source.registry_id or source.entity_id) == primary_key
            ),
            None,
        )
        updated = updated.with_role_config(
            definition.key,
            definition.replace_sources(
                config,
                tuple(sources),
                _single_source_primary(sources, primary_entity_id),
            )
            if definition.replace_sources is not None
            else config,
        )
        changed_any = True
    return updated.with_next_revision() if changed_any else None


def _is_image_still_referenced(
    image_id: str,
    snapshot: InventorySnapshot,
    *,
    exclude_plant_id: str,
) -> bool:
    """
    Return True if a live plant other than ``exclude_plant_id`` still
    holds ``image_id`` on its record.

    Used at delete time so a shared/reused image id — which the
    reconciler's cross-record validation would also refuse to unlink —
    survives here on the happy path too.
    """  # noqa: D205
    for other_id, other in snapshot.plants.items():
        if other_id == exclude_plant_id:
            continue
        if other.image is not None and other.image.id == image_id:
            return True
    if image_id in archived_image_ids(
        record
        for record_id, record in snapshot.archived_plants.items()
        if record_id != exclude_plant_id
    ):
        return True
    for operation in snapshot.pending_operations:
        if operation.plant_id == exclude_plant_id:
            continue
        if operation.kind not in ("create_image", "replace_image"):
            continue
        new_image = operation.payload.get("new_image")
        if isinstance(new_image, Mapping) and new_image.get("id") == image_id:
            return True
    return False


_TIMESTAMP_MAX_LEN = 64


def _validate_optional_iso_timestamp(value: object, field_name: str) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str) or not value:
        raise SmartPlantsValidationError(f"plant {field_name} must be a string")
    if len(value) > _TIMESTAMP_MAX_LEN:
        raise SmartPlantsValidationError(
            f"plant {field_name} must be at most {_TIMESTAMP_MAX_LEN} characters"
        )
    # Reject anything ``datetime.fromisoformat`` can't parse: this catches
    # arbitrary strings the frontend might send by mistake (localized
    # date-picker output, "today", numeric epoch strings) before the value
    # is persisted and read back by every consumer that assumes an ISO
    # 8601 shape. Python 3.11+ accepts the trailing ``Z`` designator
    # natively so no normalization is needed here.
    try:
        datetime.fromisoformat(value)
    except ValueError as err:
        raise SmartPlantsValidationError(
            f"plant {field_name} must be an ISO 8601 timestamp"
        ) from err
    return value


def _validate_acquired_at(value: object) -> str | None:
    cleaned = _validate_optional_iso_timestamp(value, "acquired_at")
    return None if cleaned is None else normalize_acquired_at(cleaned)
