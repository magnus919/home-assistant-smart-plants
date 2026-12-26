import type { HALocale } from "./localize.js";
import type { WaterDay, WaterKind } from "./water-model.js";
// Public Smart Plants v1 wire shapes and the small public HA surface we use.
// Optional roles are runtime-validated by model.ts before any editor consumes them.

export type PlantLifecycleState = "active" | "disabled";

export interface PlantImage {
  id: string;
  content_type: string;
  width: number;
  height: number;
  created_at: string;
}

// Smaller copies of a stored photo: at most 320 or 640 px on the longer side.
export type PhotoSize = "thumb" | "thumb2x";
// What the plant lists know about each photo, by image id: its ThumbHash, a
// tiny blurred preview shown while the photo loads.
export type PhotoMeta = Record<string, { thumbhash: string }>;

export interface PlantPlacement {
  mode: string;
  exposure: string | null;
  rain_exposure: string | null;
  container: boolean | null;
}

export interface PlantSpecies {
  provider: string;
  snapshot: SpeciesSnapshot;
}

export interface SpeciesSnapshot {
  provider: string;
  provider_id: string | null;
  provider_ref: string | null;
  fetched_at: string;
  locale: string;
  source_status: "manual" | "provider";
  attribution: string;
  common_name: string | null;
  latin_name: string | null;
  category: string | null;
  confidence: number | null;
  care_text: Record<string, string>;
  field_sources: Record<string, string>;
  threshold_defaults: Record<string, Record<string, number>>;
  min_temperature?: number | null;
  max_temperature?: number | null;
  survival_min_temperature?: number | null;
  common_names?: Partial<Record<"en" | "de", string[]>>;
}

export interface SpeciesSearchResult {
  provider: string;
  provider_ref: string;
  common_name: string | null;
  latin_name: string;
  category: string | null;
  attribution: string;
}

export interface SpeciesPreview {
  preview_token: string;
  provider: string;
  operation: SpeciesPreviewOperation;
  snapshot: SpeciesSnapshot;
  diff: Record<string, { before: unknown; after: unknown }>;
}

export type SpeciesPreviewOperation = "select" | "refresh";

export type ThresholdSource = "builtin" | "provider";

export interface ThresholdDefault {
  value: number;
  source: ThresholdSource;
  provider: string | null;
  provider_ref: string | null;
}

export interface SensorSource {
  entity_id: string;
  registry_id: string | null;
}

export interface MoistureRoleConfig {
  sources: SensorSource[];
  primary_entity_id: string | null;
  aggregation: "primary" | "average" | "min" | "max";
  stale_after_seconds: number;
  threshold_defaults: Record<"min" | "target" | "max", ThresholdDefault>;
  // A present null explicitly means inherited. Registered threshold maps are
  // total, so omission is malformed rather than a second clear spelling.
  threshold_overrides: Record<"min" | "target" | "max", number | null>;
}

// The source-configuration fields shared by every role. Threshold data is
// role-specific and handled separately; the Sensors section only edits sources.
export interface RoleSourceConfig {
  sources: SensorSource[];
  primary_entity_id: string | null;
  aggregation: "primary" | "average" | "min" | "max";
  stale_after_seconds: number;
}
export type RoleSourceInput = RoleSourceConfig;

export interface PlantRoles {
  water_presence?: { sources: SensorSource[]; expected_state: "dry" | "wet" | null };
  moisture: MoistureRoleConfig;
  // Newer backend roles survive older frontend clients without being guessed.
  [role: string]: unknown;
}

export interface PlantRecord {
  id: string;
  revision: number;
  name: string;
  created_at: string;
  lifecycle_state: PlantLifecycleState;
  acquired_at: string | null;
  species: PlantSpecies | null;
  placement: PlantPlacement | null;
  tags: string[];
  category: string | null;
  image: PlantImage | null;
  roles?: PlantRoles;
  care_events?: CareEvent[];
  care_tasks?: CareTask[];
  rest_period?: RestPeriod | null;
  // When the plant's alert snooze ends (UTC timestamp), or null.
  snoozed_until?: string | null;
  // Log a watering when the soil moisture jumps: null follows the placement,
  // true or false is the plant's own choice. See detectsWaterings().
  watering_detection?: boolean | null;
  // Thresholds that replace the normal ones in winter, per check (temperature,
  // moisture, illuminance, conductivity, humidity), each with every threshold
  // key of that check; null without winter values.
  winter_thresholds?: Record<string, Record<string, number>> | null;
}

// A retired plant: no device or entities any more, only a plain record with
// its photo and care log. `sources` (role -> entity ids) only on the detail.
export interface ArchivedPlantSummary {
  id: string;
  revision: number;
  name: string;
  created_at: string;
  acquired_at: string | null;
  archived_at: string;
  species: PlantSpecies | null;
  category: string | null;
  image: PlantImage | null;
  area_name: string | null;
  event_count: number;
}
export interface ArchivedPlantView extends ArchivedPlantSummary {
  placement: PlantPlacement | null;
  tags: string[];
  sources: Record<string, string[]>;
  events: CareEvent[];
  summary: CareHistory["summary"];
  care_photos?: CarePhotos;
}
// What restoring a retired plant would run into, checked before it is confirmed.
export interface RestoreCheck {
  name_taken: boolean;
  suggested_name: string;
  sources_in_use: { role: string; entity_id: string; plants: string[] }[];
  sources_missing: { role: string; entity_id: string }[];
  area_missing: boolean;
  blocked: "limit" | "busy" | null;
}

