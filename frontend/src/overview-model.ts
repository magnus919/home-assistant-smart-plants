// Wire shape and presentation logic for the plant overview. The backend
// command `smart_plants/plants/overview` decides each plant's status from the
// same evaluations its entities use; this module only validates and presents it.
import type { Localizer, MessageKey } from "./localize.js";
import { ROLE_META, compareStatus, formatValue, isPlantStatus, isReadingRole, readingLabel, relativeTime, statusLabel } from "./status.js";
import type { PlantStatus, ReadingRole, ReadingState, TargetRange } from "./status.js";
import type { CareTaskStatus, CareTaskType, RestPeriod } from "./types.js";
import { withinChars } from "./text.js";

export interface RoleReading {
  water_state?: "wet" | "dry";
  value: number | null;
  unit: string;
  state: ReadingState;
  range: TargetRange;
  // The values that turn the alert at each bound of `range` off again; null
  // where the role has no such alert or an older backend sends none.
  clear: { min: number | null; max: number | null };
  last_reported: string | null;
  sources: string[];
  // While winter values replace this check's thresholds, the range it uses
  // the rest of the year; `range` is then the winter range. Older backends
  // and plants without winter values leave it out or send null.
  normal_range?: TargetRange | null;
}
export type WinterReason = "dormant_storage" | "rest_period";
// The winter state of a plant with winter values: whether they apply today,
// why, and the last day of the rest period when that is the reason.
export interface WinterView {
  active: boolean;
  reason: WinterReason | null;
  until: string | null;
  roles: string[];
}
export interface PlantProblem { role: string; kind: string }
// One care task's state today, ordered by the backend: overdue, due, then by
// next due date. Dates are calendar dates in the Home Assistant time zone.
export interface CareTaskSummary {
  task_id: string;
  type: CareTaskType;
  // null means the translated default name for the type.
  name: string | null;
  status: CareTaskStatus;
  is_due: boolean;
  next_due: string | null;
  // Days until next_due when scheduled, days overdue when overdue, else null.
  days: number | null;
  window_end: string | null;
  resume_on: string | null;
  // Reading tasks only, else null: the current reading in `unit` (null without
  // a valid reading), when the task became due and when a running "only
  // after" delay makes it due (ISO timestamps).
  reading: number | "wet" | "dry" | null;
  unit: string | null;
  due_since: string | null;
  due_at: string | null;
  // Forecast reading tasks only, else null: the forecast temperature the
  // task watches, and the end of the part of the look-ahead window the
  // forecast covers (ISO timestamp, null without a usable forecast).
  forecast: "low" | "high" | null;
  forecast_until: string | null;
}
export interface PlantOverview {
  plant_id: string;
  revision: number;
  lifecycle_state: "active" | "disabled";
  status: PlantStatus;
  problems: PlantProblem[];
  roles: Partial<Record<ReadingRole, RoleReading>>;
  last_watered_at: string | null;
  // The last irrigation run that watered the plant; missing without one.
  last_irrigation?: { at: string; name: string | null } | null;
  image: { id: string } | null;
  care: CareTaskSummary[];
  rest_period: RestPeriod | null;
  resting: boolean;
  // When the plant's alert snooze ends; a snooze never changes status, problems or care.
  snoozed_until: string | null;
  // Null or missing for a plant without winter values.
  winter?: WinterView | null;
  // Until when the soil moisture alerts stay off after a watering, irrigation or rain.
  moisture_rest?: MoistureRest;
}
export interface MoistureRest { needs_water_until: string | null; too_wet_until: string | null }

const READING_STATES: readonly ReadingState[] = ["ok", "low", "high", "stale", "unavailable"];
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const numOrNull = (v: unknown): v is number | null => v === null || (typeof v === "number" && Number.isFinite(v));
const strOrNull = (v: unknown): v is string | null => v === null || typeof v === "string";

const CARE_TASK_TYPES: readonly CareTaskType[] = ["fertilize", "prune", "repot", "pests", "winter_protection", "custom"];
const CARE_TASK_STATUSES: readonly CareTaskStatus[] = ["scheduled", "due", "overdue", "resting", "done", "skipped", "missed", "watching", "waiting", "no_reading"];
const timestampOrNull = (v: unknown): v is string | null => v === null || (typeof v === "string" && Number.isFinite(Date.parse(v)));
const dateOrNull = (v: unknown): v is string | null => v === null || (typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)));
const month = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 12;

