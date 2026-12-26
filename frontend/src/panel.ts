import { displayField, displayNumber, displayUnit, sourceField } from "./temperature.js";
import { LitElement, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import type { PropertyValues } from "lit";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import { api, ApiError } from "./api.js";
import type { UpdatePlantInput } from "./api.js";
import { aggregationLabel, areaEditor, moistureEditor, placementLabel, roleSourcesEditor, selectField, siteDetailsEditor, snapshotView, textField, wateringDetectionText } from "./editors.js";
import { createLocalizer, isMessageKey } from "./localize.js";
import type { Localizer, MessageKey } from "./localize.js";
import { CO2_STRESS_BUILTIN_DEFAULTS, CO2_STRESS_KEYS, CONDUCTIVITY_STRESS_BUILTIN_DEFAULTS, CONDUCTIVITY_STRESS_KEYS, HUMIDITY_STRESS_BUILTIN_DEFAULTS, HUMIDITY_STRESS_KEYS, LOW_BATTERY_STRESS_BUILTIN_DEFAULTS, LOW_BATTERY_STRESS_KEYS, LOW_LIGHT_STRESS_BUILTIN_DEFAULTS, LOW_LIGHT_STRESS_KEYS, ROLE_SOURCE_SPECS, SOIL_TEMPERATURE_STRESS_BUILTIN_DEFAULTS, SOIL_TEMPERATURE_STRESS_KEYS, TEMPERATURE_STRESS_BUILTIN_DEFAULTS, TEMPERATURE_STRESS_KEYS, THRESHOLD_RULES, asksForRain, builtin, canonicalMoisture, canonicalRoleSources, co2StressInput, conductivityStressInput, confidenceGloss, confidenceLabel, contributorLabel, detectsWaterings, effectiveThresholds, humidityStressInput, invalidThresholdKeys, keys, lowBatteryInput, lowLightInput, manualSpecies, missingMainSensor, moistureInput, moistureRole, moistureTargetErrors, movedTo, placements, plantDevice, problemBinaries, rainExposure, rainReach, resolveSource, roleSourceConfig, roleSourceInput, roleSourceSpec, shownPlacement, soilTemperatureStressInput, speciesCommonName, tags, temperatureStressInput, validateCo2StressOverrides, validateConductivityStressOverrides, validateHumidityStressOverrides, validateLowBatteryOverrides, validateLowLightOverrides, validateMoisture, validateRoleSources, validateSoilTemperatureStressOverrides, validateTaxonomy, validateTemperatureStressOverrides } from "./model.js";
import type { ProblemBinaryRole, SourceRole } from "./model.js";
import "./components/index.js";
import { fadeIn, reducedMotion } from "./components/motion.js";
import "./components/sp-care-sheet.js";
import { sheetLayout } from "./components/sp-care-sheet.js";
import { photoRetryAt } from "./photo-retry.js";
import { photoQueue } from "./photo-queue.js";
import { PhotoSource, announcedProgress, carePhotoError, freeMegabytes, lowDiskOverride, multiplePickAllowed, newPhotoKey, parseCarePhotoLimits, photoCount, stopsUploads, touchScreen } from "./care-photos.js";
import { carePhotoStyles, renderPhotoPicker, renderRecentThumb, renderThumbGrid } from "./views/care-photos.js";
import type { PickedPhoto } from "./views/care-photos.js";
import "./components/sp-photo-viewer.js";
import type { PhotoRemoveDetail, ViewerCloseDetail, ViewerItem } from "./components/sp-photo-viewer.js";
import { renderCareTimeline, timelineStyles } from "./views/care-timeline.js";
import { TimelineWidth } from "./timeline-width.js";
import { ageLabel, ageText, timelinePhotos } from "./timeline-model.js";
import "./components/sp-photo-review.js";
import type { ReviewCropDetail, ReviewItem } from "./components/sp-photo-review.js";
import "./components/sp-photo-crop.js";
import type { CropApplyDetail } from "./components/sp-photo-crop.js";
import { sameCrop } from "./crop-geometry.js";
import type { PhotoCrop } from "./crop-geometry.js";
import type { CarePhotoResult } from "./api.js";
import { skeletonStyles, switchStyles, themeFallbacks } from "./components/shared-styles.js";
import { isDefined } from "./ha-elements.js";
import { chipText, lastWatering } from "./overview-model.js";
import { READING_ROLES, ROLE_META, formatValue, isReadingRole, readingLabel, relativeTime } from "./status.js";
import type { ReadingRole } from "./status.js";
import { RANGE_SPECS, isHistoryRange } from "./history-model.js";
import type { HistoryPoint, HistoryRange } from "./history-model.js";
import { CARE_ICONS, CARE_KINDS, DETAIL_SECTIONS, SECTION_LABELS, careDetails, expander, formatDuration, friendlyName, headerReason, readingPhrase, plantStyles, readingsInOrder, renderHistoryCard, renderKeyReadings, renderReadingRow, reportedAt } from "./views/plant.js";
import type { DetailSection, HistoryStale, HistoryStatus } from "./views/plant.js";
import { TASK_KINDS, careOnlyChange, shortDate, draftFromTask, dueTasks, localDate, matchingTask, mergeTaskChanges, pickMonth, rebaseTaskDraft, presetDraft, restDraft, restTaskChanges, suggestionDraft, summaryName, taskChip, taskEntityUniqueIds, taskName, validateDraft, validateRest } from "./care-plan.js";
import type { RestDraft, TaskDraft } from "./care-plan.js";
import { carePlanStyles, renderAutomate, renderCarePlan, renderRestEditor, renderTaskEditor, taskEditorTitle } from "./views/care-plan.js";
import type { AutomateRow, TaskAction, TaskEditorState } from "./views/care-plan.js";

// Per-role editable-threshold configuration. Adding a role here + wiring
// _persistedOverrides + validator + seeder registers a reviewed editor.
interface ThresholdEditorSpec {
  readonly problemRole: ProblemBinaryRole;   // the stress-binary role name (edit target)
  readonly configRole: string;               // the config-owner role name (WebSocket payload)
  readonly keys: readonly string[];
  readonly defaults: Record<string, number>;
  readonly unit: string;
  readonly min: string;
  readonly max: string;
  readonly step: string;
  readonly labels: Record<string, MessageKey>;   // per-key label, `{unit}` placeholder
  // `defaults` are the role's inherited values, which a species can supply.
  readonly validate: (input: Record<string, string>, l: Localizer, defaults: Record<string, number>) => { values: Record<string, number | null>; error: string | null };
  readonly seed: (persisted: Partial<Record<string, number | null>> | null | undefined) => Record<string, string>;
}
const THRESHOLD_EDITORS: readonly ThresholdEditorSpec[] = [
  {
    problemRole: "temperature_stress",
    configRole: "temperature",
    keys: TEMPERATURE_STRESS_KEYS,
    defaults: TEMPERATURE_STRESS_BUILTIN_DEFAULTS,
    unit: "°C",
    min: "-40", max: "80", step: "0.1",
    labels: { cold_threshold_celsius: "threshold_field.cold_trigger", cold_clear_celsius: "threshold_field.cold_clear", hot_clear_celsius: "threshold_field.hot_clear", hot_threshold_celsius: "threshold_field.hot_trigger" },
    validate: (input, l, defaults) => validateTemperatureStressOverrides(input as never, l, defaults),
    seed: persisted => temperatureStressInput(persisted as never),
  },
  {
    problemRole: "humidity_stress",
    configRole: "humidity",
    keys: HUMIDITY_STRESS_KEYS,
    defaults: HUMIDITY_STRESS_BUILTIN_DEFAULTS,
    unit: "%",
    min: "0", max: "100", step: "0.1",
    labels: { dry_threshold_percent: "threshold_field.dry_trigger", dry_clear_percent: "threshold_field.dry_clear", damp_clear_percent: "threshold_field.damp_clear", damp_threshold_percent: "threshold_field.damp_trigger" },
    validate: (input, l, defaults) => validateHumidityStressOverrides(input as never, l, defaults),
    seed: persisted => humidityStressInput(persisted as never),
  },
  {
    problemRole: "conductivity_stress",
    configRole: "conductivity",
    keys: CONDUCTIVITY_STRESS_KEYS,
    defaults: CONDUCTIVITY_STRESS_BUILTIN_DEFAULTS,
    unit: "µS/cm",
    min: "0", max: "10000", step: "0.1",
    labels: { low_threshold_micro_siemens_per_cm: "threshold_field.low_trigger", low_clear_micro_siemens_per_cm: "threshold_field.low_clear", high_clear_micro_siemens_per_cm: "threshold_field.high_clear", high_threshold_micro_siemens_per_cm: "threshold_field.high_trigger" },
    validate: (input, l) => validateConductivityStressOverrides(input as never, l),
    seed: persisted => conductivityStressInput(persisted as never),
  },
  {
    problemRole: "co2_stress",
    configRole: "co2",
    keys: CO2_STRESS_KEYS,
    defaults: CO2_STRESS_BUILTIN_DEFAULTS,
    unit: "ppm",
    min: "0", max: "10000", step: "1",
    labels: { threshold_ppm: "threshold_field.high_trigger", clear_ppm: "threshold_field.high_clear" },
    validate: (input, l) => validateCo2StressOverrides(input as never, l),
    seed: persisted => co2StressInput(persisted as never),
  },
  {
    problemRole: "soil_temperature_stress",
    configRole: "soil_temperature",
    keys: SOIL_TEMPERATURE_STRESS_KEYS,
    defaults: SOIL_TEMPERATURE_STRESS_BUILTIN_DEFAULTS,
    unit: "°C",
    min: "-20", max: "60", step: "0.1",
    labels: { cold_threshold_celsius: "threshold_field.cold_trigger", cold_clear_celsius: "threshold_field.cold_clear", hot_clear_celsius: "threshold_field.hot_clear", hot_threshold_celsius: "threshold_field.hot_trigger" },
    validate: (input, l) => validateSoilTemperatureStressOverrides(input as never, l),
    seed: persisted => soilTemperatureStressInput(persisted as never),
  },
  {
    problemRole: "low_battery",
    configRole: "battery",
    keys: LOW_BATTERY_STRESS_KEYS,
    defaults: LOW_BATTERY_STRESS_BUILTIN_DEFAULTS,
    unit: "%",
    min: "0", max: "100", step: "1",
    labels: { threshold_percent: "threshold_field.low_trigger", clear_percent: "threshold_field.low_clear" },
    validate: (input, l) => validateLowBatteryOverrides(input as never, l),
    seed: persisted => lowBatteryInput(persisted as never),
  },
  {
    problemRole: "low_light",
    configRole: "illuminance",
    keys: LOW_LIGHT_STRESS_KEYS,
    defaults: LOW_LIGHT_STRESS_BUILTIN_DEFAULTS,
    unit: "lx",
    min: "0", max: "200000", step: "0.1",
    labels: { target_lux: "threshold_field.target", clear_lux: "threshold_field.clear" },
    validate: (input, l) => validateLowLightOverrides(input as never, l),
    seed: persisted => lowLightInput(persisted as never),
  },
];
const _EDITOR_BY_PROBLEM_ROLE: Record<string, ThresholdEditorSpec> = Object.fromEntries(THRESHOLD_EDITORS.map(spec => [spec.problemRole, spec]));
const MENU_ICON_PATH = "M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z";
const ADD_ICON_PATH = "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2Z";
const BACK_ICON_PATH = "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2Z";
// mdi:bell-check-outline: notifications are set up, not waiting to be read.
const BELL_ICON_PATH = "M17.75 21.16L15 18.16L16.16 17L17.75 18.59L21.34 15L22.5 16.41L17.75 21.16M10 21H12.8C13.04 21.41 13.33 21.79 13.65 22.13C13.29 22.66 12.69 23 12 23C10.9 23 10 22.11 10 21M3 20V19L5 17V11C5 7.9 7.03 5.18 10 4.29V4C10 2.9 10.9 2 12 2C13.11 2 14 2.9 14 4V4.29C16.97 5.18 19 7.9 19 11V12.08L18 12L17 12.08V11C17 8.24 14.76 6 12 6C9.24 6 7 8.24 7 11V18H12C12 18.7 12.12 19.37 12.34 20H3Z";
const ARCHIVE_ICON_PATH = "M21 3H3v6h1v12h16V9h1V3ZM5 5h14v2H5V5Zm1 4h12v10H6V9Zm3 2v2h6v-2H9Z";
// mdi:timeline-clock-outline: the care timeline.
const TIMELINE_ICON_PATH = "M4,2H6V9.17C6.83,9.5 7.42,10.25 7.42,11.17C7.42,12.09 6.83,12.84 6,13.17V22H4V13.17C3.17,12.84 2.58,12.09 2.58,11.17C2.58,10.25 3.17,9.5 4,9.17V2M16,7C19.87,7 23,10.13 23,14C23,17.87 19.87,21 16,21C12.13,21 9,17.87 9,14C9,10.13 12.13,7 16,7M16,9A5,5 0 0,0 11,14A5,5 0 0,0 16,19A5,5 0 0,0 21,14A5,5 0 0,0 16,9M15,10.5H16.5V13.75L18.5,14.94L17.75,16.17L15,14.5V10.5Z";
const SIDEBAR_ICON_PATH = "M3 6h18v2H3V6Zm0 5h18v2H3v-2Zm0 5h18v2H3v-2Z";
// Sections of the plant page that expand and collapse.
type Expandable = "combine" | "troubleshooting" | "other_targets" | "more_details";
type SettingRow = "name" | "area" | "species";
type SensorRole = "moisture" | SourceRole;
type SourceMode = "pick" | "combine";
import { cropPreview, imageAccept, prepareImage, validateImage } from "./image.js";
import { bundleOutdated, loadedBundleVersion } from "./bundle-version.js";
import { validState } from "./validation.js";
import { SNOOZE_PRESETS, activeSnooze, addDays, snoozeChipText, snoozeDateRange, snoozeDateText, snoozeEndDate, snoozeUntil, validSnoozeDate } from "./snooze.js";
import type { SnoozeChoice } from "./snooze.js";
import { wateringRest } from "./watering-rest.js";
import { styles } from "./styles.js";
import { WINTER_SPECS, changeParts, fieldHint, localWinterReason, nextText, normalThresholds, showWinterHint, survivalWarning, winterChip, winterDraft, winterEditorRoles, winterLines, winterPayload, rebaseWinterDraft, sameWinterThresholds, winterReasonText, winterSuggestion, winterThresholds, winterWhen } from "./winter.js";
import type { WinterDraft, WinterLine, WinterRole, WinterThresholds } from "./winter.js";
import "./wizard.js";
import "./views/notifications.js";
import "./views/water.js";
import "./views/timeline.js";
import type { TimelineOpenDetail } from "./views/timeline.js";
import "./views/archive.js";
import { DOCUMENTATION_URL } from "./views/overview.js";
import type { OpenPlantDetail } from "./views/overview.js";
import { allPlantsEntityId, findNotifications } from "./notifications.js";
import type { FoundNotification } from "./notifications.js";
import { RELATED_LIMIT, automationDetail, capRows, relatedAutomations } from "./related-automations.js";
import type { AutomationRow, RelatedAutomations } from "./related-automations.js";
import type { PlantOverview } from "./overview-model.js";
import type { CareEvent, CareHistory, CarePhotoLimits, CareTask, Evaluation, HAArea, HADevice, HAEntity, HAState, HealthEvaluation, HomeAssistantLike, MoistureInput, PanelCapabilities, PanelInfo, PhotoMeta, PlantRecord, RoleSourceInput, SpeciesPreview, SpeciesSearchResult } from "./types.js";
import type { Thumbnail } from "./views/overview.js";
import { SPECIES_QUERY_MAX, inputMaxLength, withinChars } from "./text.js";
import { closeModal, modalClosed, noteModalFocus, openModal } from "./modal.js";
import { historyItems, irrigationItems, irrigationSum, rainSum, reachesPlant, recentDays } from "./water-model.js";
import type { HistoryItem, PlantRise, WaterAnswer, WaterHistory, WaterSource } from "./water-model.js";
import { renderWaterRow, waterHistoryStyles } from "./views/water-history.js";

// The Notifications page remembers the plant it was opened from, so Back returns there.
type View = { kind: "list" } | { kind: "create" } | { kind: "detail"; plantId: string } | { kind: "notifications"; from: string | null } | { kind: "archive"; plantId: string | null } | { kind: "timeline" } | { kind: "water" };
// What the Rain and irrigation page tells after a change.
interface WaterChange { message: string; rise?: PlantRise; undo?: () => void }
type CareFilter = CareEvent["kind"] | "all" | "photos" | "rain" | "irrigation";
interface PanelRoute { prefix?: string; path?: string }
const PLANT_ROUTE = /^\/plant\/([^/]+)(?:\/(sensors))?\/?$/;
const NOTIFICATIONS_ROUTE = /^\/notifications\/?$/;
const TIMELINE_ROUTE = /^\/timeline\/?$/;
const WATER_ROUTE = /^\/water\/?$/;
interface TimelineOrigin { plantId: string; eventId: string }
// The Retired plants list, or one retired plant.
const RETIRED_ROUTE = /^\/retired(?:\/([^/]+))?\/?$/;
interface Edits { name: string; acquired: string; exposure: string | null; container: boolean | null; category: string; tagText: string; area: string; common: string; latin: string; moisture: MoistureInput | null }
type SaveKind = "identity" | "placement" | "taxonomy" | "area" | "moisture" | "species";
interface Conflict { before: PlantRecord; after: PlantRecord; changes: string[] }
// A note that is created together with its first photo.
interface PhotoNote { occurredAt: string; text: string }
const NEW_NOTE = "new-note";
// A stored time as the care form's time field shows it: local, to the minute.
const dateTimeInput = (stored: string): string => { const when = new Date(stored); return new Date(when.getTime() - when.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
// How long Discard waits for the server to say whether a note was stored.
const DISCARD_LOOKUP_MS = 30_000;
// How long the thumbnails of an entry just saved with photos may sprout in:
// long enough for the history to show them, short enough to happen once.
const SPROUT_MS = 2500;
// The care history shows this many entries, and this many more on each
// "Show older".
const CARE_PAGE = 10;
// How long an entry just saved stays highlighted in the care history.
const CARE_FLASH_MS = 2000;
// Photos that could not be uploaded to a saved entry, offered again.
interface PhotoRetry { plantId: string; eventId: string; kind: string; photos: PickedPhoto[]; total: number; message: string }
interface PhotoReview { mode: "new" | "edit"; keys: number[]; trigger: HTMLElement | null; error: string; announcement: string }
// What a run of uploads stored, and whether it was stopped.
interface UploadRun { plant: PlantRecord | null; event: CareEvent | null; uploaded: number; aborted: boolean }

// Free-text detail fields of the Log care form, by care kind. The fertilizing
// unit is a separate select and a note's text has its own limit.
const CARE_DETAIL_FIELDS: Partial<Record<CareEvent["kind"], readonly string[]>> = { fertilizing: ["product", "amount"], pruning: ["part"], repotting: ["container", "medium"], pest_control: ["pest", "product"] };

// Uploads a photo against `revision`. Another change saved in the meantime
// (a detected watering, for example) makes the server answer
// revision_conflict; the photo doesn't depend on the plant's other fields, so
// the plant is read again and the upload retried once with its new revision,
// if `retry` allows it. A second conflict is the caller's to report.
async function uploadPhoto(hass: HomeAssistantLike, plantId: string, revision: number, file: File, retry: (latest: PlantRecord) => boolean = () => true): Promise<PlantRecord> {
  try { return await api.uploadImage(hass, plantId, revision, file); }
  catch (e) {
    if (!(e instanceof ApiError && e.code === "revision_conflict")) throw e;
    const latest = (await api.list(hass)).find(p => p.id === plantId);
    if (!latest || latest.revision === revision || !retry(latest)) throw e;
    return await api.uploadImage(hass, plantId, latest.revision, file);
  }
}

// Local wall-clock time with its UTC offset, as care events are recorded.
function localTimestamp(date: Date): string {
  const offset = -date.getTimezoneOffset();
  const local = new Date(date.getTime() + offset * 60000).toISOString().slice(0, 19);
  return `${local}${offset < 0 ? "-" : "+"}${String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0")}:${String(Math.abs(offset) % 60).padStart(2, "0")}`;
}

// The chart's reading and time range are a per-browser preference. Storage can
// be unavailable (private windows, blocked site data), so every access is guarded.
const HISTORY_ROLE_KEY = "smart_plants.history_role";
const HISTORY_RANGE_KEY = "smart_plants.history_range";
const HISTORY_REFRESH_MS = 5 * 60_000;
// How often the plants are read again while the panel is shown.
const POLL_MS = 30_000;
// Care entity changes made elsewhere (an automation, another browser) are read
// back after this delay, so a burst of state updates causes one refresh.
const CARE_REFRESH_DELAY_MS = 400;
// State updates arriving this soon after the panel's own write are its echo;
// that write refreshes by itself when it finishes.
const OWN_WRITE_ECHO_MS = 2000;
// While automations are added or removed, the related automations are searched
// for at most this often.
const RELATED_REFRESH_MS = 1000;
const careStateChanged = (before: HAState | undefined, after: HAState | undefined): boolean =>
  before !== after && (before?.state !== after?.state || JSON.stringify(before?.attributes) !== JSON.stringify(after?.attributes));
// Every plant binary sensor carries the snooze end, so a snooze set by an
// action or one that ran out shows up there first.
const snoozeStateChanged = (before: HAState | undefined, after: HAState | undefined): boolean =>
  !!before && !!after && before !== after && (before.attributes.snoozed_until ?? null) !== (after.attributes.snoozed_until ?? null);
function stored(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } }
function store(key: string, value: string): void { try { localStorage.setItem(key, value); } catch { /* not persisted */ } }

export class SmartPlantsPanel extends LitElement {
  static styles = [themeFallbacks, skeletonStyles, styles, switchStyles, plantStyles, carePlanStyles, carePhotoStyles, timelineStyles, waterHistoryStyles];
  // The bundle this document is running, taken from the URL it was loaded from.
  static bundleVersion: string | null = loadedBundleVersion(import.meta.url);
  @property({ attribute: false }) public hass?: HomeAssistantLike;
  @property({ attribute: false }) public panel?: PanelInfo;
  @property({ type: Boolean, reflect: true }) public narrow = false;
  // Home Assistant's route below the panel URL. "/plant/<plant_id>" (optionally
  // followed by "/sensors") opens that plant; the dashboard card links there.
  // "/notifications", "/timeline", "/water" and "/retired" (or
  // "/retired/<plant_id>") open those pages.
  @property({ attribute: false }) public route?: PanelRoute;
  private readonly _timelineWidth = new TimelineWidth(this);
  @state() private _plants: PlantRecord[] = [];
  @state() private _loading = true;
  @state() private _error = "";
  @state() private _notice = "";
  @state() private _view: View = { kind: "list" };
  @state() private _detailSection: DetailSection = "overview";
  @state() private _formBusy = false;
  @state() private _capabilities: PanelCapabilities | null = null;
  // Home Assistant serves a newer bundle than the one running in this tab.
  @state() private _updateAvailable = false;
  @state() private _blocked = true;
  @state() private _areas: HAArea[] = [];
  @state() private _entities: HAEntity[] = [];
  @state() private _devices: HADevice[] = [];
  @state() private _states: Record<string, HAState> = {};
  @state() private _evaluations: Record<string, Evaluation> = {};
  @state() private _health: Record<string, HealthEvaluation> = {};
  @state() private _healthError = "";
  @state() private _careHistory: CareHistory | null = null;
  // Rain, irrigation and wet soil nobody can explain, for the plant shown.
  @state() private _waterHistory: WaterHistory | null = null;
  @state() private _waterBusy = false;
  // Lines with several days or runs that are opened.
  @state() private _waterOpen: ReadonlySet<string> = new Set();
  @state() private _historyRole: ReadingRole = (role => isReadingRole(role) ? role : "moisture")(stored(HISTORY_ROLE_KEY));
  @state() private _historyRange: HistoryRange = (range => isHistoryRange(range) ? range : "7d")(stored(HISTORY_RANGE_KEY));
  // Recorded values of one plant sensor for one time range, keyed by both.
  // `stale` is the chart of the previous range of the same sensor, shown dimmed
  // while the new range loads so the card keeps its height.
  @state() private _history: { key: string; status: HistoryStatus; points: HistoryPoint[]; stale?: HistoryStale } | null = null;
  @state() private _careError = "";
  // A failed care history read, shown with a retry where the history would be.
  @state() private _careLoadError = "";
  @state() private _careDate = "";
  @state() private _careNote = "";
  @state() private _careKind: CareEvent["kind"] = "watering";
  @state() private _careFields: Record<string, string> = {};
  @state() private _careEditingId: string | null = null;
  @state() private _registryError = "";
  @state() private _areaReview = false;
  @state() private _overview: Record<string, PlantOverview> = {};
  // Kept apart from `_error` so a failed status read never blocks an edit.
  @state() private _overviewError = "";
  // Until the first status read is answered the overview shows placeholders,
  // not cards that would claim "0 need water" and then grow and reorder.
  @state() private _statusRead = false;
  // Downloaded card photos by plant; the cards make their own object URLs.
  @state() private _thumbnails: Record<string, Thumbnail> = {};
  // ThumbHash previews by image id, from the plant list.
  @state() private _photoMeta: PhotoMeta = {};
  @state() private _watering: ReadonlySet<string> = new Set();
  @state() private _edits: Edits | null = null;
  @state() private _conflict: Conflict | null = null;
  @state() private _allSensors = false;
  @state() private _preview: SpeciesPreview | null = null;
  @state() private _provider = "manual";
  @state() private _query = "";
  @state() private _results: SpeciesSearchResult[] = [];
  // Automations Home Assistant's search finds for the open plant, by its device
  // and by the All plants entity. The card builds its rows from `_states`.
  @state() private _related: string[] = [];
  @state() private _relatedAllPlants: string[] = [];
  // Groups of the Automations card expanded with "Show all".
  @state() private _relatedExpanded: ReadonlySet<keyof RelatedAutomations> = new Set();
  // The plant page photo and the image id it shows.
  @state() private _image: Blob | null = null;
  private _imageFor: string | null = null;
  @state() private _imageLoading = false;
  @state() private _imageError: string | null = null;
  @state() private _dialog: "delete" | "retire" | "species" | "care_task" | "care_automate" | "care_rest" | "snooze" | "snooze_all" | "winter" | "winter_remove" | null = null;
  // How many plants are retired. The archive menu item shows only above zero.
  @state() private _archivedCount = 0;
  // Whether a care entry of any plant, live or retired, has a photo: the
  // care timeline's header button shows only then.
  @state() private _hasCarePhotos = false;
  // Goes up each time the connection is back, for the pages that read again.
  @state() private _readyCount = 0;
  // An entry to highlight once the care history of its plant has loaded,
  // after the care timeline opened that plant.
  private _careFlashPending: { plantId: string; eventId: string } | null = null;
  // Where Back leads while a plant opened from the care timeline is shown:
  // the timeline, at the entry the plant was opened from. The page stays in
  // the background meanwhile (`_timelineKept`), with its entries and photos.
  private _timelineOrigin: TimelineOrigin | null = null;
  private _timelineKept = false;
  // Goes up when the timeline has to read its entries again.
  @state() private _timelineReads = 0;
  // Live plant records the panel could not read; never shown as deleted.
  @state() private _rejected: string[] = [];
  // The plant this panel is deleting or retiring right now. The registry
  // events from removing its device ask for a refresh before the call returns;
  // while its page is open that refresh waits, so the page stays as it is
  // instead of reporting the plant as gone.
  private _removing: string | null = null;
  private _refreshWaits = false;
  // Choice in the Snooze alerts and Snooze all plants dialogs.
  @state() private _snoozeDraft: { choice: SnoozeChoice; date: string; error: string } | null = null;
  // Winter values editor draft, and whether the header's winter box is open.
  @state() private _winterDraft: WinterDraft | null = null;
  // What the winter editor started from: its first draft and the stored
  // winter values. A change made somewhere else is merged against these.
  private _winterBase: WinterDraft | null = null;
  private _winterStored: WinterThresholds | null = null;
  // Set when the winter values changed somewhere else while the editor was open.
  @state() private _winterChanged = false;
  @state() private _winterOpen = false;
  // Rest period editor draft.
  @state() private _restEditor: { draft: RestDraft; error: string } | null = null;
  // Care task editor and the task shown in the Automate… sheet.
  @state() private _taskEditor: TaskEditorState | null = null;
  @state() private _automateTaskId: string | null = null;
  // Care tasks with a Done or Skip in flight.
  @state() private _carePending: ReadonlySet<string> = new Set();
  // The care task the Log care form marks as done, for tasks logged as generic task entries.
  @state() private _careTaskId: string | null = null;
  @state() private _wizardStarted = false;
  // The rain sensor and the irrigations; null until they are read.
  @state() private _waterSources: WaterSource[] | null = null;
  @state() private _waterError = "";
  @state() private _notificationsOpen = false;
  // Where focus goes when the Notifications dialog closes; the ⋮ menu otherwise.
  private _notificationsReturn: HTMLElement | null = null;
  // The notification automations made here, or null until they were read. The
  // menus, the header bell, the dialog and the Automations card share them.
  @state() private _notifications: FoundNotification[] | null = null;
  // The automation entity IDs they were read for, and the subscription that
  // reads them again when Home Assistant reloads its automations.
  private _notificationsFor: string | null = null;
  private _notificationsRequest = 0;
  // Stops the running read when the panel goes or a newer read starts.
  private _notificationsAbort: AbortController | undefined;
  private _notificationsUnsubscribe: (() => void) | undefined;
  @state() private _creationNotice = "";
  // Photo part of the creation notice, shown on the wizard's confirmation.
  @state() private _creationPhoto = "";
  @state() private _createdPlantId: string | null = null;
  @state() private _thresholdRole: string | null = null;
  @state() private _thresholdEdits: Record<string, string> | null = null;
  @state() private _thresholdBaseline: Record<string, string> | null = null;
  @state() private _thresholdError = "";
  // The soil moisture targets were refused on Save; their errors follow the
  // edits until the values fit.
  @state() private _targetsChecked = false;
  @state() private _pendingThresholdSwitch: { spec: ThresholdEditorSpec; plant: PlantRecord } | null = null;
  @state() private _sourceRole: string | null = null;
  @state() private _sourceEdits: RoleSourceInput | null = null;
  @state() private _sourceBaseline: RoleSourceInput | null = null;
  @state() private _sourceError = "";
  // Fail-closed refusal to open a role's editor, keyed to the plant snapshot it was raised against.
  @state() private _sourceUnavailable: { role: string; plantId: string; revision: number; mode: SourceMode } | null = null;
  @state() private _pendingSourceSwitch: { role: string; plant: PlantRecord; mode: SourceMode } | null = null;
  // Which part of the open role editor is shown: the sensor list or how several sensors combine.
  @state() private _sourceMode: SourceMode = "combine";
  // The soil moisture sensor editor edits the moisture draft in `_edits`.
  @state() private _moistureMode: SourceMode | null = null;
  @state() private _moistureSourceError = "";
  @state() private _expanded: ReadonlySet<Expandable> = new Set();
  // Sections opened at least once keep their content rendered, see expander().
  @state() private _opened: ReadonlySet<Expandable> = new Set();
  @state() private _settingsOpen: ReadonlySet<SettingRow> = new Set();
  @state() private _careFilter: CareFilter = "all";
  @state() private _careFormOpen = false;
  // How many entries of the filtered care history are shown.
  @state() private _careLimit = CARE_PAGE;
  // A question inside the care form overlay, such as "Discard?".
  @state() private _careAsk: { text: string; confirm: string; cancel: string; answer: (ok: boolean) => void } | null = null;
  // The entry just saved, highlighted for a moment in the care history.
  @state() private _careFlash: string | null = null;
  private _careFlashTimer: number | undefined;
  private _planFlashTimer: number | undefined;
  // The form's values when it opened, to tell whether closing loses anything.
  private _careInitial = "";
  // Where focus goes back to when the overlay closes: the element that
  // opened it, or, when that was rendered again meanwhile, the button marked
  // with the same `data-care-open`, and the tab it was opened from.
  private _careReturn: HTMLElement | null = null;
  private _careReturnKey = "";
  private _careReturnSection: DetailSection | null = null;
  // An entry saved while some of its photos wait for Retry or Skip; the
  // overlay closes onto it once they are settled.
  @state() private _careSavedId: string | null = null;
  // Read out once the overlay closed after a save, such as "Watering saved
  // with 2 photos."
  @state() private _careAnnounce = "";
  // Care photos: those picked in the form, stored ones marked for removal
  // while an entry is edited, the form's status and alert lines, uploads that
  // failed and can be tried again, the question about a low disk, a drag over
  // the form, and the entry whose photos the viewer shows.
  @state() private _carePicked: PickedPhoto[] = [];
  @state() private _careRemoved: ReadonlySet<string> = new Set();
  @state() private _photoStatus = "";
  @state() private _photoAlert = "";
  @state() private _photoRetry: PhotoRetry | null = null;
  @state() private _lowDisk: { free: number; answer: (upload: boolean) => void } | null = null;
  @state() private _photoDrop = false;
  // The photo alert is about photos the save could not upload while the
  // form kept its values; Retry saves the form again.
  @state() private _formRetry = false;
  // The viewer shows the photos of one entry, or with `timeline` those of
  // the whole care timeline; `index` counts the photos it pages through.
  @state() private _viewer: { eventId: string; index: number; timeline?: boolean } | null = null;
  private _viewerReturn: HTMLElement | null = null;
  private _pickKey = 0;
  // The entry whose photos may go on a low disk; the next entry asks again.
  private _lowDiskEntry: string | null = null;
  private _uploadAbort: AbortController | undefined;
  // The key of a new note's first photo whose upload ended without a clear
  // answer: the note may or may not exist. The form is locked until Retry
  // finishes the note or Discard clears it.
  @state() private _notePending: string | null = null;
  // The note this save created or found, until the save completes: Retry
  // goes on with it instead of creating another.
  private _savedNote: string | null = null;
  // Changes with each new form (closed, reopened, another entry); a save
  // that belongs to an older form stops at its next step.
  private _formGen = 0;
  // Picked photos still being scaled for upload, for the form they were
  // picked in. Batches run one after another so each sees the room left.
  @state() private _preparing = 0;
  private _preparingGen = 0;
  // The status line's text when it says the entry was saved with its photos,
  // and the entry whose thumbnails sprout in once in the care history.
  private _photoSavedText = "";
  @state() private _sproutEvent: string | null = null;
  private _sproutPhotos: ReadonlySet<string> = new Set();
  private _sproutTimer: number | undefined;
  private _pickQueue: Promise<void> = Promise.resolve();
  // Touch screens: photos just picked wait in the review; a photo of the
  // form can be opened there again. The crop editor shows one photo.
  @state() private _staged: PickedPhoto[] = [];
  @state() private _review: PhotoReview | null = null;
  @state() private _cropping: { key: number; trigger: HTMLElement | null } | null = null;
  @state() private _cropWaiting: number | null = null;
  private _hoverQuery: MediaQueryList | undefined;
  private readonly _hoverChanged = () => this.requestUpdate();
  @state() private _allSourceSensors = false;
  private _base: PlantRecord | null = null;
  private _baseArea = "";
  private _imageKey: string | null = null;
  private _imageRequest = 0;
  private _imageAbort: AbortController | undefined;
  // Card thumbnails: download key per plant and in-flight fetches.
  private _thumbnailKeys: Record<string, string> = {};
  private _thumbnailAborts = new Map<string, AbortController>();
  // Plants whose card came near the screen. Only their photos are fetched.
  private _thumbnailWanted = new Set<string>();
  // Failed thumbnail downloads per plant: the photo, failed attempts and when
  // the next one may start (null once none is left). A new access token
  // doesn't start over; a new photo or a restored connection does.
  private _thumbnailRetries = new Map<string, { imageId: string; attempts: number; retryAt: number | null }>();
  private _request = 0;
  private _careRequest = 0;
  private _historyRequest = 0;
  private _historyLoadedAt = 0;
  private _providerRequest = 0;
  private _context = 0;
  private _unsubscribe: (() => void) | undefined;
  private _connection: HomeAssistantLike["connection"] | undefined;
  private _subscriptionGeneration = 0;
  private _focusReturn: HTMLElement | null = null;
  private _timer: ReturnType<typeof setInterval> | undefined;
  // Set while a read of the areas, devices and entities is due: a newer, lighter
  // refresh that replaces it reads them instead.
  private _registriesDue = false;
  // True while registry events are subscribed, so the regular read can leave the registries out.
  private _registryLive = false;
  private _careTimer: ReturnType<typeof setTimeout> | undefined;
  private _ownWriteAt = Number.NEGATIVE_INFINITY;
  // What the related automations were last searched for: the plant, its device
  // and the All plants entity, and the automation entity IDs at that time.
  private _relatedFor: { target: string; automations: string } | null = null;
  private _relatedRequest = 0;
  private _relatedAt = Number.NEGATIVE_INFINITY;
  private _relatedTimer: ReturnType<typeof setTimeout> | undefined;
  private get _l(): Localizer { return createLocalizer(this.hass); }
  // Registry and archive changes only refresh; failed thumbnails keep their wait.
  private readonly _registryChanged = () => { void this._refresh(); };
  // A restored connection tries failed thumbnails again right away.
  private readonly _ready = () => { this._thumbnailRetries.clear(); this._readyCount++; void this._refresh(); };
  private readonly _disconnected = () => { this._context++; this._formBusy = false; this._removing = null; this._blocked = true; this._request++; this._providerRequest++; this._preview = null; this._clearImage(); this._error = this._l.t("error.disconnected"); };

  protected willUpdate(changed: PropertyValues): void {
    // An entry whose last photo went (here or elsewhere) has nothing to show.
    if (this._viewer && this._careHistory && (this._viewer.timeline ? !this._timelineItems().length : !photoCount(this._careHistory.events.find(item => item.id === this._viewer?.eventId)))) this._closeViewer();
    // A review whose photos are all gone closes.
    if (this._review && !this._reviewItems().length) this._finishReview(this._review.mode === "new" ? "discard" : "done");
    // A photo that left while its crop editor was open closes the editor.
    if (this._cropping && !this._sourceOf(this._cropping.key)) this._closeCrop();
    if (changed.has("hass")) {
      if (this.hass?.states) this._states = Object.fromEntries(Object.entries(this.hass.states).filter(([id, s]) => validState(s) && s.entity_id === id));
      this._syncImage();
    }
    this._syncHistory();
  }
  protected updated(changed: PropertyValues): void {
    this._syncUnloadGuard();
    this._applyRoute();
    if (changed.has("hass")) {
      if (this.hass?.connection !== this._connection) { this._unbind(); this._bind(); void this._refresh(); }
      if (this.hass?.user?.is_admin === false) this._unbind();
      this._watchCare(changed.get("hass") as HomeAssistantLike | undefined);
    }
    this._syncRelated();
    this._syncNotifications();
    this._fadeLoaded(changed);
    // The page's error line is behind the open photo viewer, which shows it too.
    if (changed.has("_error")) this._photoViewer()?.notify(this._error, true);
    const dialog = this.shadowRoot?.querySelector("dialog");
    let active: Element | null | undefined = null;
    // Some DOM implementations throw when the focused element was just removed, for example by a tab switch.
    try { active = this.shadowRoot?.activeElement; } catch { active = null; }
    if (dialog?.open && (!active || !dialog.contains(active) || active.matches(":disabled"))) dialog.querySelector<HTMLElement>("button")?.focus();
    this._keepCareFocus(active);
  }
  // Focus that a render took away inside the care overlay (a field disabled
  // as the form locks, the save button replaced by Retry, Reload gone after
  // a reload) moves on deliberately: to Retry, to Reload, or to the heading.
  private _keepCareFocus(active: Element | null | undefined): void {
    if (this._careAsk) return;
    const sheet = this.shadowRoot?.querySelector("sp-care-sheet");
    if (!sheet?.dialog?.open) return;
    if (active?.isConnected && !active.matches(":disabled") && !active.closest("fieldset[disabled]")) return;
    const target = sheet.querySelector<HTMLElement>(".photo-alert .retry:not(:disabled)") ?? sheet.querySelector<HTMLElement>(".care-stale .reload:not(:disabled)")
      ?? sheet.querySelector<HTMLElement>("[slot=heading]");
    target?.focus({ preventScroll: true });
  }
  // The chart and the care history fade in once when they replace their
  // placeholders; a refresh of content already shown does not animate.
  private _fadeLoaded(changed: PropertyValues): void {
    if (changed.has("_history")) {
      const before = changed.get("_history") as { key: string; status: HistoryStatus; stale?: HistoryStale } | null | undefined;
      if (before?.status === "loading" && !before.stale && this._history?.status === "ready" && this._history.key === before.key) fadeIn(this.shadowRoot?.querySelector(".history-plot"));
    }
    if (changed.has("_careHistory") && changed.get("_careHistory") === null && this._careHistory) this.shadowRoot?.querySelectorAll(".care-content").forEach(element => fadeIn(element));
  }
  connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) { this._bind(); void this._refresh(); this._syncImage(); }
    // Home Assistant may register its tab and expansion elements after the panel first renders.
    for (const tag of ["ha-tab-group", "ha-expansion-panel", "ha-alert", "ha-area-picker", "ha-menu-button"]) void customElements.whenDefined(tag).then(() => this.requestUpdate());
    // A regular read of the plants catches edits made in another browser or by
    // an action. Areas, devices and entities come with their registry events
    // and states with `hass`, so the regular read leaves them out unless those
    // events could not be subscribed. A hidden tab skips it and reads once it
    // is shown again.
    this._timer = setInterval(() => { if (!document.hidden) this._refreshQuietly(); }, POLL_MS);
    document.addEventListener("visibilitychange", this._visible);
    // Whether picked photos open in the review follows the pointer in use.
    this._hoverQuery = typeof window.matchMedia === "function" ? window.matchMedia("(hover: none)") : undefined;
    this._hoverQuery?.addEventListener?.("change", this._hoverChanged);
  }
  disconnectedCallback(): void {
    this._context++; this._formBusy = false; this._request++; this._providerRequest++; this._clearImage(); this._clearThumbnails(true); this._unbind(); clearInterval(this._timer); document.removeEventListener("visibilitychange", this._visible); this._clearCareTimer(); this._resetCarePhotos(); window.clearTimeout(this._careFlashTimer); window.clearTimeout(this._planFlashTimer); window.removeEventListener("beforeunload", this._beforeUnload); this._unloadGuard = false; this._hoverQuery?.removeEventListener?.("change", this._hoverChanged); super.disconnectedCallback();
  }
  private readonly _visible = () => { if (!document.hidden) this._refreshQuietly(); };
  private _refreshQuietly(): void {
    if (!this._formBusy && !this._loading && this.isConnected) void this._refresh(false, !this._registryLive);
  }
  // Schedules one refresh when a care entity of the open plant changed state or
  // attributes, for example after the log_care or skip_care_task action, or
  // when any plant's snooze changed.
  private _watchCare(previous: HomeAssistantLike | undefined): void {
    const before = previous?.states; const after = this.hass?.states;
    if (!before || !after || before === after) return;
    const prefix = this._view.kind === "detail" ? `smart_plants:${this._view.plantId}:care` : null;
    if (!this._entities.some(e => e.platform === "smart_plants" && (
      (prefix !== null && e.unique_id.startsWith(prefix) && careStateChanged(before[e.entity_id], after[e.entity_id])) ||
      (e.entity_id.startsWith("binary_sensor.") && snoozeStateChanged(before[e.entity_id], after[e.entity_id]))))) return;
    if (this._carePending.size || this._watering.size || Date.now() - this._ownWriteAt < OWN_WRITE_ECHO_MS) return;
    this._scheduleCareRefresh();
  }
  private _scheduleCareRefresh(): void {
    if (this._careTimer !== undefined) return;
    this._careTimer = setTimeout(() => {
      this._careTimer = undefined;
      if (!this.isConnected) return;
      // An editor dialog is saving; it refreshes when done, or this tries again.
      if (this._formBusy) { this._scheduleCareRefresh(); return; }
      // A care change touches no registry.
      void this._refresh(false, false);
    }, CARE_REFRESH_DELAY_MS);
  }
  private _clearCareTimer(): void { clearTimeout(this._careTimer); this._careTimer = undefined; }
  // Searches for the open plant's automations when the plant opens, when its
  // device or the All plants entity changes, and when an automation is added or
  // removed, then at most once a second. Names, on/off and last runs come from
  // the states and need no new search.
  private _syncRelated(): void {
    const plant = this._view.kind === "detail" ? this._plantById(this._view.plantId) : undefined;
    if (!plant || !this.hass || this._blocked || !this.isConnected) return;
    const target = [plant.id, plantDevice(plant, this._devices)?.id ?? "", allPlantsEntityId(this._entities) ?? ""].join(" ");
    const automations = Object.keys(this._states).filter(id => id.startsWith("automation.")).sort().join(" ");
    const previous = this._relatedFor;
    if (previous?.target === target && previous.automations === automations) return;
    this._relatedFor = { target, automations };
    if (previous?.target === target) this._scheduleRelated(); else this._loadRelated();
  }
  private _scheduleRelated(): void {
    if (this._relatedTimer !== undefined) return;
    this._relatedTimer = setTimeout(() => { this._relatedTimer = undefined; this._loadRelated(); }, Math.max(0, this._relatedAt + RELATED_REFRESH_MS - Date.now()));
  }
  // Both searches run together. One that fails keeps its last result and shows
  // the notice; the other one's result is still used.
  private _loadRelated(): void {
    clearTimeout(this._relatedTimer); this._relatedTimer = undefined;
    const plant = this._view.kind === "detail" ? this._plantById(this._view.plantId) : undefined;
    const hass = this.hass;
    if (!plant || !hass) return;
    const device = plantDevice(plant, this._devices); const allPlants = allPlantsEntityId(this._entities);
    const request = ++this._relatedRequest; this._relatedAt = Date.now();
    void Promise.allSettled([device ? api.related(hass, device.id) : [], allPlants ? api.relatedToEntity(hass, allPlants) : []]).then(([own, all]) => {
      if (request !== this._relatedRequest) return;
      if (own.status === "fulfilled") this._related = own.value;
      if (all.status === "fulfilled") this._relatedAllPlants = all.value;
      if (own.status === "rejected" || all.status === "rejected") this._notice = this._l.t("notice.related_failed");
    });
  }
  // Drops a pending or running search, so the next update searches again.
  private _forgetRelated(): void {
    clearTimeout(this._relatedTimer); this._relatedTimer = undefined; this._relatedRequest++; this._relatedFor = null;
  }
  private _bind(): void {
    if (!this.hass || this.hass.user?.is_admin === false || this._connection) return;
    const connection = this.hass.connection; this._connection = connection;
    const generation = this._subscriptionGeneration;
    connection.addEventListener?.("ready", this._ready); connection.addEventListener?.("disconnected", this._disconnected);
    void api.subscribeRegistry(this.hass, this._registryChanged).then(unsubscribe => {
      if (this._connection !== connection || generation !== this._subscriptionGeneration || !this.isConnected) unsubscribe();
      else { this._unsubscribe = unsubscribe; this._registryLive = !!connection.subscribeEvents; }
    }).catch(() => { this._registryError = this._l.t("error.registry_updates"); });
    // Saving in the automation editor reloads automations; read them again then.
    void connection.subscribeEvents?.(() => { this._notificationsFor = null; this._syncNotifications(); }, "automation_reloaded").then(unsubscribe => {
      if (this._connection !== connection || generation !== this._subscriptionGeneration || !this.isConnected) unsubscribe(); else this._notificationsUnsubscribe = unsubscribe;
    }).catch(() => undefined);
  }
  // Reads the automations' configs once for the current set of automations,
  // and again after Home Assistant reloads them. Rendering never reads them.
  private _syncNotifications(): void {
    const hass = this.hass;
    if (!hass || this._blocked || !this.isConnected || hass.user?.is_admin === false) return;
    const automations = Object.keys(this._states).filter(id => id.startsWith("automation.")).sort();
    const key = automations.join(" ");
    if (this._notificationsFor === key) return;
    this._notificationsFor = key;
    const request = ++this._notificationsRequest;
    this._notificationsAbort?.abort(); const abort = new AbortController(); this._notificationsAbort = abort;
    void findNotifications(hass, automations, undefined, abort.signal).then(found => {
      if (request !== this._notificationsRequest || abort.signal.aborted || !this.isConnected) return;
      this._notificationsAbort = undefined; this._notifications = found;
    });
  }
  // The notifications that still have an automation; the dialog lists the same.
  private _notificationCount(): number {
    return (this._notifications ?? []).filter(item => this._states[item.entityId]).length;
  }
  private _unbind(): void {
    this._context++; this._formBusy = false;
    this._request++; this._providerRequest++; this._preview = null; this._blocked = true; this._clearImage(); this._clearThumbnails(); this._forgetRelated();
    this._subscriptionGeneration++;
    this._unsubscribe?.(); this._unsubscribe = undefined; this._registryLive = false;
    this._notificationsUnsubscribe?.(); this._notificationsUnsubscribe = undefined; this._notificationsRequest++; this._notificationsFor = null;
    this._notificationsAbort?.abort(); this._notificationsAbort = undefined;
    this._connection?.removeEventListener?.("ready", this._ready); this._connection?.removeEventListener?.("disconnected", this._disconnected); this._connection = undefined;
  }
  // Drops the downloaded card photos. The cards that asked for theirs stay
  // known unless `forget`: they don't ask again, and their photos load once
  // the connection is back.
  private _clearThumbnails(forget = false): void {
    for (const abort of this._thumbnailAborts.values()) abort.abort();
    this._thumbnailAborts.clear(); this._thumbnailRetries.clear();
    if (forget) this._thumbnailWanted.clear();
    this._thumbnails = {}; this._thumbnailKeys = {};
  }
  // A card asks for its photo once it comes near the screen.
  private _thumbnailNear(photoId: string): void {
    const plant = this._plants.find(p => p.image?.id === photoId);
    if (!plant || this._thumbnailWanted.has(plant.id)) return;
    this._thumbnailWanted.add(plant.id); this._syncThumbnails();
  }
  // Loads the photos of the overview cards that came near the screen, as small
  // copies and a few at a time. Photos already loaded stay with their cards.
  private _syncThumbnails(): void {
    if (this._blocked || !this.hass || this.hass.user?.is_admin === false || !this.isConnected) { this._clearThumbnails(); return; }
    // Only the overview shows thumbnails. Leaving it cancels the downloads
    // still open; back on it, its cards ask for their photos again.
    if (this._view.kind !== "list") {
      for (const [id, abort] of this._thumbnailAborts) { abort.abort(); delete this._thumbnailKeys[id]; }
      this._thumbnailAborts.clear(); this._thumbnailWanted.clear();
      return;
    }
    const hass = this.hass;
    const images = new Map(this._plants.filter(p => p.image).map(p => [p.id, p.image!.id]));
    const keyOf = (id: string, imageId: string) => `${id}:${imageId}`;
    for (const id of Object.keys(this._thumbnailKeys)) {
      const imageId = images.get(id);
      if (imageId !== undefined && this._thumbnailKeys[id] === keyOf(id, imageId)) continue;
      this._thumbnailAborts.get(id)?.abort(); this._thumbnailAborts.delete(id);
      delete this._thumbnailKeys[id];
    }
    // A new or removed photo goes at once.
    const stale = Object.keys(this._thumbnails).filter(id => this._thumbnails[id]!.imageId !== images.get(id));
    if (stale.length) { const next = { ...this._thumbnails }; for (const id of stale) delete next[id]; this._thumbnails = next; }
    for (const [id, retry] of this._thumbnailRetries) if (images.get(id) !== retry.imageId) this._thumbnailRetries.delete(id);
    const now = Date.now();
    for (const [id, imageId] of images) {
      const key = keyOf(id, imageId);
      if (!this._thumbnailWanted.has(id) || this._thumbnailKeys[id] === key) continue;
      // Already loaded: the same photo isn't downloaded again.
      if (this._thumbnails[id]?.imageId === imageId) { this._thumbnailKeys[id] = key; continue; }
      // A failed photo waits for its retry instead of being fetched on every poll.
      const retry = this._thumbnailRetries.get(id);
      if (retry && (retry.retryAt === null || now < retry.retryAt)) continue;
      this._thumbnailKeys[id] = key;
      const abort = new AbortController(); this._thumbnailAborts.set(id, abort);
      void photoQueue.run(() => api.fetchImage(hass, id, imageId, abort.signal, "thumb"), abort.signal).then(blob => {
        if (abort.signal.aborted || this._thumbnailKeys[id] !== key) return;
        this._thumbnailAborts.delete(id); this._thumbnailRetries.delete(id);
        this._thumbnails = { ...this._thumbnails, [id]: { imageId, blob } };
      }).catch(() => {
        // A missing photo falls back to the plant icon; the plant page shows photo errors.
        if (abort.signal.aborted || this._thumbnailKeys[id] !== key) return;
        this._thumbnailAborts.delete(id); delete this._thumbnailKeys[id];
        const previous = this._thumbnailRetries.get(id);
        const attempts = (previous?.imageId === imageId ? previous.attempts : 0) + 1;
        this._thumbnailRetries.set(id, { imageId, attempts, retryAt: photoRetryAt(attempts) });
      });
    }
  }
  // `keep` leaves the photo on screen while the same photo loads again.
  private _clearImage(keep = false): void {
    this._imageRequest++; this._imageAbort?.abort(); this._imageAbort = undefined; this._imageKey = null;
    if (!keep) { this._image = null; this._imageFor = null; }
    this._imageLoading = false; this._imageError = null;
  }
  // The plant page photo comes ahead of the card photos still waiting. Its key
  // leaves out the revision and the access token, which the request itself may
  // refresh: neither loads the same photo again.
  private _syncImage(): void {
    if (this._blocked || this.hass?.user?.is_admin === false) { this._clearImage(); return; }
    const plant = this._view.kind === "detail" ? this._plantById(this._view.plantId) : undefined;
    const key = this.hass && plant?.image ? `${plant.id}:${plant.image.id}` : null;
    if (key === this._imageKey || !this.isConnected) return;
    this._clearImage(this._image !== null && this._imageFor === plant?.image?.id); this._imageKey = key;
    if (!key || !this.hass || !plant?.image) return;
    const request = this._imageRequest; const abort = new AbortController(); this._imageAbort = abort; this._imageLoading = true;
    const hass = this.hass; const plantId = plant.id; const imageId = plant.image.id;
    void photoQueue.run(() => api.fetchImage(hass, plantId, imageId, abort.signal, "thumb2x"), abort.signal, true).then(blob => {
      if (request !== this._imageRequest || !this.isConnected) return;
      this._imageAbort = undefined; this._image = blob; this._imageFor = imageId; this._imageLoading = false;
    }).catch((e: unknown) => {
      if (request !== this._imageRequest) return;
      this._imageAbort = undefined; this._imageLoading = false;
      if (!(e instanceof DOMException && e.name === "AbortError")) this._imageError = this._friendly(e);
    });
  }
  // Reads the plants and their status, and with `registries` the areas,
  // devices and entities too.
  private async _refresh(showLoading = true, registries = true): Promise<void> {
    if (!this.isConnected) return;
    if (!this.hass || this.hass.user?.is_admin === false) return;
    if (registries) this._registriesDue = true;
    if (this._removing && this._base?.id === this._removing) { this._refreshWaits = true; return; }
    this._refreshWaits = false;
    const request = ++this._request; const hass = this.hass;
    const readRegistries = this._registriesDue;
    // This read already covers any care change seen so far.
    this._clearCareTimer();
    if (showLoading) this._loading = true;
    try {
      const info = await api.info(hass);
      const { plants, rejected, archivedCount, photoMeta, hasCarePhotos } = await api.listWithArchive(hass);
      if (request !== this._request || !this.isConnected) return;
      this._capabilities = info; this._blocked = false; this._plants = plants; this._rejected = rejected; this._archivedCount = archivedCount; this._photoMeta = photoMeta; this._hasCarePhotos = hasCarePhotos;
      this._updateAvailable = bundleOutdated(SmartPlantsPanel.bundleVersion, info.bundle_version);
      if (showLoading) this._error = "";
      if (this._base) {
        const latest = plants.find(p => p.id === this._base?.id);
        if (latest && latest.revision !== this._base.revision) {
          // Care-only changes (a task marked done by an automation, for example)
          // are taken over silently; a save in flight refreshes again when done.
          if (careOnlyChange(this._base, latest) && !this._conflict) { if (!this._formBusy) this._rebaseEdits(this._base, latest); }
          // The open winter editor shows a change of only the winter values itself.
          else if (this._dialog === "winter" && !this._conflict && careOnlyChange(this._base, latest, ["winter_thresholds"])) { this._absorbWinterChange(latest); if (!this._formBusy) this._rebaseEdits(this._base, latest); }
          else this._setConflict(this._base, latest);
        }
        // A record the panel cannot read is not a deletion; the notice says which.
        if (!latest) { const unreadable = rejected.includes(this._base.id); this._context++; this._formBusy = false; this._closeDialog(); this._base = null; this._conflict = null; this._edits = null; this._notice = this._l.t(unreadable ? "notice.unreadable_open" : "notice.deleted_elsewhere"); void this.updateComplete.then(() => this.shadowRoot?.querySelector<HTMLElement>("h1")?.focus()); }
      }
      this._syncImage();
      // Status and readings come from the backend in one call; the panel never
      // reconstructs hysteresis or grace from state timestamps. The read starts
      // together with the registry reads, so the overview needs one round trip less.
      void this._loadWaterSources(request);
      const overviewRead = api.overview(hass).then(entries => ({ entries, error: null }), (error: unknown) => ({ entries: null, error }));
      if (readRegistries) try {
        // The states come with `hass`; only a host without them reads them here.
        const [areas, entities, devices, states] = await Promise.all([api.areas(hass), api.entities(hass), api.devices(hass), hass.states ? null : api.states(hass)]);
        if (request !== this._request) return;
        this._registriesDue = false;
        this._areas = areas; this._entities = entities; this._devices = devices; this._states = hass.states ? Object.fromEntries(Object.entries(hass.states).filter(([id, s]) => validState(s) && s.entity_id === id)) : Object.fromEntries((states ?? []).map(s => [s.entity_id, s])); this._registryError = "";
        if (this._base && this._edits) {
          const area = plantDevice(this._base, devices)?.area_id ?? "";
          if (area !== this._baseArea) {
            const dirty = this._edits.area !== this._baseArea;
            this._notice = this._l.t(dirty ? "notice.area_changed_retained" : "notice.area_changed_synced", { from: this._areaName(this._baseArea), to: this._areaName(area) });
            if (!dirty) this._edit({ area });
            this._areaReview = dirty; this._baseArea = area;
          }
        }
      } catch (e) { if (request === this._request) this._registryError = this._friendly(e); }
      const status = await overviewRead;
      if (request === this._request) {
        if (status.entries) { this._overview = Object.fromEntries(status.entries.map(entry => [entry.plant_id, entry])); this._overviewError = ""; }
        else { this._overview = {}; this._overviewError = this._friendly(status.error); }
        this._statusRead = true;
      }
      if (request === this._request) this._syncThumbnails();
      if (this._view.kind === "detail") {
        const targetId = this._view.plantId;
        try {
          const evaluation = await api.evaluation(hass, targetId);
          if (request === this._request) this._evaluations = { ...this._evaluations, [targetId]: evaluation };
        } catch { if (request === this._request) { const next = { ...this._evaluations }; delete next[targetId]; this._evaluations = next; } }
      }
      // Composite multi-role health is computed by the backend and shown
      // read-only. Fetched only for the currently-viewed
      // plant to keep list scrolling cheap.
      if (this._view.kind === "detail") {
        const targetId = this._view.plantId;
        await this._loadCare(targetId, this._context, request);
        try {
          const composite = await api.plantHealth(hass, targetId);
          if (request === this._request) { this._health = { ...this._health, [targetId]: composite }; this._healthError = ""; }
        } catch (e) {
          if (request === this._request) { const next = { ...this._health }; delete next[targetId]; this._health = next; this._healthError = this._friendly(e); }
        }
      }
    } catch (e) { if (request === this._request) { this._error = this._friendly(e); this._blocked = true; this._statusRead = true; this._clearImage(); } }
    finally { if (request === this._request) this._loading = false; }
  }
  private async _loadWaterSources(request: number): Promise<void> {
    if (!this.hass) return;
    // A failed read keeps what is known. It must not look like no rain sensor.
    try { const sources = await api.waterSources(this.hass); if (request === this._request) { this._waterSources = sources; this._waterError = ""; } }
    catch (e) { if (request === this._request) this._waterError = this._friendly(e); }
  }
  private _retryWaterSources(button: HTMLElement): void {
    const context = this._context;
    this._waterError = "";
    void this._loadWaterSources(this._request).then(() => this._refocus(button, context));
  }
  private _friendly(e: unknown): string {
    const key = e instanceof ApiError ? `api_error.${e.code}` : "";
    if (isMessageKey(key)) return this._l.t(key);
    return e instanceof ApiError ? carePhotoError(this._l, e, () => this._l.t("api_error.unknown")) : this._l.t("api_error.unknown");
  }
  private _plantById(id: string): PlantRecord | undefined { return this._plants.find(p => p.id === id); }
  // Opens the plant a deep link names, once the plants are loaded, or the
  // Notifications page. Each link is followed once; leaving that page clears
  // the link from the address bar, and going back in the browser from the
  // Notifications page returns to the page it was opened from.
  private _routeApplied: string | null = null;
  // A plant's address put back because its picked photos should stay; the
  // plant is still shown when Home Assistant hands it over.
  private _routeKept: string | null = null;
  private _applyRoute(): void {
    const path = this.route?.path ?? "";
    if (NOTIFICATIONS_ROUTE.test(path)) {
      if (path === this._routeApplied) return;
      this._routeApplied = path;
      if (this._view.kind !== "notifications") this._show({ kind: "notifications", from: null }, true);
      return;
    }
    if (this._routeApplied && NOTIFICATIONS_ROUTE.test(this._routeApplied) && this._view.kind === "notifications") { this._routeApplied = null; this._leaveNotifications(); return; }
    if (TIMELINE_ROUTE.test(path)) {
      if (path === this._routeApplied) return;
      this._routeApplied = path;
      // Back in the browser would lose picked photos: ask, and on "no" put the
      // plant's address back.
      const origin = this._timelineOrigin;
      if (origin && this._view.kind === "detail" && this._photosUnsaved() && !window.confirm(this._l.t("care_photos.leave_confirm"))) {
        this._navigate(this._plantPath(origin.plantId), { smartPlantsTimeline: origin });
        return;
      }
      if (this._view.kind !== "timeline") this._show({ kind: "timeline" }, true);
      return;
    }
    if (WATER_ROUTE.test(path)) {
      if (path === this._routeApplied) return;
      this._routeApplied = path;
      if (this._view.kind !== "water") this._show({ kind: "water" }, true);
      return;
    }
    if (this._routeApplied && WATER_ROUTE.test(this._routeApplied) && this._view.kind === "water") { this._routeApplied = null; this._show({ kind: "list" }, true); return; }
    // Forward in the browser leads from the timeline to the plant again.
    if (this._routeApplied && TIMELINE_ROUTE.test(this._routeApplied) && this._view.kind === "timeline" && !RETIRED_ROUTE.test(path) && !PLANT_ROUTE.test(path)) { this._routeApplied = null; this._show({ kind: "list" }, true); return; }
    const retired = RETIRED_ROUTE.exec(path);
    if (retired) {
      if (path === this._routeApplied) return;
      this._routeApplied = path;
      let plantId: string | null = null;
      try { plantId = retired[1] ? decodeURIComponent(retired[1]) : null; } catch { plantId = null; }
      if (this._view.kind !== "archive" || this._view.plantId !== plantId) { this._timelineOrigin = this._timelineMark(plantId); this._show({ kind: "archive", plantId }, true); }
      return;
    }
    if (this._routeApplied && RETIRED_ROUTE.test(this._routeApplied) && this._view.kind === "archive") { this._routeApplied = null; this._show({ kind: "list" }, true); return; }
    const match = PLANT_ROUTE.exec(path);
    if (!match) {
      // Back in the browser from a plant's own address to the panel's.
      // It would lose picked photos too: ask, and on "no" put the address back.
      const applied = this._routeApplied; this._routeApplied = null;
      const left = PLANT_ROUTE.exec(applied ?? "")?.[1];
      if (!left || this._view.kind !== "detail" || encodeURIComponent(this._view.plantId) !== left) return;
      if (this._photosUnsaved() && !window.confirm(this._l.t("care_photos.leave_confirm"))) { this._routeKept = applied; this._replaceAddress(`${this._prefix()}${applied}`); return; }
      this._show({ kind: "list" }, true);
      return;
    }
    if (path === this._routeApplied) return;
    // The address of the plant already shown: put back, or just opened from
    // the care timeline. That needs no plants, so it counts while they load.
    const kept = path === this._routeKept; this._routeKept = null;
    if (this._view.kind === "detail" && encodeURIComponent(this._view.plantId) === match[1] && (kept || this._timelineOrigin?.plantId === this._view.plantId)) { this._routeApplied = path; return; }
    if (this._loading || this._blocked) return;
    this._routeApplied = path;
    let plantId: string;
    try { plantId = decodeURIComponent(match[1]!); } catch { return; }
    const origin = this._timelineMark(plantId);
    if (!this._plantById(plantId)) { if (this._view.kind === "timeline") this._show({ kind: "list" }, true); else this._clearRoute(); }
    else if (origin) this._showFromTimeline(origin, true);
    else this._openFromOverview({ plantId, ...(match[2] ? { section: "sensors" as const } : {}) }, true);
  }
  private _prefix(): string { return this.route?.prefix || "/smart-plants"; }
  private _plantPath(plantId: string): string { return `${this._prefix()}/plant/${encodeURIComponent(plantId)}`; }
  // The browser history entry of a plant opened from the care timeline says
  // so, which also holds after Forward and after a reload.
  private _timelineMark(plantId: string | null): TimelineOrigin | null {
    const mark = (history.state as { smartPlantsTimeline?: Partial<TimelineOrigin> } | null)?.smartPlantsTimeline;
    return plantId && mark?.plantId === plantId && typeof mark.eventId === "string" ? { plantId, eventId: mark.eventId } : null;
  }
  private _clearRoute(): void {
    const path = this.route?.path ?? "";
    if (!PLANT_ROUTE.test(path) && !NOTIFICATIONS_ROUTE.test(path) && !RETIRED_ROUTE.test(path) && !TIMELINE_ROUTE.test(path) && !WATER_ROUTE.test(path)) return;
    this._replaceAddress(this._prefix());
  }
  private _replaceAddress(path: string): void {
    history.replaceState(null, "", path);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: true } }));
  }
  private _plantAreaNames(): Record<string, string | null> {
    return Object.fromEntries(this._plants.map(p => { const area = plantDevice(p, this._devices)?.area_id; return [p.id, area ? this._areaName(area) : null]; }));
  }
  private _areaName(id: string): string { return this._areas.find(a => a.area_id === id)?.name ?? (id || this._l.t("area.none")); }
  private _setConflict(before: PlantRecord, after: PlantRecord): void {
    const fields = ["name", "acquired_at", "placement", "watering_detection", "category", "tags", "species", "image", "lifecycle_state", "roles", "winter_thresholds"] as const;
    const changes = fields.filter(k => JSON.stringify(before[k]) !== JSON.stringify(after[k])).map(k => k === "roles" ? this._l.t("conflict.roles_changed") : k === "winter_thresholds" ? this._l.t("conflict.winter_changed") : `${this._l.t(`conflict_field.${k}`)}: ${JSON.stringify(before[k])} → ${JSON.stringify(after[k])}`);
    this._conflict = { before, after, changes }; this._preview = null; this._providerRequest++;
  }
  private _beginEdit(plant: PlantRecord): void {
    const m = moistureRole(plant); this._base = structuredClone(plant); this._baseArea = plantDevice(plant, this._devices)?.area_id ?? "";
    this._edits = { name: plant.name, acquired: plant.acquired_at ?? "", exposure: plant.placement?.exposure ?? null, container: plant.placement?.container ?? null, category: plant.category ?? "", tagText: plant.tags.join(", "), area: this._baseArea, common: plant.species?.snapshot.common_name ?? "", latin: plant.species?.snapshot.latin_name ?? "", moisture: m ? moistureInput(m) : null };
    this._conflict = null; this._areaReview = false; this._targetsChecked = false; this._preview = null; this._results = []; this._provider = "manual"; this._thresholdRole = null; this._thresholdEdits = null; this._thresholdBaseline = null; this._thresholdError = ""; this._pendingThresholdSwitch = null;
    this._sourceRole = null; this._sourceEdits = null; this._sourceBaseline = null; this._sourceError = ""; this._pendingSourceSwitch = null; this._allSourceSensors = false; this._sourceUnavailable = null; this._moistureSourceError = "";
  }
  // `force` for a change the panel makes by itself (the address changed, the
  // plant was deleted or retired): it never asks, so the view follows the
  // address. Only the user's own navigation asks about unsaved photos.
  // `keepAddress` when the caller sets the new address itself.
  private _show(view: View, force = false, keepAddress = false): void {
    const leaving = this._view.kind === "detail" && !(view.kind === "detail" && view.plantId === this._view.plantId);
    if (!force && leaving && this._photosUnsaved() && !window.confirm(this._l.t("care_photos.leave_confirm"))) return;
    const timeline = view.kind === "timeline" || this._view.kind === "timeline";
    const path = keepAddress ? "" : this.route?.path ?? "";
    const routed = PLANT_ROUTE.exec(path);
    if (routed && !(view.kind === "detail" && encodeURIComponent(view.plantId) === routed[1])) this._clearRoute();
    if (NOTIFICATIONS_ROUTE.test(path) && view.kind !== "notifications") this._clearRoute();
    if (RETIRED_ROUTE.test(path) && view.kind !== "archive") this._clearRoute();
    if (TIMELINE_ROUTE.test(path) && view.kind !== "timeline") this._clearRoute();
    if (WATER_ROUTE.test(path) && view.kind !== "water") this._clearRoute();
    // The timeline waits behind the plant opened from it and that plant's
    // Notifications page, and behind the overview after the plant was deleted
    // or retired, for Back in the browser.
    const resumed = view.kind === "timeline" && this._view.kind !== "timeline" && this._timelineKept;
    const origin = this._timelineOrigin;
    const behind = !!origin && (view.kind === "detail" || view.kind === "archive" ? view.plantId === origin.plantId : view.kind === "notifications" ? view.from === origin.plantId : view.kind === "list" && force);
    if (!behind) this._timelineOrigin = null;
    if (view.kind !== "timeline" && this._view.kind === "timeline") this.shadowRoot?.querySelector("smart-plants-timeline")?.leave();
    this._timelineKept = view.kind === "timeline" || (behind && this._timelineKept);
    this._context++; this._closeDialog(); this._formBusy = false; this._notificationsOpen = false; this._notificationsReturn = null;
    if (view.kind !== "detail") this._resetCarePhotos();
    this._careFlashPending = null;
    this._providerRequest++; this._view = view; this._error = ""; this._notice = ""; this._healthError = ""; this._careHistory = null; this._waterHistory = null; this._waterOpen = new Set(); this._careError = ""; this._careLoadError = "";
    // Every plant opens with a new search for its automations.
    this._forgetRelated(); this._related = []; this._relatedAllPlants = []; this._relatedExpanded = new Set();
    if (view.kind === "create") this._wizardStarted = true;
    if (view.kind === "detail") {
      this._detailSection = "overview"; this._expanded = new Set(); this._opened = new Set(); this._settingsOpen = new Set(); this._moistureMode = null;
      this._winterOpen = false;
      this._careFilter = "all"; this._careLimit = CARE_PAGE; this._careFormOpen = false; this._careEditingId = null; this._careSavedId = null; this._careReturn = null; this._careReturnKey = ""; this._careReturnSection = null; this._careAnnounce = "";
      this._careAsk?.answer(false); window.clearTimeout(this._careFlashTimer); this._careFlash = null; this._careTaskId = null; this._careKind = "watering"; this._careFields = {};
      this._resetCarePhotos();
      const now = new Date(); this._careDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16); this._careNote = "";
      const plant = this._plantById(view.plantId); if (plant) this._beginEdit(plant);
      const targetId = view.plantId; const hass = this.hass; const context = this._context;
      if (hass && !this._blocked) {
        void this._loadCare(targetId, context);
        void api.evaluation(hass, targetId)
          .then(evaluation => { if (context === this._context) this._evaluations = { ...this._evaluations, [targetId]: evaluation }; })
          .catch(() => undefined);
        void api.plantHealth(hass, targetId)
          .then(composite => { if (context === this._context) { this._health = { ...this._health, [targetId]: composite }; this._healthError = ""; } })
          .catch((e: unknown) => { if (context === this._context) { const next = { ...this._health }; delete next[targetId]; this._health = next; this._healthError = this._friendly(e); } });
      }
    }
    else { this._base = null; this._edits = null; this._conflict = null; }
    this._syncImage(); this._syncThumbnails(); void this.updateComplete.then(() => {
      const page = resumed && this._view === view ? this.shadowRoot?.querySelector("smart-plants-timeline") : null;
      if (page && origin) { page.resume(origin.eventId); return; }
      page?.resume(null);
      // The views share one scrolling page, and the care timeline is long:
      // what follows it, and the timeline itself, starts at the top.
      if (timeline) this.shadowRoot?.querySelector<HTMLElement>(".panel-content")?.scrollIntoView?.({ block: "start" });
      this.shadowRoot?.querySelector<HTMLElement>("h1")?.focus();
    });
  }
  private _handleMenuAction(event: CustomEvent<{ item: { value: string } }>): void {
    if (event.detail.item.value === "add-plant") this._show({ kind: "create" });
    if (event.detail.item.value === "back-to-overview") this._show({ kind: "list" });
    if (event.detail.item.value === "notifications") this._openNotificationsPage();
    if (event.detail.item.value === "timeline") this._openTimeline();
    if (event.detail.item.value === "water") this._openWater();
    if (event.detail.item.value === "archive" && !this._formBusy) this._openArchive(null);
    if (event.detail.item.value === "snooze-all") this._openSnoozeAll();
    if (event.detail.item.value === "integration-options") this._navigate("/config/integrations/integration/smart_plants");
    if (event.detail.item.value === "documentation") window.open(DOCUMENTATION_URL, "_blank", "noopener,noreferrer");
  }
  // The plant's own actions sit in the ⋮ menu of the plant's top card.
  private _handlePlantAction(plant: PlantRecord, value: string): void {
    const device = plantDevice(plant, this._devices);
    if (value === "open-device" && device) this._navigate(`/config/devices/device/${encodeURIComponent(device.id)}`);
    if (value === "download-diagnostics") this._downloadDiagnostics(plant);
    if (value === "toggle-monitoring") this._toggleMonitoring(plant);
    if (value === "snooze") this._openSnooze(plant);
    if (value === "delete-plant") this._openDialog("delete", this._plantMenuTrigger());
    if (value === "retire-plant") this._openDialog("retire", this._plantMenuTrigger());
  }
  private _plantMenuTrigger(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>(".plant-menu [slot=trigger]") ?? null;
  }
  // The Notifications page has its own address, so it can be linked to and
  // Back in the browser leaves it.
  private _openNotificationsPage(): void {
    if (this._formBusy) return;
    this._show({ kind: "notifications", from: this._view.kind === "detail" ? this._view.plantId : null });
    this._navigate(`${this.route?.prefix || "/smart-plants"}/notifications`);
  }
  // So does the care timeline.
  private _openTimeline(): void {
    if (this._formBusy) return;
    this._timelineOrigin = null;
    this._show({ kind: "timeline" });
    this._navigate(`${this.route?.prefix || "/smart-plants"}/timeline`);
  }
  private _openWater(): void {
    if (this._formBusy) return;
    this._show({ kind: "water" });
    this._navigate(`${this._prefix()}/water`);
  }
  // A source was saved or removed, or a question answered, on the Rain and irrigation page.
  private _waterChanged({ message, rise, undo }: WaterChange): void {
    // The page may be closed by the time the user takes an answer back.
    const action = () => { if (this.shadowRoot?.querySelector("smart-plants-water-page")) undo?.(); else if (rise) void this._answerRise(rise.plant_id, rise.id, null); };
    if (message) this._toast(message, undo && { text: this._l.t("watering.undo"), action });
    this._timelineChanged();
    void this._refresh(false);
  }
  // A plant button on the care timeline: the plant's Care tab with the entry
  // highlighted once its history is there, or a retired plant's own page.
  // Either has its own address on top of the timeline's, so Back in the
  // browser returns there.
  private _openFromTimeline(detail: TimelineOpenDetail): void {
    const origin = { plantId: detail.plantId, eventId: detail.eventId };
    if (detail.retired) {
      this._timelineOrigin = origin; this._show({ kind: "archive", plantId: detail.plantId }, false, true);
      this._navigate(`${this._prefix()}/retired/${encodeURIComponent(detail.plantId)}`, { smartPlantsTimeline: origin });
      return;
    }
    if (!this._plantById(detail.plantId)) return;
    this._showFromTimeline(origin);
    this._navigate(this._plantPath(detail.plantId), { smartPlantsTimeline: origin });
  }
  private _showFromTimeline(origin: TimelineOrigin, force = false): void {
    this._timelineOrigin = origin;
    this._show({ kind: "detail", plantId: origin.plantId }, force, true);
    this._detailSection = "care";
    this._careFlashPending = { ...origin };
    if (this._careHistory) this._flashPending();
  }
  // The panel's Back button: to the care timeline from a plant opened there,
  // from a retired plant to the list of them, otherwise to the overview.
  private _back(): void {
    const view = this._view;
    if (view.kind === "detail" && this._formBusy) return;
    if (view.kind === "notifications") { this._leaveNotifications(); return; }
    if (this._timelineOrigin && (view.kind === "detail" || view.kind === "archive")) {
      // The timeline is the page before in the browser's history.
      if (this._timelineMark(view.plantId)) { history.back(); return; }
      this._show({ kind: "timeline" }, false, true);
      if ((this._view as View).kind === "timeline") this._replaceAddress(`${this._prefix()}/timeline`);
      return;
    }
    if (view.kind === "archive" && view.plantId && this._archivedCount) this._openArchive(null, true);
    else this._show({ kind: "list" });
  }
  // A change saved after its plant was left shows on the care timeline too.
  private _timelineChanged(): void { if (this._view.kind === "timeline") this._timelineReads++; }
  private _flashPending(): void {
    const pending = this._careFlashPending;
    if (!pending || this._view.kind !== "detail" || this._view.plantId !== pending.plantId) { this._careFlashPending = null; return; }
    this._careFlashPending = null;
    // At once: a smooth scroll still running when the user goes back would
    // move the timeline.
    if (this._careHistory?.events.some(event => event.id === pending.eventId)) this._flashCare(pending.eventId, true);
  }
  // The Retired plants pages have their own address too. Going between the
  // list and a plant from inside the panel adds a browser history entry;
  // the panel's own Back replaces it.
  private _openArchive(plantId: string | null, replace = false): void {
    this._timelineOrigin = null;
    this._show({ kind: "archive", plantId });
    const path = `${this.route?.prefix || "/smart-plants"}/retired${plantId ? `/${encodeURIComponent(plantId)}` : ""}`;
    if (location.pathname === path) return;
    if (replace) this._replaceAddress(path);
    else this._navigate(path);
  }
  private _leaveNotifications(): void {
    const from = this._view.kind === "notifications" ? this._view.from : null;
    this._show(from && this._plantById(from) ? { kind: "detail", plantId: from } : { kind: "list" });
  }
  private _openNotifications(trigger: HTMLElement | null): void {
    this._notificationsReturn = trigger; this._notificationsOpen = true;
  }
  private _closeNotifications(): void {
    this._notificationsOpen = false;
    const target = this._notificationsReturn?.isConnected ? this._notificationsReturn : this.shadowRoot?.querySelector<HTMLElement>(".panel-appbar ha-dropdown [slot=trigger]");
    this._notificationsReturn = null; target?.focus();
  }
  // Home Assistant's own client-side navigation.
  private _navigate(path: string, data: unknown = null): void {
    history.pushState(data, "", path);
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }
  // The open photo viewer: the plant's, or the one inside the care timeline's
  // or a retired plant's page.
  private _photoViewer(): HTMLElementTagNameMap["sp-photo-viewer"] | null {
    const root = this.shadowRoot;
    const pages = [this, ...root?.querySelectorAll("smart-plants-timeline, smart-plants-archive") ?? []];
    return pages.map(page => page.shadowRoot?.querySelector("sp-photo-viewer")).find(viewer => viewer) ?? null;
  }
  // Shows Home Assistant's toast, with an optional action such as Undo. The
  // toast would be behind the open photo viewer, so the viewer says it; only
  // an action still needs the toast.
  private _toast(message: string, action?: { text: string; action: () => void }): void {
    const viewer = this._photoViewer();
    viewer?.notify(message);
    if (viewer && !action) return;
    this.dispatchEvent(new CustomEvent("hass-notification", { bubbles: true, composed: true, detail: { message, duration: action ? 8000 : 4000, ...(action ? { action } : {}) } }));
  }
  private _openFromOverview(detail: OpenPlantDetail, force = false): void {
    this._timelineOrigin = null;
    this._show({ kind: "detail", plantId: detail.plantId }, force);
    if (detail.section) this._detailSection = detail.section;
  }
  private _selectSection(section: string): void {
    if ((DETAIL_SECTIONS as readonly string[]).includes(section) && section !== this._detailSection) this._detailSection = section as DetailSection;
  }
  // Switches tab from a button inside the tab body. The body is replaced, so
  // focus moves to the selected tab and keyboard users keep their place.
  private _openSection(section: DetailSection): void {
    this._selectSection(section);
    const context = this._context;
    void this.updateComplete.then(() => {
      if (context !== this._context) return;
      const root = this.shadowRoot;
      const tab = root?.querySelector<HTMLElement>(`#tab-${section}`) ?? [...root?.querySelectorAll<HTMLElement & { panel?: string }>("ha-tab-group-tab") ?? []].find(item => item.panel === section);
      tab?.focus();
    });
  }
  // Switches tab and brings a part of it into view, for links between tabs.
  private _goTo(section: DetailSection, target?: string, expand?: Expandable): void {
    this._selectSection(section);
    if (expand) this._setExpanded(expand, true);
    const context = this._context;
    void this.updateComplete.then(() => {
      if (context !== this._context || !target) return;
      const node = this.shadowRoot?.querySelector<HTMLElement>(target);
      node?.scrollIntoView?.({ block: "nearest" }); node?.focus();
    });
  }
  private _setExpanded(key: Expandable, open: boolean): void {
    const next = new Set(this._expanded); if (open) next.add(key); else next.delete(key); this._expanded = next;
  }
  // Keeps the open plant's editor on the revision just written by a quick
  // action; any other change still goes through the conflict review.
  private _followQuickWrite(plant: PlantRecord): void {
    if (this._base?.id === plant.id && !this._conflict && !this._formBusy && this._base.revision + 1 === plant.revision) this._rebaseEdits(this._base, plant);
  }
  // Retries once after a revision conflict, with the refreshed plant revision.
  private async _withRevision<T>(plantId: string, operation: (revision: number) => Promise<T>): Promise<T> {
    const current = this._plantById(plantId);
    if (!current) throw new ApiError("not_found", "Plant not found.");
    try { return await operation(current.revision); }
    catch (e) {
      if (!(e instanceof ApiError && e.code === "revision_conflict")) throw e;
      await this._refresh(false);
      const latest = this._plantById(plantId);
      if (!latest) throw e;
      return await operation(latest.revision);
    }
  }
  private _setWatering(plantId: string, busy: boolean): void {
    const next = new Set(this._watering); if (busy) next.add(plantId); else next.delete(plantId); this._watering = next;
  }
  private _adopt(plant: PlantRecord): void {
    this._ownWriteAt = Date.now();
    const latest = this._plantById(plant.id);
    if (!latest || latest.revision <= plant.revision) this._plants = this._plants.map(p => p.id === plant.id ? plant : p);
    const entry = this._overview[plant.id];
    if (entry && entry.revision < plant.revision) this._overview = { ...this._overview, [plant.id]: { ...entry, revision: plant.revision } };
  }
  private async _logWatering(plantId: string): Promise<void> {
    const plant = this._plantById(plantId);
    if (!this.hass || !plant || this._blocked || this._watering.has(plantId)) return;
    const hass = this.hass; const l = this._l;
    this._setWatering(plantId, true); this._error = ""; this._request++;
    try {
      const result = await this._withRevision(plantId, revision => api.addWatering(hass, plantId, revision, localTimestamp(new Date()), null));
      this._adopt(result.plant); this._followQuickWrite(result.plant);
      const entry = this._overview[plantId];
      if (entry) this._overview = { ...this._overview, [plantId]: { ...entry, last_watered_at: result.event.occurred_at } };
      // A logged watering can take over the photos of a detected one; undoing
      // it removes them too, so it asks first.
      this._toast(l.t("watering.logged", { name: plant.name }), { text: l.t("watering.undo"), action: () => { if (this._confirmPhotoLoss(plantId, result.event.id, photoCount(result.event))) void this._undoWatering(plantId, plant.name, result.event.id); } });
    } catch (e) {
      this._error = this._friendly(e);
    } finally {
      this._setWatering(plantId, false);
      this._timelineChanged(); void this._refresh(false);
    }
  }
  private async _undoWatering(plantId: string, name: string, eventId: string): Promise<void> {
    if (!this.hass || this._blocked) return;
    const hass = this.hass; this._request++;
    try {
      const result = await this._withRevision(plantId, revision => api.deleteCareEvent(hass, plantId, revision, eventId));
      this._adopt(result.plant); this._followQuickWrite(result.plant);
      const entry = this._overview[plantId];
      if (entry) this._overview = { ...this._overview, [plantId]: { ...entry, last_watered_at: result.summary.last_watered_at } };
      this._toast(this._l.t("watering.removed", { name }));
    } catch (e) { this._error = this._friendly(e); }
    finally { this._timelineChanged(); void this._refresh(false); }
  }
  private async _loadCare(plantId: string, context: number, request?: number): Promise<void> {
    if (!this.hass) return;
    const careRequest = ++this._careRequest;
    try {
      // Without its rain and irrigation the care history is still there.
      const [history, water] = await Promise.all([api.careHistory(this.hass, plantId), api.waterHistory(this.hass, plantId).catch(() => null)]);
      if (careRequest === this._careRequest && context === this._context && (request === undefined || request === this._request) && this._view.kind === "detail" && this._view.plantId === plantId) {
        this._careHistory = history; this._waterHistory = water; this._careLoadError = "";
        if (this._careFlashPending) this._flashPending();
      }
    } catch (error) {
      if (careRequest === this._careRequest && context === this._context && (request === undefined || request === this._request)) { this._careHistory = null; this._careLoadError = this._friendly(error); }
    }
  }
  // While the care history is missing: loading, or the failed read with a retry.
  private _renderCareMissing(plantId: string) {
    const l = this._l;
    // Two rows in the shape of care entries hold the place of the list.
    if (!this._careLoadError) return html`<div class="care-skeleton" aria-busy="true"><p class="sr-only" role="status">${l.t("care.loading")}</p>
      <ul class="list" aria-hidden="true">${[0, 1].map(() => html`<li class="li"><span class="sk round sk-ic"></span><span class="li-main"><span class="sk line sk-title"></span><span class="sk line sk-meta"></span></span><span></span></li>`)}</ul></div>`;
    return html`<div class="card-b load-error" role="alert"><span>${l.t("care.load_failed", { error: this._careLoadError })}</span>
      <button type="button" class="btn text sm" @click=${(e: Event) => this._retryCare(plantId, e.currentTarget as HTMLElement)}>${l.t("history.retry")}</button></div>`;
  }
  private _retryCare(plantId: string, button: HTMLElement): void {
    const context = this._context;
    this._careLoadError = "";
    void this._loadCare(plantId, context).then(() => this._refocus(button, context));
  }
  // After a retry removed its button, focus goes to the page heading instead of being lost.
  private _refocus(button: HTMLElement, context: number): void {
    void this.updateComplete.then(() => { if (context === this._context && !button.isConnected) this.shadowRoot?.querySelector<HTMLElement>("h1")?.focus(); });
  }
  // A failed status read, with a retry. On the plant page the readings and
  // status are missing, which must not look like a plant without sensors.
  private _renderStatusError() {
    const l = this._l;
    return html`<div class="error load-error" role="alert"><span>${l.t("overview.status_unavailable", { error: this._overviewError })}</span>
      <button type="button" class="btn text sm" ?disabled=${this._loading} @click=${(e: Event) => { const button = e.currentTarget as HTMLElement; const context = this._context; void this._refresh(false).then(() => this._refocus(button, context)); }}>${l.t("history.retry")}</button></div>`;
  }
  // ---- History chart ----
  // The plant's own sensor for a role. Its statistics survive a swap of the
  // physical sensor, so the chart follows the plant rather than the hardware.
  private _historyEntity(plant: PlantRecord, role: ReadingRole): string | undefined {
    const uniqueId = `smart_plants:${plant.id}:${role}`;
    return this._entities.find(e => e.platform === "smart_plants" && e.unique_id === uniqueId && e.entity_id.startsWith("sensor."))?.entity_id;
  }
  // Roles with assigned sensors and a registered plant sensor, soil moisture first.
  private _historyRoles(plant: PlantRecord): ReadingRole[] {
    return READING_ROLES.filter(role => ((role === "moisture" ? moistureRole(plant) : roleSourceConfig(plant, role))?.sources.length ?? 0) > 0 && this._historyEntity(plant, role) !== undefined);
  }
  private _historyTarget(plant: PlantRecord): { role: ReadingRole; roles: ReadingRole[]; entityId: string; key: string } | null {
    const roles = this._historyRoles(plant);
    const role = roles.includes(this._historyRole) ? this._historyRole : roles[0];
    const entityId = role ? this._historyEntity(plant, role) : undefined;
    return role && entityId ? { role, roles, entityId, key: `${entityId}|${this._historyRange}` } : null;
  }
  // Loads the chart's data when the shown sensor or range changes, and again
  // every few minutes while the chart stays open.
  private _syncHistory(force = false): void {
    const plant = this._view.kind === "detail" && this._detailSection === "overview" ? this._plantById(this._view.plantId) : undefined;
    if (!plant || !this.hass || this._blocked || !this.isConnected) return;
    const target = this._historyTarget(plant);
    if (!target) return;
    const { key, entityId, role } = target;
    const sameKey = this._history?.key === key;
    if (sameKey && !force && Date.now() - this._historyLoadedAt < HISTORY_REFRESH_MS) return;
    const request = ++this._historyRequest; this._historyLoadedAt = Date.now();
    // A refresh keeps the drawn chart until the new values arrive.
    if (!sameKey || this._history?.status !== "ready") {
      const previous = this._history;
      const previousRange = previous?.key.slice(previous.key.lastIndexOf("|") + 1) as HistoryRange | undefined;
      const stale = previous && !sameKey && previous.key.startsWith(`${entityId}|`) && previousRange
        ? previous.status === "ready" ? previous.points.length ? { range: previousRange, points: previous.points } : undefined : previous.stale
        : undefined;
      this._history = { key, status: "loading", points: [], ...(stale ? { stale } : {}) };
    }
    const spec = RANGE_SPECS[this._historyRange];
    const units = role === "temperature" || role === "soil_temperature" ? { temperature: "°C" } : undefined;
    void api.statistics(this.hass, entityId, new Date(Date.now() - spec.spanMs), spec.period, units).then(points => {
      if (request === this._historyRequest) this._history = { key, status: "ready", points };
    }).catch((e: unknown) => {
      // Without the recorder Home Assistant does not know the command at all.
      if (request === this._historyRequest) this._history = { key, status: e instanceof ApiError && e.code === "unknown_command" ? "unavailable" : "error", points: [] };
    });
  }
  private _renderHistory(plant: PlantRecord) {
    const target = this._historyTarget(plant);
    if (!target) return nothing;
    const l = this._l; const o = this._overview[plant.id];
    const data = this._history?.key === target.key ? this._history : null;
    const care = (this._careHistory?.events ?? []).map(event => ({ t: Date.parse(event.occurred_at), kind: event.kind })).filter(event => Number.isFinite(event.t));
    const lastWatered = Date.parse(lastWatering(o).at ?? "");
    return renderHistoryCard(l, {
      roles: target.roles, role: target.role, range: this._historyRange, status: data?.status ?? "loading", points: data?.points ?? [], stale: data?.stale,
      reading: o?.roles[target.role], care,
      lastWatered: Number.isFinite(lastWatered) ? lastWatered : null, now: Date.now(),
      // Other care starts on fertilizing next to the watering button, so the
      // two buttons do not open the same form.
      onLogCare: this._blocked ? null : (kind, t) => this._logCareAt(kind ?? (target.role === "moisture" ? "fertilizing" : "watering"), t, kind === null),
      onRole: role => { this._historyRole = role; store(HISTORY_ROLE_KEY, role); },
      onRange: range => { this._historyRange = range; store(HISTORY_RANGE_KEY, range); },
      // Home Assistant's own dialog for the sensor, with its chart and the link to History.
      onOpen: () => { this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: target.entityId } })); },
      onRetry: () => this._syncHistory(true),
    });
  }
  // `photoOnly`: a note whose photos stand in for its text.
  private _carePayload(photoOnly = false): CareEvent["payload"] {
    const note = this._careNote.trim() || null;
    switch (this._careKind) {
      case "watering": case "task": return { note };
      case "fertilizing": {
        const amount = this._careFields.amount?.trim() ? Number(this._careFields.amount) : null;
        return { product: this._careFields.product?.trim() || null, amount, unit: amount === null ? null : this._careFields.unit || null, note };
      }
      case "pruning": return { part: this._careFields.part?.trim() || null, note };
      case "repotting": return { container: this._careFields.container?.trim() || null, medium: this._careFields.medium?.trim() || null, note };
      case "pest_control": return { pest: this._careFields.pest?.trim() || null, product: this._careFields.product?.trim() || null, note };
      case "note": { const text = this._careFields.text?.trim() ?? ""; return { text: text || (photoOnly ? null : "") }; }
    }
  }
  private _editCare(event: CareEvent): void {
    this._careEditingId = event.id; this._careKind = event.kind; this._careNote = typeof event.payload.note === "string" ? event.payload.note : "";
    this._careDate = dateTimeInput(event.occurred_at);
    const p = event.payload;
    this._careFields = Object.fromEntries(Object.entries(p).map(([key, value]) => [key, value === null || value === undefined ? "" : String(value)]));
    this._careError = ""; this._formGen++;
    this._clearPicked(); this._careRemoved = new Set(); this._photoStatus = ""; this._photoAlert = "";
  }
  // How an entry is named: its kind, or for a care task entry the task's name.
  private _eventTitle(plant: PlantRecord, event: Pick<CareEvent, "kind" | "task_id">): string {
    const task = event.task_id ? (plant.care_tasks ?? []).find(item => item.id === event.task_id) : undefined;
    return event.kind === "task" && task ? taskName(this._l, task) : this._l.t(`care_kind.${event.kind}`);
  }

  // ---- Care photos ----
  // The limits the backend reports; without them (an older backend, or a
  // user who isn't an administrator) no photo can be added.
  private _photoLimits(): CarePhotoLimits | null {
    return this.hass?.user?.is_admin === false ? null : parseCarePhotoLimits(this._capabilities?.care_photo_limits);
  }
  private _plantPhotoCount(): number { return (this._careHistory?.events ?? []).reduce((n, event) => n + photoCount(event), 0); }
  // How many more photos the entry in the form can take, and why none when it is full.
  private _photoRoom(limits: CarePhotoLimits, edited: CareEvent | undefined): { room: number; full: string } {
    const l = this._l;
    const kept = (edited?.photos ?? []).filter(id => !this._careRemoved.has(id)).length;
    const entryRoom = limits.per_entry - kept - this._carePicked.length;
    const plantRoom = limits.per_plant - this._plantPhotoCount() + this._careRemoved.size - this._carePicked.length;
    if (entryRoom <= 0) return { room: 0, full: l.t("care_photos.entry_full", { max: limits.per_entry }) };
    if (plantRoom <= 0) return { room: 0, full: l.t("care_photos.plant_full", { max: limits.per_plant }) };
    return { room: Math.min(entryRoom, plantRoom), full: "" };
  }
  private _clearPicked(): void {
    for (const photo of [...this._carePicked, ...this._staged]) this._dropEntry(photo);
    this._staged = []; this._review = null; this._cropping = null; this._cropWaiting = null;
    this._carePicked = []; this._photoDrop = false; this._notePending = null; this._savedNote = null;
  }
  private _clearPhotoRetry(): void {
    for (const photo of this._photoRetry?.photos ?? []) URL.revokeObjectURL(photo.url);
    this._photoRetry = null;
  }
  // Leaving the plant, or the panel: running uploads stop and every photo
  // picked or shown lets go of its object URL.
  private _resetCarePhotos(): void {
    this._formGen++;
    this._uploadAbort?.abort(); this._uploadAbort = undefined;
    const question = this._lowDisk; this._lowDisk = null; question?.answer(false);
    this._clearPicked(); this._clearPhotoRetry(); this._careRemoved = new Set(); this._photoStatus = ""; this._photoAlert = ""; this._lowDiskEntry = null;
    this._viewer = null; this._viewerReturn = null;
    window.clearTimeout(this._sproutTimer); this._sproutEvent = null; this._sproutPhotos = new Set(); this._photoSavedText = "";
  }
  private _editedEvent(): CareEvent | undefined {
    return this._careEditingId ? this._careHistory?.events.find(event => event.id === this._careEditingId) : undefined;
  }
  // Prepares picked or dropped photos for upload. Photos beyond the room
  // left and files that can't be used are named in the alert line; the rest
  // join the previews and upload when the entry is saved.
  // Saving waits until they are ready: a photo that finished after the save
  // would otherwise join the next entry.
  private _pickPhotos(files: File[]): Promise<void> {
    if (!files.length || !this._photoLimits() || this._formBusy) return Promise.resolve();
    if (touchScreen()) return this._stagePhotos(files);
    const gen = this._formGen;
    // A new form starts its own queue, so photos still being prepared for a
    // closed form never hold up this one.
    if (this._preparingGen !== gen) { this._preparingGen = gen; this._preparing = 0; this._pickQueue = Promise.resolve(); }
    this._preparing += files.length;
    // Each photo counts until it is ready, left out or given up; whatever the
    // batch did not get to stops counting when it ends.
    const batch = { left: files.length };
    const run = this._pickQueue.then(() => this._preparePicked(files, gen, batch)).finally(() => {
      if (this._preparingGen === gen) this._preparing = Math.max(0, this._preparing - batch.left);
    });
    this._pickQueue = run.catch(() => undefined);
    return run;
  }
  private _preparingNow(): number {
    return this._preparingGen === this._formGen ? this._preparing : 0;
  }
  private async _preparePicked(files: File[], gen: number, batch: { left: number }): Promise<void> {
    const limits = this._photoLimits(); if (!limits || this._formBusy || gen !== this._formGen) return;
    const handled = () => { batch.left--; if (this._preparingGen === gen) this._preparing = Math.max(0, this._preparing - 1); };
    const l = this._l; const context = this._context; const editing = this._careEditingId;
    const problems: string[] = []; let dropped = 0; let full = "";
    this._photoAlert = ""; this._formRetry = false; this._photoStatus = "";
    // The form closed or moved to another entry while a photo was prepared.
    const moved = () => gen !== this._formGen || context !== this._context || editing !== this._careEditingId || !(this._careFormOpen || this._careEditingId);
    for (const file of files) {
      const room = this._photoRoom(limits, this._editedEvent());
      if (room.room <= 0) { dropped++; full = room.full; handled(); continue; }
      let prepared: File;
      // The original stays with the photo until the entry is saved, for a
      // crop; the same decode gives the editor its working copy.
      const source = new PhotoSource(file);
      try { prepared = await prepareImage(file, l, { onWorkingCopy: copy => source.setWork(copy) }); }
      catch (e) { source.release(); if (moved()) return; problems.push(l.t("care_photos.unusable", { name: file.name, reason: (e as Error).message })); handled(); continue; }
      source.settle();
      if (moved()) { source.release(); return; }
      this._carePicked = [...this._carePicked, { key: ++this._pickKey, photoKey: newPhotoKey(), file: prepared, url: URL.createObjectURL(prepared), status: "picked", progress: 0, announced: 0, position: 0, error: "", source }];
      handled();
    }
    if (dropped) problems.push(full === l.t("care_photos.entry_full", { max: limits.per_entry }) ? l.tn(dropped, "care_photos.too_many_one", "care_photos.too_many_other", { max: limits.per_entry }) : full);
    this._photoAlert = problems.join(" ");
  }
  private _removePicked(key: number): void {
    const photo = this._carePicked.find(item => item.key === key);
    if (photo) this._dropEntry(photo);
    this._carePicked = this._carePicked.filter(item => item.key !== key);
    this._photoAlert = "";
  }
  // Photos added from the review that aren't ready yet, and photos being
  // prepared again after a crop. Saving waits for them too.
  private _recropping(): number { return this._carePicked.filter(photo => photo.preparing || photo.pending).length; }
  private _photosPreparing(): number { return this._preparingNow() + this._recropping(); }
  // Why photos beyond the room left were not added.
  private _refused(dropped: number, limits: CarePhotoLimits, edited: CareEvent | undefined): string {
    const l = this._l;
    const kept = (edited?.photos ?? []).filter(id => !this._careRemoved.has(id)).length;
    const entryRoom = limits.per_entry - kept - this._carePicked.length;
    const plantRoom = limits.per_plant - this._plantPhotoCount() + this._careRemoved.size - this._carePicked.length;
    return entryRoom <= plantRoom ? l.tn(dropped, "care_photos.too_many_one", "care_photos.too_many_other", { max: limits.per_entry }) : l.t("care_photos.plant_full", { max: limits.per_plant });
  }
  // A photo in the review or in the form.
  private _entry(key: number): PickedPhoto | undefined {
    return this._staged.find(photo => photo.key === key) ?? this._carePicked.find(photo => photo.key === key);
  }
  // Lets go of a photo that leaves the review or the form.
  private _dropEntry(photo: PickedPhoto): void {
    photo.source?.release(); URL.revokeObjectURL(photo.url);
    if (photo.preview) URL.revokeObjectURL(photo.preview);
  }
  // Touch screens: picked photos open in the review, full-window, where each
  // can be cropped before Add puts them into the form. They are prepared in
  // the background meanwhile, one after another; photos beyond the room left
  // are named in the alert line at once.
  private _stagePhotos(files: File[]): Promise<void> {
    const limits = this._photoLimits(); if (!limits) return Promise.resolve();
    const gen = this._formGen;
    if (this._preparingGen !== gen) { this._preparingGen = gen; this._preparing = 0; this._pickQueue = Promise.resolve(); }
    const edited = this._editedEvent();
    const { room, full } = this._photoRoom(limits, edited);
    const take = files.slice(0, Math.max(0, room - this._preparingNow()));
    this._photoAlert = ""; this._formRetry = false; this._photoStatus = "";
    if (take.length < files.length) this._photoAlert = room > 0 ? this._refused(files.length - take.length, limits, edited) : full;
    if (!take.length) return Promise.resolve();
    for (const photo of this._staged) this._dropEntry(photo);
    // Until a photo is ready, the review shows the original.
    this._staged = take.map(file => ({ key: ++this._pickKey, photoKey: newPhotoKey(), file, url: URL.createObjectURL(file), status: "picked", progress: 0, announced: 0, position: 0, error: "",
      source: new PhotoSource(file), pending: true }));
    const trigger = this.shadowRoot?.querySelector<HTMLElement>("#care-form .photo-add input[type=file]") ?? null;
    this._review = { mode: "new", keys: this._staged.map(photo => photo.key), trigger, error: "", announcement: "" };
    return Promise.all(this._staged.map(photo => this._queuePrepare(photo.key, photo.source!))).then(() => undefined);
  }
  // Prepares a photo of the review or the form for upload: the first time
  // with the working copy from the same decode, after a crop again from the
  // original. Every preparation waits in the same queue as picked photos, so
  // only one photo is decoded at a time, and one that a newer crop replaced
  // is skipped before it decodes.
  private _queuePrepare(key: number, source: PhotoSource): Promise<void> {
    const generation = source.generation;
    const run = this._pickQueue.then(() => this._prepareEntry(key, source, generation));
    this._pickQueue = run.catch(() => undefined);
    return run;
  }
  private async _prepareEntry(key: number, source: PhotoSource, generation: number): Promise<void> {
    const original = source.original; const l = this._l;
    const stale = () => source.released || source.generation !== generation || this._entry(key)?.source !== source;
    if (!original || stale()) return;
    const crop = source.crop;
    let prepared: File;
    try { prepared = await prepareImage(original, l, { crop, onWorkingCopy: source.work ? undefined : copy => source.setWork(copy) }); }
    catch (e) {
      source.settle();
      if (!stale()) this._prepareFailed(key, source, original.name, (e as Error).message);
      return;
    }
    source.settle();
    const photo = this._entry(key);
    if (stale() || !photo || photo.status !== "picked") return;
    source.applied = crop;
    URL.revokeObjectURL(photo.url); if (photo.preview) URL.revokeObjectURL(photo.preview);
    this._updatePhoto(key, { file: prepared, url: URL.createObjectURL(prepared), preview: "", pending: false, preparing: false });
  }
  // A photo that can't be used leaves the review or the form. A crop that
  // can't be made leaves the photo as it was, and the alert line says so.
  private _prepareFailed(key: number, source: PhotoSource, name: string, reason: string): void {
    const photo = this._entry(key); if (!photo) return;
    if (!photo.pending) {
      if (photo.preview) URL.revokeObjectURL(photo.preview);
      source.crop = source.applied; source.generation++;
      this._updatePhoto(key, { preparing: false, preview: "" });
      this._photoAlert = this._l.t("photo_crop.failed", { name, reason });
      return;
    }
    const message = this._l.t("care_photos.unusable", { name, reason });
    this._dropEntry(photo);
    this._staged = this._staged.filter(item => item.key !== key);
    this._carePicked = this._carePicked.filter(item => item.key !== key);
    const review = this._review;
    if (review?.keys.includes(key)) this._review = { ...review, keys: review.keys.filter(item => item !== key), error: message };
    this._photoAlert = [this._photoAlert, message].filter(Boolean).join(" ");
  }
  // Add puts the reviewed photos into the form in their order, those not
  // ready yet with a seedling until they are. Close drops them. Focus goes
  // back to where the review was opened from.
  private _finishReview(how: "add" | "discard" | "done"): void {
    const review = this._review; if (!review) return;
    this._review = null; this._cropWaiting = null;
    if (this._cropping) this._closeCrop();
    if (review.mode === "new") {
      const staged = this._staged; this._staged = [];
      // The room was checked when they were picked; it is checked again in case it changed.
      const limits = this._photoLimits(); const edited = this._editedEvent();
      const { room, full } = how === "add" && limits ? this._photoRoom(limits, edited) : { room: 0, full: "" };
      const fit = Math.max(0, room);
      for (const photo of staged.slice(fit)) this._dropEntry(photo);
      if (how === "add" && limits && fit < staged.length) this._photoAlert = fit ? this._refused(staged.length - fit, limits, edited) : full;
      if (fit) this._carePicked = [...this._carePicked, ...staged.slice(0, fit)];
    }
    const trigger = review.trigger;
    void this.updateComplete.then(() => {
      const target = trigger?.isConnected ? trigger : this.shadowRoot?.querySelector<HTMLElement>("#care-form .photo-add input[type=file], #care-form .photo-previews li:last-child button");
      target?.focus({ preventScroll: true });
    });
  }
  private _openReview(key: number, trigger: HTMLElement): void {
    if (this._formBusy) return;
    this._review = { mode: "edit", keys: [key], trigger, error: "", announcement: "" };
  }
  // The photos the review shows, with the number the form gives them.
  private _reviewItems(): ReviewItem[] {
    const review = this._review; if (!review) return [];
    const stored = this._editedEvent()?.photos?.length ?? 0;
    return review.keys.flatMap((key, index) => {
      const photo = this._entry(key);
      if (!photo?.source || photo.source.released) return [];
      if (review.mode === "edit" && photo.pending) return [];
      const number = review.mode === "new" ? index + 1 : stored + this._carePicked.indexOf(photo) + 1;
      return [{ key, url: photo.preview || photo.url, cropped: !!photo.source.crop, number }];
    });
  }
  private _sourceOf(key: number): PhotoSource | null {
    const source = this._entry(key)?.source;
    return source && !source.released ? source : null;
  }
  private _reviewNumber(key: number): number {
    return this._reviewItems().find(item => item.key === key)?.number ?? 1;
  }
  // Opens the crop editor. In the review a photo whose working copy is still
  // being made says so and opens once it is there; a photo that can't get
  // one says that instead.
  private async _requestCrop(key: number, trigger: HTMLElement): Promise<void> {
    const source = this._sourceOf(key);
    if (!source || this._formBusy) return;
    if (!source.work) {
      const index = this._reviewNumber(key);
      this._cropWaiting = key;
      if (this._review) this._review = { ...this._review, announcement: this._l.t("photo_review.crop_waiting", { index }) };
      await source.ready;
      if (this._cropWaiting !== key) return;
      this._cropWaiting = null;
      const review = this._review;
      if (!review?.keys.includes(key) || source.released) return;
      if (!source.work) { this._review = { ...review, error: this._l.t("photo_review.crop_unavailable", { index }) }; return; }
    }
    this._cropping = { key, trigger };
  }
  private _closeCrop(): void {
    const trigger = this._cropping?.trigger; this._cropping = null;
    void this.updateComplete.then(() => { if (trigger?.isConnected) trigger.focus({ preventScroll: true }); });
  }
  // A new crop: the review shows it at once from the working copy, and the
  // upload is made again from the original, after the photos before it in
  // the queue. The form shows the photo under a seedling meanwhile, and
  // saving waits for it.
  private _applyCrop(key: number, crop: PhotoCrop | null): void {
    const source = this._sourceOf(key); const photo = this._entry(key);
    this._closeCrop();
    if (!source || !photo || sameCrop(source.crop, crop)) return;
    source.crop = crop; source.generation++;
    const review = this._review;
    if (review?.keys.includes(key)) this._review = { ...review, announcement: this._l.t(crop ? "photo_review.cropped" : "photo_review.uncropped", { index: this._reviewNumber(key) }) };
    if (photo.preview) URL.revokeObjectURL(photo.preview);
    this._updatePhoto(key, { preview: "", preparing: !photo.pending });
    void this._showCrop(key, source, source.generation);
    void this._queuePrepare(key, source);
  }
  private async _showCrop(key: number, source: PhotoSource, generation: number): Promise<void> {
    const work = source.work; const crop = source.crop;
    if (!work || !crop) return;
    let blob: Blob | null = null;
    try { blob = await cropPreview(work, crop); } catch { blob = null; }
    const photo = this._entry(key);
    if (!blob || source.released || source.generation !== generation || !photo || !(photo.preparing || photo.pending)) return;
    this._updatePhoto(key, { preview: URL.createObjectURL(blob) });
  }
  private _renderReview() {
    const review = this._review; if (!review) return nothing;
    const items = this._reviewItems(); if (!items.length) return nothing;
    return html`<sp-photo-review .l=${this._l} .items=${items} .mode=${review.mode} .error=${review.error} .waiting=${this._cropWaiting} .announcement=${review.announcement}
      @review-crop=${(e: CustomEvent<ReviewCropDetail>) => void this._requestCrop(e.detail.key, e.detail.trigger)}
      @review-done=${() => this._finishReview(review.mode === "new" ? "add" : "done")}
      @review-close=${() => this._finishReview(review.mode === "new" ? "discard" : "done")}></sp-photo-review>`;
  }
  private _renderCropEditor() {
    const target = this._cropping; const source = target ? this._sourceOf(target.key) : null;
    if (!target || !source?.work) return nothing;
    return html`<sp-photo-crop .l=${this._l} .work=${source.work} .crop=${source.crop} ?touch=${touchScreen()}
      @crop-apply=${(e: CustomEvent<CropApplyDetail>) => this._applyCrop(target.key, e.detail.crop)} @crop-cancel=${() => this._closeCrop()}></sp-photo-crop>`;
  }
  private _toggleStoredPhoto(photoId: string): void {
    const next = new Set(this._careRemoved);
    if (next.has(photoId)) next.delete(photoId); else next.add(photoId);
    this._careRemoved = next; this._photoAlert = "";
  }
  private _updatePhoto(key: number, patch: Partial<PickedPhoto>): void {
    const apply = (photos: PickedPhoto[]) => photos.some(photo => photo.key === key) ? photos.map(photo => photo.key === key ? { ...photo, ...patch } : photo) : photos;
    this._carePicked = apply(this._carePicked);
    this._staged = apply(this._staged);
    if (this._photoRetry) this._photoRetry = { ...this._photoRetry, photos: apply(this._photoRetry.photos) };
  }
  // The upload's progress on its preview; the status line, which screen
  // readers announce, moves in steps of 25 %.
  private _photoProgress(photo: PickedPhoto, fraction: number, total: number): void {
    const announced = announcedProgress(fraction);
    const before = [...this._carePicked, ...this._photoRetry?.photos ?? []].find(item => item.key === photo.key);
    this._updatePhoto(photo.key, { progress: fraction, announced });
    if (before?.announced !== announced) this._photoStatus = this._l.t("care_photos.uploading", { index: photo.position, count: total, percent: this._l.percent(Math.round(announced * 100)) });
  }
  // Asks whether photos may go on a disk with little free space; the
  // question waits in the form until it is answered.
  private _askLowDisk(free: number): Promise<boolean> {
    this._lowDisk?.answer(false);
    return new Promise(resolve => { this._lowDisk = { free, answer: upload => { this._lowDisk = null; resolve(upload); } }; });
  }
  // Uploads one photo. A change saved in the meantime (a detected watering,
  // for example) is answered with revision_conflict: the plant is read again
  // and the upload tried once more. A low disk asks first; "Upload" covers
  // every photo of this entry, the next entry asks again.
  // `note` instead of an entry: the photo creates that note.
  private async _uploadOne(hass: HomeAssistantLike, plantId: string, target: string | PhotoNote, revision: number, photo: PickedPhoto, total: number, signal: AbortSignal): Promise<CarePhotoResult> {
    let conflictRetried = false;
    // A note that doesn't exist yet asks about a low disk under its own key.
    const eventId = typeof target === "string" ? target : NEW_NOTE;
    for (;;) {
      try {
        const options = { signal, allowLowDisk: this._lowDiskEntry === eventId, photoKey: photo.photoKey, onProgress: (fraction: number) => this._photoProgress(photo, fraction, total) };
        return typeof target === "string"
          ? await api.uploadCarePhoto(hass, plantId, target, revision, photo.file, options)
          : await api.uploadPhotoNote(hass, plantId, revision, target.occurredAt, target.text, photo.file, options);
      } catch (e) {
        if (e instanceof ApiError && e.code === "revision_conflict" && !conflictRetried) {
          conflictRetried = true;
          const latest = (await api.list(hass)).find(p => p.id === plantId);
          if (!latest || latest.revision === revision) throw e;
          revision = latest.revision; continue;
        }
        const free = lowDiskOverride(e);
        if (free !== null && this._lowDiskEntry !== eventId) {
          if (!await this._askLowDisk(free)) throw new ApiError("upload_cancelled", "The upload was cancelled.");
          this._lowDiskEntry = eventId; continue;
        }
        throw e;
      }
    }
  }
  // Uploads photos to a saved entry, one after another, each with the plant
  // revision the previous one returned. A photo that fails is named in the
  // form with Retry; the entry stays as it is. Each photo goes up with its
  // own key, so a retry after a lost answer never stores it twice. Returns
  // the plant after the last upload that went through, how many did, and
  // whether the run was stopped (the form closed or the page left).
  // With `note` for `eventId`, the first photo creates that note; when it
  // fails nothing was created, and the photos stay in the form. With
  // `keepOnFailure`, a run in which no photo goes up leaves them in the form
  // as well, for an edit that waits for them.
  private async _uploadPhotos(hass: HomeAssistantLike, plantId: string, eventId: string | PhotoNote, revision: number, photos: PickedPhoto[], kind: string, options: { total?: number; keepOnFailure?: boolean; gen?: number } = {}): Promise<UploadRun> {
    const l = this._l; const total = options.total ?? photos.length; const gen = options.gen ?? this._formGen;
    const abort = new AbortController(); this._uploadAbort = abort;
    let target = eventId;
    // The photos the entry had before, so only the new ones sprout in.
    const had = new Set(typeof eventId === "string" ? this._careHistory?.events.find(item => item.id === eventId)?.photos ?? [] : []);
    // The originals are let go once the upload starts: no crop from here on.
    for (const photo of photos) { photo.source?.release(); if (photo.preview) URL.revokeObjectURL(photo.preview); }
    const run = photos.map((photo, index) => ({ ...photo, source: undefined, preparing: false, preview: "", position: photo.position || index + 1 }));
    let plant: PlantRecord | null = null; let event: CareEvent | null = null; let stop: unknown = null; let reason = "";
    const failed: PickedPhoto[] = []; let uploaded = 0;
    const stopped = (): UploadRun => {
      if (this._uploadAbort === abort) this._uploadAbort = undefined;
      return { plant, event, uploaded, aborted: true };
    };
    if (gen !== this._formGen) return stopped();
    for (const photo of run) this._updatePhoto(photo.key, { status: "waiting", progress: 0, announced: 0, position: photo.position, error: "", source: undefined, preparing: false, preview: "" });
    const keep = (message: string, uncertain: boolean): UploadRun => {
      if (this._uploadAbort === abort) this._uploadAbort = undefined;
      for (const item of run) this._updatePhoto(item.key, { status: "picked", progress: 0, announced: 0, position: 0 });
      // The note may have been stored although its answer was lost: the
      // form waits, locked, for Retry or Discard.
      if (typeof target !== "string") this._notePending = uncertain ? run[0]!.photoKey : null;
      this._photoStatus = ""; this._photoAlert = message; this._formRetry = true;
      return { plant, event, uploaded: 0, aborted: false };
    };
    // A photo whose key another entry holds can't go here; it leaves the form.
    const dropConflict = (photo: PickedPhoto, message: string) => {
      URL.revokeObjectURL(photo.url);
      this._carePicked = this._carePicked.filter(item => item.key !== photo.key);
      this._photoAlert = message;
    };
    for (const photo of run) {
      if (abort.signal.aborted || gen !== this._formGen) return stopped();
      if (stop) { failed.push({ ...photo, status: "failed" }); this._updatePhoto(photo.key, { status: "failed" }); continue; }
      this._updatePhoto(photo.key, { status: "uploading" });
      this._photoStatus = l.t("care_photos.uploading", { index: photo.position, count: total, percent: l.percent(0) });
      try {
        const result = await this._uploadOne(hass, plantId, target, plant?.revision ?? revision, photo, total, abort.signal);
        if (gen !== this._formGen) return stopped();
        plant = result.plant; event = result.event; uploaded++;
        if (typeof target !== "string") {
          // The note exists now; the rest of its photos go to it, and a low
          // disk accepted for it holds for them.
          if (this._lowDiskEntry === NEW_NOTE) this._lowDiskEntry = result.event.id;
          this._notePending = null; this._savedNote = result.event.id;
          target = result.event.id;
        }
        if (this._careHistory) this._careHistory = { ...this._careHistory, care_photos: { ...this._careHistory.care_photos, ...result.carePhotos } };
        this._updatePhoto(photo.key, { status: "done", progress: 1, announced: 1 });
      } catch (e) {
        if (abort.signal.aborted || gen !== this._formGen) return stopped();
        const message = carePhotoError(l, e, error => this._friendly(error));
        if (e instanceof ApiError && e.code === "photo_key_conflict") {
          dropConflict(photo, message);
          if (typeof target !== "string") {
            if (this._uploadAbort === abort) this._uploadAbort = undefined;
            for (const item of run) if (item.key !== photo.key) this._updatePhoto(item.key, { status: "picked", progress: 0, announced: 0, position: 0 });
            this._notePending = null; this._formRetry = false; this._photoStatus = "";
            return { plant, event, uploaded: 0, aborted: false };
          }
          continue;
        }
        // Nothing was created, or it is not known: the form keeps the note
        // and its photos.
        if (typeof target !== "string") return keep(message, e instanceof ApiError && (e.code === "upload_timeout" || e.code === "unknown_error"));
        reason ||= message;
        failed.push({ ...photo, status: "failed", error: message });
        this._updatePhoto(photo.key, { status: "failed", error: message });
        if (stopsUploads(e)) stop = e;
      }
    }
    if (this._uploadAbort === abort) this._uploadAbort = undefined;
    // The care timeline's header button needs no new read for this.
    if (uploaded) this._hasCarePhotos = true;
    const message = failed.length === 1
      ? l.t("care_photos.failed", { kind, index: failed[0]!.position, count: total, reason })
      : l.t("care_photos.failed_many", { kind, failed: failed.length, count: total, reason });
    if (failed.length && options.keepOnFailure && !uploaded) return keep(message, false);
    if (!failed.length && uploaded < run.length && this._photoAlert) { this._photoStatus = ""; return { plant, event, uploaded, aborted: false }; }
    // Failed photos leave the form for the retry line; the others are done.
    const failedKeys = new Set(failed.map(photo => photo.key));
    const previous = this._photoRetry;
    this._carePicked = this._carePicked.filter(photo => !failedKeys.has(photo.key));
    if (previous) for (const photo of previous.photos) if (!failedKeys.has(photo.key)) URL.revokeObjectURL(photo.url);
    if (failed.length) {
      this._photoRetry = { plantId, eventId: String(target), kind, photos: failed, total, message };
      this._photoStatus = "";
    } else {
      this._photoRetry = null;
      this._photoStatus = l.tn(photoCount(event ?? undefined) || uploaded, "care_photos.saved_one", "care_photos.saved_other", { kind });
      this._photoSavedText = this._photoStatus;
    }
    if (uploaded && typeof target === "string") this._sprout(target, (event?.photos ?? []).filter(id => !had.has(id)));
    return { plant, event, uploaded, aborted: false };
  }
  // The thumbnails of the entry photos were just added to sprout in once; the
  // mark is gone again before a later visit to the care history.
  private _sprout(eventId: string, photoIds: string[]): void {
    window.clearTimeout(this._sproutTimer);
    if (!photoIds.length) { this._sproutEvent = null; return; }
    this._sproutPhotos = new Set(photoIds); this._sproutEvent = eventId;
    this._sproutTimer = window.setTimeout(() => { this._sproutEvent = null; this._sproutPhotos = new Set(); }, SPROUT_MS);
  }
  // Uploads the failed photos again, each with the key it had: one that was
  // stored although its answer was lost comes back as it is.
  private async _retryPhotos(): Promise<void> {
    const retry = this._photoRetry; const hass = this.hass;
    if (!retry || !hass || this._formBusy) return;
    const revision = this._plantById(retry.plantId)?.revision;
    if (revision === undefined) return;
    await this._mutate(async () => (await this._uploadPhotos(hass, retry.plantId, retry.eventId, revision, retry.photos, retry.kind, { total: retry.total })).plant ?? undefined,
      false, undefined, "care");
    if (!this._error && !this._photoRetry && this._careSavedId && this._careFormOpen) this._closeCareForm();
  }
  // Removes a photo of an entry with one retry after a revision conflict.
  // The viewer closes once the entry has no photo left.
  private async _removeCarePhoto(plantId: string, detail: PhotoRemoveDetail): Promise<void> {
    const hass = this.hass; if (!hass) return;
    let remaining = -1; let last = false;
    await this._mutate(async () => {
      const result = await this._withRevision(plantId, revision => api.deleteCarePhoto(hass, plantId, detail.eventId, detail.photoId, revision));
      remaining = photoCount(result.event);
      return result.plant;
    }, false, undefined, "care", () => {
      last = this._viewer?.timeline ? this._timelineItems().every(item => item.photoId === detail.photoId) : remaining === 0;
      return last ? null : this._l.t("care_photos.removed");
    });
    if (remaining === 0 && this._viewer?.eventId === detail.eventId && !this._viewer.timeline) this._closeViewer();
    if (!last || !this.isConnected) return;
    // The viewer closes with its last photo; the toast shows once it is gone.
    await this.updateComplete;
    this._toast(this._l.t("care_photos.removed"));
  }
  // Runs one change against the plant's revision; a change saved elsewhere in
  // the meantime is answered with revision_conflict, and the change is tried
  // once more on the plant's new revision.
  private async _onRevision<T>(hass: HomeAssistantLike, plantId: string, revision: number, operation: (revision: number) => Promise<T>): Promise<T> {
    try { return await operation(revision); }
    catch (e) {
      if (!(e instanceof ApiError && e.code === "revision_conflict")) throw e;
      const latest = (await api.list(hass)).find(p => p.id === plantId);
      if (!latest || latest.revision === revision) throw e;
      return await operation(latest.revision);
    }
  }
  // An edit with photos: the entry's fields, the photos removed in the form
  // and the new ones. A note keeps a photo or its text at every step. When
  // none of the new photos goes up, or the form closes meanwhile, nothing
  // after the uploads is done and the form stays as it was for Retry.
  private async _saveEdit(hass: HomeAssistantLike, plant: PlantRecord, edited: CareEvent, kind: CareEvent["kind"], occurredAt: string, payload: CareEvent["payload"], removed: string[], picked: PickedPhoto[], title: string, gen: number): Promise<{ plant: PlantRecord; complete: boolean }> {
    let current = plant;
    let stored = photoCount(edited);
    const textless = kind === "note" && payload.text === null;
    const live = () => { if (gen !== this._formGen) throw new DOMException("The form was closed.", "AbortError"); };
    const edit = async () => { live(); current = (await this._onRevision(hass, plant.id, current.revision, revision => api.editCareEvent(hass, plant.id, revision, edited.id, kind, occurredAt, payload))).plant; };
    const remove = async (photoId: string) => { live(); current = (await this._onRevision(hass, plant.id, current.revision, revision => api.deleteCarePhoto(hass, plant.id, edited.id, photoId, revision))).plant; stored--; };
    // A note can lose its text only while it has a photo.
    const editFirst = !textless || stored > 0;
    if (editFirst) await edit();
    // Removals first make room for the new photos; a text-less note's last
    // photo goes only once a new one is on it.
    const deferred: string[] = [];
    for (const photoId of removed) {
      if (textless && stored === 1) deferred.push(photoId); else await remove(photoId);
    }
    if (picked.length) {
      const result = await this._uploadPhotos(hass, plant.id, edited.id, current.revision, picked, title, { keepOnFailure: true, gen });
      if (result.plant) current = result.plant;
      if (result.aborted || !result.uploaded) return { plant: current, complete: false };
    }
    if (!editFirst) await edit();
    for (const photoId of deferred) await remove(photoId);
    return { plant: current, complete: true };
  }
  // Whether to go on with an undo that deletes an entry with photos.
  private _confirmPhotoLoss(plantId: string, eventId: string, known: number): boolean {
    const history = this._view.kind === "detail" && this._view.plantId === plantId ? this._careHistory : null;
    const event = history?.events.find(item => item.id === eventId);
    const count = event ? photoCount(event) : known;
    return !count || window.confirm(this._l.tn(count, "care_photos.undo_confirm_one", "care_photos.undo_confirm_other"));
  }
  private _openViewer(event: CareEvent, index: number, trigger: HTMLElement): void {
    this._viewerReturn = trigger; this._viewer = { eventId: event.id, index };
  }
  // Opens the viewer on a photo of the care timeline; it pages through all
  // of the timeline's photos.
  private _openTimelineViewer(event: CareEvent, photoId: string, trigger: HTMLElement): void {
    const index = this._timelineItems().findIndex(item => item.event.id === event.id && item.photoId === photoId);
    this._viewerReturn = trigger; this._viewer = { eventId: event.id, index: Math.max(0, index), timeline: true };
  }
  // The photos of the care timeline in viewer order; none while the history
  // shows the list.
  private _timelineItems(): ViewerItem[] {
    const plant = this._view.kind === "detail" ? this._plantById(this._view.plantId) : undefined;
    const { events, filter } = this._visibleCare();
    if (!plant || filter !== "photos") return [];
    return timelinePhotos(events).map(({ event, photoId }) => ({ event, photoId, kind: this._eventTitle(plant, event), age: ageText(this._l, plant.acquired_at, event.local_date), ageLabel: ageLabel(this._l, plant.acquired_at, event.local_date) }));
  }
  // Focus goes back to the photo shown last when the timeline still holds
  // it, else to the photo that opened the viewer, else to the care heading.
  private _closeViewer(photoId?: string | null): void {
    const timeline = !!this._viewer?.timeline;
    this._viewer = null;
    const target = this._viewerReturn; this._viewerReturn = null;
    void this.updateComplete.then(() => {
      const root = this.shadowRoot;
      const shown = timeline && photoId ? root?.querySelector<HTMLElement>(`.tl [data-photo="${photoId}"]`) : null;
      (shown ?? (target?.isConnected ? target : null) ?? root?.querySelector<HTMLElement>("#care-heading") ?? root?.querySelector<HTMLElement>("h1"))?.focus();
    });
  }
  private _renderViewer(plant: PlantRecord) {
    const viewer = this._viewer; if (!viewer) return nothing;
    const items = viewer.timeline ? this._timelineItems() : null;
    const event = viewer.timeline ? undefined : this._careHistory?.events.find(item => item.id === viewer.eventId);
    if (items ? !items.length : !event || !photoCount(event)) return nothing;
    return html`<sp-photo-viewer .hass=${this.hass} .from=${this._viewerReturn} .l=${this._l} .plantId=${plant.id} .plantName=${plant.name} .event=${event ?? null} .items=${items} .kind=${event ? this._eventTitle(plant, event) : ""}
      .photos=${this._careHistory?.care_photos ?? {}} .index=${viewer.index} ?readOnly=${!this._photoLimits()} ?busy=${this._formBusy || this._blocked || !!this._conflict}
      @viewer-close=${(e: CustomEvent<ViewerCloseDetail>) => this._closeViewer(e.detail?.photoId)} @photo-remove=${(e: CustomEvent<PhotoRemoveDetail>) => void this._removeCarePhoto(plant.id, e.detail)}></sp-photo-viewer>`;
  }
  private _thumbOptions(plant: PlantRecord, event: CareEvent) {
    return { l: this._l, hass: this.hass, plantId: plant.id, event, photos: this._careHistory?.care_photos ?? {}, kind: this._eventTitle(plant, event),
      onOpen: (item: CareEvent, index: number, trigger: HTMLElement) => this._openViewer(item, index, trigger) };
  }
  private _historyThumbOptions(plant: PlantRecord, event: CareEvent) {
    return { ...this._thumbOptions(plant, event), sprouting: this._sproutEvent === event.id ? this._sproutPhotos : undefined };
  }
  // The photo part of the care form: Add photo and the previews inside the
  // form's fields; progress, results, the low disk question and failed
  // uploads after them, where they stay usable while the form is locked.
  private _renderFormPhotos(plant: PlantRecord, edited: CareEvent | undefined, disabled: boolean) {
    const limits = this._photoLimits(); if (!limits) return nothing;
    const { room, full } = this._photoRoom(limits, edited);
    // A placeholder for each photo being prepared that still has room.
    const preparing = Math.min(this._preparingNow(), room);
    return renderPhotoPicker({ l: this._l, hass: this.hass, plantId: plant.id, event: edited, photos: this._careHistory?.care_photos ?? {}, removed: this._careRemoved,
      picked: this._carePicked, preparing, full, multiple: multiplePickAllowed(), accept: imageAccept(), disabled, dropping: this._photoDrop,
      onPick: files => void this._pickPhotos(files), onRemovePicked: key => this._removePicked(key), onToggleStored: id => this._toggleStoredPhoto(id),
      touch: touchScreen(), onCrop: (key, trigger) => void this._requestCrop(key, trigger), onOpen: (key, trigger) => this._openReview(key, trigger) });
  }
  private _renderPhotoMessages() {
    const l = this._l; const retry = this._photoRetry; const question = this._lowDisk;
    const waiting = !this._formBusy && !this._photoStatus;
    const ready = this._carePicked.filter(photo => !photo.pending).length;
    // As many as the placeholders show: photos without room are refused anyway.
    const limits = this._photoLimits();
    const preparing = (limits ? Math.min(this._preparingNow(), this._photoRoom(limits, this._editedEvent()).room) : this._preparingNow()) + this._recropping();
    const status = this._photoStatus || [
      preparing ? l.tn(preparing, "care_photos.preparing_one", "care_photos.preparing_other") : "",
      waiting && ready ? l.tn(ready, "care_photos.after_save_one", "care_photos.after_save_other") : "",
    ].filter(Boolean).join(" ");
    const saved = !!status && status === this._photoSavedText;
    return html`<p class=${saved ? "small photo-status saved" : "small photo-status"} role="status">${saved ? html`<ha-icon aria-hidden="true" icon="mdi:leaf"></ha-icon>` : nothing}${status}</p>
      ${(this._photoAlert && this._formRetry) || this._notePending ? html`<div class="photo-alert" role="alert"><p>${[this._photoAlert, this._notePending ? l.t("care_photos.note_unknown") : ""].filter(Boolean).join(" ")}</p>
        ${this._notePending ? html`<button type="button" class="btn text sm" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => { const plant = this._view.kind === "detail" ? this._plantById(this._view.plantId) : undefined; if (plant) void this._discardPendingNote(plant); }}>${l.t("care_photos.discard")}</button>` : nothing}
        <button type="button" class="btn tonal sm retry" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => { const plant = this._view.kind === "detail" ? this._plantById(this._view.plantId) : undefined; if (plant) void this._saveCare(plant); }}>${l.t("care_photos.retry")}</button></div>`
        : this._photoAlert ? html`<p class="error" role="alert">${this._photoAlert}</p>` : nothing}
      ${question ? html`<div class="photo-alert" role="alert"><p>${l.t("care_photos.low_disk", { free: freeMegabytes(l, question.free) })}</p>
        <button type="button" class="btn text sm" @click=${() => question.answer(false)}>${l.t("common.cancel")}</button>
        <button type="button" class="btn filled sm" @click=${() => question.answer(true)}>${l.t("care_photos.low_disk_upload")}</button></div>` : nothing}
      ${retry ? html`<div class="photo-alert" role="alert"><p>${retry.message}</p>
        <button type="button" class="btn text sm" ?disabled=${this._formBusy} @click=${() => { this._clearPhotoRetry(); if (this._careSavedId && this._careFormOpen) this._closeCareForm(); }}>${l.t("care_photos.skip")}</button>
        <button type="button" class="btn tonal sm retry" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => void this._retryPhotos()}>${l.t("care_photos.retry")}</button></div>` : nothing}`;
  }
  private async _saveCare(plant: PlantRecord): Promise<void> {
    const history = this._careHistory;
    if (this._photosPreparing() || this._formBusy) return;
    if (!this.hass || !history || history.revision !== plant.revision || this._formBusy || this._blocked || this._conflict) {
      this._careError = this._l.t("care.error_refresh_save"); return;
    }
    const date = new Date(this._careDate);
    if (!this._careDate || Number.isNaN(date.getTime()) || date.getTime() > Date.now() ||
        new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16) !== this._careDate) {
      this._careError = this._l.t("care.error_date"); return;
    }
    const fields = this._careFields;
    const edited = this._editedEvent();
    const removed = (edited?.photos ?? []).filter(id => this._careRemoved.has(id));
    const picked = this._carePicked.filter(photo => photo.status !== "done");
    // A note may consist of its photos alone. A new one is then created
    // together with its first photo.
    const savedNote = !edited && this._savedNote ? this._careHistory?.events.find(event => event.id === this._savedNote) : undefined;
    const photoOnly = this._careKind === "note" && !this._careTaskId && (edited ? photoCount(edited) - removed.length : photoCount(savedNote)) + picked.length > 0;
    const payload = this._carePayload(photoOnly);
    const note = typeof payload.note === "string" ? payload.note : null;
    if (this._careKind !== "note" && note && !withinChars(note, 500)) {
      this._careError = this._l.t("care.error_note_length"); return;
    }
    if (this._careKind === "fertilizing" && payload.amount !== null && (!Number.isFinite(payload.amount) || Number(payload.amount) <= 0 || Number(payload.amount) > 100000 || !payload.unit)) {
      this._careError = this._l.t("care.error_amount"); return;
    }
    if (this._careKind === "note" && (payload.text === "" || (typeof payload.text === "string" && !withinChars(payload.text, 1000)))) { this._careError = this._l.t("care.error_note_text"); return; }
    // Notes have their own limits above; only the short detail fields stop at 120.
    if ((CARE_DETAIL_FIELDS[this._careKind] ?? []).some(key => !withinChars(fields[key] ?? "", 120))) { this._careError = this._l.t("care.error_details_length"); return; }
    const offset = -date.getTimezoneOffset();
    const suffix = `${offset < 0 ? "-" : "+"}${String(Math.floor(Math.abs(offset) / 60)).padStart(2, "0")}:${String(Math.abs(offset) % 60).padStart(2, "0")}`;
    // An entry whose time field wasn't edited keeps its stored time, with its
    // seconds and time zone.
    const occurredAt = edited && this._careDate === dateTimeInput(edited.occurred_at) ? edited.occurred_at : `${this._careDate}:00${suffix}`; const hass = this.hass; this._careError = "";
    const taskId = this._careTaskId; const kind = this._careKind;
    const title = taskId ? this._eventTitle(plant, { kind: "task", task_id: taskId }) : this._eventTitle(plant, { kind, task_id: edited?.task_id ?? null });
    // "Upload anyway" for a note that couldn't be created holds for its
    // retry, not for the next entry.
    if (!this._formRetry && this._lowDiskEntry === NEW_NOTE) this._lowDiskEntry = null;
    this._photoAlert = ""; this._photoStatus = ""; this._formRetry = false;
    if (picked.length) this._clearPhotoRetry();
    const gen = this._formGen;
    const live = () => { if (gen !== this._formGen) throw new DOMException("The form was closed.", "AbortError"); };
    let complete = true; let savedId: string | null = null;
    await this._mutate(async () => {
      try {
        if (edited) {
          savedId = edited.id;
          const result = await this._saveEdit(hass, plant, edited, kind, occurredAt, payload, removed, picked, title, gen);
          complete = result.complete;
          return result.plant;
        }
        // A note made of photos is created with its first one. A note this
        // save made already (or may have made: the form is then locked) is
        // never created again: the same key finds it, and Retry goes on.
        if (this._savedNote || this._notePending || (kind === "note" && payload.text === null)) {
          let current = this._plantById(plant.id) ?? plant;
          let note = this._savedNote ? this._careHistory?.events.find(event => event.id === this._savedNote) ?? null : null;
          let rest = picked;
          if (!this._savedNote) {
            const first = picked.find(photo => photo.photoKey === this._notePending) ?? picked[0]!;
            rest = picked.filter(photo => photo !== first);
            const created = await this._uploadPhotos(hass, plant.id, { occurredAt, text: typeof payload.text === "string" ? payload.text : "" }, current.revision, [first], title, { total: picked.length, gen });
            if (created.aborted || !created.uploaded || !created.event || !created.plant) { complete = false; return created.plant ?? undefined; }
            note = created.event; current = created.plant;
          }
          const noteId = this._savedNote!; savedId = noteId;
          // A note found again keeps what was sent first; the form's values
          // win.
          if (!note || (note.payload.text ?? null) !== (payload.text ?? null) || note.occurred_at !== occurredAt || note.kind !== kind) {
            live();
            const result = await this._onRevision(hass, plant.id, current.revision, revision => api.editCareEvent(hass, plant.id, revision, noteId, kind, occurredAt, payload));
            current = result.plant;
          }
          if (!rest.length) return current;
          const more = await this._uploadPhotos(hass, plant.id, noteId, current.revision, rest, title, { total: picked.length, gen });
          if (more.aborted) complete = false;
          return more.plant ?? current;
        }
        live();
        const result = taskId
          ? await api.completeCareTask(hass, plant.id, taskId, plant.revision, { occurred_at: occurredAt, note })
          : await api.addCareEvent(hass, plant.id, plant.revision, kind, occurredAt, payload);
        const eventId = "event" in result ? result.event.id : result.event_id; savedId = eventId;
        if (!picked.length) return result.plant;
        const run = await this._uploadPhotos(hass, plant.id, eventId, result.plant.revision, picked, title, { gen });
        if (run.aborted) complete = false;
        return run.plant ?? result.plant;
      } catch (e) {
        // A form closed meanwhile takes nothing over.
        if (e instanceof DOMException && e.name === "AbortError") { complete = false; return undefined; }
        throw e;
      }
    }, false, undefined, edited || picked.length ? "care" : false, () => complete ? this._l.t("notice.saved") : null);
    if (this._error || !complete || gen !== this._formGen) return;
    this._careEditingId = null; this._careTaskId = null; this._careKind = "watering"; this._careFields = {}; this._careNote = ""; this._careRemoved = new Set(); this._clearPicked();
    // Photos that failed keep the overlay open with Retry and Skip, and a
    // photo left out keeps it open with the reason; it closes onto the entry
    // once they are settled or read.
    this._careSavedId = savedId;
    if (!this._photoRetry?.photos.length && !this._photoAlert) this._closeCareForm();
    else this._careInitial = this._careSnapshot();
  }
  // Discard for a note whose upload ended without an answer: asks the server
  // whether the note was stored (without storing it), offers to delete it,
  // then closes the form.
  private async _discardPendingNote(plant: PlantRecord): Promise<void> {
    const key = this._notePending; const hass = this.hass;
    if (!key || !hass || this._formBusy) return;
    // One busy run: Retry and a second click wait until it is over.
    this._formBusy = true; this._photoAlert = ""; this._photoStatus = "";
    const context = this._context;
    let reset = false;
    try {
      let stored: CarePhotoResult | null = null;
      try { stored = await api.findPhotoNote(hass, plant.id, key, AbortSignal.timeout(DISCARD_LOOKUP_MS)); }
      catch (e) {
        if (e instanceof ApiError && e.code === "photo_key_conflict") { this._dropPendingPick(key, this._l.t("care_photos.error_key_conflict")); return; }
        if (!(e instanceof ApiError && e.code === "not_found")) { this._photoAlert = carePhotoError(this._l, e, error => this._friendly(error)); return; }
      }
      if (context !== this._context) return;
      if (!stored) { reset = true; return; }
      const found = stored.event;
      // "Keep" leaves the locked form with Retry and Discard.
      const count = photoCount(found);
      if (!await this._askInSheet(this._l.tn(count, "care_form.delete_note_one", "care_form.delete_note_other", { count }), this._l.t("care_form.delete"), this._l.t("care_form.keep_note"))) return;
      try {
        const result = await this._onRevision(hass, plant.id, this._plantById(plant.id)?.revision ?? plant.revision, revision => api.deleteCareEvent(hass, plant.id, revision, found.id));
        if (context !== this._context) return;
        this._adopt(result.plant); this._followQuickWrite(result.plant);
        reset = true;
      } catch (e) { this._photoAlert = this._friendly(e); }
    } finally {
      if (context === this._context) {
        this._formBusy = false;
        if (reset) {
          this._notePending = null; this._closeCareForm();
          void this._refresh(false);
        }
      }
    }
  }
  // The pending note's photo belongs to another entry: it is not ours, so
  // the form is unlocked without it.
  private _dropPendingPick(key: string, message: string): void {
    const photo = this._carePicked.find(item => item.photoKey === key);
    if (photo) URL.revokeObjectURL(photo.url);
    this._carePicked = this._carePicked.filter(item => item.photoKey !== key);
    this._notePending = null; this._formRetry = false; this._photoAlert = message;
  }
  // Whether leaving the plant would lose photos: picked and not saved, being
  // uploaded, or a note whose saving is not known.
  private _photosUnsaved(): boolean {
    return !!this._notePending || !!this._uploadAbort || !!this._photoRetry?.photos.length || this._carePicked.some(photo => photo.status !== "done");
  }
  // Warns before a reload or closing the tab, only while uploads run or a
  // note is pending.
  private readonly _beforeUnload = (e: BeforeUnloadEvent): void => { e.preventDefault(); e.returnValue = ""; };
  private _unloadGuard = false;
  private _syncUnloadGuard(): void {
    const want = this.isConnected && (!!this._notePending || (this._formBusy && !!this._uploadAbort));
    if (want === this._unloadGuard) return;
    this._unloadGuard = want;
    if (want) window.addEventListener("beforeunload", this._beforeUnload); else window.removeEventListener("beforeunload", this._beforeUnload);
  }
  private async _deleteCare(plant: PlantRecord, event: CareEvent): Promise<void> {
    if (!this.hass || !this._careHistory || this._careHistory.revision !== plant.revision) { this._careError = this._l.t("care.error_refresh_delete"); return; }
    const kind = this._l.t(`care_kind_phrase.${event.kind}`); const photos = photoCount(event);
    if (!window.confirm(photos ? this._l.tn(photos, "care.confirm_delete_photos_one", "care.confirm_delete_photos_other", { kind }) : this._l.t("care.confirm_delete", { kind }))) return;
    const hass = this.hass;
    await this._mutate(async () => (await api.deleteCareEvent(hass, plant.id, plant.revision, event.id)).plant);
  }
  private _openCareForm(): void {
    if (this._careFormOpen || this._careEditingId !== null) { this._showCareSheet(); return; }
    this._formGen++;
    this._careTaskId = null; this._careKind = "watering"; this._careFields = {}; this._careNote = ""; this._careError = "";
    const now = new Date(); this._careDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    this._showCareSheet("select, input");
  }
  // Opens the care form for a new entry of this kind at a past time, picked on
  // the History chart; with pickKind the type select gets focus to change it.
  private _logCareAt(kind: CareEvent["kind"], t: number, pickKind = false): void {
    if (this._formBusy || this._notePending) return;
    const when = new Date(Math.min(t, Date.now()));
    this._formGen++;
    if (this._careEditingId) { this._clearPicked(); this._careRemoved = new Set(); }
    this._careEditingId = null; this._careTaskId = null; this._careKind = kind; this._careFields = {}; this._careNote = ""; this._careError = "";
    this._careDate = new Date(when.getTime() - when.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    this._showCareSheet(pickKind ? "select" : "input[type=datetime-local]");
  }
  // The element that had focus, inside the panel's own elements as far as
  // they let it be seen.
  private _focused(): HTMLElement | null {
    return (this.shadowRoot?.activeElement as HTMLElement | null) ?? null;
  }
  // The form's values, to tell whether closing the overlay would lose any.
  private _careSnapshot(): string {
    return JSON.stringify([this._careEditingId, this._careTaskId, this._careKind, this._careDate, this._careFields, this._careNote, this._carePicked.map(photo => photo.key), [...this._careRemoved]]);
  }
  private _careDirty(): boolean {
    return this._careSnapshot() !== this._careInitial || this._staged.length > 0 || this._photosPreparing() > 0 || !!this._photoRetry?.photos.length;
  }
  // The overlay shows the page's error itself, right above its save button.
  private _careSheetShown(): boolean {
    return this._view.kind === "detail" && this._detailSection === "care" && (this._careFormOpen || this._careEditingId !== null);
  }
  // While a save or an upload runs, or a new note's saving is not known, the
  // overlay can't be closed: closing would stop the upload.
  private _careLocked(): boolean {
    return this._formBusy || !!this._uploadAbort || !!this._notePending || !!this._lowDisk;
  }
  // Shows the care form overlay over the Care tab. Phones start on the
  // heading, so the keyboard doesn't open at once; wider screens on
  // `field`. `always` moves to `field` on phones too.
  private _showCareSheet(field?: string, always = false, trigger: HTMLElement | null = this._focused()): void {
    const open = this._careFormOpen;
    if (!open) {
      this._careReturn = trigger; this._careReturnKey = trigger?.dataset.careOpen ?? ""; this._careReturnSection = this._detailSection;
      this._careAsk = null; this._careSavedId = null; this._careAnnounce = "";
    }
    this._careFormOpen = true;
    if (!open) this._careInitial = this._careSnapshot();
    this._selectSection("care");
    const context = this._context;
    void this.updateComplete.then(async () => {
      const sheet = this.shadowRoot?.querySelector("sp-care-sheet");
      if (context !== this._context || !sheet) return;
      await sheet.updateComplete;
      const heading = sheet.querySelector<HTMLElement>("[slot=heading]");
      const target = field && (always || !sheetLayout()) ? sheet.querySelector<HTMLElement>(field) : null;
      (target ?? heading)?.focus({ preventScroll: true });
    });
  }
  // Escape, the backdrop, the close button, Cancel or a swipe down: an open
  // question is answered "no", a locked form stays, and changes are only
  // dropped after "Discard?".
  private _requestCareClose(): void {
    if (this._careAsk) { this._careAsk.answer(false); return; }
    if (this._careLocked()) return;
    if (!this._careDirty()) { this._closeCareForm(); return; }
    const l = this._l;
    // The entry is saved; only photos that failed would be lost.
    const photosOnly = !!this._careSavedId && !!this._photoRetry?.photos.length;
    void this._askInSheet(l.t(photosOnly ? "care_form.discard_photos_q" : "care_form.discard_q"), l.t("care_form.discard"), l.t(photosOnly ? "care_form.keep_note" : "care_form.keep")).then(ok => { if (ok) this._closeCareForm(); });
  }
  // Asks inside the overlay. Escape or a tap beside the question answers
  // "no", and focus goes back into the form.
  // "No" gives focus back to the field it came from.
  private _askInSheet(text: string, confirm: string, cancel: string): Promise<boolean> {
    this._careAsk?.answer(false);
    const before = this._focused();
    return new Promise(resolve => {
      const answer = (ok: boolean) => {
        if (this._careAsk?.answer !== answer) return;
        this._careAsk = null; resolve(ok);
        if (!ok) void this.updateComplete.then(() => {
          const sheet = this.shadowRoot?.querySelector("sp-care-sheet");
          if (!sheet) return;
          if (before && before !== sheet && sheet.contains(before) && !before.matches(":disabled")) before.focus();
          else if (!sheet.locked) sheet.focusClose(); else sheet.querySelector<HTMLElement>("[slot=heading]")?.focus();
        });
      };
      this._careAsk = { text, confirm, cancel, answer };
      void this.updateComplete.then(() => this.shadowRoot?.querySelector<HTMLElement>("#care-form .care-ask .keep")?.focus());
    });
  }
  private _closeCareForm(): void {
    if (this._notePending) {
      const plant = this._view.kind === "detail" ? this._plantById(this._view.plantId) : undefined;
      if (plant) void this._discardPendingNote(plant);
      return;
    }
    this._formGen++;
    this._uploadAbort?.abort(); this._uploadAbort = undefined;
    const question = this._lowDisk; this._lowDisk = null; question?.answer(false);
    this._careAsk?.answer(false);
    this._formRetry = false;
    const photoSaved = this._photoStatus && this._photoStatus === this._photoSavedText ? this._photoStatus : "";
    this._careFormOpen = false; this._careEditingId = null; this._careTaskId = null; this._careKind = "watering"; this._careFields = {}; this._careNote = ""; this._careError = "";
    this._clearPicked(); this._clearPhotoRetry(); this._careRemoved = new Set(); this._photoAlert = ""; this._photoStatus = "";
    const saved = this._careSavedId; this._careSavedId = null;
    const trigger = this._careReturn; const key = this._careReturnKey; const section = this._careReturnSection;
    this._careReturn = null; this._careReturnKey = ""; this._careReturnSection = null;
    if (saved) { this._careAnnounce = photoSaved || this._l.t("care_form.saved"); this._flashCare(saved); return; }
    // Closed without saving: back to the tab it was opened from.
    if (section) this._selectSection(section);
    const context = this._context;
    void this.updateComplete.then(() => {
      if (context !== this._context) return;
      const root = this.shadowRoot;
      const usable = (node: HTMLElement | null | undefined) => node?.isConnected && !node.matches(":disabled") ? node : null;
      const tab = section && section !== "care" ? root?.querySelector<HTMLElement>(`#tab-${section}`) ?? [...root?.querySelectorAll<HTMLElement & { panel?: string }>("ha-tab-group-tab") ?? []].find(item => item.panel === section) : null;
      const target = usable(trigger) ?? usable(key ? root?.querySelector<HTMLElement>(`[data-care-open="${key}"]`) : null) ?? tab
        ?? root?.querySelector<HTMLElement>(".care-history .card-h button") ?? root?.querySelector<HTMLElement>("h1");
      target?.focus();
    });
  }
  // After a save: the overlay is closed and the entry is shown, highlighted
  // for a moment and focused. The filter and "Show older" make room for it.
  private _flashCare(eventId: string, instant = false): void {
    const event = this._careHistory?.events.find(item => item.id === eventId);
    if (event) {
      let { events, items } = this._visibleCare();
      if (!events.includes(event)) { this._careFilter = "all"; ({ items } = this._visibleCare()); }
      const index = items.findIndex(item => item.id === event.id);
      if (index >= this._careLimit) this._careLimit = Math.ceil((index + 1) / CARE_PAGE) * CARE_PAGE;
    }
    window.clearTimeout(this._careFlashTimer);
    this._careFlash = eventId;
    this._careFlashTimer = window.setTimeout(() => { this._careFlash = null; }, CARE_FLASH_MS);
    const context = this._context;
    void this.updateComplete.then(() => {
      if (context !== this._context) return;
      const row = [...this.shadowRoot?.querySelectorAll<HTMLElement>(".care-history li[data-event]") ?? []].find(item => item.dataset.event === eventId);
      const target = row ?? this.shadowRoot?.querySelector<HTMLElement>(".care-history .card-h button");
      row?.scrollIntoView?.({ block: "center", behavior: instant || reducedMotion() ? "auto" : "smooth" });
      target?.focus({ preventScroll: !!row });
    });
  }
  // The care history as filtered now. Filters only help once the history
  // holds more than one kind of entry, or photos.
  private _visibleCare(): { events: CareEvent[]; items: HistoryItem[]; filter: CareFilter; showFilters: boolean; kinds: ReadonlySet<CareFilter> } {
    const history = this._careHistory; const all = history?.events ?? []; const water = this._waterHistory;
    const kinds = new Set<CareFilter>(all.map(event => event.kind));
    if (water?.rain.length) kinds.add("rain");
    if (water?.irrigation.length) kinds.add("irrigation");
    const showFilters = kinds.size > 1 || all.some(event => photoCount(event));
    if (all.some(event => photoCount(event))) kinds.add("photos");
    const filter = !showFilters || !kinds.has(this._careFilter) ? "all" : this._careFilter;
    const events = all.filter(event => filter === "all" || (filter === "photos" ? photoCount(event) > 0 : event.kind === filter));
    const items: HistoryItem[] = filter === "rain" ? water!.rain.map(day => ({ type: "rain", id: `rain-${day.date}`, day }))
      : filter === "irrigation" ? irrigationItems(water!.irrigation, this._today())
      : historyItems(events, filter === "all" ? water : null, this._today(), this._timeZone());
    return { events, items, filter, showFilters, kinds };
  }
  // Shows the next older entries; focus moves to the first of them.
  private _showOlder(): void {
    const first = this._careLimit; this._careLimit += CARE_PAGE;
    void this.updateComplete.then(() => this.shadowRoot?.querySelectorAll<HTMLElement>(".care-history li[data-item]")[first]?.focus());
  }
  // Says what wet soil was, or takes that back.
  private async _answerRise(plantId: string, recordId: string, answer: WaterAnswer | null): Promise<void> {
    const l = this._l;
    await this._changeWater(plantId, hass => api.answerWater(hass, plantId, recordId, answer),
      answer && { message: l.t(`rainfall.answered_${answer}`), undo: () => void this._answerRise(plantId, recordId, null) });
  }
  private async _hideWater(plantId: string, recordIds: string[], kind: "rain" | "irrigation", hidden: boolean): Promise<void> {
    await this._changeWater(plantId, hass => api.hideWater(hass, plantId, recordIds, hidden),
      hidden ? { message: this._l.t(kind === "rain" ? "rainfall.hidden" : "irrigation.hidden"), undo: () => void this._hideWater(plantId, recordIds, kind, false) } : null);
  }
  private async _changeWater(plantId: string, send: (hass: HomeAssistantLike) => Promise<void>, done: { message: string; undo: () => void } | null): Promise<void> {
    const hass = this.hass; if (!hass || this._waterBusy || this._blocked) return;
    const context = this._context;
    this._waterBusy = true; this._careError = "";
    try {
      await send(hass);
      if (done) this._toast(done.message, { text: this._l.t("watering.undo"), action: done.undo });
    } catch (e) {
      // An entry that is gone was changed elsewhere; the new history shows it.
      if (context === this._context && !(e instanceof ApiError && e.code === "not_found")) this._careError = this._friendly(e);
    } finally {
      this._waterBusy = false; this._timelineChanged();
      if (context === this._context) await this._loadCare(plantId, context);
      void this._refresh(false);
    }
    // The buttons of the answered question are gone.
    if (context === this._context && !this.shadowRoot?.activeElement) this.shadowRoot?.querySelector<HTMLElement>("#care-heading")?.focus({ preventScroll: true });
  }
  // The Plan chip: brings the care plan below the history into view.
  private _jumpToPlan(): void {
    const card = this.shadowRoot?.querySelector<HTMLElement>(".care-plan"); if (!card) return;
    card.scrollIntoView?.({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
    window.clearTimeout(this._planFlashTimer);
    card.classList.remove("flash"); void card.offsetWidth; card.classList.add("flash");
    this._planFlashTimer = window.setTimeout(() => card.classList.remove("flash"), CARE_FLASH_MS);
    (card.querySelector<HTMLElement>(".empty-box button:not(:disabled)") ?? card.querySelector<HTMLElement>("#care-plan-heading"))?.focus({ preventScroll: true });
  }
  // Reload for a form that can't save: the plant changed elsewhere, or the
  // integration can't be reached. A change elsewhere is taken over as "Keep
  // my changes" does, so unsaved plant settings stay.
  private _reloadCareForm(): void {
    if (this._conflict) this._reviewConflict();
    void this._refresh(false);
  }
  private _renderCare(plant: PlantRecord) {
    const l = this._l;
    const history = this._careHistory;
    const kindLabel = (kind: CareEvent["kind"]) => l.t(`care_kind.${kind}`);
    const kindPhrase = (kind: CareEvent["kind"]) => l.t(`care_kind_phrase.${kind}`);
    const busy = this._formBusy || !!this._conflict || !!this._notePending;
    const limits = this._photoLimits();
    const { events, items, filter: careFilter, showFilters, kinds } = this._visibleCare();
    const shown = items.slice(0, this._careLimit); const water = this._waterHistory;
    // Only for what this plant has, so the chips stay few.
    const filters = ([["all", l.t("care.filter_all")], ...CARE_KINDS.flatMap(kind => [[kind, kind === "note" ? l.t("care.filter_notes") : kindLabel(kind)], ...kind === "watering" ? [["rain", l.t("rainfall.rain")], ["irrigation", l.t("irrigation.irrigation")]] : []]),
      ["photos", l.t("care_photos.filter")]] as [CareFilter, string][]).filter(([kind]) => kind === "all" || kinds.has(kind));
    const waterRows = { l, causes: water?.causes ?? [], timeZone: this._timeZone(), busy: busy || this._waterBusy || this._blocked, open: this._waterOpen,
      onToggle: (id: string) => { const next = new Set(this._waterOpen); if (!next.delete(id)) next.add(id); this._waterOpen = next; },
      onAnswer: (recordId: string, answer: WaterAnswer) => void this._answerRise(plant.id, recordId, answer),
      onHide: (recordIds: string[], kind: "rain" | "irrigation") => void this._hideWater(plant.id, recordIds, kind, true) };
    const today = this._today();
    // What came in the last 30 days, or the user's own waterings.
    const recent = !water ? null : careFilter === "rain" ? { days: recentDays(water.rain, today), sum: rainSum(l, recentDays(water.rain, today)), none: l.t("rainfall.recent_none") }
      : careFilter === "irrigation" ? { days: recentDays(water.irrigation, today), sum: irrigationSum(l, recentDays(water.irrigation, today)), none: l.t("irrigation.recent_none") } : null;
    const watered = lastWatering(this._overview[plant.id]); const byIrrigation = watered.irrigation ? localDate(watered.at!, this._timeZone()) : null;
    const fieldLabel = (key: string) => { const k = `care_field.${key}`; return isMessageKey(k) ? l.t(k) : key; };
    const eventTitle = (event: CareEvent) => this._eventTitle(plant, event);
    const carePlan = renderCarePlan({ l, plant, overview: this._overview[plant.id], today, timeZone: this._timeZone(), states: this._states, disabled: busy || this._blocked, pending: this._carePending,
      onAdd: () => this._openTaskEditor(), onRest: () => this._openRestEditor(plant), onDone: task => void this._completeTask(plant.id, task), onAction: (task, action) => this._taskAction(plant, task, action) });
    // Care logging is the core of this tab. An unused care plan waits below the
    // history as a quiet offer, reached from the Plan chip; once it has a task
    // or a rest period it leads.
    const planFirst = (plant.care_tasks ?? []).length > 0 || !!plant.rest_period;
    const plantFull = !!limits && this._plantPhotoCount() >= limits.per_plant;
    // An entry's options, in a list row and on a timeline card.
    const entryMenu = (event: CareEvent) => {
      const when = l.recordedDateTime(event.occurred_at);
      const entryFull = !!limits && photoCount(event) >= limits.per_entry;
      return html`<ha-dropdown @wa-select=${(e: CustomEvent<{ item: { value: string } }>) => {
        const value = e.detail.item.value;
        const trigger = (e.currentTarget as HTMLElement).querySelector<HTMLElement>("[slot=trigger]");
        if (value === "edit" || value === "add_photos") { this._careTaskId = null; this._editCare(event); this._showCareSheet(value === "add_photos" ? ".photo-add input" : "select, input", value === "add_photos", trigger); }
        else if (value === "delete") void this._deleteCare(plant, event);
      }}>
        <button slot="trigger" type="button" class="icon-btn" ?disabled=${busy} aria-label=${l.t("care.event_menu", { kind: kindLabel(event.kind), date: when })}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
        ${limits ? html`<ha-dropdown-item value="add_photos" ?disabled=${busy || entryFull || plantFull}>${l.t("care_photos.add_menu")}<ha-icon slot="icon" icon="mdi:camera-plus-outline"></ha-icon>${entryFull || plantFull ? html`<span slot="details" class="small">${entryFull ? l.t("care_photos.entry_full", { max: limits.per_entry }) : l.t("care_photos.plant_full", { max: limits.per_plant })}</span>` : nothing}</ha-dropdown-item>` : nothing}
        <ha-dropdown-item value="edit" ?disabled=${busy}>${l.t("care.edit_kind", { kind: kindPhrase(event.kind) })}<ha-icon slot="icon" icon="mdi:pencil-outline"></ha-icon></ha-dropdown-item>
        <ha-dropdown-item value="delete" ?disabled=${busy}>${l.t("care.delete_kind", { kind: kindPhrase(event.kind) })}<ha-icon slot="icon" icon="mdi:delete-outline"></ha-icon></ha-dropdown-item>
      </ha-dropdown>`;
    };
    return html`${planFirst ? carePlan : nothing}
      ${this._careError && !this._careFormOpen ? html`<p class="error" role="alert">${this._careError}</p>` : nothing}
      <section class="sp-card care-history" aria-labelledby="care-heading"><p class="sr-only care-announce" role="status">${this._careAnnounce}</p><div class="card-h"><h3 id="care-heading" tabindex="-1">${l.t("care.heading")}</h3>
        <button type="button" class="btn text sm" aria-haspopup="dialog" ?disabled=${this._blocked} @click=${() => this._openCareForm()}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${l.t("detail.log_care")}</button></div>
      ${history && items.length ? html`<div class="care-filters">
        ${showFilters ? html`<div class="row" role="group" aria-label=${l.t("care.filter_label")}>${filters.map(([kind, label]) => html`<button type="button" class="fchip" aria-pressed=${careFilter === kind ? "true" : "false"} @click=${() => { this._careFilter = kind; this._careLimit = CARE_PAGE; }}>${label}</button>`)}</div>` : nothing}
        <div class="care-status"><p class="small muted" role="status">${recent ? recent.days.length ? l.t("rainfall.recent", { sum: recent.sum }) : recent.none : !history.summary.watering_count && (!byIrrigation || careFilter === "watering") ? l.t("care.never_watered")
          // Its own words need the whole line on a phone.
          : byIrrigation && careFilter !== "watering" ? l.t("irrigation.last", { date: shortDate(l, byIrrigation, today) })
          : [...history.summary.watering_count ? [l.tn(history.summary.watering_count, "care.watering_count_one", "care.watering_count_other")] : [],
            ...history.summary.last_watered_local_date ? [l.t("care.last_watered", { date: shortDate(l, history.summary.last_watered_local_date, today) })] : []].join(" · ")}</p>
          ${planFirst ? nothing : html`<button type="button" class="plan-chip" @click=${() => this._jumpToPlan()}><ha-icon aria-hidden="true" icon="mdi:calendar-check-outline"></ha-icon>${l.t("care_form.plan")}</button>`}</div>
      </div>` : nothing}
      <div class="care-content">${!history ? this._renderCareMissing(plant.id) : !items.length ? html`<p class="card-b muted">${l.t("care.empty")}</p>`
        : careFilter === "photos" ? renderCareTimeline({ l, columns: this._timelineWidth.columns, years: true, hass: this.hass, plantId: plant.id, events, photos: history.care_photos ?? {}, acquiredAt: plant.acquired_at, title: eventTitle, level: 4,
          flash: this._careFlash, sprouting: { eventId: this._sproutEvent, photos: this._sproutPhotos }, menu: entryMenu,
          onOpen: (event, photoId, trigger) => this._openTimelineViewer(event, photoId, trigger) })
        : html`<ul class="list" aria-label=${l.t("care.events_label")}>${repeat(shown, item => item.id, item => {
          if (item.type !== "care") return renderWaterRow(waterRows, item);
          const { event } = item;
          const extra = careDetails(l, event, fieldLabel);
          const when = l.recordedDateTime(event.occurred_at);
          return html`<li class=${this._careFlash === event.id ? "li flash" : "li"} data-event=${event.id} data-item=${event.id} tabindex="-1"><span class="ic tonal" aria-hidden="true"><ha-icon .icon=${CARE_ICONS[event.kind]}></ha-icon></span>
            <span class="li-main"><span class="li-title">${eventTitle(event)}</span><span class="li-sub"><time datetime=${event.occurred_at}>${when}</time>${event.provenance === "sensor" ? ` · ${l.t("care.from_sensor")}` : nothing}${extra.map(part => html` · <span class="prose">${part}</span>`)}</span>${renderThumbGrid(this._historyThumbOptions(plant, event))}</span>
            ${entryMenu(event)}</li>`;
        })}</ul>
        ${items.length > shown.length ? html`<div class="care-more"><button type="button" class="btn text sm" @click=${() => this._showOlder()}><ha-icon aria-hidden="true" icon="mdi:chevron-down"></ha-icon>${l.t("care_form.show_older")}</button></div>` : nothing}`}</div></section>
      ${planFirst ? nothing : carePlan}
      ${this._careFormOpen || this._careEditingId !== null ? this._renderCareSheet(plant) : nothing}`;
  }
  // The care form as an overlay: a bottom sheet on phones, a dialog on wider
  // screens. Messages, Retry and the question about a low disk sit right
  // above the save button, which stays in view.
  private _renderCareSheet(plant: PlantRecord) {
    const l = this._l;
    const history = this._careHistory;
    const fieldLabel = (key: string) => { const k = `care_field.${key}`; return isMessageKey(k) ? l.t(k) : key; };
    const kindLabel = (kind: CareEvent["kind"]) => l.t(`care_kind.${kind}`);
    const kindPhrase = (kind: CareEvent["kind"]) => l.t(`care_kind_phrase.${kind}`);
    const limits = this._photoLimits();
    const formTask = this._careTaskId ? (plant.care_tasks ?? []).find(task => task.id === this._careTaskId) : undefined;
    const editedEvent = this._careEditingId ? history?.events.find(event => event.id === this._careEditingId) : undefined;
    // An entry linked to a care task, or a generic task entry, keeps its kind.
    const kindLocked = !formTask && !!editedEvent && (editedEvent.kind === "task" || !!editedEvent.task_id);
    const alsoCompletes = !this._careEditingId && !formTask ? matchingTask(plant.care_tasks ?? [], this._careKind) : undefined;
    // The form can't save until the plant is read again.
    const stale = this._blocked || !!this._conflict || !history || history.revision !== plant.revision;
    const formLocked = this._formBusy || !!this._notePending || stale;
    // A note being edited may drop its text while it keeps a photo.
    const noteOptional = !formTask && ((editedEvent?.photos ?? []).some(id => !this._careRemoved.has(id)) || this._carePicked.length > 0);
    const textLabel = (key: string) => key === "text" && noteOptional ? l.t("care_photos.note_label") : fieldLabel(key);
    const canDrop = !!limits && !formLocked;
    const saved = !!this._careSavedId;
    const heading = formTask ? l.t("care_form.task_done", { name: taskName(l, formTask) }) : this._careEditingId ? l.t("care.edit_kind", { kind: kindPhrase(this._careKind) }) : l.t("detail.log_care");
    const saving = this._formBusy && !this._careAsk;
    const saveLabel = saving ? l.t("care_form.saving") : formTask ? l.t("care_form.done") : this._careEditingId ? l.t("care_form.save") : l.t("care.record");
    const ask = this._careAsk;
    return html`<sp-care-sheet id="care-form" .label=${heading} .closeLabel=${l.t("care.close_form")} ?locked=${this._careLocked()} ?dropping=${this._photoDrop}
        @sheet-close-request=${() => this._requestCareClose()}
        @dragover=${(e: DragEvent) => { if (!canDrop || saved || !e.dataTransfer?.types.includes("Files")) return; e.preventDefault(); this._photoDrop = true; }}
        @dragleave=${(e: DragEvent) => { if (!(e.currentTarget as Element).contains(e.relatedTarget as Node | null)) this._photoDrop = false; }}
        @drop=${(e: DragEvent) => { if (!canDrop || saved) return; e.preventDefault(); this._photoDrop = false; const files = [...e.dataTransfer?.files ?? []]; if (files.length) void this._pickPhotos(files); }}>
      <h2 slot="heading" id="care-form-heading" tabindex="-1">${heading}</h2>
      ${saved ? html`<p class="care-saved"><ha-icon aria-hidden="true" icon="mdi:check-circle-outline"></ha-icon>${l.t("care_form.saved")}</p>` : html`<fieldset ?disabled=${formLocked} aria-busy=${this._formBusy ? "true" : "false"}>
        <legend class="sr-only">${heading}</legend>
        ${formTask ? nothing
          : kindLocked ? html`<p class="care-kind"><span class="small muted">${l.t("care.type")}</span><span>${this._eventTitle(plant, { ...editedEvent!, kind: this._careKind })}</span></p>`
          : html`<label>${l.t("care.type")}<select aria-label=${l.t("care.type")} .value=${this._careKind} @change=${(e: Event) => { this._careKind = (e.target as HTMLSelectElement).value as CareEvent["kind"]; this._careFields = {}; }}>${CARE_KINDS.map(kind => html`<option value=${kind} ?selected=${kind === this._careKind}>${kindLabel(kind)}</option>`)}</select></label>`}
        ${alsoCompletes ? html`<p class="small care-note"><ha-icon aria-hidden="true" .icon=${"mdi:check-circle-outline"}></ha-icon><span>${l.t("care_plan.form_also_marks", { name: taskName(l, alsoCompletes) })}</span></p>` : nothing}
        <label>${l.t("care.when")}<input type="datetime-local" .value=${this._careDate} @input=${(e: Event) => this._careDate = (e.target as HTMLInputElement).value}></label>
        ${[...CARE_DETAIL_FIELDS[this._careKind] ?? [], ...this._careKind === "note" ? ["text"] : []].map(key => html`<label>${textLabel(key)}<input aria-label=${textLabel(key)} type=${key === "amount" ? "number" : "text"} maxlength=${inputMaxLength(key === "text" ? 1000 : 120)} .value=${this._careFields[key] ?? ""} @input=${(e: Event) => this._careFields = { ...this._careFields, [key]: (e.target as HTMLInputElement).value }}></label>`)}
        ${this._careKind === "fertilizing" ? html`<label>${l.t("care.unit")}<select aria-label=${l.t("care.unit")} .value=${this._careFields.unit ?? ""} @change=${(e: Event) => this._careFields = { ...this._careFields, unit: (e.target as HTMLSelectElement).value }}><option value="">${l.t("care.no_amount")}</option><option value="g">g</option><option value="mL">mL</option></select></label>` : nothing}
        ${this._careKind !== "note" ? html`<label>${l.t("care.note_optional")}<input type="text" maxlength=${inputMaxLength(500)} .value=${this._careNote} @input=${(e: Event) => this._careNote = (e.target as HTMLInputElement).value}></label>` : nothing}
        ${this._renderFormPhotos(plant, editedEvent, formLocked)}
      </fieldset>`}
      <div slot="footer" class="care-foot">
        ${this._careError ? html`<p class="care-error" role="alert">${this._careError}</p>` : nothing}
        ${this._error ? html`<p class="care-error" role="alert">${this._error}</p>` : nothing}
        ${stale && (!saved || this._photoRetry?.photos.length) ? html`<div class="care-stale" role="status"><p>${l.t(this._blocked ? "care_form.offline" : "care_form.stale")}</p><button type="button" class="btn text sm reload" ?disabled=${this._formBusy} @click=${() => this._reloadCareForm()}>${l.t("care_form.reload")}</button></div>` : nothing}
        ${limits ? this._renderPhotoMessages() : nothing}
        ${saved ? html`<div class="actions care-actions">${this._photoRetry?.photos.length ? nothing : html`<button type="button" class="btn filled save" @click=${() => this._requestCareClose()}>${l.t("care_form.close")}</button>`}</div>` : html`<div class="actions care-actions">
          <button type="button" class="btn text cancel" ?disabled=${this._careLocked()} @click=${() => this._requestCareClose()}>${l.t("common.cancel")}</button>
          <button type="button" class="btn filled save" ?disabled=${this._photosPreparing() > 0 || (formLocked && !this._formBusy)} aria-disabled=${this._formBusy ? "true" : "false"} aria-busy=${saving ? "true" : "false"}
            @click=${() => void this._saveCare(plant)}>${saveLabel}</button></div>`}
      </div>
      ${ask ? html`<div slot="overlay" class="care-ask-layer" @click=${(e: Event) => { if (e.target === e.currentTarget) ask.answer(false); }}>
        <div class="care-ask" role="alertdialog" aria-modal="true" aria-labelledby="care-ask-text"><p id="care-ask-text">${ask.text}</p>
          <button type="button" class="btn text keep" @click=${() => ask.answer(false)}>${ask.cancel}</button>
          <button type="button" class="btn filled danger go" @click=${() => ask.answer(true)}>${ask.confirm}</button></div></div>` : nothing}
    </sp-care-sheet>`;
  }
  // Settings, Soil moisture targets: an invalid value is shown at its field,
  // which gets focus. The save also sends unsaved sensor settings from the
  // Sensors tab; when those don't fit, the error is shown at the button.
  private async _saveTargets(plant: PlantRecord): Promise<void> {
    const moisture = this._edits?.moisture;
    if (!moisture) return;
    this._targetsChecked = validateMoisture(moisture, this._defaults(plant), this._l) !== null;
    if (this._targetsChecked) { this._focusInvalid(".thr"); return; }
    await this._save("moisture");
  }
  private _focusInvalid(scope: string): void {
    const context = this._context;
    void this.updateComplete.then(() => {
      if (context !== this._context) return;
      const input = this.shadowRoot?.querySelector<HTMLElement>(`${scope} input[aria-invalid="true"]`);
      input?.focus({ preventScroll: true }); input?.scrollIntoView?.({ block: "center" });
    });
  }
  private _edit(part: Partial<Edits>): void {
    if (!this._edits) return;
    this._edits = { ...this._edits, ...part };
    if (!part.moisture) return;
    this._moistureSourceError = "";
    if (this._targetsChecked && this._base && validateMoisture(part.moisture, this._defaults(this._base), this._l) === null) this._targetsChecked = false;
  }
  private async _save(kind: SaveKind): Promise<void> {
    const base = this._base; const edit = this._edits;
    if (!this.hass || !base || !edit || this._formBusy || this._blocked || this._conflict) return;
    if (kind === "area" && this._areaReview) return;
     if (kind === "area" && (this._registryError || (edit.area && !this._areas.some(a => a.area_id === edit.area)))) { this._error = this._l.t("error.area_reconnect"); return; }
    const hass = this.hass;
    const input: UpdatePlantInput = { plant_id: base.id, expected_revision: base.revision };
    if (kind === "identity") {
      if (!edit.name.trim() || !withinChars(edit.name.trim(), 200) || (edit.acquired && !Number.isFinite(Date.parse(edit.acquired)))) { this._error = this._l.t("error.identity"); return; }
      Object.assign(input, { name: edit.name.trim(), acquired_at: edit.acquired ? new Date(edit.acquired).toISOString() : null });
      if (base.placement && (edit.exposure !== base.placement.exposure || edit.container !== base.placement.container)) input.placement = { ...base.placement, exposure: edit.exposure, container: edit.container };
    }
    if (kind === "taxonomy") {
      const error = validateTaxonomy(edit.category, tags(edit.tagText), this._l); if (error) { this._error = error; return; }
      Object.assign(input, { category: edit.category.trim() || null, tags: tags(edit.tagText) });
    }
    if (kind === "species") input.species = manualSpecies(edit.common, edit.latin);
    if (kind === "moisture") {
      if (!edit.moisture) return;
       if (this._registryError) { this._error = this._l.t("error.moisture_reconnect"); return; }
      const error = validateMoisture(edit.moisture, this._defaults(base), this._l); if (error) { this._error = error; return; }
    }
    await this._mutate(async () => {
      if (kind === "area") {
        const plant = await api.setArea(hass, base.id, base.revision, edit.area || null);
        return plant;
      }
      return kind === "moisture" && edit.moisture ? api.configureMoisture(hass, base.id, base.revision, canonicalMoisture(edit.moisture, this._entities)) : api.update(hass, input);
    }, false, kind);
  }
  // `photo` marks a photo upload. It can't overwrite the plant's fields, so it
  // goes ahead while a conflict waits for review; see _photoUploaded for how
  // its result is taken over.
  // `photo` "care" marks a change of care photos, which touches only the
  // care history; see _carePhotosSaved.
  // `done` gives the short message shown once the change is written; null when
  // the change is only partly written and the open form says so.
  private async _mutate(operation: () => Promise<PlantRecord | void>, deleted = false, saved?: SaveKind, photo: boolean | "care" = false, done: () => string | null = () => this._l.t("notice.saved")): Promise<void> {
    if (this._formBusy || this._blocked || (this._conflict && !photo)) return;
    this._formBusy = true; this._error = "";
    const context = this._context; const before = this._base; const selectedArea = this._edits?.area;
    this._request++; // Reads admitted before this write must not overwrite its result.
    if (deleted) this._removing = before?.id ?? null;
    try {
      const plant = await operation();
      if (context !== this._context || !this.isConnected) return;
      if (plant) {
        const message = done(); if (message) this._toast(message);
        const latest = this._plantById(plant.id);
        if (latest && latest.revision > plant.revision) { await this._refresh(false); return; }
        this._plants = this._plants.map(p => p.id === plant.id ? plant : p);
        if (photo === "care" && before && this._base?.id === plant.id) this._carePhotosSaved(before, plant);
        else if (photo && before && this._base?.id === plant.id) this._photoUploaded(before, plant);
        else if (before && this._base?.id === plant.id) this._rebaseEdits(before, plant, saved);
        if (saved === "area" && selectedArea !== undefined) { this._baseArea = selectedArea; this._edit({ area: selectedArea }); this._areaReview = false; }
        this._syncImage();
      }
      if (deleted) { this._plants = this._plants.filter(p => p.id !== before?.id); this._show({ kind: "list" }, true); }
      await this._refresh(false);
    } catch (e) {
      if (deleted) this._removing = null;
      if (context !== this._context || !this.isConnected) return;
      this._error = this._friendly(e);
      if (e instanceof ApiError && e.code === "revision_conflict") await this._refresh(false);
      if (e instanceof ApiError && ["integration_not_loaded", "unauthorized"].includes(e.code)) { this._blocked = true; this._clearImage(); }
    } finally { if (context === this._context) this._formBusy = false; else this._timelineChanged();
      if (deleted) { this._removing = null; if (this._refreshWaits) void this._refresh(false); }
    }
  }
  // Takes over the record care photo uploads or removals returned. After a
  // retry on a revision conflict it may hold another change: care data is
  // adopted, anything else is shown as a conflict, as for the plant photo.
  private _carePhotosSaved(before: PlantRecord, plant: PlantRecord): void {
    if (!this._conflict && careOnlyChange(before, plant)) { this._rebaseEdits(before, plant); return; }
    this._setConflict(this._conflict?.before ?? before, plant);
  }
  // Takes over the record a photo upload returned for the plant being edited
  // from `before`. After a retry the photo sits on a later revision that also
  // holds another change. Care data and the photo are adopted as usual; any
  // other change is shown as a conflict, so that saving the user's edits can't
  // overwrite it unseen. The user's own photo is never listed as a change
  // made elsewhere, also not by the reads that follow.
  private _photoUploaded(before: PlantRecord, plant: PlantRecord): void {
    const withPhoto = (record: PlantRecord): PlantRecord => ({ ...record, image: plant.image });
    if (!this._conflict && careOnlyChange(before, plant, ["image"])) { this._rebaseEdits(before, plant); return; }
    this._setConflict(withPhoto(this._conflict?.before ?? before), plant);
    if (this._base) this._base = withPhoto(this._base);
  }
  private _defaults(plant: PlantRecord): typeof builtin {
    const m = moistureRole(plant); return m ? { min: m.threshold_defaults.min.value, target: m.threshold_defaults.target.value, max: m.threshold_defaults.max.value } : builtin;
  }
  private _reviewConflict(): void {
    if (!this._conflict || !this._edits) return;
    const overlaps = this._sourceConflictFields(this._conflict.after);
    this._rebaseEdits(this._conflict.before, this._conflict.after);
    const l = this._l;
    this._notice = [l.t("conflict.reviewed"), ...(overlaps.length ? [l.t("conflict.reviewed_overlap", { fields: this._sourceFieldList(overlaps) })] : []), l.t("conflict.reviewed_species")].join(" ");
  }
  private _sourceFieldList(fields: readonly ("sources" | "primary_entity_id" | "aggregation" | "stale_after_seconds")[]): string {
    return fields.map(field => this._l.t(`source_field.${field}`)).join(", ");
  }
  private _sourceConflictFields(after: PlantRecord): ("sources" | "primary_entity_id" | "aggregation" | "stale_after_seconds")[] {
    if (!this._sourceRole || !this._sourceEdits || !this._sourceBaseline) return [];
    const current = roleSourceConfig(after, this._sourceRole);
    if (!current) return [];
    return (["sources", "primary_entity_id", "aggregation", "stale_after_seconds"] as const).filter(key =>
      JSON.stringify(this._sourceEdits![key]) !== JSON.stringify(this._sourceBaseline![key]) &&
      JSON.stringify(current[key]) !== JSON.stringify(this._sourceBaseline![key]));
  }
  private _rebaseEdits(before: PlantRecord, after: PlantRecord, saved?: SaveKind): void {
    if (!this._edits) return;
    // Retain only fields the user actually changed, rebasing untouched fields to the latest record.
    const edits = this._edits; const areaReview = this._areaReview;
    const sourceRole = this._sourceRole;
    const sourceEdits = this._sourceEdits;
    const sourceBaseline = this._sourceBaseline;
    const thresholdRole = this._thresholdRole;
    const thresholdEdits = this._thresholdEdits;
    const thresholdBaseline = this._thresholdBaseline;
    const retained: Partial<Edits> = {};
    if (edits.name !== before.name) retained.name = edits.name;
    if (edits.acquired !== (before.acquired_at ?? "")) retained.acquired = edits.acquired;
    if (after.placement && edits.exposure !== (before.placement?.exposure ?? null)) retained.exposure = edits.exposure;
    if (after.placement && edits.container !== (before.placement?.container ?? null)) retained.container = edits.container;
    if (edits.category !== (before.category ?? "")) retained.category = edits.category;
    if (JSON.stringify(tags(edits.tagText)) !== JSON.stringify(before.tags)) retained.tagText = edits.tagText;
    if (edits.area !== this._baseArea) retained.area = edits.area;
    if (edits.common !== (before.species?.snapshot.common_name ?? "")) retained.common = edits.common;
    if (edits.latin !== (before.species?.snapshot.latin_name ?? "")) retained.latin = edits.latin;
    const beforeMoisture = moistureRole(before); const afterMoisture = moistureRole(after);
    if (edits.moisture && beforeMoisture && afterMoisture) {
      const merged = moistureInput(afterMoisture);
      for (const k of ["sources", "primary_entity_id", "aggregation", "stale_after_seconds"] as const) {
        if (JSON.stringify(edits.moisture[k]) !== JSON.stringify(beforeMoisture[k])) Object.assign(merged, { [k]: structuredClone(edits.moisture[k]) });
      }
      for (const k of keys) if (edits.moisture.threshold_overrides[k] !== beforeMoisture.threshold_overrides[k]) merged.threshold_overrides[k] = edits.moisture.threshold_overrides[k];
      retained.moisture = merged;
    }
    const fields: Record<SaveKind, (keyof Edits)[]> = { identity: ["name", "acquired", "exposure", "container"], placement: [], taxonomy: ["category", "tagText"], area: ["area"], species: ["common", "latin"], moisture: ["moisture"] };
    if (saved) for (const key of fields[saved]) delete retained[key];
    this._beginEdit(after); this._edit(retained); this._areaReview = areaReview;
    if (sourceRole && sourceEdits && sourceBaseline) {
      const current = roleSourceConfig(after, sourceRole);
      if (current) {
        const baseline = roleSourceInput(current);
        const rebased = structuredClone(baseline);
        for (const key of ["sources", "primary_entity_id", "aggregation", "stale_after_seconds"] as const) {
          if (JSON.stringify(sourceEdits[key]) !== JSON.stringify(sourceBaseline[key])) Object.assign(rebased, { [key]: structuredClone(sourceEdits[key]) });
        }
        this._sourceRole = sourceRole; this._sourceBaseline = baseline; this._sourceEdits = rebased;
      }
    }
    if (thresholdRole && thresholdEdits && thresholdBaseline) {
      const spec = _EDITOR_BY_PROBLEM_ROLE[thresholdRole];
      if (spec) {
        const baseline = spec.seed(this._persistedRoleOverrides(spec, after));
        const rebased = { ...baseline };
        for (const key of spec.keys) if (thresholdEdits[key] !== thresholdBaseline[key]) rebased[key] = thresholdEdits[key];
        this._thresholdRole = thresholdRole; this._thresholdBaseline = baseline; this._thresholdEdits = rebased;
      }
    }
  }
  private async _searchSpecies(): Promise<void> {
    if (!this.hass || this._formBusy || this._blocked || this._query.trim().length < 3) return;
    const context = this._context;
    if (!withinChars(this._query.trim(), SPECIES_QUERY_MAX)) { this._error = this._l.t("species.error_query_length"); return; }
    const request = ++this._providerRequest; this._formBusy = true; this._error = ""; this._preview = null;
    try { const results = await api.searchSpecies(this.hass, this._provider, this._query.trim(), this.hass.language ?? "en"); if (request === this._providerRequest) { this._results = results; if (!results.length) this._notice = this._l.t("species.no_matches"); } }
    catch (e) { if (request === this._providerRequest) this._error = this._friendly(e); }
    finally { if (context === this._context) this._formBusy = false; }
  }
  private async _previewSpecies(result?: SpeciesSearchResult): Promise<void> {
    if (!this.hass || !this._base || this._formBusy || this._blocked || this._conflict) return;
    const context = this._context;
    const trigger = this.shadowRoot?.activeElement as HTMLElement | null;
    const request = ++this._providerRequest; const base = this._base; this._formBusy = true; this._error = ""; this._preview = null;
    try {
      const preview = result ? await api.previewSpecies(this.hass, result.provider, result.provider_ref, this.hass.language ?? "en", base.id) : await api.previewSpeciesRefresh(this.hass, base.id, this.hass.language ?? "en");
      if (!result && (preview.provider !== base.species?.provider || preview.snapshot.provider_ref !== base.species?.snapshot.provider_ref)) throw new ApiError("invalid_response", "Species refresh returned a different species.");
      if (request === this._providerRequest && this._base?.revision === base.revision) { this._preview = preview; this._openDialog("species", trigger); }
    } catch (e) { if (request === this._providerRequest) this._error = this._friendly(e); }
    finally { if (context === this._context) this._formBusy = false; }
  }
  private _openDialog(kind: NonNullable<typeof this._dialog>, trigger = this.shadowRoot?.activeElement as HTMLElement | null): void {
    this._focusReturn = trigger; this._dialog = kind;
    const context = this._context;
    void this.updateComplete.then(() => { if (context !== this._context || this._dialog !== kind) return; const dialog = this.shadowRoot?.querySelector("dialog"); openModal(dialog); dialog?.querySelector<HTMLElement>(kind === "delete" || kind === "retire" ? "button" : "h2")?.focus(); });
  }
  private _closeDialog(): void {
    closeModal(this.shadowRoot?.querySelector("dialog")); this._dialog = null; this._taskEditor = null; this._automateTaskId = null; this._restEditor = null; this._snoozeDraft = null; this._winterDraft = null; this._winterBase = null; this._winterStored = null; this._winterChanged = false;
    const target = this._focusReturn?.isConnected && !this._focusReturn.matches(":disabled") ? this._focusReturn : this.shadowRoot?.querySelector<HTMLElement>("h1");
    target?.focus(); this._focusReturn = null;
  }
  private _renderDialog() {
    if (!this._dialog || !this._base || this._dialog === "snooze_all") return nothing;
    if (this._dialog === "care_task" || this._dialog === "care_automate" || this._dialog === "care_rest") return this._renderCareDialog(this._base.id);
    if (this._dialog === "snooze") return this._renderSnoozeDialog(this._base.id);
    if (this._dialog === "retire") return this._renderRetireDialog(this._base);
    if (this._dialog === "winter") return this._renderWinterDialog(this._base.id);
    if (this._dialog === "winter_remove") return this._renderWinterRemoveDialog(this._base.id);
    const base = this._base; const preview = this._preview; const l = this._l;
    return html`<dialog aria-labelledby="dialog-title" @cancel=${(e: Event) => { e.preventDefault(); this._closeDialog(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => { this._closeDialog(); })} @keydown=${(e: KeyboardEvent) => this._trapFocus(e)}><h2 id="dialog-title" tabindex="-1">${this._dialog === "delete" ? l.t("dialog.delete_title", { name: base.name }) : l.t("dialog.species_title")}</h2>
      ${this._dialog === "delete" ? html`<p>${l.t("dialog.delete_body")}</p><p>${l.t("dialog.delete_retire_hint")}</p>` : preview ? snapshotView(l, preview.snapshot, preview, base) : html`<p>${l.t("dialog.preview_invalid")}</p>`}
      <div class="actions"><button @click=${() => this._closeDialog()}>${l.t("common.cancel")}</button>${this._dialog === "delete" ? html`<button class="retire-instead" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => { this._dialog = "retire"; void this.updateComplete.then(() => { const dialog = this.shadowRoot?.querySelector("dialog"); openModal(dialog); dialog?.querySelector<HTMLElement>("h2")?.focus(); }); }}>${l.t("dialog.delete_retire_instead")}</button>` : nothing}<button class="primary" ?disabled=${this._formBusy || this._blocked || !!this._conflict || (this._dialog === "species" && !preview)} @click=${() => {
        const kind = this._dialog; this._closeDialog();
        if (!this.hass) return;
        const hass = this.hass;
        if (kind === "delete") void this._mutate(() => api.delete(hass, base.id, base.revision), true);
        else if (preview) void this._mutate(() => api.applySpecies(hass, base.id, base.revision, preview.preview_token, preview.provider, preview.operation), false, "species");
      }}>${this._dialog === "delete" ? l.t("dialog.delete_confirm") : l.t("dialog.species_confirm")}</button></div></dialog>`;
  }
  // Retire: the plant leaves with its device and entities, its photo and care
  // log stay in the archive. The automations found for this plant stop
  // working, so the dialog says how many there are.
  private _renderRetireDialog(base: PlantRecord) {
    const l = this._l; const related = this._related.length;
    return html`<dialog aria-labelledby="dialog-title" @cancel=${(e: Event) => { e.preventDefault(); this._closeDialog(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => { this._closeDialog(); })} @keydown=${(e: KeyboardEvent) => this._trapFocus(e)}><h2 id="dialog-title" tabindex="-1">${l.t("dialog.retire_title", { name: base.name })}</h2>
      <p>${l.t("dialog.retire_body")}</p>
      ${related ? html`<p class="notice" role="note">${l.tn(related, "dialog.retire_automations_one", "dialog.retire_automations_other")}</p>` : nothing}
      <div class="actions"><button @click=${() => this._closeDialog()}>${l.t("common.cancel")}</button><button class="primary" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => { this._closeDialog(); void this._retire(base); }}>${l.t("dialog.retire_confirm")}</button></div></dialog>`;
  }
  private async _retire(base: PlantRecord): Promise<void> {
    const hass = this.hass; if (!hass) return;
    const sensors = retiredSensors(base);
    // Retiring removes the device, and the refresh after it drops the device
    // from the list, so the area is read while the device still exists.
    const area = plantDevice(base, this._devices)?.area_id ?? "";
    let retired = false;
    await this._mutate(async () => { await api.archive(hass, base.id, base.revision); retired = true; }, true);
    if (!retired) return;
    const l = this._l;
    this._toast(l.t("archive.retired_toast", { name: base.name }), sensors.length
      ? { text: l.t("archive.retired_new_plant"), action: () => this._startWithSensors(sensors, area) }
      : { text: l.t("archive.retired_open"), action: () => this._openArchive(null) });
  }
  // "Add plant with its sensors": the wizard starts with the retired plant's
  // sensors and area already chosen.
  private _startWithSensors(sensors: { role: ReadingRole; entity_id: string }[], area: string): void {
    if (this._formBusy || this._blocked) return;
    this._show({ kind: "create" });
    void this.updateComplete.then(() => this.shadowRoot?.querySelector("smart-plants-wizard")?.prefill({ area, sensors }));
  }
  private async _restored(plant: PlantRecord): Promise<void> {
    this._toast(this._l.t("archive.restored_toast", { name: plant.name }));
    this._plants = [...this._plants.filter(p => p.id !== plant.id), plant];
    this._show({ kind: "detail", plantId: plant.id });
    await this._refresh(false);
  }
  private async _archiveDeleted(name: string): Promise<void> {
    this._toast(this._l.t("archive.deleted_toast", { name }));
    await this._refresh(false);
    if (this._archivedCount) this._openArchive(null, true); else this._show({ kind: "list" });
  }
  // Keeps Tab inside an open dialog.
  private _trapFocus(e: KeyboardEvent): void {
    if (e.key !== "Tab") return;
    const nodes = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary")];
    const first = nodes[0]; const last = nodes.at(-1);
    if (e.shiftKey && (this.shadowRoot?.activeElement === first || this.shadowRoot?.activeElement?.matches("#dialog-title"))) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && this.shadowRoot?.activeElement === last) { e.preventDefault(); first?.focus(); }
  }

  // ---- Care plan ----

  private _timeZone(): string | undefined {
    const zone = this.hass?.config?.time_zone;
    return typeof zone === "string" && zone ? zone : undefined;
  }
  // Today in the Home Assistant time zone.
  private _today(): string {
    return localDate(new Date().toISOString(), this._timeZone()) ?? new Date().toISOString().slice(0, 10);
  }
  private _openTaskEditor(task?: CareTask): void {
    this._taskEditor = task
      ? { step: 2, taskId: task.id, baseline: structuredClone(task), draft: draftFromTask(task), errors: {}, error: "", moreOpen: task.baseline_done_on !== null }
      : { step: 1, taskId: null, draft: presetDraft("custom"), errors: {}, error: "", moreOpen: false };
    this._openDialog("care_task");
  }
  private _setTaskEditor(changes: Partial<TaskEditorState>, focusTitle = false): void {
    if (!this._taskEditor) return;
    this._taskEditor = { ...this._taskEditor, ...changes };
    if (focusTitle) void this.updateComplete.then(() => this.shadowRoot?.querySelector<HTMLElement>("#dialog-title")?.focus());
  }
  // Updates the draft; once a save found errors, they follow the edits live.
  private _editTaskDraft(changes: Partial<TaskDraft>): void {
    const editor = this._taskEditor;
    if (!editor) return;
    const draft = { ...editor.draft, ...changes };
    const errors = Object.keys(editor.errors).length ? validateDraft(draft, this._today(), this._states).errors ?? {} : {};
    this._taskEditor = { ...editor, draft, errors };
  }
  private async _saveTask(plantId: string): Promise<void> {
    const editor = this._taskEditor; const hass = this.hass; const l = this._l;
    if (!editor || !hass || this._formBusy || this._blocked) return;
    const checked = validateDraft(editor.draft, this._today(), this._states);
    if (!checked.input) {
      this._setTaskEditor({ errors: checked.errors, moreOpen: editor.moreOpen || !!checked.errors.lastDone || !!checked.errors.forHours || !!checked.errors.resetValue });
      void this.updateComplete.then(() => this.shadowRoot?.querySelector<HTMLElement>("dialog [aria-invalid=true], dialog .monthpick button")?.focus());
      return;
    }
    const input = checked.input; const context = this._context;
    const name = taskName(l, { type: input.task_type, name: input.name });
    this._formBusy = true; this._setTaskEditor({ errors: {}, error: "" }); this._request++;
    try {
      let plant: PlantRecord | undefined;
      if (editor.taskId) {
        const taskId = editor.taskId;
        const latestTask = () => this._plantById(plantId)?.care_tasks?.find(item => item.id === taskId);
        const task = latestTask(); const baseline = editor.baseline ?? task;
        if (!task || !baseline) { this._setTaskEditor({ error: l.t("care_plan.error_task_gone") }); return; }
        // Merged again on a retry, against the task as it is then.
        let overlaps: string[] = [];
        plant = await this._withRevision(plantId, async revision => {
          const latest = latestTask();
          if (!latest) throw new ApiError("not_found", "Care task not found.");
          const merged = mergeTaskChanges(baseline, latest, input);
          if (merged.overlaps.length) {
            // The person reviews the overlapping fields; the others take the change made elsewhere.
            overlaps = merged.overlaps;
            const current = this._taskEditor;
            this._setTaskEditor({ baseline: structuredClone(latest), draft: current ? rebaseTaskDraft(current.draft, baseline, latest, input) : editor.draft });
            return undefined;
          }
          return Object.keys(merged.changes).length ? api.updateCareTask(hass, plantId, taskId, revision, merged.changes) : undefined;
        });
        if (overlaps.length) {
          const fields = overlaps.map(field => l.t(`care_plan.overlap_${field}` as MessageKey)).join(", ");
          this._setTaskEditor({ error: l.t("care_plan.error_overlap", { fields }) });
          return;
        }
      } else {
        plant = (await this._withRevision(plantId, revision => api.createCareTask(hass, plantId, revision, input))).plant;
      }
      if (context !== this._context) return;
      if (plant) { this._adopt(plant); this._followQuickWrite(plant); }
      this._formBusy = false; this._closeDialog();
      this._toast(l.t(editor.taskId ? "care_plan.saved_toast" : "care_plan.added_toast", { name }));
    } catch (e) {
      if (context === this._context) this._setTaskEditor({ error: this._friendly(e) });
    } finally {
      if (context === this._context) { this._formBusy = false; void this._refresh(false); }
    }
  }
  private _openRestEditor(plant: PlantRecord): void {
    this._restEditor = { draft: restDraft(plant.rest_period ?? null, plant.care_tasks ?? []), error: "" };
    this._openDialog("care_rest");
  }
  private _editRest(changes: Partial<RestDraft>): void {
    const editor = this._restEditor;
    if (!editor) return;
    const draft = { ...editor.draft, ...changes };
    // Once a save found a problem, it follows the edits live.
    const error = editor.error ? ((check => check.error ? this._l.t(check.error) : "")(validateRest(draft))) : "";
    this._restEditor = { draft, error };
  }
  // Saves the rest period, then the tasks whose "off during rest" setting
  // changed. With `remove`, only clears the rest period; the tasks keep
  // their setting for a later rest period.
  private async _saveRest(plantId: string, remove = false): Promise<void> {
    const editor = this._restEditor; const hass = this.hass; const l = this._l;
    if (!editor || !hass || this._formBusy || this._blocked) return;
    const checked = remove ? null : validateRest(editor.draft);
    if (checked && !checked.rest) { this._restEditor = { ...editor, error: l.t(checked.error) }; return; }
    const rest = checked?.rest ?? null;
    const context = this._context;
    this._formBusy = true; this._restEditor = { ...editor, error: "" }; this._request++;
    try {
      const before = this._plantById(plantId);
      if (!before) return;
      let plant = before;
      if (JSON.stringify(rest) !== JSON.stringify(before.rest_period ?? null)) {
        plant = await this._withRevision(plantId, revision => api.setRestPeriod(hass, plantId, revision, rest));
        this._adopt(plant); this._followQuickWrite(plant);
      }
      if (!remove) {
        // One write per changed task, each worked out again from the task as
        // it is at that moment, also on the retry after a revision conflict.
        const { off, stored } = editor.draft;
        const touched = [...new Set([...off, ...stored])].filter(taskId => off.has(taskId) !== stored.has(taskId));
        for (const taskId of touched) {
          const result = await this._withRevision(plantId, async revision => {
            const change = restTaskChanges((this._plantById(plantId)?.care_tasks ?? []).filter(task => task.id === taskId), editor.draft)[0];
            return change ? api.updateCareTask(hass, plantId, taskId, revision, { schedule: change.schedule }) : undefined;
          });
          if (result) { plant = result; this._adopt(plant); this._followQuickWrite(plant); }
        }
      }
      if (context !== this._context) return;
      this._formBusy = false; this._closeDialog();
      this._toast(l.t(remove ? "care_plan.rest_removed_toast" : "care_plan.rest_saved_toast"));
    } catch (e) {
      if (context === this._context && this._restEditor) this._restEditor = { ...this._restEditor, error: this._friendly(e) };
    } finally {
      if (context === this._context) { this._formBusy = false; void this._refresh(false); }
    }
  }
  private _setCarePending(taskId: string, busy: boolean): void {
    const next = new Set(this._carePending); if (busy) next.add(taskId); else next.delete(taskId); this._carePending = next;
  }
  // Runs one care task write with the current revision, takes over the
  // returned plant and refreshes the task states. Returns null on failure.
  private async _careTaskWrite<T>(plantId: string, taskId: string, operation: (hass: HomeAssistantLike, revision: number) => Promise<T>, plantOf: (result: T) => PlantRecord): Promise<T | null> {
    const hass = this.hass;
    if (!hass || this._blocked || this._formBusy || this._carePending.has(taskId)) return null;
    const context = this._context;
    this._setCarePending(taskId, true); this._careError = ""; this._request++;
    try {
      const result = await this._withRevision(plantId, revision => operation(hass, revision));
      if (context === this._context) { const plant = plantOf(result); this._adopt(plant); this._followQuickWrite(plant); }
      return result;
    } catch (e) {
      if (context === this._context) this._careError = this._friendly(e);
      return null;
    } finally {
      this._setCarePending(taskId, false);
      if (context === this._context) void this._refresh(false);
    }
  }
  private async _completeTask(plantId: string, task: CareTask): Promise<void> {
    const l = this._l; const name = taskName(l, task);
    const result = await this._careTaskWrite(plantId, task.id, (hass, revision) => api.completeCareTask(hass, plantId, task.id, revision), r => r.plant);
    if (result) this._toast(l.t("care_plan.done_toast", { name }), { text: l.t("care_plan.undo"), action: () => {
      if (this._confirmPhotoLoss(plantId, result.event_id, photoCount(result.plant.care_events?.find(event => event.id === result.event_id)))) void this._careTaskWrite(plantId, task.id, (hass, revision) => api.deleteCareEvent(hass, plantId, revision, result.event_id), r => r.plant);
    } });
  }
  private async _skipTask(plantId: string, task: CareTask): Promise<void> {
    const l = this._l; const name = taskName(l, task);
    const result = await this._careTaskWrite(plantId, task.id, (hass, revision) => api.skipCareTask(hass, plantId, task.id, revision), r => r.plant);
    if (result) this._toast(l.t("care_plan.skipped_toast", { name }), { text: l.t("care_plan.undo"), action: () => void this._careTaskWrite(plantId, task.id, (hass, revision) => api.undoSkipCareTask(hass, plantId, task.id, revision, result.previous_skipped_on), plant => plant) });
  }
  private async _deleteTask(plantId: string, task: CareTask): Promise<void> {
    const l = this._l; const name = taskName(l, task);
    if (!window.confirm(l.t("care_plan.confirm_delete", { name }))) return;
    if (this._dialog) this._closeDialog();
    const result = await this._careTaskWrite(plantId, task.id, (hass, revision) => api.deleteCareTask(hass, plantId, task.id, revision), plant => plant);
    if (result) this._toast(l.t("care_plan.deleted_toast", { name }));
  }
  private _taskAction(plant: PlantRecord, task: CareTask, action: TaskAction): void {
    switch (action) {
      case "mark_done": {
        // Fertilizing, pruning and repotting entries complete their task on
        // their own and keep their details; other tasks are logged as linked
        // task entries.
        const kind = TASK_KINDS[task.type];
        // A form that is saving or waits for a note keeps its place.
        if (this._formBusy || this._notePending) return;
        this._formGen++; this._clearPicked(); this._careRemoved = new Set(); this._photoAlert = ""; this._photoStatus = ""; this._formRetry = false;
        this._careEditingId = null; this._careFields = {}; this._careNote = ""; this._careError = "";
        this._careTaskId = kind === "task" ? task.id : null; this._careKind = kind;
        const now = new Date(); this._careDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        this._showCareSheet("input, select");
        return;
      }
      case "skip": void this._skipTask(plant.id, task); return;
      case "edit": this._openTaskEditor(task); return;
      case "automate": this._automateTaskId = task.id; this._openDialog("care_automate"); return;
      case "delete": void this._deleteTask(plant.id, task); return;
    }
  }
  private _automateRows(plant: PlantRecord, task: CareTask): AutomateRow[] {
    const l = this._l; const ids = taskEntityUniqueIds(plant.id, task.id);
    const entityId = (uniqueId: string) => this._entities.find(entity => entity.platform === "smart_plants" && entity.unique_id === uniqueId)?.entity_id ?? null;
    // Reading tasks have no next due date and no next due sensor.
    return [
      { icon: "mdi:toggle-switch-outline", entityId: entityId(ids.due), description: l.t("care_plan.automate_due", { name: taskName(l, task) }) },
      ...task.schedule.kind === "reading" ? [] : [{ icon: "mdi:calendar-clock", entityId: entityId(ids.next), description: l.t("care_plan.automate_next"), note: l.t("care_plan.automate_next_disabled") }],
      { icon: "mdi:calendar-check-outline", entityId: entityId(ids.careDue), description: l.t("care_plan.automate_care_due") },
    ];
  }
  private _copyEntityId(entityId: string): void {
    const l = this._l;
    const clipboard = typeof navigator === "undefined" ? undefined : navigator.clipboard;
    if (!clipboard) { this._toast(l.t("care_plan.copy_failed")); return; }
    clipboard.writeText(entityId).then(() => this._toast(l.t("care_plan.copied", { entity: entityId })), () => this._toast(l.t("care_plan.copy_failed")));
  }
  private _renderCareDialog(plantId: string) {
    const l = this._l; const plant = this._plantById(plantId);
    if (!plant) return nothing;
    let title = ""; let body: unknown = nothing;
    if (this._dialog === "care_task" && this._taskEditor) {
      const editor = this._taskEditor;
      title = taskEditorTitle(l, editor);
      body = renderTaskEditor({ l, plant, overview: this._overview[plant.id], hass: this.hass, states: this._states, state: editor, today: this._today(), busy: this._formBusy || this._blocked,
        onPreset: type => this._setTaskEditor({ step: 2, draft: presetDraft(type, plant, this._states, l), errors: {}, error: "", moreOpen: false, otherSensor: false }, true),
        onSuggestion: (type, text) => this._setTaskEditor({ step: 2, draft: suggestionDraft(type, text, plant, this._states, l), errors: {}, error: "", moreOpen: false, otherSensor: false }, true),
        onDraft: draft => this._setTaskEditor({ step: 2, draft, errors: {}, error: "", moreOpen: false, otherSensor: false }, true),
        onEditor: changes => this._setTaskEditor(changes),
        onExpand: type => this._setTaskEditor({ expanded: type }),
        onBack: () => this._setTaskEditor({ step: 1, errors: {}, error: "" }, true),
        onChange: changes => this._editTaskDraft(changes),
        onMonth: month => { const draft = this._taskEditor?.draft; if (draft) this._editTaskDraft(pickMonth(draft.startMonth, draft.endMonth, month)); },
        onToggleMore: () => this._setTaskEditor({ moreOpen: !this._taskEditor?.moreOpen }),
        onSave: () => void this._saveTask(plant.id),
        onCancel: () => this._closeDialog(),
        onDelete: () => { const task = plant.care_tasks?.find(item => item.id === editor.taskId); if (task) void this._deleteTask(plant.id, task); } });
    } else if (this._dialog === "care_rest" && this._restEditor) {
      const editor = this._restEditor;
      title = l.t("care_plan.rest_period");
      body = renderRestEditor({ l, plant, draft: editor.draft, error: editor.error, busy: this._formBusy || this._blocked,
        onMonth: month => { const current = this._restEditor; if (current) this._editRest({ ...pickMonth(current.draft.startMonth, current.draft.endMonth, month) }); },
        onToggle: (taskId, off) => { const current = this._restEditor; if (!current) return; const next = new Set(current.draft.off); if (off) next.add(taskId); else next.delete(taskId); this._editRest({ off: next }); },
        onSave: () => void this._saveRest(plant.id),
        onRemove: () => void this._saveRest(plant.id, true),
        onCancel: () => this._closeDialog() });
    } else if (this._dialog === "care_automate") {
      const task = plant.care_tasks?.find(item => item.id === this._automateTaskId);
      if (task) {
        title = l.t("care_plan.automate_title", { name: taskName(l, task) });
        body = renderAutomate({ l, rows: this._automateRows(plant, task), onCopy: entityId => this._copyEntityId(entityId),
          onOpenEditor: () => { this._closeDialog(); this._navigate("/config/automation/edit/new"); }, onClose: () => this._closeDialog() });
      } else body = html`<p>${l.t("care_plan.error_task_gone")}</p><div class="actions dialog-actions"><span class="spacer"></span><button type="button" @click=${() => this._closeDialog()}>${l.t("care_plan.close")}</button></div>`;
    }
    return html`<dialog class="care-dialog" aria-labelledby="dialog-title" @cancel=${(e: Event) => { e.preventDefault(); if (!this._formBusy) this._closeDialog(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => { if (!this._formBusy) this._closeDialog(); })} @keydown=${(e: KeyboardEvent) => this._trapFocus(e)}>
      <h2 id="dialog-title" tabindex="-1">${title}</h2><div class="dialog-body">${body}</div></dialog>`;
  }
  private async _uploadImage(plant: PlantRecord, file: File): Promise<void> {
    if (!this.hass || this._formBusy || this._blocked) return;
    const context = this._context;
    this._formBusy = true;
    let upload: File;
    try { upload = await prepareImage(file, this._l); }
    catch (e) { if (context === this._context) this._error = (e as Error).message; return; }
    finally { if (context === this._context) this._formBusy = false; }
    // Leaving the plant page drops the photo. A change to the plant while the
    // photo was prepared doesn't: it goes to the plant's latest revision.
    if (context !== this._context || !this.isConnected || this._view.kind !== "detail" || this._view.plantId !== plant.id) return;
    const hass = this.hass; const revision = this._plantById(plant.id)?.revision;
    if (!hass || revision === undefined) return;
    // The authenticated backend decodes, checks dimensions, strips metadata and re-encodes.
    await this._mutate(() => uploadPhoto(hass, plant.id, revision, upload), false, undefined, true);
  }
  // Photo row of the Settings tab: current state, choose a file, remove.
  private _renderPhotoRow(plant: PlantRecord) {
    const l = this._l; const disabled = this._formBusy || this._blocked || !!this._conflict;
    const status = plant.image
      ? this._imageLoading ? html`<span role="status">${l.t("photo.loading")}</span>`
        : this._imageError ? html`<span class="error-text" role="alert">${l.t("photo.load_failed", { error: this._imageError })}</span> <button type="button" class="btn text sm" @click=${() => { this._clearImage(); this._syncImage(); }}>${l.t("photo.retry")}</button>`
          : l.t("photo.stored", { type: plant.image.content_type, width: plant.image.width, height: plant.image.height })
      : l.t("photo.none");
    return html`<div class="setrow"><div><div class="setrow-h">${l.t("settings.photo")}</div><div class="setrow-d">${status}</div></div>
      <div class="row">
        <label class="btn text sm">${plant.image ? l.t("photo.replace") : l.t("photo.upload")}<input class="file-input" type="file" accept=${imageAccept()} ?disabled=${disabled} @change=${(e: Event) => { const input = e.target as HTMLInputElement; const file = input.files?.[0]; input.value = ""; if (file) void this._uploadImage(plant, file); }}></label>
        ${plant.image ? html`<button type="button" class="btn text sm" ?disabled=${disabled} @click=${() => { if (this.hass) { const hass = this.hass; void this._mutate(() => api.deleteImage(hass, plant.id, plant.revision)); } }}>${l.t("photo.remove")}</button>` : nothing}
      </div></div>`;
  }
  private _saveButton(kind: SaveKind, label: string) { return html`<button class="primary" @click=${() => void this._save(kind)}>${label}</button>`; }
  private _renderOverallHealth(plant: PlantRecord) {
    // Read-only surfacing of the accepted multi-role health composite.
    // Reads only the sibling `smart_plants/plants/health` reply cached in
    // `_health`; issues no new WebSocket command or mutation of any kind.
    const health = this._health[plant.id];
    const l = this._l;
    const unavailable = l.t("section.overall_health_unavailable");
    return html`<section aria-labelledby="overall-health-heading"><h3 id="overall-health-heading">${l.t("section.overall_health")}</h3>
      ${!health ? html`<p role="status">${this._healthError ? `${unavailable} ${this._healthError}` : unavailable}</p>` : html`
        <p role="status" aria-live="polite">${health.available && health.health_score !== null ? l.t("section.overall_health_available_summary", { score: health.health_score }) : l.t("section.overall_health_unavailable_detail")}</p>
        <dl class="overall-health">
          <dt>${l.t("section.overall_health_confidence")}</dt><dd>${confidenceLabel(health.confidence_label, l)} — ${confidenceGloss(health.confidence_label, l)}</dd>
          <dt>${l.t("section.overall_health_included_roles")}</dt><dd>${health.contributors.length ? html`<ul class="contributors">${health.contributors.map(r => html`<li>${contributorLabel(r, l)}</li>`)}</ul>` : l.t("section.overall_health_none_contributing")}</dd>
          <dt>${l.t("section.overall_health_configured_unavailable")}</dt><dd>${(() => {
            const unavailableRoles = health.configured.filter(r => !health.contributors.includes(r));
            return unavailableRoles.length ? html`<ul class="configured-unavailable">${unavailableRoles.map(r => html`<li>${contributorLabel(r, l)}</li>`)}</ul>` : l.t("section.overall_health_all_included");
          })()}</dd>
        </dl>
      `}
    </section>`;
  }
  // Read-only status of every problem check with its effective thresholds.
  // The thresholds are edited under Settings, Other targets.
  private _renderDiagnostics(plant: PlantRecord) {
    const l = this._l;
    const rows = problemBinaries(plant, this._entities, this._states, l);
    const active = rows.filter(r => r.status === "on").length;
    const summary = active === 0
      ? l.t("section.advanced_diagnostics_zero_active")
      : l.tn(active, "section.advanced_diagnostics_one_active", "section.advanced_diagnostics_many_active");
    return html`<section aria-labelledby="diagnostics-heading"><h3 id="diagnostics-heading">${l.t("section.advanced_diagnostics")}</h3>
      <p role="status" aria-live="polite">${summary}</p>
      <p>${l.t("section.advanced_diagnostics_description")}</p>
      <dl class="diagnostics">${rows.map(row => {
        const thresholds = row.status === "not_configured" ? [] : effectiveThresholds(plant, row.role, this._entities, this._states, l);
        // The <dt> names the row and the <dd> text carries the status; ARIA
        // prohibits aria-label on the definition role, so none is set here.
        return html`<dt>${row.label}</dt><dd class=${"status-" + row.status}>${this._problemStatusText(row.status)}${row.reason ? html` — ${this._problemReason(row.reason)}` : nothing}${thresholds.length ? html`<ul class="thresholds" aria-label=${l.t("section.effective_thresholds_label", { label: row.label })}>${thresholds.map(t => html`<li><span class="threshold-label">${t.label}</span>: <span class="threshold-value">${t.value === null ? "—" : `${l.number(displayNumber(l, t.value, t.unit))} ${displayUnit(l, t.unit)}`}</span></li>`)}</ul>` : nothing}</dd>`;
      })}</dl></section>`;
  }
  private _problemStatusText(status: string): string {
    const l = this._l;
    return status === "on" ? l.t("section.advanced_diagnostics_status_problem")
      : status === "off" ? l.t("section.advanced_diagnostics_status_ok")
        : status === "unavailable" ? l.t("section.advanced_diagnostics_status_unavailable")
          : l.t("section.advanced_diagnostics_status_not_configured");
  }
  // Settings, Other targets: per-plant thresholds of every configured check
  // other than soil moisture. Editable roles are listed in THRESHOLD_EDITORS.
  private async _saveWaterSettings(plant: PlantRecord, settings: { expected_state: string | null }) {
    const hass = this.hass;
    if (hass) await this._mutate(() => api.setThresholdOverrides(hass, plant.id, plant.revision, "water_presence", settings));
  }

  private _renderOtherTargets(plant: PlantRecord) {
    const water = plant.roles?.water_presence;
    const l = this._l;
    const rows = problemBinaries(plant, this._entities, this._states, l).filter(row => row.status !== "not_configured" && _EDITOR_BY_PROBLEM_ROLE[row.role]);
    const pending = this._pendingThresholdSwitch;
    const currentSpec = this._thresholdRole ? _EDITOR_BY_PROBLEM_ROLE[this._thresholdRole] : null;
    const currentLabel = currentSpec ? l.t(`problem_phrase.${currentSpec.problemRole}`) : "";
    const pendingLabel = pending ? l.t(`problem_phrase.${pending.spec.problemRole}`) : "";
    // While winter values apply, the problem sensors report the winter limits,
    // so the values listed here are those; Edit thresholds changes the normal ones.
    const winterNow = !!this._overview[plant.id]?.winter?.active;
    return html`${winterNow ? html`<p class="notice winter-in-use" role="note">${l.t("winter.other_targets_active")}</p>` : nothing}
      ${pending ? html`<p class="notice threshold-switch-alert" role="alert">${l.t("section.advanced_diagnostics_switch_prompt", { current: currentLabel, pending: pendingLabel })}
        <button type="button" class="primary" @click=${() => this._confirmDiscardAndSwitch()}>${l.t("section.advanced_diagnostics_switch_discard")}</button>
        <button type="button" @click=${() => { this._pendingThresholdSwitch = null; }}>${l.t("section.advanced_diagnostics_switch_keep")}</button>
      </p>` : nothing}
      ${water?.sources.length ? html`<fieldset ?disabled=${this._formBusy || this._blocked || !!this._conflict}>
        <legend>${l.t("reading.water_presence")}</legend>
        ${selectField(l, l.t("water.expected"), water.expected_state ?? "", [
          { value: "", label: l.t("water.any") }, { value: "wet", label: l.t("water.wet") }, { value: "dry", label: l.t("water.dry") },
        ], v => void this._saveWaterSettings(plant, { expected_state: v || null }))}
      </fieldset>` : nothing}
      ${rows.length ? html`<dl class="other-targets">${rows.map(row => {
        const spec = _EDITOR_BY_PROBLEM_ROLE[row.role]!;
        const thresholds = effectiveThresholds(plant, row.role, this._entities, this._states, l);
        const editing = this._thresholdRole === row.role && this._thresholdEdits !== null;
        return html`<dt>${row.label}</dt><dd>${thresholds.length ? html`<ul class="thresholds" aria-label=${l.t("section.effective_thresholds_label", { label: row.label })}>${thresholds.map(t => html`<li><span class="threshold-label">${t.label}</span>: <span class="threshold-value">${t.value === null ? "—" : `${l.number(displayNumber(l, t.value, t.unit))} ${displayUnit(l, t.unit)}`}</span></li>`)}</ul>` : nothing}
          <button class="threshold-toggle btn outline sm" type="button" aria-expanded=${editing ? "true" : "false"} aria-controls=${`${row.role}-editor`} ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => this._toggleThresholdEdit(spec, plant)}>${editing ? l.t("section.advanced_diagnostics_cancel_edit") : l.t("section.advanced_diagnostics_edit_thresholds")}</button>${editing ? this._renderThresholdEditor(spec, plant) : nothing}</dd>`;
      })}</dl>` : water?.sources.length ? nothing : html`<p>${l.t("other_targets.none")}</p>`}
      ${!winterThresholds(plant) && winterEditorRoles(plant).length ? html`<div class="winter-entry"><ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon><span>${l.t("winter.add_hint")}</span>
        <button type="button" class="btn text sm" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => this._openWinterEditor(plant)}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${l.t("winter.add")}</button></div>` : nothing}`;
  }
  // Problem binaries report a reason code; unknown codes are shown verbatim.
  private _problemReason(code: string): string {
    const key = `problem_reason.${code}`;
    return isMessageKey(key) ? this._l.t(key) : code;
  }
  private _persistedRoleOverrides(spec: ThresholdEditorSpec, plant: PlantRecord): Partial<Record<string, number | null>> | null {
    const raw = plant.roles?.[spec.configRole];
    if (!raw || typeof raw !== "object") return null;
    const overrides = (raw as Record<string, unknown>)["stress_threshold_overrides"];
    if (!overrides || typeof overrides !== "object") return null;
    const out: Partial<Record<string, number | null>> = {};
    for (const key of spec.keys) {
      const v = (overrides as Record<string, unknown>)[key];
      out[key] = v === null || typeof v === "number" ? v as number | null : null;
    }
    return out;
  }
  // The values a blank field inherits. Temperature and air humidity can take
  // them from the species (`species_defaults`); the rest are built-in values.
  private _inheritedThresholds(spec: ThresholdEditorSpec, plant: PlantRecord): { values: Record<string, number>; species: Set<string> } {
    const raw = plant.roles?.[spec.configRole];
    const stored = raw && typeof raw === "object" ? (raw as Record<string, unknown>)["species_defaults"] : undefined;
    const values: Record<string, number> = { ...spec.defaults };
    const species = new Set<string>();
    if (stored && typeof stored === "object") {
      for (const key of spec.keys) {
        const entry = (stored as Record<string, unknown>)[key];
        const value = entry && typeof entry === "object" ? (entry as { value?: unknown }).value : undefined;
        if (typeof value !== "number" || !Number.isFinite(value)) continue;
        values[key] = value;
        species.add(key);
      }
    }
    return { values, species };
  }
  private _toggleThresholdEdit(spec: ThresholdEditorSpec, plant: PlantRecord): void {
    if (this._thresholdRole === spec.problemRole && this._thresholdEdits !== null) {
      this._thresholdRole = null; this._thresholdEdits = null; this._thresholdBaseline = null; this._thresholdError = ""; this._pendingThresholdSwitch = null; return;
    }
    if (this._thresholdRole && this._thresholdRole !== spec.problemRole && this._hasUnsavedThresholdChanges()) {
      this._pendingThresholdSwitch = { spec, plant };
      return;
    }
    this._openThresholdEditor(spec, plant);
  }
  private _openThresholdEditor(spec: ThresholdEditorSpec, plant: PlantRecord): void {
    const seeded = spec.seed(this._persistedRoleOverrides(spec, plant));
    this._thresholdRole = spec.problemRole;
    this._thresholdEdits = seeded;
    this._thresholdBaseline = { ...seeded };
    this._thresholdError = "";
    this._pendingThresholdSwitch = null;
  }
  private _hasUnsavedThresholdChanges(): boolean {
    if (!this._thresholdEdits || !this._thresholdBaseline) return false;
    for (const key of Object.keys(this._thresholdEdits)) {
      if ((this._thresholdEdits[key] ?? "") !== (this._thresholdBaseline[key] ?? "")) return true;
    }
    return false;
  }
  private _confirmDiscardAndSwitch(): void {
    const pending = this._pendingThresholdSwitch;
    if (!pending) return;
    this._openThresholdEditor(pending.spec, pending.plant);
  }
  private _editThreshold(part: Record<string, string>, spec: ThresholdEditorSpec, plant: PlantRecord): void {
    if (!this._thresholdEdits) return;
    this._thresholdEdits = { ...this._thresholdEdits, ...part };
    // Once the values fit, they are only checked again on the next Save.
    if (this._thresholdError && !spec.validate(this._thresholdEdits, this._l, this._inheritedThresholds(spec, plant).values).error) this._thresholdError = "";
  }
  private _renderThresholdEditor(spec: ThresholdEditorSpec, plant: PlantRecord) {
    const edits = this._thresholdEdits;
    if (!edits) return nothing;
    const l = this._l;
    const inherited = this._inheritedThresholds(spec, plant);
    // Refused on Save: the error follows the edits until the values fit.
    const error = this._thresholdError ? spec.validate(edits, l, inherited.values).error : null;
    const invalid = error ? invalidThresholdKeys(THRESHOLD_RULES[spec.problemRole]!, edits, inherited.values) : [];
    const errorId = `${spec.problemRole}-error`;
    const field = (key: string) => html`<label>${l.t(spec.labels[key]!, { unit: displayUnit(l, spec.unit) })}<input type="number" step=${spec.step} min=${displayField(l, spec.min, spec.unit)} max=${displayField(l, spec.max, spec.unit)} inputmode="decimal" .value=${displayField(l, edits[key] ?? "", spec.unit)} aria-invalid=${invalid.includes(key) ? "true" : "false"} aria-describedby=${invalid.includes(key) ? `${errorId} ${spec.problemRole}-${key}-hint` : `${spec.problemRole}-${key}-hint`} @input=${(e: Event) => this._editThreshold({ [key]: sourceField(l, (e.target as HTMLInputElement).value, spec.unit, this._thresholdBaseline?.[key]) }, spec, plant)}></label><small id=${`${spec.problemRole}-${key}-hint`}>${l.t(inherited.species.has(key) ? "threshold.species_default_effective" : "threshold.default_effective", { default: l.number(displayNumber(l, inherited.values[key]!, spec.unit)), unit: displayUnit(l, spec.unit) })}</small><button type="button" @click=${() => this._editThreshold({ [key]: "" }, spec, plant)}>${l.t("threshold.inherit")}</button>`;
    return html`<div id=${`${spec.problemRole}-editor`} class="threshold-editor" role="group" aria-label=${l.t("threshold.group_label", { label: l.t(`problem_phrase.${spec.problemRole}`) })}>
      <p>${l.t(spec.problemRole === "low_light" ? "threshold.intro_light" : "threshold.intro")}</p>
      <fieldset ?disabled=${this._formBusy || this._blocked || !!this._conflict}>
        <div class="grid">${spec.keys.map(k => html`<div>${field(k)}</div>`)}</div>
        ${error ? html`<p class="error" id=${errorId} role="alert">${error}</p>` : nothing}
        <div class="actions">
          <button type="button" @click=${() => this._editThreshold(Object.fromEntries(spec.keys.map(k => [k, ""])), spec, plant)}>${l.t("threshold.inherit_all")}</button>
          <button type="button" @click=${() => { this._thresholdRole = null; this._thresholdEdits = null; this._thresholdBaseline = null; this._thresholdError = ""; this._pendingThresholdSwitch = null; }}>${l.t("common.cancel")}</button>
          <button type="button" class="primary" @click=${() => void this._saveThresholds(spec, plant)}>${l.t("threshold.save")}</button>
        </div>
      </fieldset>
    </div>`;
  }
  private async _saveThresholds(spec: ThresholdEditorSpec, plant: PlantRecord): Promise<void> {
    if (!this.hass || !this._thresholdEdits || this._formBusy || this._blocked || this._conflict) return;
    const { values, error } = spec.validate(this._thresholdEdits, this._l, this._inheritedThresholds(spec, plant).values);
    if (error) { this._thresholdError = error; this._focusInvalid(`#${spec.problemRole}-editor`); return; }
    this._thresholdError = "";
    if (spec.unit === "°C" && this._thresholdBaseline) {
      for (const key of spec.keys) {
        const original = this._thresholdBaseline[key];
        if (original && original === this._thresholdEdits[key]) values[key] = Number(original);
      }
    }
    const hass = this.hass;
    await this._mutate(() => api.setThresholdOverrides(hass, plant.id, plant.revision, spec.configRole, values), false, undefined, false, () => this._l.t(`threshold_saved.${spec.problemRole}`));
    if (!this._error) {
      this._thresholdRole = null; this._thresholdEdits = null; this._thresholdBaseline = null; this._pendingThresholdSwitch = null;
    }
  }
  // ---- Sensors section: generic per-role source assignment ----
  // ---- Sensors tab ----
  // "2 sensors · Average · main sensor Kitchen probe · not updating after 24 h".
  private _sourceSummary(plant: PlantRecord, role: SensorRole): string {
    const c = role === "moisture" ? moistureRole(plant) : roleSourceConfig(plant, role);
    const l = this._l;
    if (!c) return l.t("sensors.summary_unavailable");
    if (!c.sources.length) return l.t("sensors.summary_empty");
    const parts = [l.tn(c.sources.length, "sensors.source_count_one", "sensors.source_count_other"), aggregationLabel(l, c.aggregation)];
    if (c.primary_entity_id && c.sources.length > 1) parts.push(l.t("sensors.summary_primary", { name: friendlyName(l, this._states, c.primary_entity_id) }));
    parts.push(l.t("sensors.summary_stale", { duration: formatDuration(l, c.stale_after_seconds) }));
    return parts.join(" · ");
  }
  private _toggleSourceEdit(role: string, plant: PlantRecord, mode: SourceMode = "combine"): void {
    if (this._sourceRole === role && this._sourceEdits !== null) {
      if (this._sourceMode !== mode) { this._sourceMode = mode; return; }
      this._sourceRole = null; this._sourceEdits = null; this._sourceBaseline = null; this._sourceError = ""; this._pendingSourceSwitch = null; return;
    }
    this._openSensorEditor(role, plant, mode);
  }
  // Opens a role's editor, asking first when another role has unsaved changes.
  private _openSensorEditor(role: string, plant: PlantRecord, mode: SourceMode): void {
    if (role === "moisture") { this._moistureMode = mode; this._focusEditor(mode, role); return; }
    if (this._sourceRole === role && this._sourceEdits !== null) { this._sourceMode = mode; this._focusEditor(mode, role); return; }
    if (this._sourceRole && this._sourceRole !== role && this._hasUnsavedSourceChanges()) { this._pendingSourceSwitch = { role, plant, mode }; return; }
    this._openSourceEditor(role, plant, mode);
  }
  private _focusEditor(mode: SourceMode, role: string): void {
    if (mode !== "pick") return;
    const context = this._context;
    void this.updateComplete.then(() => {
      if (context !== this._context) return;
      const heading = this.shadowRoot?.querySelector<HTMLElement>(`#${role}-picker-heading`);
      heading?.scrollIntoView?.({ block: "nearest" }); heading?.focus();
    });
  }
  private _openSourceEditor(role: string, plant: PlantRecord, mode: SourceMode = "combine"): void {
    const c = roleSourceConfig(plant, role);
    if (!c) { this._sourceUnavailable = { role, plantId: plant.id, revision: plant.revision, mode }; this._pendingSourceSwitch = null; return; }
    const seeded = roleSourceInput(c);
    this._sourceRole = role; this._sourceEdits = seeded; this._sourceBaseline = structuredClone(seeded); this._sourceMode = mode;
    this._sourceError = ""; this._pendingSourceSwitch = null; this._allSourceSensors = false; this._sourceUnavailable = null;
    this._focusEditor(mode, role);
  }
  private _sourceRefused(plant: PlantRecord, role: string, mode: SourceMode): boolean {
    const u = this._sourceUnavailable;
    // Stale once the plant data changes; the next click re-evaluates the fresh snapshot.
    return !!u && u.role === role && u.mode === mode && u.plantId === plant.id && u.revision === plant.revision && !roleSourceConfig(plant, role);
  }
  private _hasUnsavedSourceChanges(): boolean {
    if (!this._sourceEdits || !this._sourceBaseline) return false;
    return JSON.stringify(this._sourceEdits) !== JSON.stringify(this._sourceBaseline);
  }
  private _confirmSourceSwitch(): void {
    const pending = this._pendingSourceSwitch;
    if (pending) this._openSourceEditor(pending.role, pending.plant, pending.mode);
  }
  private _editSource(part: Partial<RoleSourceInput>): void {
    if (this._sourceEdits) this._sourceEdits = { ...this._sourceEdits, ...part };
  }
  private _closeSourceEditor(): void {
    this._sourceRole = null; this._sourceEdits = null; this._sourceBaseline = null; this._sourceError = ""; this._pendingSourceSwitch = null;
  }
  // Closes the soil moisture sensor editor and drops its unsaved sensor
  // changes; unsaved moisture targets stay in the draft.
  private _closeMoistureEditor(): void {
    const m = this._base ? moistureRole(this._base) : null;
    if (m && this._edits?.moisture) {
      const base = moistureInput(m);
      this._edit({ moisture: { ...this._edits.moisture, sources: base.sources, primary_entity_id: base.primary_entity_id, aggregation: base.aggregation, stale_after_seconds: base.stale_after_seconds } });
    }
    this._moistureMode = null; this._moistureSourceError = "";
  }
  private async _saveMoistureSensors(): Promise<void> {
    if (this._edits?.moisture && missingMainSensor(this._edits.moisture)) { this._moistureSourceError = this._l.t("validation.main_sensor"); return; }
    // The save also sends the unsaved targets from the Settings tab.
    const error = this._base && this._edits?.moisture ? validateMoisture(this._edits.moisture, this._defaults(this._base), this._l) : null;
    if (error) { this._moistureSourceError = error; return; }
    this._moistureSourceError = "";
    await this._save("moisture");
    if (!this._error) this._moistureMode = null;
  }
  // Assigned sensors across all roles, in reading order. `own` marks one of
  // Smart Plants' own sensors, stored before the backend refused them.
  private _assignedSensors(plant: PlantRecord): { role: SensorRole; entityId: string; main: boolean; several: boolean; own: boolean }[] {
    const roles: SensorRole[] = ["moisture", ...ROLE_SOURCE_SPECS.map(spec => spec.role)];
    const order = Object.keys(ROLE_META);
    return roles.sort((a, b) => order.indexOf(a) - order.indexOf(b)).flatMap(role => {
      const c = role === "moisture" ? moistureRole(plant) : roleSourceConfig(plant, role);
      if (!c) return [];
      return c.sources.map(source => {
        const entry = resolveSource(source, this._entities);
        return { role, entityId: entry?.entity_id ?? source.entity_id, main: c.primary_entity_id === source.entity_id, several: c.sources.length > 1, own: entry?.platform === "smart_plants" };
      });
    });
  }
  private _sensorValue(entityId: string): string {
    const state = this._states[entityId]; const l = this._l;
    if (!state) return "";
    if (entityId.startsWith("binary_sensor.")) return state.state === "on" ? l.t("water.wet") : state.state === "off" ? l.t("water.dry") : "—";
    const value = Number(state.state); const unit = typeof state.attributes.unit_of_measurement === "string" ? state.attributes.unit_of_measurement : "";
    if (state.state.trim() !== "" && Number.isFinite(value)) return formatValue(l, value, unit);
    return state.state === "unavailable" || state.state === "unknown" ? l.t("sources.unavailable") : state.state;
  }
  // Row actions on an assigned sensor; they save straight away.
  private async _sensorAction(plant: PlantRecord, role: SensorRole, entityId: string, action: string): Promise<void> {
    if (action === "change") { this._openSensorEditor(role, plant, "pick"); return; }
    if (!this.hass || this._formBusy || this._blocked || this._conflict) return;
    if (this._registryError) { this._error = this._l.t("error.sources_reconnect"); return; }
    const hass = this.hass;
    // Removing the main sensor of several would leave none, and "Main sensor
    // only" then has no value, so another sensor must become the main sensor first.
    const current = role === "moisture" ? moistureRole(plant) : roleSourceConfig(plant, role);
    if (action === "remove" && current?.primary_entity_id === entityId && missingMainSensor({ ...current, sources: current.sources.filter(s => s.entity_id !== entityId), primary_entity_id: null })) {
      this._notice = ""; this._error = this._l.t("error.remove_main_sensor", { name: friendlyName(this._l, this._states, entityId) }); return;
    }
    if (role === "moisture") {
      const m = moistureRole(plant); if (!m) return;
      const next = moistureInput(m);
      if (action === "remove") { next.sources = next.sources.filter(s => s.entity_id !== entityId); if (next.primary_entity_id === entityId) next.primary_entity_id = null; }
      else if (action === "primary") next.primary_entity_id = entityId;
      else return;
      await this._mutate(() => api.configureMoisture(hass, plant.id, plant.revision, canonicalMoisture(next, this._entities)));
      return;
    }
    const c = roleSourceConfig(plant, role); if (!c) return;
    if (action === "remove") {
      const sources = canonicalRoleSources({ ...c, sources: c.sources.filter(s => s.entity_id !== entityId) }, this._entities).sources;
      await this._mutate(() => api.setRoleSources(hass, plant.id, plant.revision, role, sources));
    } else if (action === "primary") {
      await this._mutate(() => api.setRolePrimary(hass, plant.id, plant.revision, role, entityId));
    }
  }
  private _staleAlert(plant: PlantRecord) {
    const l = this._l; const reading = this._overview[plant.id]?.roles.moisture;
    if (!reading || reading.state !== "stale") return nothing;
    const name = reading.sources.map(id => friendlyName(l, this._states, id)).join(", ") || readingLabel(l, "moisture");
    const title = reading.last_reported ? l.t("stale_alert.title", { name, age: relativeTime(l, reading.last_reported) }) : l.t("stale_alert.title_no_age", { name });
    if (isDefined("ha-alert")) return html`<ha-alert class="stale-alert" alert-type="warning" .title=${title}>${l.t("stale_alert.body")}</ha-alert>`;
    return html`<div class="alert-fallback stale-alert" role="alert"><ha-icon aria-hidden="true" icon="mdi:alert-outline"></ha-icon><div><p class="alert-title">${title}</p><p>${l.t("stale_alert.body")}</p></div></div>`;
  }
  private _renderSensorsTab(plant: PlantRecord) {
    const l = this._l;
    const disabled = this._formBusy || this._blocked || !!this._conflict;
    const pending = this._pendingSourceSwitch;
    const pendingSpec = roleSourceSpec(this._sourceRole ?? "");
    const assigned = this._assignedSensors(plant);
    const free: SensorRole[] = [
      ...(moistureRole(plant)?.sources.length ? [] : ["moisture" as const]),
      ...ROLE_SOURCE_SPECS.filter(spec => !roleSourceConfig(plant, spec.role)?.sources.length).map(spec => spec.role),
    ];
    const pickRefused = ROLE_SOURCE_SPECS.find(spec => this._sourceRefused(plant, spec.role, "pick"));
    return html`${this._staleAlert(plant)}
      ${pending ? html`<div class="notice" role="alert"><p>${l.t("sensors.switch_prompt", { role: pendingSpec ? readingPhrase(l, pendingSpec.role) : this._sourceRole ?? "" })}</p>
        <button type="button" class="primary" @click=${() => this._confirmSourceSwitch()}>${l.t("section.advanced_diagnostics_switch_discard")}</button>
        <button type="button" @click=${() => { this._pendingSourceSwitch = null; }}>${l.t("section.advanced_diagnostics_switch_keep")}</button></div>` : nothing}
      <section class="sp-card" aria-labelledby="assigned-heading"><div class="card-h"><h3 id="assigned-heading">${l.t("assigned.heading")}</h3></div>
        ${assigned.length ? html`<ul class="list">${assigned.map(item => {
          const name = friendlyName(l, this._states, item.entityId); const state = this._states[item.entityId];
          const updated = state ? l.t("assigned.updated", { age: relativeTime(l, reportedAt(state)) }) : l.t("assigned.not_found");
          return html`<li class="li"><span class="ic" aria-hidden="true"><ha-icon .icon=${ROLE_META[item.role].icon}></ha-icon></span>
            <span class="li-main"><span class="li-title">${name}</span><span class="li-sub">${readingLabel(l, item.role)} · ${updated}${item.main && item.several ? ` · ${l.t("assigned.main")}` : ""}${item.own ? ` · ${l.t("assigned.own_sensor")}` : ""}</span></span>
            <span class="li-actions"><span class="li-value">${this._sensorValue(item.entityId)}</span>
              <ha-dropdown @wa-select=${(e: CustomEvent<{ item: { value: string } }>) => void this._sensorAction(plant, item.role, item.entityId, e.detail.item.value)}>
                <button slot="trigger" type="button" class="icon-btn" ?disabled=${disabled} aria-label=${l.t("assigned.menu", { name })}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
                <ha-dropdown-item value="change">${l.t("assigned.change", { role: readingPhrase(l, item.role) })}<ha-icon slot="icon" icon="mdi:pencil-outline"></ha-icon></ha-dropdown-item>
                ${item.several && !item.main ? html`<ha-dropdown-item value="primary">${l.t("assigned.make_main")}<ha-icon slot="icon" icon="mdi:star-outline"></ha-icon></ha-dropdown-item>` : nothing}
                <ha-dropdown-item value="remove">${l.t("assigned.remove")}<ha-icon slot="icon" icon="mdi:link-variant-off"></ha-icon></ha-dropdown-item>
              </ha-dropdown></span></li>`;
        })}</ul>` : html`<p class="card-b muted">${l.t("assigned.empty")}</p>`}
        <div class="card-b"><div class="row">${free.length ? html`<ha-dropdown class="add-sensor" @wa-select=${(e: CustomEvent<{ item: { value: string } }>) => this._openSensorEditor(e.detail.item.value, plant, "pick")}>
            <button slot="trigger" type="button" class="btn tonal" ?disabled=${disabled}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${l.t("assigned.add")}</button>
            ${free.map(role => html`<ha-dropdown-item value=${role}>${readingLabel(l, role)}<ha-icon slot="icon" .icon=${ROLE_META[role].icon}></ha-icon></ha-dropdown-item>`)}
          </ha-dropdown><span class="small muted">${l.t("assigned.available", { roles: free.map(role => readingLabel(l, role)).join(", ") })}</span>` : html`<span class="small muted">${l.t("assigned.all_assigned")}</span>`}</div>
          ${pickRefused ? html`<p id=${`${pickRefused.role}-sources-unavailable`} class="error" role="alert">${l.t("sensors.refused", { role: readingLabel(l, pickRefused.role) })}</p>` : nothing}
        </div></section>
      ${this._moistureMode === "pick" ? this._renderPicker("moisture", plant) : nothing}
      ${this._sourceRole && this._sourceEdits && this._sourceMode === "pick" ? this._renderPicker(this._sourceRole as SourceRole, plant) : nothing}
      ${this._expander("combine", "mdi:call-merge", l.t("combine.heading"), l.t("combine.secondary"), () => this._renderCombine(plant))}
      ${this._expander("troubleshooting", "mdi:stethoscope", l.t("troubleshooting.heading"), l.t("troubleshooting.secondary"), () => this._renderTroubleshooting(plant))}`;
  }
  // Card that edits which sensors a role uses.
  private _renderPicker(role: SensorRole, plant: PlantRecord) {
    const l = this._l; const label = readingLabel(l, role);
    const disabled = this._formBusy || this._blocked || !!this._conflict;
    const edit = this._edits;
    let body;
    if (role === "moisture") {
      body = edit?.moisture ? html`<div id="moisture-sources-editor" class="editor"><fieldset ?disabled=${disabled}>${moistureEditor(l, edit.moisture, this._defaults(plant), this._entities, this._states, this._allSensors, v => this._allSensors = v, v => this._edit({ moisture: v }), "pick")}
        ${this._moistureSourceError ? html`<p class="error" role="alert">${this._moistureSourceError}</p>` : nothing}
        <div class="actions"><button type="button" @click=${() => this._closeMoistureEditor()}>${l.t("common.cancel")}</button><button type="button" class="primary" @click=${() => void this._saveMoistureSensors()}>${l.t("sensors.save_moisture")}</button></div></fieldset></div>`
        : html`<p class="error" role="alert">${l.t("moisture.incompatible")}</p>`;
    } else body = this._renderSourceEditor(role, plant);
    return html`<section class="sp-card picker" aria-labelledby=${`${role}-picker-heading`}><div class="card-h"><h3 id=${`${role}-picker-heading`} tabindex="-1">${l.t("sensors.edit_heading", { role: label })}</h3></div>
      <div class="card-b">${body}</div></section>`;
  }
  private _renderSourceEditor(role: SourceRole, plant: PlantRecord) {
    const spec = roleSourceSpec(role); const edits = this._sourceEdits; const l = this._l;
    if (!spec || !edits) return nothing;
    return html`<div id=${`${role}-sources-editor`} class="editor"><fieldset ?disabled=${this._formBusy || this._blocked || !!this._conflict}>
      ${roleSourcesEditor(l, spec, edits, this._entities, this._states, this._allSourceSensors, v => this._allSourceSensors = v, v => this._editSource(v), this._sourceMode)}
      ${this._sourceError ? html`<p class="error" role="alert">${this._sourceError}</p>` : nothing}
      <div class="actions">
        <button type="button" @click=${() => this._closeSourceEditor()}>${l.t("common.cancel")}</button>
        <button type="button" class="primary" @click=${() => void this._saveRoleSources(role, plant)}>${l.t("sensors.save", { role: readingPhrase(l, role) })}</button>
      </div></fieldset></div>`;
  }
  // "Several sensors for one reading": how each role combines its sensors.
  private _renderCombine(plant: PlantRecord) {
    const l = this._l; const disabled = this._formBusy || this._blocked || !!this._conflict;
    const edit = this._edits; const moistureOpen = this._moistureMode === "combine";
    return html`<dl class="sensors">
        <dt>${readingLabel(l, "moisture")}</dt><dd>${this._sourceSummary(plant, "moisture")}
          <button class="source-toggle btn text sm" type="button" aria-expanded=${moistureOpen ? "true" : "false"} aria-controls="moisture-sources-editor" aria-label=${moistureOpen ? l.t("common.cancel") : l.t("combine.edit_label", { role: readingPhrase(l, "moisture") })} ?disabled=${disabled || !edit?.moisture} @click=${() => { if (moistureOpen) this._closeMoistureEditor(); else this._moistureMode = "combine"; }}>${moistureOpen ? l.t("common.cancel") : l.t("sensors.edit")}</button>
          ${moistureOpen && edit?.moisture ? html`<div id="moisture-sources-editor" class="editor"><fieldset ?disabled=${disabled}>${moistureEditor(l, edit.moisture, this._defaults(plant), this._entities, this._states, this._allSensors, v => this._allSensors = v, v => this._edit({ moisture: v }), "combine")}
            ${this._moistureSourceError ? html`<p class="error" role="alert">${this._moistureSourceError}</p>` : nothing}
            <div class="actions"><button type="button" @click=${() => this._closeMoistureEditor()}>${l.t("common.cancel")}</button><button type="button" class="primary" @click=${() => void this._saveMoistureSensors()}>${l.t("sensors.save_moisture")}</button></div></fieldset></div>` : nothing}</dd>
        ${ROLE_SOURCE_SPECS.filter(spec => spec.role !== "water_presence").map(spec => {
          const editing = this._sourceRole === spec.role && this._sourceEdits !== null && this._sourceMode === "combine";
          const label = readingLabel(l, spec.role);
          return html`<dt>${label}</dt><dd>${this._sourceSummary(plant, spec.role)}
            <button class="source-toggle btn text sm" type="button" aria-expanded=${editing ? "true" : "false"} aria-controls=${`${spec.role}-sources-editor`} aria-label=${editing ? l.t("common.cancel") : l.t("combine.edit_label", { role: readingPhrase(l, spec.role) })} ?disabled=${disabled} @click=${() => this._toggleSourceEdit(spec.role, plant, "combine")}>${editing ? l.t("common.cancel") : l.t("sensors.edit")}</button>
            ${editing ? this._renderSourceEditor(spec.role, plant) : nothing}
            ${!editing && this._sourceRefused(plant, spec.role, "combine") ? html`<p id=${`${spec.role}-sources-unavailable`} class="error" role="alert">${l.t("sensors.refused", { role: label })}</p>` : nothing}
            </dd>`;
        })}
      </dl>`;
  }
  private _renderTroubleshooting(plant: PlantRecord) {
    const l = this._l; const device = plantDevice(plant, this._devices); const evaluation = this._evaluations[plant.id];
    const roles: SensorRole[] = ["moisture", ...ROLE_SOURCE_SPECS.map(spec => spec.role)];
    const configured = roles.flatMap(role => {
      const c = role === "moisture" ? moistureRole(plant) : roleSourceConfig(plant, role);
      return c?.sources.length ? [{ role, c }] : [];
    });
    return html`<section aria-labelledby="entities-heading"><h3 id="entities-heading">${l.t("troubleshooting.entities_heading")}</h3>
        <dl class="kv entity-ids">${configured.map(({ role, c }) => html`<dt>${readingLabel(l, role)}</dt><dd>${c.sources.map(source => { const id = resolveSource(source, this._entities)?.entity_id ?? source.entity_id; return html`<div><code>${id}</code>${id === c.primary_entity_id ? html` <span class="muted">(${l.t("assigned.main")})</span>` : nothing}</div>`; })}</dd>`)}
          <dt>${l.t("troubleshooting.plant_id")}</dt><dd><code>${plant.id}</code></dd>
          ${device ? html`<dt>${l.t("troubleshooting.device_id")}</dt><dd><code>${device.id}</code></dd>` : nothing}</dl></section>
      <section aria-labelledby="evaluation-heading"><h3 id="evaluation-heading">${l.t("troubleshooting.moisture_heading")}</h3>
        ${evaluation ? html`<dl class="kv moisture-evaluation"><dt>${l.t("troubleshooting.moisture_value")}</dt><dd>${evaluation.computed_percent === null ? "—" : l.percent(evaluation.computed_percent)}</dd>
          <dt>${l.t("troubleshooting.moisture_health")}</dt><dd>${evaluation.health_score === null ? "—" : l.t("section.overall_health_available_summary", { score: evaluation.health_score })}</dd>
          ${evaluation.reasons.length ? html`<dt>${l.t("troubleshooting.reasons")}</dt><dd>${evaluation.reasons.join(" ")}</dd>` : nothing}</dl>` : html`<p>${l.t("troubleshooting.no_evaluation")}</p>`}</section>
      ${this._renderOverallHealth(plant)}
      ${this._renderDiagnostics(plant)}
      <section aria-labelledby="download-heading"><h3 id="download-heading">${l.t("troubleshooting.download_heading")}</h3>
        <p class="small muted">${l.t("troubleshooting.download_hint")}</p>
        <div class="row"><button type="button" class="btn outline sm" @click=${() => this._downloadDiagnostics(plant)}><ha-icon aria-hidden="true" icon="mdi:download"></ha-icon>${l.t("detail.menu_download")}</button></div></section>`;
  }
  // Follows an in-app link with Home Assistant's own navigation.
  private _internalLink(event: MouseEvent, path: string): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); this._navigate(path);
  }
  // Technical snapshot of the plant for bug reports: configuration, entity
  // IDs and current evaluation. No name, notes, tags or photo.
  private _downloadDiagnostics(plant: PlantRecord): void {
    const device = plantDevice(plant, this._devices);
    const data = {
      generated_at: new Date().toISOString(),
      plant: { id: plant.id, revision: plant.revision, lifecycle_state: plant.lifecycle_state, created_at: plant.created_at, has_photo: plant.image !== null, care_event_count: this._careHistory?.events.length ?? null,
        species: plant.species ? { provider: plant.species.provider, provider_ref: plant.species.snapshot.provider_ref, source_status: plant.species.snapshot.source_status, fetched_at: plant.species.snapshot.fetched_at } : null },
      device_id: device?.id ?? null,
      roles: plant.roles ?? null,
      status: this._overview[plant.id] ?? null,
      moisture_evaluation: this._evaluations[plant.id] ?? null,
      overall_health: this._health[plant.id] ?? null,
      problem_checks: problemBinaries(plant, this._entities, this._states, this._l).map(row => ({ role: row.role, status: row.status, reason: row.reason })),
      related_automations: this._related,
      related_all_plants_automations: this._relatedAllPlants,
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = `smart-plants-${plant.id}-diagnostics.json`;
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  // ---- Snooze ----
  private _openSnooze(plant: PlantRecord): void {
    const today = this._today();
    const current = activeSnooze(plant.snoozed_until);
    const currentDate = current ? snoozeEndDate(current, this._timeZone()) : null;
    // Changing a snooze starts from the day it ends now.
    this._snoozeDraft = currentDate && validSnoozeDate(currentDate, today) ? { choice: "date", date: currentDate, error: "" } : { choice: "1", date: snoozeDateRange(today).min, error: "" };
    this._openDialog("snooze", this._plantMenuTrigger());
  }
  private _saveSnooze(plantId: string): void {
    const draft = this._snoozeDraft; const plant = this._plantById(plantId);
    if (!draft || !plant || !this.hass) return;
    const until = snoozeUntil(draft.choice, this._today(), draft.date, this._timeZone());
    if (!until) {
      this._snoozeDraft = { ...draft, error: this._l.t("snooze.error_date") };
      void this.updateComplete.then(() => this.shadowRoot?.querySelector<HTMLElement>("#snooze-date")?.focus());
      return;
    }
    const hass = this.hass; this._closeDialog();
    void this._mutate(() => api.snooze(hass, plant.id, plant.revision, until));
  }
  private _resumeSnooze(plantId: string): void {
    const plant = this._plantById(plantId);
    if (!plant || !this.hass) return;
    const hass = this.hass;
    if (this._dialog) this._closeDialog();
    // The Resume button goes away with the snooze; focus moves to the page heading.
    void this._mutate(() => api.snooze(hass, plant.id, plant.revision, null)).then(() => this.shadowRoot?.querySelector<HTMLElement>("h1")?.focus());
  }
  private _renderSnoozeDialog(plantId: string) {
    const plant = this._plantById(plantId); const draft = this._snoozeDraft;
    if (!plant || !draft) return nothing;
    const l = this._l; const today = this._today();
    const current = activeSnooze(plant.snoozed_until);
    const currentDate = current ? snoozeEndDate(current, this._timeZone()) : null;
    const busy = this._formBusy || this._blocked || !!this._conflict;
    return html`<dialog class="care-dialog snooze-dialog" aria-labelledby="dialog-title" aria-describedby="snooze-intro" @cancel=${(e: Event) => { e.preventDefault(); this._closeDialog(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => { this._closeDialog(); })} @keydown=${(e: KeyboardEvent) => this._trapFocus(e)}>
      <h2 id="dialog-title" tabindex="-1">${l.t(currentDate ? "snooze.title_change" : "snooze.title", { name: plant.name })}</h2>
      <div class="dialog-body">
        <p class="muted" id="snooze-intro">${l.t("snooze.intro")}</p>
        ${currentDate ? html`<p class="snooze-current">${l.t("snooze.current", { date: snoozeDateText(l, currentDate, today) })}</p>` : nothing}
        ${this._renderSnoozeChoices(draft, today)}
        <div class="actions dialog-actions">
          ${currentDate ? html`<button type="button" ?disabled=${busy} @click=${() => this._resumeSnooze(plant.id)}>${l.t("snooze.resume")}</button>` : nothing}<span class="spacer"></span>
          <button type="button" @click=${() => this._closeDialog()}>${l.t("common.cancel")}</button>
          <button type="button" class="primary" ?disabled=${busy} @click=${() => this._saveSnooze(plant.id)}>${l.t("snooze.confirm")}</button></div>
      </div></dialog>`;
  }
  // The choices both snooze dialogs offer: presets and a picked day.
  private _renderSnoozeChoices(draft: NonNullable<typeof this._snoozeDraft>, today: string) {
    const l = this._l; const range = snoozeDateRange(today);
    const choose = (choice: SnoozeChoice) => { this._snoozeDraft = { ...draft, choice, error: "" }; };
    return html`<fieldset class="snooze-choices"><legend class="field-label">${l.t("snooze.choices")}</legend>
          ${SNOOZE_PRESETS.map(preset => html`<label class="check"><input type="radio" name="snooze-choice" value=${preset.choice} .checked=${draft.choice === preset.choice} @change=${() => choose(preset.choice)}>
            <span class="choice-text"><span>${l.t(preset.label)}</span><span class="small muted">${l.t("snooze.preset_until", { date: snoozeDateText(l, addDays(today, preset.days), today) })}</span></span></label>`)}
          <label class="check"><input type="radio" name="snooze-choice" value="date" .checked=${draft.choice === "date"} @change=${() => choose("date")}><span class="choice-text"><span>${l.t("snooze.preset_date")}</span></span></label>
        </fieldset>
        ${draft.choice === "date" ? html`<div class="field-group"><label for="snooze-date" class="field-label">${l.t("snooze.date_label")}</label>
          <input id="snooze-date" type="date" min=${range.min} max=${range.max} .value=${draft.date} aria-invalid=${draft.error ? "true" : "false"} aria-describedby=${draft.error ? "snooze-error snooze-date-hint" : "snooze-date-hint"}
            @input=${(e: Event) => { this._snoozeDraft = { ...draft, date: (e.target as HTMLInputElement).value, error: "" }; }}>
          <span class="small muted" id="snooze-date-hint">${l.t("snooze.date_hint")}</span>
          ${draft.error ? html`<span class="error-text small" id="snooze-error" role="alert">${draft.error}</span>` : nothing}</div>` : nothing}`;
  }
  // ---- Snooze all plants ----
  private _activePlants(): PlantRecord[] { return this._plants.filter(p => p.lifecycle_state === "active"); }
  private _openSnoozeAll(): void {
    this._snoozeDraft = { choice: "1", date: snoozeDateRange(this._today()).min, error: "" };
    this._openDialog("snooze_all", this.shadowRoot?.querySelector<HTMLElement>(".panel-appbar ha-dropdown [slot=trigger]") ?? null);
  }
  private _saveSnoozeAll(): void {
    const draft = this._snoozeDraft;
    if (!draft) return;
    const until = snoozeUntil(draft.choice, this._today(), draft.date, this._timeZone());
    if (!until) {
      this._snoozeDraft = { ...draft, error: this._l.t("snooze.error_date") };
      void this.updateComplete.then(() => this.shadowRoot?.querySelector<HTMLElement>("#snooze-date")?.focus());
      return;
    }
    this._closeDialog();
    void this._snoozeMany(until);
  }
  // Snoozes every active plant, or resumes them all with null, in one save.
  // The notice offers Undo, which puts back each plant's previous end unless
  // that plant's snooze changed again since.
  private async _snoozeMany(until: string | null): Promise<void> {
    if (!this.hass || this._formBusy || this._blocked) return;
    const hass = this.hass; const l = this._l;
    const result = await this._snoozeWrite(() => api.snoozeMany(hass, until));
    if (!result) return;
    const count = result.plants.length;
    // The ends this change set; Undo restores only plants that still have them.
    const applied = Object.fromEntries(result.plants.map(plant => [plant.id, plant.snoozed_until ?? null]));
    const date = until ? snoozeEndDate(until, this._timeZone()) : null;
    const message = !count ? l.t("snooze.all_unchanged")
      : date ? l.tn(count, "snooze.all_done_one", "snooze.all_done_other", { date: snoozeDateText(l, date, this._today()) })
      : l.tn(count, "snooze.all_resumed_one", "snooze.all_resumed_other");
    this._toast(message, count ? { text: l.t("snooze.undo"), action: () => void this._restoreSnoozes(result.previous, applied) } : undefined);
  }
  private async _restoreSnoozes(previous: Record<string, string | null>, applied: Record<string, string | null>): Promise<void> {
    if (!this.hass || this._formBusy || this._blocked) return;
    const hass = this.hass; const l = this._l;
    const result = await this._snoozeWrite(() => api.restoreSnoozes(hass, previous, applied));
    if (!result) return;
    const kept = result.skipped.length;
    this._toast(!kept ? l.t("snooze.all_undone") : !result.plants.length ? l.t("snooze.all_undo_none")
      : l.tn(kept, "snooze.all_undone_kept_one", "snooze.all_undone_kept_other"));
  }
  // Runs a write that changes several plants' snoozes in one save. A failed
  // write changed no plant; the error shows above the overview and the panel
  // reads the plants again.
  private async _snoozeWrite<T extends { plants: PlantRecord[] }>(operation: () => Promise<T>): Promise<T | null> {
    this._formBusy = true; this._error = "";
    const context = this._context;
    this._request++; // Reads admitted before this write must not overwrite its result.
    try {
      const result = await operation();
      for (const plant of result.plants) {
        this._adopt(plant);
        const entry = this._overview[plant.id];
        if (entry) this._overview = { ...this._overview, [plant.id]: { ...entry, snoozed_until: plant.snoozed_until ?? null } };
      }
      return result;
    } catch (e) {
      if (context !== this._context || !this.isConnected) return null;
      this._error = this._friendly(e);
      if (e instanceof ApiError && ["integration_not_loaded", "unauthorized"].includes(e.code)) { this._blocked = true; this._clearImage(); }
      return null;
    } finally {
      if (context === this._context) this._formBusy = false;
      void this._refresh(false);
    }
  }
  private _renderSnoozeAllDialog() {
    const draft = this._snoozeDraft;
    if (!draft) return nothing;
    const l = this._l; const today = this._today(); const now = Date.now();
    const active = this._activePlants();
    const paused = this._plants.length > active.length;
    const until = snoozeUntil(draft.choice, today, draft.date, this._timeZone());
    const end = until ? Date.parse(until) : Number.NaN;
    // A plant already snoozed until the chosen end or later keeps its end; the
    // backend leaves it unchanged.
    const kept = active.filter(p => { const current = activeSnooze(p.snoozed_until, now); return current !== null && Date.parse(current) >= end; }).length;
    const snoozed = active.filter(p => activeSnooze(p.snoozed_until, now) !== null).length;
    const busy = this._formBusy || this._blocked;
    const summary = [kept === active.length ? l.t("snooze.all_none") : l.tn(active.length - kept, "snooze.all_summary_one", "snooze.all_summary_other"),
      paused ? l.t("snooze.all_paused") : "", kept && kept < active.length ? l.tn(kept, "snooze.all_kept_one", "snooze.all_kept_other") : ""].filter(Boolean).join(" ");
    return html`<dialog class="care-dialog snooze-dialog" aria-labelledby="dialog-title" aria-describedby="snooze-intro" @cancel=${(e: Event) => { e.preventDefault(); this._closeDialog(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => { this._closeDialog(); })} @keydown=${(e: KeyboardEvent) => this._trapFocus(e)}>
      <h2 id="dialog-title" tabindex="-1">${l.t("snooze.title_all")}</h2>
      <div class="dialog-body">
        <p class="muted" id="snooze-intro">${l.t("snooze.intro")}</p>
        ${this._renderSnoozeChoices(draft, today)}
        <p class="snooze-summary" id="snooze-summary" aria-live="polite">${summary}</p>
        ${snoozed ? html`<p class="small muted" id="snooze-resume-hint">${l.tn(snoozed, "snooze.resume_all_hint_one", "snooze.resume_all_hint_other")}</p>` : nothing}
        <div class="actions dialog-actions">
          ${snoozed ? html`<button type="button" ?disabled=${busy} aria-describedby="snooze-resume-hint" @click=${() => { this._closeDialog(); void this._snoozeMany(null); }}>${l.t("snooze.resume_all")}</button>` : nothing}<span class="spacer"></span>
          <button type="button" @click=${() => this._closeDialog()}>${l.t("common.cancel")}</button>
          <button type="button" class="primary" ?disabled=${busy || (until !== null && kept === active.length)} aria-describedby="snooze-summary" @click=${() => this._saveSnoozeAll()}>${l.t("snooze.confirm")}</button></div>
      </div></dialog>`;
  }
  private _toggleMonitoring(plant: PlantRecord): void {
    if (!this.hass) return;
    const hass = this.hass;
    void this._mutate(() => plant.lifecycle_state === "active" ? api.disable(hass, plant.id, plant.revision) : api.reenable(hass, plant.id, plant.revision));
  }
  private _expander(key: Expandable, icon: string, header: string, secondary: string, content: () => ReturnType<typeof html> | typeof nothing) {
    return expander({ key, icon, header, secondary, content, open: this._expanded.has(key), rendered: this._opened.has(key), native: isDefined("ha-expansion-panel"), toggle: open => this._setExpanded(key, open), willOpen: () => { this._opened = new Set([...this._opened, key]); } });
  }
  private async _saveRoleSources(role: SourceRole, plant: PlantRecord): Promise<void> {
    if (!this.hass || !this._sourceEdits || this._formBusy || this._blocked || this._conflict) return;
    if (this._registryError) { this._sourceError = this._l.t("error.sources_reconnect"); return; }
    const error = role === "water_presence" ? null : validateRoleSources(this._sourceEdits, this._l) ?? (missingMainSensor(this._sourceEdits) ? this._l.t("validation.main_sensor") : null);
    if (error) { this._sourceError = error; return; }
    this._sourceError = "";
    const hass = this.hass;
    const desired = canonicalRoleSources(this._sourceEdits, this._entities);
    const base = roleSourceConfig(plant, role);
    await this._mutate(async () => {
      let revision = plant.revision; let latest = plant;
      // Issue only the granular commands whose values changed, chaining the
      // revision from each reply. set_sources first (it may clear a removed
      // primary or make a single sensor the primary), then primary,
      // aggregation, and staleness.
      if (!base || JSON.stringify(base.sources) !== JSON.stringify(desired.sources)) {
        latest = await api.setRoleSources(hass, plant.id, revision, role, desired.sources); revision = latest.revision;
      }
      if (role === "water_presence") return latest;
      if (!base || roleSourceConfig(latest, role)?.primary_entity_id !== desired.primary_entity_id) {
        latest = await api.setRolePrimary(hass, plant.id, revision, role, desired.primary_entity_id); revision = latest.revision;
      }
      if (!base || base.aggregation !== desired.aggregation) {
        latest = await api.setRoleAggregation(hass, plant.id, revision, role, desired.aggregation); revision = latest.revision;
      }
      if (!base || base.stale_after_seconds !== desired.stale_after_seconds) {
        latest = await api.setRoleStaleAfter(hass, plant.id, revision, role, desired.stale_after_seconds); revision = latest.revision;
      }
      return latest;
    }, false, undefined, false, () => this._l.t("sensors.saved", { role: readingLabel(this._l, role) }));
    if (!this._error) {
      this._sourceRole = null; this._sourceEdits = null; this._sourceBaseline = null; this._pendingSourceSwitch = null;
    }
  }
  // ---- Winter values ----
  private _openWinterEditor(plant: PlantRecord): void {
    if (this._dialog) this._closeDialog();
    this._winterDraft = winterDraft(plant); this._winterBase = this._winterDraft;
    this._winterStored = winterThresholds(plant); this._winterChanged = false;
    this._openDialog("winter");
  }
  // The winter values changed somewhere else while the editor is open: fields
  // the user hasn't touched show the new values, and the dialog says so.
  private _absorbWinterChange(latest: PlantRecord): void {
    const draft = this._winterDraft; const base = this._winterBase;
    if (!draft || !base) return;
    const stored = winterThresholds(latest);
    if (sameWinterThresholds(stored, this._winterStored)) return;
    const next = winterDraft(latest);
    this._winterDraft = rebaseWinterDraft(draft, base, next); this._winterBase = next; this._winterStored = stored; this._winterChanged = true;
  }
  private _editWinter(role: WinterRole, fields: Record<string, string>): void {
    const draft = this._winterDraft;
    if (draft) this._winterDraft = { ...draft, [role]: { ...draft[role], ...fields } };
  }
  // Shows where the placement is chosen: Settings, Placement and water.
  private _changePlacement(): void {
    if (this._dialog) this._closeDialog();
    this._winterOpen = false;
    this._goTo("settings", "#placement-select");
  }
  private _setRestFromWinter(plant: PlantRecord): void {
    if (this._dialog) this._closeDialog();
    this._openRestEditor(plant);
  }
  // Writes the plant's winter values. `expected` is what the stored winter
  // values were when the user decided. After a revision conflict the write is
  // sent again only when nothing but care changed meanwhile, so a change made
  // somewhere else is never overwritten or saved over unseen. Returns the
  // written plant, "changed" when the plant changed elsewhere (nothing
  // written), or null after an error.
  private async _writeWinter(plantId: string, expected: WinterThresholds | null, thresholds: WinterThresholds | null): Promise<PlantRecord | "changed" | null> {
    const hass = this.hass;
    if (!hass || this._formBusy || this._blocked) return null;
    const context = this._context;
    this._formBusy = true; this._error = ""; this._request++;
    const send = (revision: number) => api.setWinterThresholds(hass, plantId, revision, thresholds as Record<string, Record<string, number>> | null);
    try {
      const current = this._plantById(plantId);
      if (!current) throw new ApiError("not_found", "Plant not found.");
      if (!sameWinterThresholds(winterThresholds(current), expected)) return "changed";
      let plant: PlantRecord;
      try { plant = await send(current.revision); }
      catch (e) {
        if (!(e instanceof ApiError && e.code === "revision_conflict")) throw e;
        await this._refresh(false);
        const latest = this._plantById(plantId);
        if (!latest) throw e;
        if (!careOnlyChange(current, latest)) return context === this._context ? "changed" : null;
        plant = await send(latest.revision);
      }
      if (context !== this._context) return null;
      // The open plant follows this write instead of reporting it as a change
      // made elsewhere, also when only care changed in between.
      this._formBusy = false; this._adopt(plant);
      if (this._base?.id === plant.id && !this._conflict && careOnlyChange(this._base, plant, ["winter_thresholds"])) this._rebaseEdits(this._base, plant);
      return plant;
    } catch (e) {
      if (context === this._context) this._error = this._friendly(e);
      return null;
    } finally {
      if (context === this._context) { this._formBusy = false; void this._refresh(false); }
    }
  }
  private async _saveWinter(plantId: string): Promise<void> {
    const plant = this._plantById(plantId); const draft = this._winterDraft; const l = this._l;
    if (!plant || !draft) return;
    const { thresholds, errors } = winterPayload(plant, draft, l);
    if (Object.keys(errors).length) return;
    const written = await this._writeWinter(plantId, this._winterStored, thresholds);
    // On "changed" the dialog stays open and shows the new values.
    if (!written || written === "changed") return;
    this._closeDialog();
    this._toast(l.t(thresholds === null ? "winter.removed" : "winter.saved"));
  }
  // Removes the winter values after the confirmation; Undo puts them back.
  private async _removeWinter(plantId: string): Promise<void> {
    const before = this._plantById(plantId); const l = this._l;
    const previous = before ? winterThresholds(before) : null;
    this._closeDialog();
    if (!previous) return;
    const written = await this._writeWinter(plantId, previous, null);
    if (written && written !== "changed") this._toast(l.t("winter.removed"), { text: l.t("winter.undo"), action: () => void this._writeWinter(plantId, null, previous).then(plant => { this._toast(l.t(plant && plant !== "changed" ? "winter.restored" : "winter.undo_failed")); }) });
  }
  private _renderWinterLine(line: WinterLine) {
    if (!line.changed) return html`<li class="same">${this._l.t("winter.same_summary", { check: line.check })}</li>`;
    const parts = changeParts(this._l, line);
    return html`<li>${parts.before}<strong>${line.check}</strong>${parts.after}</li>`;
  }
  // The "never applies" notice, with links to what would make winter apply.
  private _renderWinterNever(plant: PlantRecord) {
    const l = this._l;
    return html`<div class="winter-never" role="note"><p>${l.t("winter.never")}</p>
      <div class="row"><button type="button" class="btn text sm" @click=${() => this._setRestFromWinter(plant)}>${l.t("care_plan.rest_set")}</button>
        <button type="button" class="btn text sm" @click=${() => this._changePlacement()}>${l.t("winter.change_placement")}</button></div></div>`;
  }
  // Settings: the plant's winter values, between the soil moisture targets and More targets.
  private _renderWinterCard(plant: PlantRecord) {
    if (!winterThresholds(plant)) return nothing;
    const l = this._l; const o = this._overview[plant.id];
    const disabled = this._formBusy || this._blocked || !!this._conflict;
    const today = this._today();
    const active = o?.winter ? o.winter.active : localWinterReason(plant, today) !== null;
    const when = winterWhen(l, plant);
    // A paused plant evaluates nothing, so its winter values wait until it resumes.
    const paused = plant.lifecycle_state === "disabled";
    const next = paused ? l.t("winter.paused") : !active && plant.rest_period ? nextText(l, plant, today) : null;
    return html`<section class="sp-card winter-card" aria-labelledby="winter-heading"><div class="card-h"><h3 id="winter-heading"><ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon>${l.t("winter.title")}${active ? html`<span class="winter-badge">${l.t("winter.active_now")}</span>` : nothing}</h3></div>
      <div class="card-b">${when ? html`<p class="small muted">${when}${next ? html` ${next}` : nothing}</p>` : this._renderWinterNever(plant)}
        <ul class="winter-lines">${winterLines(l, plant).map(line => this._renderWinterLine(line))}</ul>
        <div class="row"><span class="spacer"></span><button type="button" class="btn danger sm" ?disabled=${disabled} @click=${() => this._openDialog("winter_remove")}>${l.t("winter.remove")}</button>
          <button type="button" class="btn filled sm" ?disabled=${disabled} @click=${() => this._openWinterEditor(plant)}>${l.t("winter.edit")}</button></div></div></section>`;
  }
  // Under the header chip: why winter values apply and what they change.
  private _renderWinterBox(plant: PlantRecord, winter: NonNullable<PlantOverview["winter"]>) {
    const l = this._l;
    return html`<div class="winter-box" id="winter-box"><p>${winterReasonText(l, plant, winter, this._today())}</p>
      <ul>${winterLines(l, plant).filter(line => line.changed).map(line => this._renderWinterLine(line))}</ul>
      <button type="button" class="btn text sm" ?disabled=${this._formBusy || this._blocked || !!this._conflict} @click=${() => this._openWinterEditor(plant)}>${l.t("winter.edit")}</button></div>`;
  }
  private _renderWinterDialog(plantId: string) {
    const plant = this._plantById(plantId); const draft = this._winterDraft;
    if (!plant || !draft) return nothing;
    const l = this._l; const busy = this._formBusy || this._blocked || !!this._conflict;
    const when = winterWhen(l, plant);
    const { thresholds, errors, invalid } = winterPayload(plant, draft, l);
    // Nothing to save when no check differs and the plant has no winter values to remove.
    const unchanged = thresholds === null && !winterThresholds(plant);
    const roles = winterEditorRoles(plant);
    return html`<dialog class="care-dialog winter-dialog" aria-labelledby="dialog-title" aria-describedby="winter-intro" @cancel=${(e: Event) => { e.preventDefault(); if (!this._formBusy) this._closeDialog(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => { if (!this._formBusy) this._closeDialog(); })} @keydown=${(e: KeyboardEvent) => this._trapFocus(e)}>
      <h2 id="dialog-title" tabindex="-1">${l.t("winter.editor_title", { name: plant.name })}</h2>
      <div class="dialog-body">
        <p class="muted" id="winter-intro">${l.t("winter.editor_intro")}</p>
        ${when ? html`<p class="winter-when">${l.t("winter.editor_when", { when })}</p>` : this._renderWinterNever(plant)}
        ${roles.map(role => this._renderWinterGroup(plant, role, draft[role] ?? {}, errors[role], invalid[role] ?? []))}
        ${this._winterChanged && !this._conflict ? html`<p class="notice" role="status">${l.t("winter.changed_elsewhere")}</p>` : nothing}
        ${this._conflict ? html`<p class="error" role="alert">${l.t("winter.conflict")}</p>` : nothing}
        ${this._error ? html`<p class="error" role="alert">${this._error}</p>` : nothing}
        <div class="actions dialog-actions"><span class="spacer"></span>
          <button type="button" @click=${() => this._closeDialog()}>${l.t("common.cancel")}</button>
          <button type="button" class="primary" ?disabled=${busy || unchanged || Object.keys(errors).length > 0} @click=${() => void this._saveWinter(plant.id)}>${l.t("winter.save")}</button></div>
      </div></dialog>`;
  }
  private _renderWinterGroup(plant: PlantRecord, role: WinterRole, fields: Record<string, string>, error: string | undefined, invalid: readonly string[]) {
    const l = this._l; const spec = WINTER_SPECS[role];
    const normal = normalThresholds(plant, role);
    const suggestion = winterSuggestion(l, plant, role, fields, normal);
    const warning = role === "temperature" || role === "soil_temperature" ? survivalWarning(l, plant, role, fields, normal) : null;
    const errorId = `winter-${role}-error`;
    return html`<fieldset class="winter-group"><legend><ha-icon aria-hidden="true" .icon=${ROLE_META[role].icon}></ha-icon>${readingLabel(l, role)}</legend>
      <div class="winter-fields">${spec.fields.map(field => {
        const hint = fieldHint(l, role, field.key, fields[field.key], normal);
        const warn = warning !== null && field.key === "cold_threshold_celsius";
        const hintId = `winter-${role}-${field.key}-hint`;
        const bad = !!error && invalid.includes(field.key);
        return html`<div class="winter-field"><label>${l.t(field.label)}<span class="field-suffix"><input type="number" step=${spec.step} inputmode="decimal" class=${warn ? "warn" : hint.changed ? "changed" : ""}
            .value=${displayField(l, fields[field.key] ?? "", spec.unit)} aria-invalid=${bad ? "true" : "false"} aria-describedby=${bad ? `${hintId} ${errorId}` : hintId}
            @input=${(e: Event) => this._editWinter(role, { [field.key]: sourceField(l, (e.target as HTMLInputElement).value, spec.unit, this._winterBase?.[role]?.[field.key]) })}><span>${displayUnit(l, spec.unit)}</span></span></label>
          <small id=${hintId} class=${warn ? "warn" : ""}>${warn ? warning : hint.text}${role === "illuminance" ? html` · ${l.t("winter.light_off_hint")}` : nothing}</small></div>`;
      })}</div>
      ${error ? html`<p class="error-text small" id=${errorId} role="alert">${error}</p>` : nothing}
      ${suggestion ? html`<div class="winter-suggestion"><ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon><span>${suggestion.text}</span>
        <button type="button" class="btn text sm" @click=${() => this._editWinter(role, suggestion.apply)}>${l.t("winter.use")}</button></div>` : nothing}
    </fieldset>`;
  }
  private _renderWinterRemoveDialog(plantId: string) {
    const plant = this._plantById(plantId);
    if (!plant) return nothing;
    const l = this._l; const busy = this._formBusy || this._blocked || !!this._conflict;
    return html`<dialog class="care-dialog winter-remove-dialog" aria-labelledby="dialog-title" aria-describedby="winter-remove-body" @cancel=${(e: Event) => { e.preventDefault(); this._closeDialog(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => { this._closeDialog(); })} @keydown=${(e: KeyboardEvent) => this._trapFocus(e)}>
      <h2 id="dialog-title" tabindex="-1">${l.t("winter.remove_title")}</h2>
      <div class="dialog-body"><p id="winter-remove-body">${l.t("winter.remove_body", { name: plant.name })}</p>
        <div class="actions dialog-actions"><span class="spacer"></span>
          <button type="button" @click=${() => this._closeDialog()}>${l.t("common.cancel")}</button>
          <button type="button" class="primary" ?disabled=${busy} @click=${() => void this._removeWinter(plant.id)}>${l.t("winter.remove")}</button></div>
      </div></dialog>`;
  }
  // ---- Plant page ----
  private _renderHeader(plant: PlantRecord) {
    const l = this._l; const o = this._overview[plant.id];
    const areaId = plantDevice(plant, this._devices)?.area_id;
    const species = plant.species?.snapshot.latin_name ?? plant.species?.snapshot.common_name ?? null;
    const chip = o ? chipText(l, o) : null;
    const snoozed = snoozeChipText(l, plant.snoozed_until, this._today(), this._timeZone());
    const busy = this._formBusy || this._blocked || !!this._conflict;
    const winter = winterChip(l, plant, o?.winter);
    return html`<div class="sp-card header-card">
      <div class="hero">
        <sp-plant-photo size="large" .photoId=${plant.image?.id ?? null} .photo=${this._imageFor === plant.image?.id ? this._image : null} .thumbhash=${plant.image ? this._photoMeta[plant.image.id]?.thumbhash ?? null : null} .name=${plant.name} .l=${l} @photo-error=${() => { this._imageError = l.t("photo.decode_failed"); }}></sp-plant-photo>
        <div class="hero-text">
          <h2 class="hero-name">${plant.name}</h2>
          <div class="hero-meta">${areaId ? html`<span><ha-icon aria-hidden="true" icon="mdi:texture-box"></ha-icon>${this._areaName(areaId)}</span>` : nothing}
            <span><ha-icon aria-hidden="true" icon="mdi:leaf"></ha-icon>${species ? html`<i>${species}</i>` : l.t("detail.no_species")}</span></div>
          ${(o && chip) || snoozed || winter ? html`<div class="hero-status">${o && chip ? html`<sp-status-chip .status=${o.status} .label=${chip.label} .more=${chip.more} .l=${l}></sp-status-chip>` : nothing}
            ${snoozed ? html`<span class="snooze"><sp-snooze-chip .label=${snoozed}></sp-snooze-chip><button type="button" class="btn text sm" ?disabled=${busy} aria-label=${l.t("snooze.resume_label", { name: plant.name })} @click=${() => this._resumeSnooze(plant.id)}>${l.t("snooze.resume")}</button></span>` : nothing}
            ${winter ? html`<button type="button" class="winter-chip" aria-expanded=${this._winterOpen ? "true" : "false"} aria-controls="winter-box" @click=${() => { this._winterOpen = !this._winterOpen; }}><ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon><span>${winter}</span><ha-icon class="caret" aria-hidden="true" .icon=${this._winterOpen ? "mdi:menu-up" : "mdi:menu-down"}></ha-icon></button>` : nothing}
            ${o ? html`<span class="reason">${headerReason(l, o, undefined, wateringRest(l, o, this._timeZone()))}${showWinterHint(plant, o) ? html` · ${l.t("winter.hint_storage")} <button type="button" class="btn text sm" ?disabled=${busy} @click=${() => this._openWinterEditor(plant)}>${l.t("winter.add")}</button>` : nothing}</span>` : nothing}</div>` : nothing}
          ${winter && this._winterOpen && o?.winter ? this._renderWinterBox(plant, o.winter) : nothing}
          ${this._renderCareChips(plant, o)}
        </div>
        <div class="hero-actions">
          <div class="hero-buttons">
            <button type="button" class="btn filled" ?disabled=${this._blocked || this._watering.has(plant.id) || !!this._conflict} @click=${() => void this._logWatering(plant.id)}><ha-icon aria-hidden="true" icon="mdi:water"></ha-icon>${l.t("card.log_watering")}</button>
            <button type="button" class="btn outline" @click=${() => this._openCareForm()}><ha-icon aria-hidden="true" icon="mdi:note-edit-outline"></ha-icon>${l.t("detail.log_care")}</button>
          </div>
          <ha-dropdown class="plant-menu" @wa-select=${(e: CustomEvent<{ item: { value: string } }>) => this._handlePlantAction(plant, e.detail.item.value)}>
            <button slot="trigger" type="button" class="icon-btn" aria-label=${l.t("detail.plant_menu", { name: plant.name })}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
            <ha-dropdown-item value="snooze" ?disabled=${busy || plant.lifecycle_state !== "active"}>${activeSnooze(plant.snoozed_until) ? l.t("snooze.menu_change") : l.t("snooze.menu")}<ha-icon slot="icon" icon="mdi:alarm-snooze"></ha-icon></ha-dropdown-item>
            <wa-divider role="separator"></wa-divider>
            <ha-dropdown-item value="open-device" ?disabled=${!plantDevice(plant, this._devices)}>${l.t("detail.menu_open_device")}<ha-icon slot="icon" icon="mdi:open-in-new"></ha-icon></ha-dropdown-item>
            <ha-dropdown-item value="download-diagnostics">${l.t("detail.menu_download")}<ha-icon slot="icon" icon="mdi:download"></ha-icon></ha-dropdown-item>
            <wa-divider role="separator"></wa-divider>
            <ha-dropdown-item value="toggle-monitoring" ?disabled=${busy}>${plant.lifecycle_state === "active" ? l.t("manage.pause") : l.t("manage.resume")}<ha-icon slot="icon" .icon=${plant.lifecycle_state === "active" ? "mdi:pause-circle-outline" : "mdi:play-circle-outline"}></ha-icon></ha-dropdown-item>
            <ha-dropdown-item value="retire-plant" ?disabled=${busy}>${l.t("manage.retire_menu")}<ha-icon slot="icon" icon="mdi:archive-outline"></ha-icon></ha-dropdown-item>
            <ha-dropdown-item value="delete-plant" ?disabled=${busy}>${l.t("manage.delete")}<ha-icon slot="icon" icon="mdi:delete-outline"></ha-icon></ha-dropdown-item>
          </ha-dropdown>
        </div>
      </div>
      ${renderKeyReadings(l, o)}
    </div>`;
  }
  // Due care tasks under the status chip: at most two, then "+N".
  private _renderCareChips(plant: PlantRecord, o: PlantOverview | undefined) {
    const l = this._l; const due = dueTasks(o);
    if (!due.length) return nothing;
    const today = this._today();
    const chips = due.slice(0, 2).map(state => {
      const task = plant.care_tasks?.find(item => item.id === state.task_id);
      const chip = task ? taskChip(l, state, task.schedule, today, { lastDoneAt: task.last_done_at, timeZone: this._timeZone() }) : null;
      return html`<li class="cchip tone-${chip?.tone ?? "care"}"><ha-icon aria-hidden="true" .icon=${chip?.icon ?? "mdi:calendar-clock"}></ha-icon><span>${summaryName(l, state)}${chip?.tone === "overdue" ? html`<span class="sr-only"> (${chip.text})</span>` : nothing}</span></li>`;
    });
    return html`<ul class="care-chips" aria-label=${l.t("care_plan.due_chips_label")}>${chips}${due.length > 2 ? html`<li class="cchip tone-later"><span aria-hidden="true">+${l.number(due.length - 2)}</span><span class="sr-only">${l.t("care_plan.more_due", { count: due.length - 2 })}</span></li>` : nothing}</ul>`;
  }
  private _renderTabs() {
    const l = this._l;
    if (isDefined("ha-tab-group")) {
      return html`<ha-tab-group class="tabs" @wa-tab-show=${(e: CustomEvent<{ name: string }>) => this._selectSection(e.detail.name)}>
        ${DETAIL_SECTIONS.map(section => html`<ha-tab-group-tab slot="nav" .panel=${section} .active=${this._detailSection === section}>${l.t(SECTION_LABELS[section])}</ha-tab-group-tab>`)}</ha-tab-group>`;
    }
    const move = (e: KeyboardEvent) => {
      const index = DETAIL_SECTIONS.indexOf(this._detailSection);
      const next = e.key === "ArrowRight" ? (index + 1) % DETAIL_SECTIONS.length : e.key === "ArrowLeft" ? (index + DETAIL_SECTIONS.length - 1) % DETAIL_SECTIONS.length : e.key === "Home" ? 0 : e.key === "End" ? DETAIL_SECTIONS.length - 1 : -1;
      if (next < 0) return;
      e.preventDefault(); this._selectSection(DETAIL_SECTIONS[next]!);
      void this.updateComplete.then(() => this.shadowRoot?.querySelector<HTMLElement>(`#tab-${DETAIL_SECTIONS[next]}`)?.focus());
    };
    return html`<div class="tablist" role="tablist" aria-label=${l.t("detail.sections_label")} @keydown=${move}>${DETAIL_SECTIONS.map(section => {
      const selected = this._detailSection === section;
      return html`<button type="button" role="tab" id=${`tab-${section}`} aria-controls="detail-panel" aria-selected=${selected ? "true" : "false"} tabindex=${selected ? "0" : "-1"} @click=${() => this._selectSection(section)}>${l.t(SECTION_LABELS[section])}</button>`;
    })}</div>`;
  }
  private _renderOverviewTab(plant: PlantRecord) {
    const l = this._l; const o = this._overview[plant.id]; const readings = readingsInOrder(o);
    const history = this._careHistory; const recent = history?.events.slice(0, 3) ?? [];
    const device = plantDevice(plant, this._devices);
    // Unset optional details stay out of the card; one link adds them.
    const detailsMissing = !plant.placement || !plant.acquired_at || !plant.category || !plant.tags.length;
    const snapshot = plant.species?.snapshot;
    const commonName = snapshot ? speciesCommonName(snapshot, l.language) : null;
    const cap = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);
    return html`<div class="cols">
      <div class="stack">
        <section class="sp-card" aria-labelledby="readings-heading"><div class="card-h"><h3 id="readings-heading">${l.t("readings.heading")}</h3>
          ${readings.length ? html`<button type="button" class="btn text sm" @click=${() => this._openSection("sensors")}>${l.t("readings.manage")}</button>` : nothing}</div>
          ${readings.length ? html`<ul class="list">${readings.map(([role, reading]) => renderReadingRow(l, role, reading, this._states, undefined, wateringRest(l, o, this._timeZone())))}</ul>`
            : !o && this._overviewError ? html`<p class="card-b muted">${l.t("readings.unavailable")}</p>`
            : html`<div class="card-b"><div class="empty-box"><span>${o?.status === "paused" ? l.t("detail.reason_paused") : l.t("readings.empty")}</span><button type="button" class="btn tonal sm" @click=${() => this._openSection("sensors")}>${l.t("readings.assign")}</button></div></div>`}
        </section>
        ${this._renderHistory(plant)}
        <section class="sp-card" aria-labelledby="recent-heading"><div class="card-h"><h3 id="recent-heading">${l.t("recent.heading")}</h3>
          ${history?.events.length ? html`<button type="button" class="btn text sm" @click=${() => this._openSection("care")}>${l.t("recent.show_all")}</button>` : nothing}</div>
          <div class="care-content">${!history ? this._renderCareMissing(plant.id) : recent.length ? html`<ul class="list">${recent.map(event => html`<li class="li"><span class="ic tonal" aria-hidden="true"><ha-icon .icon=${CARE_ICONS[event.kind]}></ha-icon></span>
            <span class="li-main"><span class="li-title">${l.t(`care_done.${event.kind}`)}</span><span class="li-sub">${l.date(event.local_date)}</span></span>${renderRecentThumb(this._thumbOptions(plant, event))}</li>`)}</ul>`
            : html`<div class="card-b"><div class="empty-box"><span>${l.t("care.empty")}</span><button type="button" class="btn tonal sm" data-care-open="recent" @click=${() => this._openCareForm()}>${l.t("detail.log_care")}</button></div></div>`}</div>
        </section>
      </div>
      <div class="stack">
        <section class="sp-card" aria-labelledby="about-heading"><div class="card-h"><h3 id="about-heading">${l.t("about.heading")}</h3>
          <button type="button" class="icon-btn" aria-label=${l.t("about.edit")} @click=${() => this._openSection("settings")}><ha-icon aria-hidden="true" icon="mdi:pencil-outline"></ha-icon></button></div>
          <div class="card-b"><dl class="kv about">
            <dt>${l.t("about.species")}</dt><dd>${snapshot ? html`${snapshot.latin_name ? html`<i>${snapshot.latin_name}</i>` : nothing}${commonName && commonName !== snapshot.latin_name ? html`${snapshot.latin_name ? " · " : ""}${commonName}` : nothing}
              <div class="small muted">${snapshot.source_status === "provider" ? l.t("about.species_provider", { provider: snapshot.provider === "openplantbook" ? "OpenPlantBook" : snapshot.provider }) : l.t("about.species_manual")}</div>`
              : html`<button type="button" class="btn text sm" @click=${() => this._openSetting("species")}>${l.t("about.add_species")}</button>`}</dd>
            <dt>${l.t("about.area")}</dt><dd>${device?.area_id ? this._areaName(device.area_id) : l.t("area.none")}</dd>
            ${plant.placement ? html`<dt>${l.t("about.placement")}</dt><dd>${cap(placementLabel(l, plant.placement.mode))}</dd>` : nothing}
            ${plant.acquired_at ? html`<dt>${l.t("about.since")}</dt><dd>${l.date(plant.acquired_at.slice(0, 10))}</dd>` : nothing}
            ${plant.category ? html`<dt>${l.t("about.category")}</dt><dd>${plant.category}</dd>` : nothing}
            ${plant.tags.length ? html`<dt>${l.t("about.tags")}</dt><dd>${plant.tags.map(tag => html`<span class="tag">${tag}</span>`)}</dd>` : nothing}
          </dl>
          ${detailsMissing ? html`<button type="button" class="btn text sm" @click=${() => this._openSection("settings")}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${l.t("about.add_details")}</button>` : nothing}</div></section>
        ${this._renderAutomations(device)}
      </div></div>`;
  }
  // The Automations card: the automations that act on the plant, then the
  // automations for all plants, a note on what the search can't find, and the
  // links. A plant without any keeps the intro text instead of the list.
  private _renderAutomations(device: HADevice | undefined) {
    const l = this._l;
    const related = relatedAutomations(this._related, this._relatedAllPlants, this._states, l.language);
    const createPath = device ? `/config/automation/edit/new?add_automation_element=trigger&target_device_id=${encodeURIComponent(device.id)}` : "";
    const devicePath = device ? `/config/devices/device/${encodeURIComponent(device.id)}` : "";
    const links = device ? html`<div class="row"><a class="btn outline sm" href=${devicePath} @click=${(e: MouseEvent) => this._internalLink(e, devicePath)}><ha-icon aria-hidden="true" icon="mdi:devices"></ha-icon>${l.t("automations.open_device")}</a>
      <a class="btn outline sm" href=${createPath} @click=${(e: MouseEvent) => this._internalLink(e, createPath)}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${l.t("automations.create")}</a></div>` : nothing;
    const listed = related.plant.length > 0 || related.allPlants.length > 0;
    const notify = device ? html`<div class="row"><button type="button" class="btn text sm" @click=${(e: Event) => this._openNotifications(e.currentTarget as HTMLElement)}><ha-icon aria-hidden="true" icon="mdi:bell-outline"></ha-icon>${l.t("automations.notifications")}</button></div>` : nothing;
    return html`<section class="sp-card" aria-labelledby="automations-heading"><div class="card-h"><h3 id="automations-heading">${l.t("automations.heading")}</h3></div>
      ${listed ? html`${this._renderAutomationGroup("plant", related.plant)}${this._renderAutomationGroup("allPlants", related.allPlants)}
        <div class="card-b rel-foot">${links}${notify}</div>`
        : html`<div class="card-b"><p class="small muted">${l.t("automations.body")}</p>${links}${notify}</div>`}</section>`;
  }
  private _renderAutomationGroup(group: keyof RelatedAutomations, rows: readonly AutomationRow[]) {
    if (!rows.length) return nothing;
    const l = this._l; const { shown, more } = capRows(rows, this._relatedExpanded.has(group));
    const id = group === "plant" ? "automations-plant" : "automations-all-plants";
    return html`${group === "allPlants" ? html`<h4 class="rel-group" id="automations-all-plants-heading">${l.t("automations.all_plants")}</h4>` : nothing}
      <ul class="list rel" id=${id} tabindex="-1" aria-labelledby=${group === "plant" ? "automations-heading" : "automations-all-plants-heading"}>${shown.map(row => this._renderAutomationRow(row))}</ul>
      ${more ? html`<div class="rel-more"><button type="button" class="btn text sm" @click=${() => this._showAllAutomations(group, id)}>${l.t("automations.show_all", { count: rows.length })}</button></div>` : nothing}`;
  }
  // One automation: its name, when it last ran and whether it is off or
  // unavailable. A notification made in the Notifications dialog has a bell
  // and says so. It opens in Home Assistant's editor unless it is defined in
  // YAML without an id.
  private _renderAutomationRow(row: AutomationRow) {
    const l = this._l; const path = row.editPath;
    const notification = (this._notifications ?? []).some(item => item.entityId === row.entityId);
    const tone = row.status === "on" ? "tonal" : row.status === "unavailable" ? "tone-bad" : "";
    const chip = row.status === "off" ? html`<span class="cchip tone-later">${l.t("automations.off")}</span>`
      : row.status === "unavailable" ? html`<span class="cchip tone-overdue"><ha-icon aria-hidden="true" icon="mdi:alert-circle-outline"></ha-icon>${l.t("automations.unavailable")}</span>` : nothing;
    const content = html`<span class="ic ${tone}" aria-hidden="true"><ha-icon icon=${notification ? "mdi:bell-outline" : "mdi:robot"}></ha-icon></span>
      <span class="li-main"><span class="li-title">${row.name}</span><span class="li-sub">${notification ? html`<span class="rel-kind">${l.t("automations.notification")}</span> · ` : nothing}${automationDetail(l, row)}</span></span>
      <span class="rel-end">${chip}${path ? html`<ha-icon aria-hidden="true" icon="mdi:chevron-right"></ha-icon>` : nothing}</span>`;
    return html`<li>${path ? html`<a class="li" href=${path} @click=${(e: MouseEvent) => this._internalLink(e, path)}>${content}</a>` : html`<div class="li">${content}</div>`}</li>`;
  }
  private _showAllAutomations(group: keyof RelatedAutomations, listId: string): void {
    const next = new Set(this._relatedExpanded); next.add(group); this._relatedExpanded = next;
    // The button goes away, so focus moves to the first row it revealed.
    void this.updateComplete.then(() => {
      const list = this.shadowRoot?.querySelector<HTMLElement>(`#${listId}`);
      (list?.querySelector<HTMLElement>(`li:nth-child(n+${RELATED_LIMIT + 1}) a`) ?? list)?.focus();
    });
  }
  private _openSetting(row: SettingRow): void {
    const next = new Set(this._settingsOpen); next.add(row); this._settingsOpen = next;
    this._goTo("settings", `#setting-${row}-editor input, #setting-${row}-editor select, #setting-${row}-editor ha-area-picker`);
  }
  private _closeSetting(row: SettingRow): void {
    const next = new Set(this._settingsOpen); next.delete(row); this._settingsOpen = next;
  }
  // One row of the Plant card: title, current value and an inline editor.
  private _settingRow(row: SettingRow, title: string, value: unknown, action: string, editor: () => unknown, forceOpen = false) {
    const l = this._l; const open = forceOpen || this._settingsOpen.has(row);
    return html`<div class="setrow"><div><div class="setrow-h" id=${`setting-${row}`}>${title}</div><div class="setrow-d">${value}</div></div>
      <button type="button" class="btn text sm" aria-expanded=${open ? "true" : "false"} aria-controls=${`setting-${row}-editor`} ?disabled=${forceOpen} @click=${() => open ? this._closeSetting(row) : this._openSetting(row)}>${open ? l.t("settings.close") : action}</button>
      ${open ? html`<div class="setrow-editor" id=${`setting-${row}-editor`}>${editor()}</div>` : nothing}</div>`;
  }
  // Writes one change of the "Placement and water" card right away. The card
  // shows the stored values, so a change that isn't saved goes back by itself.
  private async _savePlacement(part: Pick<UpdatePlantInput, "placement" | "watering_detection">, focus: string): Promise<void> {
    const hass = this.hass; const base = this._base;
    if (!hass || !base || this._formBusy || this._blocked || this._conflict) return;
    const context = this._context;
    await this._mutate(() => api.update(hass, { plant_id: base.id, expected_revision: base.revision, ...part }), false, "placement");
    if (context !== this._context) return;
    await this.updateComplete;
    const root = this.shadowRoot;
    // The message about a failed save stands above the plant, out of view here.
    if (this._error || this._conflict) root?.querySelector<HTMLElement>(".panel-content [role=alert]")?.scrollIntoView?.({ block: "nearest" });
    // The controls were disabled while saving, which drops the focus.
    else if (!root?.activeElement) root?.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }
  // Where the plant stands, whether rain reaches it there and whether waterings
  // are logged from its soil moisture sensor.
  private _renderPlacementCard(plant: PlantRecord, disabled: boolean) {
    const l = this._l; const placement = plant.placement; const choice = plant.watering_detection ?? null;
    const mode = placement ? shownPlacement(placement.mode) : ""; const reach = rainReach(placement);
    const cap = (text: string) => text.charAt(0).toLocaleUpperCase(l.language) + text.slice(1);
    const hasSoil = !!moistureRole(plant)?.sources.length; const on = hasSoil && detectsWaterings(choice, placement);
    const byDefault = detectsWaterings(null, placement);
    const modes = mode && !placements.includes(mode) ? [...placements, mode] : placements;
    return html`<section class="sp-card placement-card" aria-labelledby="placement-heading"><div class="card-h"><h3 id="placement-heading">${l.t("placement.heading")}</h3></div>
        <div class="setrow"><label class="setrow-h" for="placement-select">${l.t("placement.label")}</label>
          <select id="placement-select" ?disabled=${disabled} .value=${live(mode)} @change=${(e: Event) => { const next = (e.target as HTMLSelectElement).value; if (next !== mode) void this._savePlacement({ placement: movedTo(placement, next) }, "#placement-select"); }}>
            <option value="" ?selected=${!mode}>${l.t("common.not_specified")}</option>
            ${modes.map(v => html`<option value=${v} ?selected=${v === mode}>${cap(placementLabel(l, v))}</option>`)}</select></div>
        ${placement && asksForRain(placement.mode) ? html`<div class="setrow"><div><div class="setrow-h" id="rain-label">${l.t("rain.label")}</div>${reach === "unknown" ? html`<div class="setrow-d">${l.t("rain.unanswered")}</div>` : nothing}</div>
          <div class="seg" role="group" aria-labelledby="rain-label">${(["open", "covered"] as const).map(answer => html`<button type="button" id=${`rain-${answer}`} ?disabled=${disabled} aria-pressed=${reach === answer ? "true" : "false"}
            @click=${() => { if (reach !== answer) void this._savePlacement({ placement: { ...placement, rain_exposure: rainExposure(answer) } }, `#rain-${answer}`); }}>${l.t(`rain.${answer}`)}</button>`)}</div></div>` : nothing}
        <div class="setrow"><div><label class="setrow-h" for="detect-waterings">${l.t("watering_detection.label")}</label>
            <div class="setrow-d" id="detect-waterings-text">${hasSoil ? wateringDetectionText(l, choice, placement, (this._waterSources ?? []).some(source => source.kind === "rain" && reachesPlant(source, plant))) : l.t("watering_detection.no_sensor")}</div>
            ${hasSoil && choice !== null && choice !== byDefault ? html`<button type="button" class="linkbtn" ?disabled=${disabled} @click=${() => void this._savePlacement({ watering_detection: null }, "#detect-waterings")}>${l.t("watering_detection.use_default")}</button>` : nothing}</div>
          <input id="detect-waterings" class="switch" type="checkbox" role="switch" aria-describedby="detect-waterings-text" ?disabled=${disabled || !hasSoil} .checked=${live(on)}
            @change=${(e: Event) => { const next = (e.target as HTMLInputElement).checked; void this._savePlacement({ watering_detection: next === byDefault ? null : next }, "#detect-waterings"); }}></div>
      </section>`;
  }
  private _renderSettingsTab(plant: PlantRecord) {
    const l = this._l; const edit = this._edits!; const m = moistureRole(plant);
    const disabled = this._formBusy || this._blocked || !!this._conflict;
    const device = plantDevice(plant, this._devices);
    const snapshot = plant.species?.snapshot;
    const speciesName = snapshot ? snapshot.latin_name ?? snapshot.common_name ?? l.t("snapshot.species") : "";
    const speciesValue = snapshot ? html`<i>${speciesName}</i> · ${snapshot.source_status === "provider" ? l.t("settings.species_provider", { provider: snapshot.provider === "openplantbook" ? "OpenPlantBook" : snapshot.provider, date: l.date(snapshot.fetched_at.slice(0, 10)) }) : l.t("about.species_manual")}` : l.t("settings.species_none");
    const areaPicker = isDefined("ha-area-picker") && this.hass
      ? html`<ha-area-picker .hass=${this.hass} .label=${l.t("area.label")} .value=${edit.area || undefined} .noAdd=${true} .disabled=${disabled || !!this._registryError || this._areaReview} @value-changed=${(e: CustomEvent<{ value?: string }>) => this._edit({ area: e.detail.value ?? "" })}></ha-area-picker>`
      : html`<fieldset ?disabled=${disabled || !!this._registryError || this._areaReview}>${areaEditor(l, edit.area, this._areas, v => this._edit({ area: v }))}</fieldset>`;
    const defaults = this._defaults(plant);
    const fromSpecies = m ? keys.some(k => m.threshold_defaults[k].source === "provider") : false;
    const custom = m ? keys.some(k => m.threshold_overrides[k] !== null) : false;
    // Each field already says whether it holds the default or your own value,
    // so the card only adds where unchanged values come from.
    const targetLine = fromSpecies && !custom ? l.t("targets.from_species") : "";
    const targetErrors = this._targetsChecked && edit.moisture ? moistureTargetErrors(edit.moisture.threshold_overrides, defaults, l) : {};
    const sensorError = this._targetsChecked && edit.moisture && !Object.keys(targetErrors).length ? validateMoisture(edit.moisture, defaults, l) : null;
    const targetLabels: Record<typeof keys[number], MessageKey> = { min: "targets.needs_water", target: "targets.ideal", max: "targets.too_wet" };
    const lifecycleActive = plant.lifecycle_state === "active";
    return html`<section class="sp-card" aria-labelledby="plant-settings-heading"><div class="card-h"><h3 id="plant-settings-heading">${l.t("settings.plant_heading")}</h3></div>
        ${this._settingRow("name", l.t("settings.name"), plant.name, l.t("settings.rename"), () => html`<fieldset ?disabled=${disabled}>${textField(l.t("detail.name"), edit.name, v => this._edit({ name: v }))}
          <div class="actions"><button type="button" @click=${() => { this._edit({ name: plant.name }); this._closeSetting("name"); }}>${l.t("common.cancel")}</button>${this._saveButton("identity", l.t("settings.save_name"))}</div></fieldset>`)}
        ${this._settingRow("area", l.t("settings.area"), this._areaName(device?.area_id ?? ""), l.t("settings.change_area"), () => html`
          ${this._areaReview ? html`<p class="notice">${l.t("detail.area_review")}</p><div class="row"><button type="button" @click=${() => this._areaReview = false}>${l.t("detail.area_reviewed")}</button><button type="button" @click=${() => { this._edit({ area: this._baseArea }); this._areaReview = false; }}>${l.t("detail.area_use_current")}</button></div>` : nothing}
          ${areaPicker}<div class="actions"><button type="button" ?disabled=${disabled} @click=${() => { this._edit({ area: this._baseArea }); this._closeSetting("area"); }}>${l.t("common.cancel")}</button><button type="button" class="primary" ?disabled=${disabled || !!this._registryError || this._areaReview} @click=${() => void this._save("area")}>${l.t("detail.save_area")}</button></div>`, this._areaReview)}
        ${this._renderPhotoRow(plant)}
        ${this._settingRow("species", l.t("settings.species"), speciesValue, snapshot ? l.t("settings.change_species") : l.t("settings.find_species"), () => html`
          ${plant.species ? snapshotView(l, plant.species.snapshot, undefined, plant) : nothing}<fieldset ?disabled=${disabled}>
          ${plant.species?.snapshot.provider_ref ? html`<button type="button" @click=${() => void this._previewSpecies()}>${l.t("species.preview_refresh")}</button>` : nothing}
          ${selectField(l, l.t("species.provider"), this._provider, [{ value: "manual", label: l.t("species.manual") }, ...(this._capabilities?.providers.filter(p => p.available && p.search_supported).map(p => ({ value: p.provider, label: p.provider === "openplantbook" ? "OpenPlantBook" : p.provider })) ?? [])], v => { this._providerRequest++; this._provider = v; this._preview = null; this._results = []; })}
          ${this._provider === "manual" ? html`${textField(l.t("species.common_name"), edit.common, v => this._edit({ common: v }))}${textField(l.t("species.scientific_name"), edit.latin, v => this._edit({ latin: v }))}<p class="small muted">${l.t("species.manual_hint")}</p><div class="actions">${this._saveButton("species", l.t("species.save_manual"))}</div>`
            : html`${textField(l.t("species.search"), this._query, v => { this._query = v; this._providerRequest++; this._results = []; this._preview = null; }, "text", SPECIES_QUERY_MAX)}<div class="actions"><button type="button" @click=${() => void this._searchSpecies()}>${l.t("species.search")}</button></div><ul class="result-list">${this._results.map(r => html`<li><button type="button" @click=${() => void this._previewSpecies(r)}>${r.common_name ?? r.latin_name} · ${r.latin_name}</button><small>${r.attribution}</small></li>`)}</ul><button type="button" @click=${() => { this._provider = "manual"; this._providerRequest++; this._preview = null; }}>${l.t("common.continue_manually")}</button>`}</fieldset>`)}
      </section>
      ${this._renderPlacementCard(plant, disabled)}
      <section class="sp-card" aria-labelledby="targets-heading"><div class="card-h"><h3 id="targets-heading">${l.t("targets.heading")}</h3></div>
        <div class="card-b">${m && edit.moisture ? html`${targetLine ? html`<p class="small muted">${targetLine}</p>` : nothing}
          <fieldset ?disabled=${disabled}><div class="thr">${keys.map(k => {
            const override = edit.moisture!.threshold_overrides[k]; const error = targetErrors[k];
            return html`<div><label>${l.t(targetLabels[k])}<span class="field-suffix"><input type="number" min="1" max="99" step="1" inputmode="numeric" aria-label=${l.t(targetLabels[k])} .value=${override === null ? "" : String(override)} placeholder=${String(defaults[k])} aria-invalid=${error ? "true" : "false"} aria-describedby=${error ? `target-${k}-error target-${k}-hint` : `target-${k}-hint`}
              @input=${(e: Event) => { const v = (e.target as HTMLInputElement).value; this._edit({ moisture: { ...edit.moisture!, threshold_overrides: { ...edit.moisture!.threshold_overrides, [k]: v.trim() === "" ? null : Number(v) } } }); }}><span aria-hidden="true">%</span></span></label>
              ${error ? html`<small class="error-text" id=${`target-${k}-error`}>${error}</small>` : nothing}<small id=${`target-${k}-hint`}>${override === null ? l.t("targets.default_hint", { value: l.percent(defaults[k]) }) : l.t("targets.custom_hint", { value: l.percent(defaults[k]) })}</small></div>`;
          })}</div>
          ${sensorError ? html`<p class="error" role="alert">${l.t("targets.error_sensors", { error: sensorError })}</p>` : nothing}
          <div class="row targets-actions"><button type="button" class="btn text sm" @click=${() => this._edit({ moisture: { ...edit.moisture!, threshold_overrides: { min: null, target: null, max: null } } })}>${l.t("targets.reset")}</button><span class="spacer"></span>
            <button type="button" class="btn filled sm" @click=${() => void this._saveTargets(plant)}>${l.t("targets.save")}</button></div></fieldset>`
          : html`<p class="error" role="alert">${l.t("moisture.incompatible")}</p>`}</div></section>
      ${this._renderWinterCard(plant)}
      ${this._expander("other_targets", "mdi:tune-variant", l.t("other_targets.heading"), l.t("other_targets.secondary"), () => this._renderOtherTargets(plant))}
      ${this._expander("more_details", "mdi:tag-outline", l.t("more_details.heading"), l.t(plant.placement ? "more_details.secondary_site" : "more_details.secondary"), () => html`
        <fieldset ?disabled=${disabled}>${plant.placement ? siteDetailsEditor(l, edit.exposure, edit.container, v => this._edit(v)) : nothing}
          <label>${l.t("detail.acquired")}<input type="date" .value=${edit.acquired.slice(0, 10)} @input=${(e: Event) => this._edit({ acquired: (e.target as HTMLInputElement).value })}></label>
          <div class="actions">${this._saveButton("identity", l.t("more_details.save_identity"))}</div></fieldset>
        <fieldset ?disabled=${disabled}>${textField(l.t("taxonomy.category"), edit.category, v => this._edit({ category: v }), "text", 60)}${textField(l.t("taxonomy.tags"), edit.tagText, v => this._edit({ tagText: v }), "text", 2000)}
          <div class="actions">${this._saveButton("taxonomy", l.t("taxonomy.save"))}</div></fieldset>`)}
      <section class="sp-card" aria-labelledby="manage-heading"><div class="card-h"><h3 id="manage-heading">${l.t("manage.heading")}</h3></div>
        <div class="setrow"><div><div class="setrow-h">${lifecycleActive ? l.t("manage.pause") : l.t("manage.resume")}</div><div class="setrow-d">${lifecycleActive ? l.t("manage.pause_hint") : l.t("manage.resume_hint")}</div></div>
          <button type="button" class="btn outline sm" ?disabled=${disabled} @click=${() => this._toggleMonitoring(plant)}>${lifecycleActive ? l.t("manage.pause_button") : l.t("manage.resume_button")}</button></div>
        <div class="setrow"><div><div class="setrow-h">${l.t("manage.retire")}</div><div class="setrow-d">${l.t("manage.retire_hint")}</div></div>
          <button type="button" class="btn outline sm" ?disabled=${disabled} @click=${() => this._openDialog("retire")}>${l.t("manage.retire_button")}</button></div>
        <div class="setrow"><div><div class="setrow-h">${l.t("manage.delete")}</div><div class="setrow-d">${l.t("manage.delete_hint")}</div></div>
          <button type="button" class="btn danger sm" ?disabled=${disabled} @click=${() => this._openDialog("delete")}>${l.t("manage.delete_button")}</button></div>
      </section>`;
  }
  private _renderDetail(id: string) {
    const l = this._l;
    const plant = this._plantById(id); const edit = this._edits;
    if (!plant || !edit) return html`<p>${l.t("detail.not_found")}</p>`;
    const overlaps = this._conflict ? this._sourceConflictFields(this._conflict.after) : [];
    const panels: Record<DetailSection, () => unknown> = {
      overview: () => this._renderOverviewTab(plant),
      sensors: () => this._renderSensorsTab(plant),
      care: () => this._renderCare(plant),
      settings: () => this._renderSettingsTab(plant),
    };
    return html`<div class="pd">
      ${this._conflict ? html`<section class="notice" role="alert"><h2>${l.t("conflict.heading")}</h2><p>${l.t("conflict.revision", { before: this._conflict.before.revision, after: this._conflict.after.revision })}</p><ul>${this._conflict.changes.map(c => html`<li class="prose">${c}</li>`)}</ul>${overlaps.length ? html`<p>${l.t("conflict.source_overlap", { fields: this._sourceFieldList(overlaps) })}</p>` : nothing}<div class="actions"><button @click=${() => this._reviewConflict()}>${l.t("conflict.retain")}</button><button @click=${() => this._beginEdit(plant)}>${l.t("conflict.discard")}</button></div></section>` : nothing}
      ${this._overviewError ? this._renderStatusError() : nothing}
      ${this._renderHeader(plant)}
      ${this._renderTabs()}
      <div class="tabpanel" id="detail-panel" role="tabpanel" aria-label=${l.t(SECTION_LABELS[this._detailSection])}>${panels[this._detailSection]()}</div>
      ${this._renderDialog()}${this._renderViewer(plant)}${this._renderReview()}${this._renderCropEditor()}</div>`;
  }
  // Leaving the wizard with Cancel or from its confirmation discards it, so
  // the next "Add plant" starts with a fresh draft.
  private _closeWizard(): void {
    if (this._formBusy) return;
    this._clearCreationNotice();
    this._wizardStarted = false;
    this._show({ kind: "list" });
  }
  // "Open plant" on the confirmation: leave the wizard for the new plant's page.
  private _openCreated(plantId: string): void {
    if (this._formBusy || !this._plantById(plantId)) return;
    this._clearCreationNotice();
    this._wizardStarted = false;
    this._show({ kind: "detail", plantId });
  }
  // "Set up notifications" on the confirmation: the new plant's page with the
  // Notifications dialog open for it. Closing the dialog focuses the ⋮ menu.
  private _notifyCreated(plantId: string): void {
    if (this._formBusy || !this._plantById(plantId)) return;
    this._openCreated(plantId);
    this._openNotifications(null);
  }
  // A finished creation notice is no longer needed once the confirmation was
  // seen; an upload in progress keeps reporting until it ends.
  private _clearCreationNotice(): void {
    if (this._creationNotice.endsWith(this._l.t("created.uploading"))) return;
    this._creationNotice = ""; this._creationPhoto = ""; this._createdPlantId = null;
  }
  private async _created(e: CustomEvent<{ plant: PlantRecord; photo: File | null; navigationContext: number }>): Promise<void> {
    const { plant, photo, navigationContext } = e.detail;
    const hass = this.hass;
    const foreground = this._view.kind === "create" && navigationContext === this._context;
    const initialPhoto = photo && plant.revision === 1 && plant.image === null;
    // The visible wizard shows its confirmation; a hidden one is discarded.
    if (!foreground) this._wizardStarted = false;
    // A committed result belongs in inventory even when its wizard is hidden.
    const latest = this._plantById(plant.id);
    if (!latest || latest.revision <= plant.revision) this._plants = [...this._plants.filter(p => p.id !== plant.id), plant];
    this._createdPlantId = plant.id;
    const l = this._l; const created = l.t("created.notice", { name: plant.name }); const uploading = l.t("created.uploading");
    const note = (photoText: string) => { this._creationPhoto = photoText; this._creationNotice = photoText ? `${created} ${photoText}` : created; };
    note(initialPhoto ? uploading : photo ? l.t("created.photo_skipped") : "");
    // Reconcile through reads without rebasing or clearing unrelated pending
    // edits. Invalidate reads admitted before the creation result as usual.
    void this._refresh(false);
    if (!initialPhoto || !hass) return;
    try {
      // Photo completion is independent of the selected editor and its busy
      // state. Never use _mutate/_show here: either would couple background
      // creation to unrelated navigation or edits. Revision validation remains
      // authoritative if the new plant is edited while its upload is pending.
      await validateImage(photo, l);
      if (!this.isConnected || this.hass?.connection !== hass.connection || this._blocked) return;
      // A retry after a conflict only adds the first photo; one set elsewhere stays.
      const uploaded = await uploadPhoto(hass, plant.id, plant.revision, photo, latest => latest.image === null);
      if (!this.isConnected || this.hass?.connection !== hass.connection) return;
      // An open editor of the created plant, also one opened from the
      // confirmation while the photo was uploading, takes over its own photo
      // while retaining dirty fields, unless the record it shows is already
      // newer or a save is in flight. Other editors reconcile only via refresh.
      if (this._base?.id === plant.id && this._base.revision < uploaded.revision && !this._formBusy) this._photoUploaded(this._base, uploaded);
      if (this._createdPlantId === plant.id) note(l.t("created.photo_uploaded"));
    } catch (error) {
      if (!this.isConnected || this.hass?.connection !== hass.connection) return;
      if (this._createdPlantId === plant.id) note(`${l.t("created.photo_failed")} ${this._friendly(error)}`);
    } finally {
      if (this._createdPlantId === plant.id && this._creationNotice.endsWith(uploading)) note(l.t("created.photo_interrupted"));
    }
    await this._refresh(false);
  }
  private _reload(): void { window.location.reload(); }
  // Opens Home Assistant's sidebar on phones, where it is hidden. Home
  // Assistant's own button shows itself only when the sidebar is hidden; a
  // panel opened directly may load before that element, so a plain button
  // sends the same event until it is there.
  private _renderSidebarButton() {
    if (isDefined("ha-menu-button")) return html`<ha-menu-button slot="navigationIcon" .hass=${this.hass} .narrow=${this.narrow}></ha-menu-button>`;
    if (!this.narrow && this.hass?.dockedSidebar !== "always_hidden") return nothing;
    const label = this.hass?.localize?.("ui.sidebar.sidebar_toggle") || this._l.t("panel.sidebar");
    return html`<ha-icon-button slot="navigationIcon" class="sidebar-toggle" .label=${label} .path=${SIDEBAR_ICON_PATH} @click=${() => this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }))}></ha-icon-button>`;
  }
  protected render() {
    const l = this._l;
    if (this.hass?.user?.is_admin === false) return html`<main><div class="panel-content"><p role="alert">${l.t("panel.admin_required")}</p></div></main>`;
    const menuLabel = this.hass?.localize?.("ui.common.menu") || l.t("panel.menu");
    const detailPlant = this._view.kind === "detail" ? this._plantById(this._view.plantId) : undefined;
    // The count and the header bell show only once notifications exist. The
    // bell carries no count, which would read as unread messages.
    const count = this._notificationCount();
    const notificationsItem = html`<ha-dropdown-item value="notifications">${l.t("overview.menu_notifications")}<ha-icon slot="icon" icon="mdi:bell-outline"></ha-icon>${count ? html`<span slot="details" class="menu-count">${count}</span>` : nothing}</ha-dropdown-item>`;
    const bell = count && this._view.kind !== "create" && this._view.kind !== "notifications" ? html`<ha-icon-button slot="actionItems" class="header-bell" .label=${l.tn(count, "panel.bell_one", "panel.bell_other")} .path=${BELL_ICON_PATH}
      @click=${() => this._openNotificationsPage()}></ha-icon-button>` : nothing;
    // The care timeline gets a header button on the overview once a care
    // entry has a photo; its menu item is always there.
    const timeline = this._hasCarePhotos && this._view.kind === "list" ? html`<ha-icon-button slot="actionItems" class="header-timeline" .label=${l.t("timeline.title")} .path=${TIMELINE_ICON_PATH}
      @click=${() => this._openTimeline()}></ha-icon-button>` : nothing;
    // Retired plants get a header button on the overview once there are any.
    const retired = this._archivedCount && this._view.kind === "list" ? html`<ha-icon-button slot="actionItems" class="header-archive" .label=${l.t("archive.menu")} .path=${ARCHIVE_ICON_PATH}
      @click=${() => { if (!this._formBusy) this._openArchive(null); }}></ha-icon-button>` : nothing;
    return html`<main><ha-top-app-bar-fixed class="panel-appbar" .narrow=${this.narrow}>
       ${["detail", "notifications", "timeline", "archive", "water"].includes(this._view.kind) ? html`<ha-icon-button slot="navigationIcon" class="back" .label=${l.t("detail.back")} .path=${BACK_ICON_PATH} @click=${() => this._back()}></ha-icon-button>` : this._renderSidebarButton()}
       <h1 slot="title" class="page-title" tabindex="-1">${detailPlant ? detailPlant.name : this._view.kind === "notifications" ? l.t("notifications.title") : this._view.kind === "archive" ? l.t("archive.title") : this._view.kind === "timeline" ? l.t("timeline.title") : this._view.kind === "water" ? l.t("irrigation.page") : "Smart Plants"}</h1>
       ${timeline}${retired}${bell}
       <ha-dropdown slot="actionItems" @wa-select=${this._handleMenuAction}>
         <ha-icon-button slot="trigger" .label=${menuLabel} .path=${MENU_ICON_PATH}></ha-icon-button>
         ${this._view.kind !== "list" && this._view.kind !== "detail" ? html`<ha-dropdown-item value="back-to-overview" ?disabled=${this._formBusy}>${l.t("panel.back_to_overview")}</ha-dropdown-item>` : nothing}
         <ha-dropdown-item value="add-plant" ?disabled=${this._blocked}>${l.t("panel.add_plant")}<ha-svg-icon slot="icon" .path=${ADD_ICON_PATH}></ha-svg-icon></ha-dropdown-item>
         ${this._view.kind === "list" || this._view.kind === "detail" ? html`<wa-divider role="separator"></wa-divider>${notificationsItem}` : nothing}
         ${this._view.kind === "list" ? html`<ha-dropdown-item value="timeline">${l.t("timeline.title")}<ha-icon slot="icon" icon="mdi:timeline-clock-outline"></ha-icon></ha-dropdown-item>
         <ha-dropdown-item value="water">${l.t("irrigation.page")}<ha-icon slot="icon" icon="mdi:weather-rainy"></ha-icon></ha-dropdown-item>` : nothing}
         ${this._view.kind === "list" && this._archivedCount ? html`<ha-dropdown-item value="archive">${l.t("archive.menu")}<ha-icon slot="icon" icon="mdi:archive-outline"></ha-icon><span slot="details" class="menu-count">${this._archivedCount}</span></ha-dropdown-item>` : nothing}
         ${this._view.kind === "list" && this._activePlants().length >= 2 ? html`<ha-dropdown-item value="snooze-all" ?disabled=${this._formBusy || this._blocked}>${l.t("snooze.menu_all")}<ha-icon slot="icon" icon="mdi:alarm-snooze"></ha-icon></ha-dropdown-item>` : nothing}
         <wa-divider role="separator"></wa-divider>
         <ha-dropdown-item value="integration-options">${l.t("overview.integration_options")}<ha-icon slot="icon" icon="mdi:cog-outline"></ha-icon></ha-dropdown-item>
         <ha-dropdown-item value="documentation">${l.t("overview.documentation")}<ha-icon slot="icon" icon="mdi:help-circle-outline"></ha-icon></ha-dropdown-item>
       </ha-dropdown>
       <div class="panel-content">${this._updateAvailable ? html`<div class="update-banner" role="status"><p>${l.t("panel.update_available")}</p><button type="button" @click=${() => this._reload()}>${l.t("panel.reload")}</button></div>` : nothing}${this._error && !this._careSheetShown() ? html`<p class="error" role="alert">${this._error}</p>` : nothing}${this._notice ? html`<p class="notice" role="status">${this._notice}</p>` : nothing}${this._registryError ? html`<p class="notice" role="alert">${l.t("panel.registry_unavailable")}</p>` : nothing}${this._view.kind === "list" && this._rejected.length ? html`<p class="notice" role="status">${l.tn(this._rejected.length, "notice.unreadable_one", "notice.unreadable_other")}</p>` : nothing}
      ${this._creationNotice && this._view.kind !== "create" ? html`<p class="notice" role="status">${this._creationNotice}</p>${this._createdPlantId && !(this._view.kind === "detail" && this._view.plantId === this._createdPlantId) ? html`<button ?disabled=${this._formBusy} @click=${() => { if (this._createdPlantId) this._show({ kind: "detail", plantId: this._createdPlantId }); }}>${l.t("panel.open_created")}</button>` : nothing}` : nothing}
      ${this._view.kind === "list" && this._overviewError ? this._renderStatusError() : nothing}
      <smart-plants-overview ?hidden=${this._view.kind !== "list"} .l=${l} .plants=${this._plants} .overview=${this._overview} .areaNames=${this._plantAreaNames()}
        .thumbnails=${this._thumbnails} .photoMeta=${this._photoMeta} .watering=${this._watering} .timeZone=${this._timeZone()} .loading=${this._loading} .pending=${!this._statusRead} .blocked=${this._blocked}
        @photo-wanted=${(e: CustomEvent<{ photoId: string }>) => this._thumbnailNear(e.detail.photoId)} @open-plant=${(e: CustomEvent<OpenPlantDetail>) => this._openFromOverview(e.detail)} @add-plant=${() => this._show({ kind: "create" })} @log-watering=${(e: CustomEvent<{ plantId: string }>) => void this._logWatering(e.detail.plantId)}></smart-plants-overview>
      ${this._view.kind === "detail" ? this._renderDetail(this._view.plantId) : nothing}
      ${this._view.kind === "notifications" ? html`<smart-plants-notifications-page .hass=${this.hass} .l=${l} .plants=${this._plants} .devices=${this._devices} .states=${this._states} .found=${this._notifications}
        @notifications-add=${(e: CustomEvent<{ trigger: HTMLElement }>) => this._openNotifications(e.detail.trigger)}></smart-plants-notifications-page>` : nothing}
      ${this._view.kind === "water" ? html`<smart-plants-water-page .hass=${this.hass} .l=${l} .plants=${this._plants} .entities=${this._entities} .states=${this._states} .today=${this._today()} .timeZone=${this._timeZone()} .sources=${this._waterSources} .loadError=${this._waterError}
        @water-retry=${(e: CustomEvent<{ button: HTMLElement }>) => this._retryWaterSources(e.detail.button)} @water-changed=${(e: CustomEvent<WaterChange>) => this._waterChanged(e.detail)}></smart-plants-water-page>` : nothing}
      ${this._view.kind === "timeline" && !(this._loading && !this._plants.length) || this._view.kind !== "timeline" && this._timelineKept ? html`<smart-plants-timeline ?hidden=${this._view.kind !== "timeline"} .hass=${this.hass} .l=${l} .plants=${this._plants} .photoMeta=${this._photoMeta} .archivedCount=${this._archivedCount} .refresh=${this._readyCount + this._timelineReads}
        @timeline-open-plant=${(e: CustomEvent<TimelineOpenDetail>) => this._openFromTimeline(e.detail)}></smart-plants-timeline>` : nothing}
      ${this._view.kind === "archive" ? html`<smart-plants-archive .hass=${this.hass} .l=${l} .plantId=${this._view.plantId} .archivedCount=${this._archivedCount}
        @archive-open=${(e: CustomEvent<{ plantId: string | null; replace?: boolean }>) => this._openArchive(e.detail.plantId, e.detail.replace ?? false)}
        @archive-close=${() => this._show({ kind: "list" })}
        @archive-restored=${(e: CustomEvent<{ plant: PlantRecord }>) => void this._restored(e.detail.plant)}
        @archive-deleted=${(e: CustomEvent<{ name: string }>) => void this._archiveDeleted(e.detail.name)}></smart-plants-archive>` : nothing}
      ${this._notificationsOpen && this._view.kind !== "create" ? html`<smart-plants-notifications .hass=${this.hass} .l=${l} .plants=${this._plants} .devices=${this._devices} .entities=${this._entities} .states=${this._states} .found=${this._notifications} .plantId=${detailPlant?.id ?? null}
        @notifications-close=${() => this._closeNotifications()}></smart-plants-notifications>` : nothing}
      ${this._dialog === "snooze_all" && this._view.kind === "list" ? this._renderSnoozeAllDialog() : nothing}
      ${this._wizardStarted && this._capabilities ? html`<div ?hidden=${this._view.kind !== "create"}><smart-plants-wizard .hass=${this.hass} .capabilities=${this._capabilities} .areas=${this._areas} .entities=${this._entities} .devices=${this._devices} .states=${this._states} .blocked=${this._blocked} .navigationContext=${this._context} .photoStatus=${this._creationPhoto} @plant-created=${(e: CustomEvent<{ plant: PlantRecord; photo: File | null; navigationContext: number }>) => void this._created(e)} @wizard-close=${() => this._closeWizard()} @wizard-open-plant=${(e: CustomEvent<{ plantId: string }>) => this._openCreated(e.detail.plantId)} @wizard-notifications=${(e: CustomEvent<{ plantId: string }>) => this._notifyCreated(e.detail.plantId)} @wizard-restart=${() => this._clearCreationNotice()} @backend-unavailable=${(e: CustomEvent<string>) => { this._blocked = true; this._error = e.detail; }}></smart-plants-wizard></div>` : nothing}
        <p role="status" aria-live="polite">${this._formBusy ? l.t("panel.busy") : ""}</p></div></ha-top-app-bar-fixed></main>`;
  }
}
// The main sensor of each reading a plant had, for "Add plant with its sensors".
export function retiredSensors(plant: PlantRecord): { role: ReadingRole; entity_id: string }[] {
  const roles = (plant.roles ?? {}) as Record<string, unknown>;
  return READING_ROLES.flatMap(role => {
    const config = roles[role] as { sources?: { entity_id?: unknown }[]; primary_entity_id?: unknown } | undefined;
    const sources = Array.isArray(config?.sources) ? config.sources : [];
    const primary = typeof config?.primary_entity_id === "string" ? config.primary_entity_id : null;
    const entityId = primary ?? (typeof sources[0]?.entity_id === "string" ? sources[0].entity_id : null);
    return entityId ? [{ role, entity_id: entityId }] : [];
  });
}
// Keep SPA navigation and cache-busted bundle reloads idempotent: HA retains
// custom element definitions for the lifetime of its frontend document.
if (!customElements.get("smart-plants-panel")) {
  customElements.define("smart-plants-panel", SmartPlantsPanel);
}
declare global { interface HTMLElementTagNameMap { "smart-plants-panel": SmartPlantsPanel } }