// Months are 1-12, inclusive at both ends; a range may wrap past December.
export interface RestPeriod {
  start_month: number;
  end_month: number;
}
export interface IntervalSchedule {
  kind: "interval";
  every: number;
  unit: "days" | "weeks" | "months" | "years";
  growing_season_only: boolean;
}
export interface YearlySchedule {
  kind: "yearly";
  start_month: number;
  end_month: number;
}
// The lowest or highest forecast temperature of a weather entity over the
// next `hours`.
export interface ForecastSource { entity_id: string; reading: "low" | "high"; hours: number }
// Due from a sensor reading instead of a date. A role source follows the
// plant's sensors for that role and compares their normalized value; an
// entity source compares that sensor converted into `unit`; a forecast
// source compares the forecast in the weather entity's temperature unit and
// never waits (`for_minutes` is 0).
export interface ReadingSchedule {
  kind: "reading";
  source: { role: string } | { entity_id: string } | { forecast: ForecastSource };
  condition: "below" | "above" | "is_wet" | "is_dry";
  value: number | null;
  unit: string | null;
  // The reading must stay on the due side this long; 0 means at once.
  for_minutes: number;
  // Due again only after the reading passed this value; null means `value`.
  reset_value: number | null;
}
export type CareSchedule = IntervalSchedule | YearlySchedule | ReadingSchedule;
export type CareTaskType = "fertilize" | "prune" | "repot" | "pests" | "winter_protection" | "custom";
export interface CareTask {
  id: string;
  type: CareTaskType;
  // null means the translated default name for the type.
  name: string | null;
  schedule: CareSchedule;
  instructions: string | null;
  baseline_done_on: string | null;
  last_done_at: string | null;
  last_skipped_on: string | null;
  created_on: string;
}

export type CareTaskStatus = "scheduled" | "due" | "overdue" | "resting" | "done" | "skipped" | "missed" | "watching" | "waiting" | "no_reading";
// Fields of `smart_plants/care_tasks/create`. Blank text is stored as null.
export interface CareTaskInput {
  task_type: CareTaskType;
  name: string | null;
  schedule: CareSchedule;
  instructions: string | null;
  baseline_done_on: string | null;
}
// Fields of `smart_plants/care_tasks/update`; omitted fields stay unchanged.
export type CareTaskChanges = Partial<Omit<CareTaskInput, "task_type">>;
// Optional fields of `smart_plants/care_tasks/complete`; the backend uses the
// current time when `occurred_at` is omitted.
export interface CareTaskCompletion {
  occurred_at?: string;
  note?: string | null;
}

export interface CareEvent {
  schema_version: 2;
  id: string;
  kind: "watering" | "fertilizing" | "pruning" | "repotting" | "pest_control" | "note" | "task";
  provenance: "manual" | "action" | "automation" | "sensor";
  task_id: string | null;
  occurred_at: string;
  local_date: string;
  created_at: string;
  updated_at: string;
  payload: Record<string, string | number | null>;
  // Ids of the photos on the entry, in upload order; absent when it has none.
  photos?: string[];
}
// What the panel knows about a care photo: the size of its large copy, its
// ThumbHash preview, when it was added and the content hash passed as `v`.
export interface CarePhotoMeta { w: number; h: number; thumbhash: string | null; added_at: string; v: string }
export type CarePhotos = Record<string, CarePhotoMeta>;
// Copies of a care photo: 320 and 640 px thumbnails and the 1600 px photo.
export type CarePhotoSize = "thumb" | "thumb2x" | "large";
// The most photos a care entry, a plant and all plants together keep.
export interface CarePhotoLimits { per_entry: number; per_plant: number; total: number }
// A care entry of the timeline across plants: whose it is, and whether that
// plant is retired.
export interface TimelineEvent extends CareEvent { plant_id: string; retired: boolean }
export interface CareTimelineQuery {
  plantId?: string | null;
  kinds?: readonly CareEvent["kind"][];
  withPhotos?: boolean;
  // The kinds of which only entries with a photo are asked for.
  photoKinds?: readonly CareEvent["kind"][];
  // Days with rain or irrigation, only when asked for; `care` false leaves the care entries out.
  water?: readonly WaterKind[];
  care?: boolean;
  limit?: number;
}
export interface CareTimelinePage {
  events: TimelineEvent[];
  water: WaterDay[];
  carePhotos: CarePhotos;
  // Null on the last page.
  nextCursor: string | null;
  // First page only: the kinds that occur and whether any entry has a photo,
  // for the plant asked for (or all plants), whatever the other filters.
  facets: { kinds: CareEvent["kind"][]; hasPhotos: boolean; water: WaterKind[] } | null;
}
export interface CareHistory {
  revision: number;
  events: CareEvent[];
  summary: { watering_count: number; last_watered_at: string | null; last_watered_local_date: string | null };
  care_photos?: CarePhotos;
}