function parseCareTask(raw: unknown): CareTaskSummary | null {
  if (!isRecord(raw)) return null;
  const { task_id, type, name, status, is_due, next_due, days, window_end, resume_on } = raw;
  // Backends without reading tasks omit the reading fields.
  const { reading = null, unit = null, due_since = null, due_at = null, forecast = null, forecast_until = null } = raw;
  if (typeof task_id !== "string" || !/^[0-9a-f]{32}$/.test(task_id) || !CARE_TASK_TYPES.includes(type as CareTaskType)) return null;
  if (!(name === null ? type !== "custom" : typeof name === "string" && name.length > 0 && withinChars(name, 60))) return null;
  // A reading task that loses its reading keeps whether it was due, so
  // `no_reading` comes with either value.
  if (!CARE_TASK_STATUSES.includes(status as CareTaskStatus) || typeof is_due !== "boolean" || (status !== "no_reading" && is_due !== (status === "due" || status === "overdue"))) return null;
  if (!dateOrNull(next_due) || !dateOrNull(window_end) || !dateOrNull(resume_on)) return null;
  if (!(days === null || (typeof days === "number" && Number.isSafeInteger(days) && days >= 0))) return null;
  if ((!numOrNull(reading) && reading !== "wet" && reading !== "dry") || !strOrNull(unit) || !timestampOrNull(due_since) || !timestampOrNull(due_at)) return null;
  if (!(forecast === null || forecast === "low" || forecast === "high") || !timestampOrNull(forecast_until)) return null;
  return { task_id, type: type as CareTaskType, name: name as string | null, status: status as CareTaskStatus, is_due, next_due, days, window_end, resume_on, reading, unit, due_since, due_at, forecast, forecast_until };
}

function parseRestPeriod(raw: unknown): RestPeriod | null | undefined {
  if (raw === null) return null;
  if (!isRecord(raw) || Object.keys(raw).length !== 2 || !month(raw.start_month) || !month(raw.end_month)) return undefined;
  return { start_month: raw.start_month, end_month: raw.end_month };
}

function parseReading(raw: unknown): RoleReading | null {
  if (!isRecord(raw) || !isRecord(raw.range)) return null;
  // Older backends send no clear values.
  const { value, unit, state, range, clear = null, last_reported, sources, normal_range = null } = raw;
  if (!numOrNull(value) || !(unit === null || typeof unit === "string") || !READING_STATES.includes(state as ReadingState)) return null;
  if (!numOrNull(range.min) || !numOrNull(range.target) || !numOrNull(range.max) || !strOrNull(last_reported)) return null;
  const parsedClear = clear === null ? { min: null, max: null }
    : isRecord(clear) && numOrNull(clear.min) && numOrNull(clear.max) ? { min: clear.min, max: clear.max } : null;
  if (!parsedClear) return null;
  if (!Array.isArray(sources) || !sources.every(s => typeof s === "string")) return null;
  if (!(normal_range === null || (isRecord(normal_range) && numOrNull(normal_range.min) && (normal_range.target === undefined || numOrNull(normal_range.target)) && numOrNull(normal_range.max)))) return null;
  return {
    ...(raw.water_state === "wet" || raw.water_state === "dry" ? { water_state: raw.water_state } : {}),
    value, unit: unit ?? "", state: state as ReadingState, range: { min: range.min, target: range.target, max: range.max },
    clear: parsedClear, last_reported, sources: [...sources],
    normal_range: normal_range === null ? null : { min: normal_range.min as number | null, target: (normal_range.target ?? null) as number | null, max: normal_range.max as number | null },
  };
}

// Older backends send no winter state; undefined marks a malformed one.
export function parseWinter(raw: unknown): WinterView | null | undefined {
  if (raw === undefined || raw === null) return null;
  if (!isRecord(raw) || typeof raw.active !== "boolean" || !(raw.reason === null || raw.reason === "dormant_storage" || raw.reason === "rest_period")) return undefined;
  if (!dateOrNull(raw.until) || !Array.isArray(raw.roles) || !raw.roles.every(role => typeof role === "string")) return undefined;
  if (raw.active !== (raw.reason !== null)) return undefined;
  return { active: raw.active, reason: raw.reason, until: raw.until, roles: [...raw.roles as string[]] };
}

// Validates one overview entry; returns null for anything malformed so a bad
// entry never renders guessed values. Unknown roles are skipped.
export function parseOverview(raw: unknown): PlantOverview | null {
  if (!isRecord(raw)) return null;
  const { plant_id, revision, lifecycle_state, status, problems, roles, last_watered_at, last_irrigation, image, care, rest_period, resting, snoozed_until, winter, moisture_rest } = raw;
  if (typeof plant_id !== "string" || typeof revision !== "number" || (lifecycle_state !== "active" && lifecycle_state !== "disabled")) return null;
  if (!isPlantStatus(status) || !Array.isArray(problems) || !isRecord(roles) || !strOrNull(last_watered_at)) return null;
  if (!(image === null || (isRecord(image) && typeof image.id === "string"))) return null;
  if (!Array.isArray(care) || care.length > 20 || typeof resting !== "boolean") return null;
  const parsedCare = care.map(parseCareTask);
  if (!parsedCare.every((task): task is CareTaskSummary => task !== null) || new Set(parsedCare.map(task => task.task_id)).size !== parsedCare.length) return null;
  const parsedRest = parseRestPeriod(rest_period);
  if (parsedRest === undefined || (parsedRest === null && resting)) return null;
  // Older backends send no snooze at all.
  if (snoozed_until !== undefined && !timestampOrNull(snoozed_until)) return null;
  const parsedWinter = parseWinter(winter);
  if (parsedWinter === undefined) return null;
  if (moisture_rest !== undefined && !(isRecord(moisture_rest) && timestampOrNull(moisture_rest.needs_water_until) && timestampOrNull(moisture_rest.too_wet_until))) return null;
  if (last_irrigation !== undefined && last_irrigation !== null && !(isRecord(last_irrigation) && typeof last_irrigation.at === "string" && timestampOrNull(last_irrigation.at) && strOrNull(last_irrigation.name))) return null;
  const parsedProblems = problems.filter((p): p is PlantProblem => isRecord(p) && typeof p.role === "string" && typeof p.kind === "string").map(p => ({ role: p.role, kind: p.kind }));
  if (parsedProblems.length !== problems.length) return null;
  const parsedRoles: Partial<Record<ReadingRole, RoleReading>> = {};
  for (const [role, value] of Object.entries(roles)) {
    if (!isReadingRole(role)) continue;
    const reading = parseReading(value);
    if (!reading) return null;
    parsedRoles[role] = reading;
  }
  return { plant_id, revision, lifecycle_state, status, problems: parsedProblems, roles: parsedRoles, last_watered_at, image: image === null ? null : { id: (image as { id: string }).id }, care: parsedCare, rest_period: parsedRest, resting, snoozed_until: (snoozed_until ?? null) as string | null, winter: parsedWinter, ...(last_irrigation ? { last_irrigation: last_irrigation as { at: string; name: string | null } } : {}), ...(moisture_rest === undefined ? {} : { moisture_rest: moisture_rest as unknown as MoistureRest }) };
}

// ---- Chip and reason text ----

const KIND_LABELS: Record<string, MessageKey> = {
  unexpected_wet: "problem_kind.unexpected_wet",
  unexpected_dry: "problem_kind.unexpected_dry",
  too_cold: "problem_kind.too_cold",
  too_hot: "problem_kind.too_hot",
  too_dry: "problem_kind.too_dry",
  too_humid: "problem_kind.too_humid",
  low_light: "problem_kind.low_light",
  low_conductivity: "problem_kind.low_conductivity",
  high_conductivity: "problem_kind.high_conductivity",
  high_co2: "problem_kind.high_co2",
  battery_low: "problem_kind.battery_low",
};
const SOIL_KIND_LABELS: Record<string, MessageKey> = { too_cold: "problem_kind.soil_too_cold", too_hot: "problem_kind.soil_too_hot" };