export interface RoleMetadata {
  role: string;
  source_domain: string;
  aggregations: string[];
  thresholds: Array<{
    key: string;
    entity_role: string;
    translation_key: string;
  }>;
  entities: Array<{
    role: string;
    platform: string;
    translation_key: string;
  }>;
}

// Home Assistant Panel API object for a custom lovelace panel. Only the
// bits we actually use are typed; the runtime object HA hands us has many
// more fields.
export interface HomeAssistantLike {
  auth?: {
    accessToken?: string;
    // Whether the token's time is over, and how to get a new one, which then
    // replaces `accessToken`.
    expired?: boolean;
    refreshAccessToken?(): Promise<unknown>;
  };
  connection: {
    sendMessagePromise<T = unknown>(msg: Record<string, unknown>): Promise<T>;
    addEventListener?(event: string, callback: () => void): void;
    removeEventListener?(event: string, callback: () => void): void;
    subscribeEvents?<T>(callback: (event: T) => void, event: string): Promise<() => void>;
  };
  states?: Record<string, HAState>;
  // Area registry snapshot the frontend keeps for its own pickers.
  areas?: Record<string, { area_id?: unknown; name?: unknown }>;
  language?: string;
  // Profile language and number/date/time format preferences (HA frontend).
  locale?: HALocale;
  user?: {
    is_admin?: boolean;
    name?: string;
  };
  // Core configuration; the panel reads the Home Assistant time zone so care
  // dates match the dates the backend computes.
  config?: { time_zone?: unknown; unit_system?: { temperature?: string; accumulated_precipitation?: string } };
  // "docked", "auto" or "always_hidden"; with "always_hidden" the sidebar
  // opens from a menu button even on wide screens.
  dockedSidebar?: string;
  // Home Assistant frontend supplies `localize` on the hass object. It may
  // return the empty string when a key is unknown; callers must fall back.
  localize?: (key: string, ...args: unknown[]) => string;
}

export interface PanelInfo {
  config?: Record<string, unknown>;
  title?: string;
  url_path?: string;
}

export interface PanelCapabilities {
  api_version: 1;
  schema_version: 1;
  providers: { provider: string; available: boolean; search_supported: boolean }[];
  // Identifies the panel bundle Home Assistant currently serves; older backends omit it.
  bundle_version?: string;
  // Older backends omit it; the panel then offers no care photos.
  care_photo_limits?: unknown;
}
export interface WizardDraft { draft_id: string; draft_token: string; revision: 0; expires_in: number }
export interface WizardPreview extends SpeciesPreview { draft_id: string; revision: 0; operation: "select" }
export type MoistureInput = Omit<MoistureRoleConfig, "threshold_defaults">;
export interface WizardCreateInput {
  draft_id: string;
  draft_token: string;
  expected_revision: 0;
  confirmed: true;
  name: string;
  moisture: MoistureInput;
  acquired_at?: string | null;
  placement?: PlantPlacement | null;
  tags?: string[];
  category?: string | null;
  area_id?: string | null;
  species?: PlantSpecies | null;
  accepted_preview?: { preview_token: string; provider: string; operation: "select" };
  // Non-moisture roles configured together with the plant, validated like the roles/* commands.
  roles?: Record<string, { sources: SensorSource[]; primary_entity_id?: string | null; aggregation?: RoleSourceConfig["aggregation"]; stale_after_seconds?: number }>;
}
export interface HAArea { area_id: string; name: string }
export interface HAEntity { id: string; entity_id: string; device_id: string | null; unique_id: string; platform: string; area_id?: string | null; disabled_by?: string | null }
export interface HADevice { id: string; area_id: string | null; identifiers: [string, string][]; name_by_user?: string | null }
// `last_reported` changes on every report, even when nothing else did; staleness
// is measured from it. Not every state source supplies it.
export interface HAState { entity_id: string; state: string; attributes: Record<string, unknown>; last_updated: string; last_reported?: unknown }
export interface Evaluation {
  computed_percent: number | null;
  health_score: number | null;
  needs_water: boolean | null;
  too_wet: boolean | null;
  sensor_stale: boolean;
  computed_available: boolean;
  reasons: string[];
}
// Reply payload of `smart_plants/plants/health`. Backend-authoritative composite
// health. `contributors` are the role keys
// included in this evaluation, in the fixed CONTRIBUTOR_ORDER;
// `configured` is the (larger-or-equal) set of role keys currently configured
// on the plant.
export type HealthConfidenceLabel = "high" | "medium" | "low" | "unknown";
export interface HealthEvaluation {
  health_score: number | null;
  available: boolean;
  confidence: number;
  confidence_label: HealthConfidenceLabel;
  contributors: string[];
  configured: string[];
  reasons: string[];
}