// The chip names the most urgent issue: the status itself, or for `problem`
// the specific issue ("Too little light"). Further issues become "+N".
export function chipText(l: Localizer, overview: PlantOverview): { label: string; more: number } {
  const first = overview.problems[0];
  const more = overview.status === "healthy" || overview.status === "paused" ? 0 : Math.max(0, overview.problems.length - 1);
  if (overview.status === "problem" && first) {
    const key = (first.role === "soil_temperature" ? SOIL_KIND_LABELS[first.kind] : undefined) ?? KIND_LABELS[first.kind];
    return { label: key ? l.t(key) : statusLabel(l, "problem"), more };
  }
  // The moisture sensors may report fine; only the main sensor is not chosen.
  if (overview.status === "stale" && first?.kind === "no_main_sensor") {
    return { label: l.t("plant_status.no_main_sensor"), more };
  }
  return { label: statusLabel(l, overview.status), more };
}

function valueText(l: Localizer, reading: RoleReading | undefined): string | null {
  if (reading?.water_state) return l.t(`water.${reading.water_state}`);
  return reading && reading.value !== null ? formatValue(l, reading.value, reading.unit) : null;
}

// One plain sentence per issue, for example "Soil moisture 34% is below the
// minimum of 60%". Issues without enough data fall back to a short phrase.
export function problemReason(l: Localizer, overview: PlantOverview, problem: PlantProblem, now?: number): string {
  const role = isReadingRole(problem.role) ? problem.role : null;
  const reading = role ? overview.roles[role] : undefined;
  const name = role ? readingLabel(l, role) : problem.role;
  const value = valueText(l, reading);
  const limit = (bound: number | null | undefined) => bound === null || bound === undefined || !reading ? null : formatValue(l, bound, reading.unit);
  // An alert turns on past a bound and stays on until the reading gets back to
  // the clear value, a little inside the bound. While the reading is no longer
  // past the bound, the sentence names the clear value instead.
  const clearing = (side: "min" | "max"): string | null => {
    const bound = reading?.range[side];
    if (!reading || reading.value === null || !value || bound === null || bound === undefined) return null;
    const past = side === "min" ? reading.value < bound : reading.value > bound;
    // A reading that only rounds to the bound would read "15% is below 15%".
    if (past && value !== limit(bound)) return null;
    const clear = limit(reading.clear[side]);
    return clear ? l.t("reason.turns_off_at", { role: name, value, limit: clear }) : l.t("reason.outside_target", { role: name });
  };
  switch (problem.kind) {
    case "unexpected_dry":
    case "unexpected_wet":
      return l.t(`problem_kind.${problem.kind}`);
    case "stale":
      return reading?.last_reported
        ? l.t("reason.stale", { role: name, age: relativeTime(l, reading.last_reported, now) })
        : l.t("reason.not_reporting", { role: name });
    case "unavailable":
      return l.t("reason.not_reporting", { role: name });
    case "no_main_sensor":
      return l.t("reason.no_main_sensor", { role: name });
    case "no_sensors":
      return l.t("reason.no_sensors");
    case "low_light": {
      const min = limit(reading?.range.min);
      return clearing("min") ?? (value && min ? l.t("reason.low_light", { value, limit: min }) : l.t("problem_kind.low_light"));
    }
    case "battery_low":
      return value ? l.t("reason.battery_low", { value }) : l.t("problem_kind.battery_low");
  }
  const direction = ["needs_water", "too_cold", "too_dry", "low_conductivity"].includes(problem.kind) ? "low"
    : ["too_wet", "too_hot", "too_humid", "high_conductivity", "high_co2"].includes(problem.kind) ? "high" : null;
  if (direction === "low") {
    const min = limit(reading?.range.min);
    if (value && min) return clearing("min") ?? l.t("reason.below_min", { role: name, value, limit: min });
  }
  if (direction === "high") {
    const max = limit(reading?.range.max);
    if (value && max) return clearing("max") ?? l.t("reason.above_max", { role: name, value, limit: max });
  }
  return l.t("reason.outside_target", { role: name });
}

// The card shows up to two issues; the plant page lists all of them.
export function cardReason(l: Localizer, overview: PlantOverview, now?: number): string {
  if (overview.status === "healthy" || overview.status === "paused" || overview.status === "no_sensors") return "";
  return overview.problems.slice(0, 2).map(p => problemReason(l, overview, p, now)).join(" · ");
}

// When the plant last got water by hand or by irrigation. An entry an
// automation logs with a run has the time of the run, which then counts.
export function lastWatering(overview: Pick<PlantOverview, "last_watered_at" | "last_irrigation"> | undefined): { at: string | null; irrigation: boolean } {
  const hand = overview?.last_watered_at ?? null; const run = overview?.last_irrigation;
  return run && (!hand || Date.parse(run.at) >= Date.parse(hand)) ? { at: run.at, irrigation: true } : { at: hand, irrigation: false };
}
export function wateredText(l: Localizer, lastWateredAt: string | null, now: number = Date.now(), irrigation = false): string {
  if (irrigation && lastWateredAt) return l.t("irrigation.watered", { age: relativeTime(l, lastWateredAt, now) });
  if (!lastWateredAt) return l.t("card.never_watered");
  const at = Date.parse(lastWateredAt);
  if (Number.isFinite(at) && Math.abs(now - at) < 60_000) return l.t("card.watered_just_now");
  return l.t("card.watered", { age: relativeTime(l, lastWateredAt, now) });
}

// Other roles in a fixed order, after soil moisture.
export function secondaryReadings(overview: PlantOverview): [ReadingRole, RoleReading][] {
  return (Object.keys(ROLE_META) as ReadingRole[])
    .filter(role => role !== "moisture" && overview.roles[role])
    .map(role => [role, overview.roles[role]!]);
}

// ---- Filtering, search and sorting ----

export type OverviewFilter = "all" | "water" | "problems" | "sensors" | "care";
// "care" lists plants with a care task due today or overdue. Care never changes
// a plant's status, so it is a filter of its own.
export const OVERVIEW_FILTERS: readonly OverviewFilter[] = ["all", "water", "problems", "sensors", "care"];
// A snoozed plant keeps its real status but leaves every attention filter, so
// the tiles count only plants whose alerts are on.
export function matchesFilter(filter: OverviewFilter, status: PlantStatus | undefined, careDue = false, snoozed = false): boolean {
  if (filter === "all") return true;
  if (snoozed) return false;
  switch (filter) {
    case "care": return careDue;
    case "water": return status === "needs_water";
    case "problems": return status === "too_wet" || status === "problem";
    case "sensors": return status === "stale" || status === "no_sensors";
  }
}

export type OverviewSort = "attention" | "name" | "area";
export const OVERVIEW_SORTS: readonly OverviewSort[] = ["attention", "name", "area"];

export interface OverviewItem {
  id: string;
  name: string;
  areaName: string | null;
  status: PlantStatus | undefined;
  // The plant's alerts are snoozed right now.
  snoozed?: boolean;
  // Name, area, species, category and tags for search.
  searchText: string;
}

export function matchesSearch(item: OverviewItem, query: string): boolean {
  const q = query.trim().toLocaleLowerCase();
  return !q || item.searchText.toLocaleLowerCase().includes(q);
}

const byName = (a: OverviewItem, b: OverviewItem) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" });

// A snoozed plant sorts like a healthy one, so it never comes first as needing attention.
const attentionStatus = (item: OverviewItem): PlantStatus => item.snoozed && item.status !== "paused" ? "healthy" : item.status ?? "healthy";

export function sortItems<T extends OverviewItem>(items: readonly T[], sort: OverviewSort): T[] {
  const sorted = [...items];
  if (sort === "attention") sorted.sort((a, b) => compareStatus(attentionStatus(a), attentionStatus(b)) || byName(a, b));
  else sorted.sort(byName);
  return sorted;
}

// Area groups in name order; plants without an area come last.
export function groupByArea<T extends OverviewItem>(items: readonly T[]): { area: string | null; items: T[] }[] {
  const groups = new Map<string | null, T[]>();
  for (const item of sortItems(items, "name")) groups.set(item.areaName, [...(groups.get(item.areaName) ?? []), item]);
  return [...groups.entries()]
    .sort(([a], [b]) => a === null ? 1 : b === null ? -1 : a.localeCompare(b, undefined, { sensitivity: "base" }))
    .map(([area, grouped]) => ({ area, items: grouped }));
}
