import { temperatureLimits } from "./temperature.js";
import { ENGLISH, isMessageKey } from "./localize.js";
import type { Localizer, MessageKey } from "./localize.js";
import type { HADevice, HAEntity, HAState, MoistureInput, MoistureRoleConfig, PlantPlacement, PlantRecord, PlantSpecies, RoleSourceConfig, RoleSourceInput, SensorSource, SpeciesSnapshot } from "./types.js";
import { withinChars } from "./text.js";

export const keys = ["min", "target", "max"] as const;
export const builtin = { min: 15, target: 35, max: 55 };
// The placements to choose from. "covered_outdoor" from earlier versions stays
// stored and shows as outdoors with the rain question answered "no".
export const placements = ["indoor", "greenhouse", "shed", "balcony", "outdoor", "dormant_storage"];
export const shownPlacement = (mode: string): string => mode === "covered_outdoor" ? "outdoor" : mode;
// Placements that can have a roof or not, so the plant's settings ask.
export const asksForRain = (mode: string | undefined): boolean => mode !== undefined && ["balcony", "outdoor"].includes(shownPlacement(mode));
export type RainReach = "open" | "covered" | "unknown";
// Whether rain reaches the plant, from its stored placement. The only place
// that reads the stored values for it; gives the same answers as rain_reach()
// in models.py.
export function rainReach(placement: PlantPlacement | null): RainReach {
  if (!placement) return "unknown";
  const rain = placement.rain_exposure;
  switch (placement.mode) {
    case "indoor": case "greenhouse": case "shed": case "dormant_storage": return "covered";
    case "outdoor": return rain === "none" ? "covered" : "open";
    case "covered_outdoor": return rain === "full" ? "open" : "covered";
    case "balcony": return rain === "full" ? "open" : rain === "none" ? "covered" : "unknown";
    default: return "unknown";
  }
}
// The placement after choosing another one: the rain question starts over,
// sun exposure and container stay.
export function movedTo(placement: PlantPlacement | null, mode: string): PlantPlacement | null {
  return mode ? { mode, exposure: placement?.exposure ?? null, rain_exposure: null, container: placement?.container ?? null } : null;
}
// The stored rain exposure for an answer to "Does rain reach it?".
export const rainExposure = (reach: "open" | "covered"): string => reach === "open" ? "full" : "none";
// Whether a sudden rise of the soil moisture logs a watering: the plant's own
// choice, or else on where rain can't reach the plant.
export function detectsWaterings(choice: boolean | null | undefined, placement: PlantPlacement | null): boolean {
  return typeof choice === "boolean" ? choice : rainReach(placement) === "covered";
}
// The non-moisture problem binaries surfaced by the read-only diagnostics section.
// Moisture problems (needs_water, too_wet, sensor_stale) are already summarized
// in the detail header; this list intentionally excludes them so both places
// stay unambiguous.
export const PROBLEM_BINARY_ROLES = [
  "temperature_stress",
  "humidity_stress",
  "soil_temperature_stress",
  "co2_stress",
  "low_light",
  "low_battery",
  "conductivity_stress",
] as const;
export type ProblemBinaryRole = typeof PROBLEM_BINARY_ROLES[number];
// Human-readable label for a role key that may appear in a
// `smart_plants/plants/health` reply's `contributors` / `configured` lists.
// Unknown future roles fall back to their key with spaces.
export function contributorLabel(role: string, l: Localizer = ENGLISH): string {
  const key = `section.health_contributor.${role}`;
  return isMessageKey(key) ? l.t(key) : role.replaceAll("_", " ");
}
// Plain-language gloss per confidence label; text-only signalling.
export function confidenceGloss(label: string, l: Localizer = ENGLISH): string {
  const key = `section.confidence_${label}`;
  return l.t(isMessageKey(key) ? key : "section.confidence_other");
}
export function confidenceLabel(label: string, l: Localizer = ENGLISH): string {
  const key = `section.confidence_label_${label}`;
  return isMessageKey(key) ? l.t(key) : label;
}
export function problemLabel(role: ProblemBinaryRole, l: Localizer = ENGLISH): string {
  return l.t(`problem.${role}`);
}
export type ProblemStatus = "on" | "off" | "unavailable" | "not_configured";
export interface ProblemBinaryReading {
  role: ProblemBinaryRole;
  label: string;
  status: ProblemStatus;
  reason: string | null;
}
// Effective threshold attributes each non-moisture problem binary exposes. The
// diagnostics section surfaces these read-only. Overrides (storage minor 8/9)
// are applied backend-side so `value` already reflects the effective (built-in
// or overridden) threshold.
export interface ThresholdSpec { key: string; label: MessageKey; unit: string }
export const THRESHOLD_SPECS: Record<ProblemBinaryRole, readonly ThresholdSpec[]> = {
  temperature_stress: [
    { key: "cold_threshold_celsius", label: "threshold_label.cold_threshold", unit: "°C" },
    { key: "cold_clear_celsius", label: "threshold_label.cold_clear", unit: "°C" },
    { key: "hot_clear_celsius", label: "threshold_label.hot_clear", unit: "°C" },
    { key: "hot_threshold_celsius", label: "threshold_label.hot_threshold", unit: "°C" },
  ],
  humidity_stress: [
    { key: "dry_threshold_percent", label: "threshold_label.dry_threshold", unit: "%" },
    { key: "dry_clear_percent", label: "threshold_label.dry_clear", unit: "%" },
    { key: "damp_clear_percent", label: "threshold_label.damp_clear", unit: "%" },
    { key: "damp_threshold_percent", label: "threshold_label.damp_threshold", unit: "%" },
  ],
  soil_temperature_stress: [
    { key: "cold_threshold_celsius", label: "threshold_label.cold_threshold", unit: "°C" },
    { key: "cold_clear_celsius", label: "threshold_label.cold_clear", unit: "°C" },
    { key: "hot_clear_celsius", label: "threshold_label.hot_clear", unit: "°C" },
    { key: "hot_threshold_celsius", label: "threshold_label.hot_threshold", unit: "°C" },
  ],
  co2_stress: [
    { key: "threshold_ppm", label: "threshold_label.high_threshold", unit: "ppm" },
    { key: "clear_ppm", label: "threshold_label.high_clear", unit: "ppm" },
  ],
  low_light: [
    { key: "target_lux", label: "threshold_label.target", unit: "lx" },
    { key: "clear_lux", label: "threshold_label.clear", unit: "lx" },
  ],
  low_battery: [
    { key: "threshold_percent", label: "threshold_label.low_threshold", unit: "%" },
    { key: "clear_percent", label: "threshold_label.low_clear", unit: "%" },
  ],
  conductivity_stress: [
    { key: "low_threshold_micro_siemens_per_cm", label: "threshold_label.low_threshold", unit: "µS/cm" },
    { key: "low_clear_micro_siemens_per_cm", label: "threshold_label.low_clear", unit: "µS/cm" },
    { key: "high_clear_micro_siemens_per_cm", label: "threshold_label.high_clear", unit: "µS/cm" },
    { key: "high_threshold_micro_siemens_per_cm", label: "threshold_label.high_threshold", unit: "µS/cm" },
  ],
};
export interface ThresholdReading { key: string; label: string; unit: string; value: number | null }
// Built-in defaults used to merge inherited (null / blank) overrides for the
// temperature_stress threshold-editing surface. Kept in one place with the
// backend temperature-stress threshold rules.
export const TEMPERATURE_STRESS_BUILTIN_DEFAULTS: Record<string, number> = {
  cold_threshold_celsius: 10.0,
  cold_clear_celsius: 12.0,
  hot_clear_celsius: 32.0,
  hot_threshold_celsius: 35.0,
};
export const TEMPERATURE_STRESS_KEYS = ["cold_threshold_celsius", "cold_clear_celsius", "hot_clear_celsius", "hot_threshold_celsius"] as const;
export type TemperatureStressKey = typeof TEMPERATURE_STRESS_KEYS[number];
export type TemperatureStressInput = Record<TemperatureStressKey, string>;
const _TEMP_LOW = -40.0;
const _TEMP_HIGH = 80.0;
const _TEMP_MIN_HYST = 0.5;
const _TEMP_MIN_STABLE = 1.0;
function _roundHalfUpOneDecimal(value: number): number {
  return value >= 0 ? Math.floor(value * 10 + 0.5) / 10 : -(Math.floor(-value * 10 + 0.5) / 10);
}
// Parse a text input to null (blank = inherit) or a validated one-decimal number in the accepted range.
export function parseTemperatureStressField(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return "invalid";
  const rounded = _roundHalfUpOneDecimal(n);
  if (rounded < _TEMP_LOW || rounded > _TEMP_HIGH) return "invalid";
  return rounded;
}
// Validate an entire override map for temperature_stress and return the WebSocket
// payload (all four keys, number | null) plus an inline error string if invalid.
// `defaults` are the role's inherited values: built-in, or from the species.
export function validateTemperatureStressOverrides(input: TemperatureStressInput, l: Localizer = ENGLISH, defaults: Record<string, number> = TEMPERATURE_STRESS_BUILTIN_DEFAULTS): { values: Record<TemperatureStressKey, number | null>; error: string | null } {
  const parsed: Partial<Record<TemperatureStressKey, number | null>> = {};
  for (const key of TEMPERATURE_STRESS_KEYS) {
    const result = parseTemperatureStressField(input[key]);
    if (result === "invalid") return { values: {} as Record<TemperatureStressKey, number | null>, error: l.t("threshold_error.temperature_stress", temperatureLimits(l, false)) };
    parsed[key] = result;
  }
  const values = parsed as Record<TemperatureStressKey, number | null>;
  const eff = (k: TemperatureStressKey) => values[k] ?? defaults[k]!;
  const ct = eff("cold_threshold_celsius"), cc = eff("cold_clear_celsius"), hc = eff("hot_clear_celsius"), ht = eff("hot_threshold_celsius");
  if (!(ct < cc && cc < hc && hc < ht) || cc - ct < _TEMP_MIN_HYST || ht - hc < _TEMP_MIN_HYST || hc - cc < _TEMP_MIN_STABLE) {
    return { values, error: l.t("threshold_error.temperature_stress", temperatureLimits(l, false)) };
  }
  return { values, error: null };
}
// Seed the sub-form from the persisted overrides on TemperatureConfig (null = blank).
export function temperatureStressInput(persisted: Partial<Record<TemperatureStressKey, number | null>> | null | undefined): TemperatureStressInput {
  const out: TemperatureStressInput = { cold_threshold_celsius: "", cold_clear_celsius: "", hot_clear_celsius: "", hot_threshold_celsius: "" };
  if (!persisted) return out;
  for (const key of TEMPERATURE_STRESS_KEYS) {
    const v = persisted[key];
    out[key] = v === null || v === undefined ? "" : String(v);
  }
  return out;
}
// Humidity stress overrides, mirroring the temperature helpers with the
// backend humidity validator's bounds/hysteresis/stable-band rules.
export const HUMIDITY_STRESS_BUILTIN_DEFAULTS: Record<string, number> = {
  dry_threshold_percent: 25.0,
  dry_clear_percent: 30.0,
  damp_clear_percent: 80.0,
  damp_threshold_percent: 85.0,
};
export const HUMIDITY_STRESS_KEYS = ["dry_threshold_percent", "dry_clear_percent", "damp_clear_percent", "damp_threshold_percent"] as const;
export type HumidityStressKey = typeof HUMIDITY_STRESS_KEYS[number];
export type HumidityStressInput = Record<HumidityStressKey, string>;
const _HUM_LOW = 0.0;
const _HUM_HIGH = 100.0;
const _HUM_MIN_HYST = 1.0;
const _HUM_MIN_STABLE = 5.0;
export function parseHumidityStressField(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return "invalid";
  const rounded = _roundHalfUpOneDecimal(n);
  if (rounded < _HUM_LOW || rounded > _HUM_HIGH) return "invalid";
  return rounded;
}
export function validateHumidityStressOverrides(input: HumidityStressInput, l: Localizer = ENGLISH, defaults: Record<string, number> = HUMIDITY_STRESS_BUILTIN_DEFAULTS): { values: Record<HumidityStressKey, number | null>; error: string | null } {
  const parsed: Partial<Record<HumidityStressKey, number | null>> = {};
  for (const key of HUMIDITY_STRESS_KEYS) {
    const result = parseHumidityStressField(input[key]);
    if (result === "invalid") return { values: {} as Record<HumidityStressKey, number | null>, error: l.t("threshold_error.humidity_stress") };
    parsed[key] = result;
  }
  const values = parsed as Record<HumidityStressKey, number | null>;
  const eff = (k: HumidityStressKey) => values[k] ?? defaults[k]!;
  const dt = eff("dry_threshold_percent"), dc = eff("dry_clear_percent"), pc = eff("damp_clear_percent"), pt = eff("damp_threshold_percent");
  if (!(dt < dc && dc < pc && pc < pt) || dc - dt < _HUM_MIN_HYST || pt - pc < _HUM_MIN_HYST || pc - dc < _HUM_MIN_STABLE) {
    return { values, error: l.t("threshold_error.humidity_stress") };
  }
  return { values, error: null };
}
// The thresholds a provider species supplies, derived as roles.py does: the
// end of a range is where a problem starts, and the value where it clears
// keeps the built-in gap on that side. A manual species supplies none.
export function speciesStressDefaults(snapshot: SpeciesSnapshot): { temperature: Record<string, number>; humidity: Record<string, number> } {
  const temperature: Record<string, number> = {}; const humidity: Record<string, number> = {};
  if (snapshot.source_status !== "provider") return { temperature, humidity };
  const t = TEMPERATURE_STRESS_BUILTIN_DEFAULTS; const h = HUMIDITY_STRESS_BUILTIN_DEFAULTS;
  if (typeof snapshot.min_temperature === "number") Object.assign(temperature, { cold_threshold_celsius: snapshot.min_temperature, cold_clear_celsius: snapshot.min_temperature + t.cold_clear_celsius! - t.cold_threshold_celsius! });
  if (typeof snapshot.max_temperature === "number") Object.assign(temperature, { hot_threshold_celsius: snapshot.max_temperature, hot_clear_celsius: snapshot.max_temperature - (t.hot_threshold_celsius! - t.hot_clear_celsius!) });
  const range = snapshot.threshold_defaults.humidity;
  if (typeof range?.min === "number") Object.assign(humidity, { dry_threshold_percent: range.min, dry_clear_percent: range.min + h.dry_clear_percent! - h.dry_threshold_percent! });
  if (typeof range?.max === "number") Object.assign(humidity, { damp_threshold_percent: range.max, damp_clear_percent: range.max - (h.damp_threshold_percent! - h.damp_clear_percent!) });
  return { temperature, humidity };
}
// The species ranges a plant can't take: with its own values, or on their
// own, they don't make a valid range, so the reading keeps the built-in
// values, as the backend does. `plant` is null for a plant not created yet.
export function speciesRangesNotApplied(snapshot: SpeciesSnapshot, plant: PlantRecord | null): ("temperature" | "humidity")[] {
  const derived = speciesStressDefaults(snapshot);
  const own = (role: string, keys: readonly string[]): Record<string, string> => {
    const raw = plant?.roles?.[role];
    const overrides = raw && typeof raw === "object" ? (raw as Record<string, unknown>)["stress_threshold_overrides"] : undefined;
    return Object.fromEntries(keys.map(key => { const value = overrides && typeof overrides === "object" ? (overrides as Record<string, unknown>)[key] : undefined; return [key, typeof value === "number" ? String(value) : ""]; }));
  };
  const out: ("temperature" | "humidity")[] = [];
  if (Object.keys(derived.temperature).length && validateTemperatureStressOverrides(own("temperature", TEMPERATURE_STRESS_KEYS) as TemperatureStressInput, ENGLISH, { ...TEMPERATURE_STRESS_BUILTIN_DEFAULTS, ...derived.temperature }).error) out.push("temperature");
  if (Object.keys(derived.humidity).length && validateHumidityStressOverrides(own("humidity", HUMIDITY_STRESS_KEYS) as HumidityStressInput, ENGLISH, { ...HUMIDITY_STRESS_BUILTIN_DEFAULTS, ...derived.humidity }).error) out.push("humidity");
  return out;
}
export function humidityStressInput(persisted: Partial<Record<HumidityStressKey, number | null>> | null | undefined): HumidityStressInput {
  const out: HumidityStressInput = { dry_threshold_percent: "", dry_clear_percent: "", damp_clear_percent: "", damp_threshold_percent: "" };
  if (!persisted) return out;
  for (const key of HUMIDITY_STRESS_KEYS) {
    const v = persisted[key];
    out[key] = v === null || v === undefined ? "" : String(v);
  }
  return out;
}
// Conductivity stress overrides, mirroring the temperature/humidity helpers
// with the backend conductivity validator's bounds/hysteresis/stable-band
// rules.
export const CONDUCTIVITY_STRESS_BUILTIN_DEFAULTS: Record<string, number> = {
  low_threshold_micro_siemens_per_cm: 350.0,
  low_clear_micro_siemens_per_cm: 500.0,
  high_clear_micro_siemens_per_cm: 1800.0,
  high_threshold_micro_siemens_per_cm: 2000.0,
};
export const CONDUCTIVITY_STRESS_KEYS = ["low_threshold_micro_siemens_per_cm", "low_clear_micro_siemens_per_cm", "high_clear_micro_siemens_per_cm", "high_threshold_micro_siemens_per_cm"] as const;
export type ConductivityStressKey = typeof CONDUCTIVITY_STRESS_KEYS[number];
export type ConductivityStressInput = Record<ConductivityStressKey, string>;
const _COND_LOW = 0.0;
const _COND_HIGH = 10000.0;
const _COND_MIN_HYST = 10.0;
const _COND_MIN_STABLE = 50.0;
export function parseConductivityStressField(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return "invalid";
  const rounded = _roundHalfUpOneDecimal(n);
  if (rounded < _COND_LOW || rounded > _COND_HIGH) return "invalid";
  return rounded;
}
export function validateConductivityStressOverrides(input: ConductivityStressInput, l: Localizer = ENGLISH): { values: Record<ConductivityStressKey, number | null>; error: string | null } {
  const parsed: Partial<Record<ConductivityStressKey, number | null>> = {};
  for (const key of CONDUCTIVITY_STRESS_KEYS) {
    const result = parseConductivityStressField(input[key]);
    if (result === "invalid") return { values: {} as Record<ConductivityStressKey, number | null>, error: l.t("threshold_error.conductivity_stress") };
    parsed[key] = result;
  }
  const values = parsed as Record<ConductivityStressKey, number | null>;
  const eff = (k: ConductivityStressKey) => values[k] ?? CONDUCTIVITY_STRESS_BUILTIN_DEFAULTS[k];
  const lt = eff("low_threshold_micro_siemens_per_cm"), lc = eff("low_clear_micro_siemens_per_cm"), hc = eff("high_clear_micro_siemens_per_cm"), ht = eff("high_threshold_micro_siemens_per_cm");
  if (!(lt < lc && lc < hc && hc < ht) || lc - lt < _COND_MIN_HYST || ht - hc < _COND_MIN_HYST || hc - lc < _COND_MIN_STABLE) {
    return { values, error: l.t("threshold_error.conductivity_stress") };
  }
  return { values, error: null };
}
export function conductivityStressInput(persisted: Partial<Record<ConductivityStressKey, number | null>> | null | undefined): ConductivityStressInput {
  const out: ConductivityStressInput = { low_threshold_micro_siemens_per_cm: "", low_clear_micro_siemens_per_cm: "", high_clear_micro_siemens_per_cm: "", high_threshold_micro_siemens_per_cm: "" };
  if (!persisted) return out;
  for (const key of CONDUCTIVITY_STRESS_KEYS) {
    const v = persisted[key];
    out[key] = v === null || v === undefined ? "" : String(v);
  }
  return out;
}
// CO2 stress overrides — the only integer editor. Two keys, ordering
// clear_ppm < threshold_ppm, per-side hysteresis >= 100 ppm, bounds 0..10000.
// Rounded half-away-from-zero to integer, matching the accepted backend
// require_co2_stress_threshold validator.
export const CO2_STRESS_BUILTIN_DEFAULTS: Record<string, number> = {
  threshold_ppm: 5000,
  clear_ppm: 4000,
};
export const CO2_STRESS_KEYS = ["threshold_ppm", "clear_ppm"] as const;
export type Co2StressKey = typeof CO2_STRESS_KEYS[number];
export type Co2StressInput = Record<Co2StressKey, string>;
const _CO2_LOW = 0;
const _CO2_HIGH = 10000;
const _CO2_MIN_HYST = 100;
function _roundHalfUpInt(value: number): number {
  return value >= 0 ? Math.floor(value + 0.5) : -Math.floor(-value + 0.5);
}
export function parseCo2StressField(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return "invalid";
  const rounded = _roundHalfUpInt(n);
  if (rounded < _CO2_LOW || rounded > _CO2_HIGH) return "invalid";
  return rounded;
}
export function validateCo2StressOverrides(input: Co2StressInput, l: Localizer = ENGLISH): { values: Record<Co2StressKey, number | null>; error: string | null } {
  const parsed: Partial<Record<Co2StressKey, number | null>> = {};
  for (const key of CO2_STRESS_KEYS) {
    const result = parseCo2StressField(input[key]);
    if (result === "invalid") return { values: {} as Record<Co2StressKey, number | null>, error: l.t("threshold_error.co2_stress") };
    parsed[key] = result;
  }
  const values = parsed as Record<Co2StressKey, number | null>;
  const eff = (k: Co2StressKey) => values[k] ?? CO2_STRESS_BUILTIN_DEFAULTS[k];
  const clear = eff("clear_ppm"), threshold = eff("threshold_ppm");
  if (!(clear < threshold) || threshold - clear < _CO2_MIN_HYST) {
    return { values, error: l.t("threshold_error.co2_stress") };
  }
  return { values, error: null };
}
export function co2StressInput(persisted: Partial<Record<Co2StressKey, number | null>> | null | undefined): Co2StressInput {
  const out: Co2StressInput = { threshold_ppm: "", clear_ppm: "" };
  if (!persisted) return out;
  for (const key of CO2_STRESS_KEYS) {
    const v = persisted[key];
    out[key] = v === null || v === undefined ? "" : String(v);
  }
  return out;
}
// Soil-temperature stress overrides mirror the ambient temperature helpers with
// the soil-specific [-20.0, 60.0] °C physical bound; per-side hysteresis ≥ 0.5 °C, stable band
// ≥ 1.0 °C. Built-in defaults 10.0 / 12.0 / 32.0 / 35.0 °C.
export const SOIL_TEMPERATURE_STRESS_BUILTIN_DEFAULTS: Record<string, number> = {
  cold_threshold_celsius: 10.0,
  cold_clear_celsius: 12.0,
  hot_clear_celsius: 32.0,
  hot_threshold_celsius: 35.0,
};
export const SOIL_TEMPERATURE_STRESS_KEYS = ["cold_threshold_celsius", "cold_clear_celsius", "hot_clear_celsius", "hot_threshold_celsius"] as const;
export type SoilTemperatureStressKey = typeof SOIL_TEMPERATURE_STRESS_KEYS[number];
export type SoilTemperatureStressInput = Record<SoilTemperatureStressKey, string>;
const _SOIL_TEMP_LOW = -20.0;
const _SOIL_TEMP_HIGH = 60.0;
const _SOIL_TEMP_MIN_HYST = 0.5;
const _SOIL_TEMP_MIN_STABLE = 1.0;
export function parseSoilTemperatureStressField(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return "invalid";
  const rounded = _roundHalfUpOneDecimal(n);
  if (rounded < _SOIL_TEMP_LOW || rounded > _SOIL_TEMP_HIGH) return "invalid";
  return rounded;
}
export function validateSoilTemperatureStressOverrides(input: SoilTemperatureStressInput, l: Localizer = ENGLISH): { values: Record<SoilTemperatureStressKey, number | null>; error: string | null } {
  const parsed: Partial<Record<SoilTemperatureStressKey, number | null>> = {};
  for (const key of SOIL_TEMPERATURE_STRESS_KEYS) {
    const result = parseSoilTemperatureStressField(input[key]);
    if (result === "invalid") return { values: {} as Record<SoilTemperatureStressKey, number | null>, error: l.t("threshold_error.soil_temperature_stress", temperatureLimits(l, true)) };
    parsed[key] = result;
  }
  const values = parsed as Record<SoilTemperatureStressKey, number | null>;
  const eff = (k: SoilTemperatureStressKey) => values[k] ?? SOIL_TEMPERATURE_STRESS_BUILTIN_DEFAULTS[k];
  const ct = eff("cold_threshold_celsius"), cc = eff("cold_clear_celsius"), hc = eff("hot_clear_celsius"), ht = eff("hot_threshold_celsius");
  if (!(ct < cc && cc < hc && hc < ht) || cc - ct < _SOIL_TEMP_MIN_HYST || ht - hc < _SOIL_TEMP_MIN_HYST || hc - cc < _SOIL_TEMP_MIN_STABLE) {
    return { values, error: l.t("threshold_error.soil_temperature_stress", temperatureLimits(l, true)) };
  }
  return { values, error: null };
}
export function soilTemperatureStressInput(persisted: Partial<Record<SoilTemperatureStressKey, number | null>> | null | undefined): SoilTemperatureStressInput {
  const out: SoilTemperatureStressInput = { cold_threshold_celsius: "", cold_clear_celsius: "", hot_clear_celsius: "", hot_threshold_celsius: "" };
  if (!persisted) return out;
  for (const key of SOIL_TEMPERATURE_STRESS_KEYS) {
    const v = persisted[key];
    out[key] = v === null || v === undefined ? "" : String(v);
  }
  return out;
}
// Low-battery overrides — integer, two keys, LOW-stress ordering
// threshold_percent < clear_percent (on when <= threshold, clear when >= clear),
// per-side hysteresis >= 1 %, physical bound [0, 100] %. Rounded half-away-from-zero
// to integer, matching the accepted backend require_low_battery_threshold validator.
export const LOW_BATTERY_STRESS_BUILTIN_DEFAULTS: Record<string, number> = {
  threshold_percent: 20,
  clear_percent: 25,
};
export const LOW_BATTERY_STRESS_KEYS = ["threshold_percent", "clear_percent"] as const;
export type LowBatteryStressKey = typeof LOW_BATTERY_STRESS_KEYS[number];
export type LowBatteryStressInput = Record<LowBatteryStressKey, string>;
const _LOW_BATTERY_LOW = 0;
const _LOW_BATTERY_HIGH = 100;
const _LOW_BATTERY_MIN_HYST = 1;
export function parseLowBatteryField(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return "invalid";
  const rounded = _roundHalfUpInt(n);
  if (rounded < _LOW_BATTERY_LOW || rounded > _LOW_BATTERY_HIGH) return "invalid";
  return rounded;
}
export function validateLowBatteryOverrides(input: LowBatteryStressInput, l: Localizer = ENGLISH): { values: Record<LowBatteryStressKey, number | null>; error: string | null } {
  const parsed: Partial<Record<LowBatteryStressKey, number | null>> = {};
  for (const key of LOW_BATTERY_STRESS_KEYS) {
    const result = parseLowBatteryField(input[key]);
    if (result === "invalid") return { values: {} as Record<LowBatteryStressKey, number | null>, error: l.t("threshold_error.low_battery") };
    parsed[key] = result;
  }
  const values = parsed as Record<LowBatteryStressKey, number | null>;
  const eff = (k: LowBatteryStressKey) => values[k] ?? LOW_BATTERY_STRESS_BUILTIN_DEFAULTS[k];
  const threshold = eff("threshold_percent"), clear = eff("clear_percent");
  if (!(threshold < clear) || clear - threshold < _LOW_BATTERY_MIN_HYST) {
    return { values, error: l.t("threshold_error.low_battery") };
  }
  return { values, error: null };
}
export function lowBatteryInput(persisted: Partial<Record<LowBatteryStressKey, number | null>> | null | undefined): LowBatteryStressInput {
  const out: LowBatteryStressInput = { threshold_percent: "", clear_percent: "" };
  if (!persisted) return out;
  for (const key of LOW_BATTERY_STRESS_KEYS) {
    const v = persisted[key];
    out[key] = v === null || v === undefined ? "" : String(v);
  }
  return out;
}
// Low-light overrides — one decimal, two keys, LOW-light ordering
// target_lux < clear_lux (on when <= target, clear when >= clear), per-side
// hysteresis clear_lux - target_lux >= 10.0 lx, physical bound [0.0, 200000.0] lx.
// Rounded half-away-from-zero to one decimal, matching the accepted backend
// require_low_light_threshold validator.
export const LOW_LIGHT_STRESS_BUILTIN_DEFAULTS: Record<string, number> = {
  target_lux: 500.0,
  clear_lux: 700.0,
};
export const LOW_LIGHT_STRESS_KEYS = ["target_lux", "clear_lux"] as const;
export type LowLightStressKey = typeof LOW_LIGHT_STRESS_KEYS[number];
export type LowLightStressInput = Record<LowLightStressKey, string>;
const _LOW_LIGHT_LOW = 0.0;
const _LOW_LIGHT_HIGH = 200000.0;
const _LOW_LIGHT_MIN_HYST = 10.0;
export function parseLowLightField(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return "invalid";
  const rounded = _roundHalfUpOneDecimal(n);
  if (rounded < _LOW_LIGHT_LOW || rounded > _LOW_LIGHT_HIGH) return "invalid";
  return rounded;
}
export function validateLowLightOverrides(input: LowLightStressInput, l: Localizer = ENGLISH): { values: Record<LowLightStressKey, number | null>; error: string | null } {
  const parsed: Partial<Record<LowLightStressKey, number | null>> = {};
  for (const key of LOW_LIGHT_STRESS_KEYS) {
    const result = parseLowLightField(input[key]);
    if (result === "invalid") return { values: {} as Record<LowLightStressKey, number | null>, error: l.t("threshold_error.low_light") };
    parsed[key] = result;
  }
  const values = parsed as Record<LowLightStressKey, number | null>;
  const eff = (k: LowLightStressKey) => values[k] ?? LOW_LIGHT_STRESS_BUILTIN_DEFAULTS[k];
  const target = eff("target_lux"), clear = eff("clear_lux");
  if (!(target < clear) || clear - target < _LOW_LIGHT_MIN_HYST) {
    return { values, error: l.t("threshold_error.low_light") };
  }
  return { values, error: null };
}
export function lowLightInput(persisted: Partial<Record<LowLightStressKey, number | null>> | null | undefined): LowLightStressInput {
  const out: LowLightStressInput = { target_lux: "", clear_lux: "" };
  if (!persisted) return out;
  for (const key of LOW_LIGHT_STRESS_KEYS) {
    const v = persisted[key];
    out[key] = v === null || v === undefined ? "" : String(v);
  }
  return out;
}
// How the values of each threshold editor relate: from the lowest to the
// highest, with the smallest gap between neighbours. The validators above
// check the same rules; this names the fields that break them.
export interface ThresholdRule { readonly parse: (raw: string) => number | null | "invalid"; readonly steps: readonly (readonly [string, string, number])[] }
export const THRESHOLD_RULES: Partial<Record<ProblemBinaryRole, ThresholdRule>> = {
  temperature_stress: { parse: parseTemperatureStressField, steps: [["cold_threshold_celsius", "cold_clear_celsius", _TEMP_MIN_HYST], ["cold_clear_celsius", "hot_clear_celsius", _TEMP_MIN_STABLE], ["hot_clear_celsius", "hot_threshold_celsius", _TEMP_MIN_HYST]] },
  humidity_stress: { parse: parseHumidityStressField, steps: [["dry_threshold_percent", "dry_clear_percent", _HUM_MIN_HYST], ["dry_clear_percent", "damp_clear_percent", _HUM_MIN_STABLE], ["damp_clear_percent", "damp_threshold_percent", _HUM_MIN_HYST]] },
  conductivity_stress: { parse: parseConductivityStressField, steps: [["low_threshold_micro_siemens_per_cm", "low_clear_micro_siemens_per_cm", _COND_MIN_HYST], ["low_clear_micro_siemens_per_cm", "high_clear_micro_siemens_per_cm", _COND_MIN_STABLE], ["high_clear_micro_siemens_per_cm", "high_threshold_micro_siemens_per_cm", _COND_MIN_HYST]] },
  co2_stress: { parse: parseCo2StressField, steps: [["clear_ppm", "threshold_ppm", _CO2_MIN_HYST]] },
  soil_temperature_stress: { parse: parseSoilTemperatureStressField, steps: [["cold_threshold_celsius", "cold_clear_celsius", _SOIL_TEMP_MIN_HYST], ["cold_clear_celsius", "hot_clear_celsius", _SOIL_TEMP_MIN_STABLE], ["hot_clear_celsius", "hot_threshold_celsius", _SOIL_TEMP_MIN_HYST]] },
  low_battery: { parse: parseLowBatteryField, steps: [["threshold_percent", "clear_percent", _LOW_BATTERY_MIN_HYST]] },
  low_light: { parse: parseLowLightField, steps: [["target_lux", "clear_lux", _LOW_LIGHT_MIN_HYST]] },
};
// The fields a threshold editor's error is about: those with a value that is
// no number or out of bounds, else those of a pair that is too close or in the
// wrong order. A blank field of such a pair inherits its value, so only the
// other one is named.
export function invalidThresholdKeys(rule: ThresholdRule, input: Record<string, string>, defaults: Record<string, number>): string[] {
  const parsed = Object.fromEntries(Object.entries(input).map(([key, raw]) => [key, rule.parse(raw)]));
  const unreadable = Object.keys(parsed).filter(key => parsed[key] === "invalid");
  if (unreadable.length) return unreadable;
  const value = (key: string) => (parsed[key] ?? defaults[key]) as number;
  const invalid = new Set<string>();
  for (const [lower, upper, gap] of rule.steps) {
    if (value(upper) - value(lower) >= gap) continue;
    const own = [lower, upper].filter(key => parsed[key] !== null);
    for (const key of own.length ? own : [lower, upper]) invalid.add(key);
  }
  return Object.keys(input).filter(key => invalid.has(key));
}
export function effectiveThresholds(plant: PlantRecord, role: ProblemBinaryRole, entities: HAEntity[], states: Record<string, HAState>, l: Localizer = ENGLISH): ThresholdReading[] {
  const uniqueId = `smart_plants:${plant.id}:${role}`;
  const entry = entities.find(e => e.unique_id === uniqueId && e.platform === "smart_plants");
  if (!entry) return [];
  const state = states[entry.entity_id];
  if (!state) return [];
  return THRESHOLD_SPECS[role].map(spec => {
    const raw = state.attributes[spec.key];
    const value = typeof raw === "number" && Number.isFinite(raw) ? raw : null;
    return { key: spec.key, label: l.t(spec.label), unit: spec.unit, value };
  });
}
export function problemBinaries(plant: PlantRecord, entities: HAEntity[], states: Record<string, HAState>, l: Localizer = ENGLISH): ProblemBinaryReading[] {
  return PROBLEM_BINARY_ROLES.map(role => {
    const label = problemLabel(role, l);
    const uniqueId = `smart_plants:${plant.id}:${role}`;
    const entry = entities.find(e => e.unique_id === uniqueId && e.platform === "smart_plants");
    if (!entry) return { role, label, status: "not_configured" as ProblemStatus, reason: null };
    const state = states[entry.entity_id];
    if (!state || state.state === "unavailable" || state.state === "unknown") return { role, label, status: "unavailable" as ProblemStatus, reason: null };
    const status: ProblemStatus = state.state === "on" ? "on" : "off";
    const rawReason = state.attributes["reason"];
    const reason = typeof rawReason === "string" && rawReason.trim() ? rawReason : null;
    return { role, label, status, reason };
  });
}
// Default "Not updating after" windows, the same as the backend's: a day for
// every reading, seven days for the battery, whose level can stay the same
// for days.
export const DEFAULT_STALE_AFTER_SECONDS = 86400;
export const DEFAULT_BATTERY_STALE_AFTER_SECONDS = 604800;
export function emptyMoisture(): MoistureInput {
  return { sources: [], primary_entity_id: null, aggregation: "primary", stale_after_seconds: DEFAULT_STALE_AFTER_SECONDS, threshold_overrides: { min: null, target: null, max: null } };
}
export function moistureRole(plant: PlantRecord): MoistureRoleConfig | null {
  const m = plant.roles?.moisture;
  if (!m || !Array.isArray(m.sources) || m.sources.length > 32 || !m.sources.every(s => s && typeof s.entity_id === "string" && /^sensor\.[a-z0-9_]+$/.test(s.entity_id) && (s.registry_id === null || typeof s.registry_id === "string")) ||
      !["primary", "average", "min", "max"].includes(m.aggregation) || !Number.isInteger(m.stale_after_seconds) || m.stale_after_seconds < 60 || m.stale_after_seconds > 604800 ||
      !(m.primary_entity_id === null || m.sources.some(s => s.entity_id === m.primary_entity_id)) ||
      !keys.every(k => m.threshold_defaults?.[k] && Number.isInteger(m.threshold_defaults[k].value) && m.threshold_defaults[k].value >= 1 && m.threshold_defaults[k].value <= 99 && ["builtin", "provider"].includes(m.threshold_defaults[k].source) &&
        (m.threshold_defaults[k].provider === null || typeof m.threshold_defaults[k].provider === "string") && (m.threshold_defaults[k].provider_ref === null || typeof m.threshold_defaults[k].provider_ref === "string") &&
        (m.threshold_overrides?.[k] === null || Number.isInteger(m.threshold_overrides?.[k])))) return null;
  if (validateMoisture(m, Object.fromEntries(keys.map(k => [k, m.threshold_defaults[k].value])) as typeof builtin)) return null;
  if (keys.some(k => {
    const d = m.threshold_defaults[k];
    return d.source === "builtin" ? d.provider !== null || d.provider_ref !== null : !d.provider || !d.provider_ref;
  })) return null;
  return m;
}
export function moistureInput(m: MoistureRoleConfig): MoistureInput {
  return structuredClone({ sources: m.sources, primary_entity_id: m.primary_entity_id, aggregation: m.aggregation, stale_after_seconds: m.stale_after_seconds, threshold_overrides: m.threshold_overrides });
}
export function validateMoisture(m: MoistureInput, defaults: typeof builtin, l: Localizer = ENGLISH): string | null {
  if (m.sources.length > 32 || new Set(m.sources.map(s => s.entity_id)).size !== m.sources.length || new Set(m.sources.map(s => s.registry_id ?? s.entity_id)).size !== m.sources.length || m.sources.some(s => !/^sensor\.[a-z0-9_]+$/.test(s.entity_id))) return l.t("validation.sources_unique");
  if (!["primary", "average", "min", "max"].includes(m.aggregation)) return l.t("validation.aggregation");
  if (m.primary_entity_id !== null && !m.sources.some(s => s.entity_id === m.primary_entity_id)) return l.t("validation.primary");
  if (!Number.isInteger(m.stale_after_seconds) || m.stale_after_seconds < 60 || m.stale_after_seconds > 604800) return l.t("validation.stale_after");
  const v = keys.map(k => m.threshold_overrides[k] ?? defaults[k]);
  if (v.some(n => !Number.isInteger(n) || n < 1 || n > 99) || !(v[0] < v[1] && v[1] < v[2] && v[2] - v[0] >= 4)) return l.t("validation.moisture_thresholds");
  return null;
}
// What is wrong with the soil moisture targets a plant would have, by field, in
// words that fit under the field. Of two values that clash, the one the user
// set is named; when both are the user's, the outer one.
export type MoistureTargetErrors = Partial<Record<typeof keys[number], string>>;
export function moistureTargetErrors(overrides: MoistureInput["threshold_overrides"], defaults: typeof builtin, l: Localizer = ENGLISH): MoistureTargetErrors {
  const value = (k: typeof keys[number]) => overrides[k] ?? defaults[k];
  const own = (k: typeof keys[number]) => overrides[k] !== null;
  const errors: MoistureTargetErrors = {};
  for (const k of keys) if (!Number.isInteger(value(k)) || value(k) < 1 || value(k) > 99) errors[k] = l.t("targets.error_number");
  if (Object.keys(errors).length) return errors;
  const [min, target, max] = [value("min"), value("target"), value("max")];
  const below = (field: MessageKey, limit: number) => l.t("targets.error_below", { field: l.t(field), value: l.percent(limit) });
  const above = (field: MessageKey, limit: number) => l.t("targets.error_above", { field: l.t(field), value: l.percent(limit) });
  if (min >= target) {
    if (own("min") || !own("target")) errors.min = below("targets.ideal", target);
    else errors.target = above("targets.needs_water", min);
  }
  if (target >= max) {
    if (own("max") || !own("target")) errors.max = above("targets.ideal", target);
    else errors.target ??= below("targets.too_wet", max);
  }
  if (!Object.keys(errors).length && max - min < 4) {
    if (min + 4 <= 99 && (own("max") || !own("min"))) errors.max = l.t("targets.error_at_least", { value: l.percent(min + 4) });
    else errors.min = l.t("targets.error_at_most", { value: l.percent(max - 4) });
  }
  return errors;
}
// The species' common name in the panel language. The provider's display name
// is usually English, so other languages use the provider's first name for
// that language when it has one.
export function speciesCommonName(snapshot: SpeciesSnapshot, language: string): string | null {
  const names = language === "en" || language === "de" ? snapshot.common_names?.[language] : undefined;
  if (language !== "en" && names?.length) return names[0]!;
  return snapshot.common_name ?? names?.[0] ?? null;
}

// Every name a plant's species can be found by in the overview search.
export function speciesSearchNames(snapshot: SpeciesSnapshot): string[] {
  return [snapshot.common_name, snapshot.latin_name, ...Object.values(snapshot.common_names ?? {}).flat()].filter((name): name is string => !!name);
}

export function manualSpecies(common: string, latin: string): PlantSpecies | null {
  if (!common.trim() && !latin.trim()) return null;
  return { provider: "manual", snapshot: { provider: "manual", provider_id: null, provider_ref: null, fetched_at: new Date().toISOString(), locale: "und", source_status: "manual", attribution: "User supplied", common_name: common.trim() || null, latin_name: latin.trim() || null, category: null, confidence: null, care_text: {}, field_sources: { ...(common.trim() ? { common_name: "User supplied" } : {}), ...(latin.trim() ? { latin_name: "User supplied" } : {}) }, threshold_defaults: {} } };
}
export function plantDevice(plant: PlantRecord, devices: HADevice[]): HADevice | undefined {
  return devices.find(d => d.identifiers.some(([domain, id]) => domain === "smart_plants" && id === plant.id));
}
// A removed UUID must never bind to a replacement that reused the old entity ID.
export function resolveSource(source: SensorSource, entities: HAEntity[]): HAEntity | undefined {
  return source.registry_id ? entities.find(e => e.id === source.registry_id) : entities.find(e => e.entity_id === source.entity_id);
}
// Smart Plants calculates its own sensors from a plant's sources, so one of
// them as a source would make a plant read its own or another plant's output.
// The pickers leave them out and the backend refuses them as new sources.
export function ownEntityIds(entities: HAEntity[]): Set<string> {
  return new Set(entities.filter(e => e.platform === "smart_plants").map(e => e.entity_id));
}
export function canonicalMoisture(m: MoistureInput, entities: HAEntity[]): MoistureInput {
  const primary = m.sources.find(s => s.entity_id === m.primary_entity_id);
  return { ...structuredClone(m), sources: m.sources.map(s => {
    const entry = resolveSource(s, entities);
    return entry ? { entity_id: entry.entity_id, registry_id: entry.id } : { ...s };
  }), primary_entity_id: primary ? resolveSource(primary, entities)?.entity_id ?? primary.entity_id : null };
}
export function sourceWarning(source: SensorSource, entities: HAEntity[], states: Record<string, HAState>, l: Localizer = ENGLISH): string {
  const registered = resolveSource(source, entities);
  if (source.registry_id && !registered) return l.t("source_warning.missing_registered");
  if (registered?.platform === "smart_plants") return l.t("source_warning.own_sensor");
  const state = states[registered?.entity_id ?? source.entity_id];
  const warnings = [];
  if (!registered) warnings.push(l.t("source_warning.unregistered"));
  if (!state || ["unknown", "unavailable"].includes(state.state)) warnings.push(l.t("source_warning.unavailable"));
  if (state && (state.attributes.unit_of_measurement !== "%" || state.attributes.device_class !== "moisture")) warnings.push(l.t("source_warning.moisture_metadata"));
  if (state && !["unknown", "unavailable"].includes(state.state) && (!state.state.trim() || !Number.isFinite(Number(state.state)) || Number(state.state) < 0 || Number(state.state) > 100)) warnings.push(l.t("source_warning.moisture_reading"));
  return warnings.join(l.t("source_warning.separator"));
}
// The seven non-moisture roles that accept sources via the generic Sensors section.
// deviceClass/acceptedUnits drive the picker filter and metadata warnings and
// must match each role's evaluator so the UI warns before the backend rejects.
export type SourceRole = "temperature" | "humidity" | "illuminance" | "battery" | "conductivity" | "soil_temperature" | "co2" | "water_presence";
export interface RoleSourceSpec { role: SourceRole; deviceClass: string; acceptedUnits: string[] }
export const ROLE_SOURCE_SPECS: readonly RoleSourceSpec[] = [
  { role: "temperature", deviceClass: "temperature", acceptedUnits: ["°C", "°F", "K"] },
  { role: "humidity", deviceClass: "humidity", acceptedUnits: ["%"] },
  { role: "illuminance", deviceClass: "illuminance", acceptedUnits: ["lx"] },
  { role: "water_presence", deviceClass: "moisture", acceptedUnits: [] },
  { role: "battery", deviceClass: "battery", acceptedUnits: ["%"] },
  // Conductivity source sensors report the micro sign (U+00B5), Greek mu
  // (U+03BC, the HA constant), or ASCII "uS/cm"; accept all three.
  { role: "conductivity", deviceClass: "conductivity", acceptedUnits: ["µS/cm", "μS/cm", "uS/cm"] },
  { role: "soil_temperature", deviceClass: "temperature", acceptedUnits: ["°C", "°F", "K"] },
  { role: "co2", deviceClass: "carbon_dioxide", acceptedUnits: ["ppm"] },
] as const;
export function roleSourceSpec(role: string): RoleSourceSpec | undefined { return ROLE_SOURCE_SPECS.find(s => s.role === role); }
// Display name of a source role ("Air temperature") and the form used inside a
// sentence ("air temperature" in English; German keeps noun capitalization).
export function roleLabel(role: SourceRole, l: Localizer = ENGLISH): string { return l.t(`role.${role}`); }
export function rolePhrase(role: SourceRole, l: Localizer = ENGLISH): string { return l.t(`role_phrase.${role}`); }
export function emptyRoleSources(role: string): RoleSourceInput {
  return { sources: [], primary_entity_id: null, aggregation: "primary", stale_after_seconds: role === "battery" ? DEFAULT_BATTERY_STALE_AFTER_SECONDS : DEFAULT_STALE_AFTER_SECONDS };
}
// Runtime-validate a role's source config from the plant view; never guess a
// missing or malformed shape, mirroring moistureRole's fail-safe behaviour.
export function roleSourceConfig(plant: PlantRecord, role: string): RoleSourceConfig | null {
  const c = plant.roles?.[role] as Partial<RoleSourceConfig> | undefined;
  if (role === "water_presence") {
    if (!c) return null;
    if (!Array.isArray(c.sources) || c.sources.length > 1 || !c.sources.every(s => s && typeof s.entity_id === "string" && /^binary_sensor\.[a-z0-9_]+$/.test(s.entity_id) && (s.registry_id === null || typeof s.registry_id === "string"))) return null;
    return { ...emptyRoleSources(role), sources: c.sources, primary_entity_id: c.sources[0]?.entity_id ?? null };
  }
  if (!c || !Array.isArray(c.sources) || c.sources.length > 32 ||
      !c.sources.every(s => s && typeof s.entity_id === "string" && /^sensor\.[a-z0-9_]+$/.test(s.entity_id) && (s.registry_id === null || typeof s.registry_id === "string")) ||
      typeof c.aggregation !== "string" || !["primary", "average", "min", "max"].includes(c.aggregation) ||
      !Number.isInteger(c.stale_after_seconds) || (c.stale_after_seconds as number) < 60 || (c.stale_after_seconds as number) > 604800 ||
      !(c.primary_entity_id === null || (typeof c.primary_entity_id === "string" && c.sources.some(s => s.entity_id === c.primary_entity_id)))) return null;
  return { sources: c.sources, primary_entity_id: c.primary_entity_id ?? null, aggregation: c.aggregation as RoleSourceConfig["aggregation"], stale_after_seconds: c.stale_after_seconds as number };
}
export function roleSourceInput(c: RoleSourceConfig): RoleSourceInput {
  return structuredClone({ sources: c.sources, primary_entity_id: c.primary_entity_id, aggregation: c.aggregation, stale_after_seconds: c.stale_after_seconds });
}
export function validateRoleSources(c: RoleSourceInput, l: Localizer = ENGLISH): string | null {
  if (c.sources.length > 32 || new Set(c.sources.map(s => s.entity_id)).size !== c.sources.length || new Set(c.sources.map(s => s.registry_id ?? s.entity_id)).size !== c.sources.length || c.sources.some(s => !/^sensor\.[a-z0-9_]+$/.test(s.entity_id))) return l.t("validation.sources_unique");
  if (!["primary", "average", "min", "max"].includes(c.aggregation)) return l.t("validation.aggregation");
  if (c.primary_entity_id !== null && !c.sources.some(s => s.entity_id === c.primary_entity_id)) return l.t("validation.primary");
  if (!Number.isInteger(c.stale_after_seconds) || c.stale_after_seconds < 60 || c.stale_after_seconds > 604800) return l.t("validation.stale_after");
  return null;
}
// A reading's only sensor is its main sensor when none is chosen, the same
// rule the backend applies when it stores sources. With several sensors the
// main sensor stays the user's choice.
export function singleSourcePrimary(sources: SensorSource[], primary: string | null): string | null {
  return primary === null && sources.length === 1 ? sources[0]!.entity_id : primary;
}
// "Main sensor only" with several sensors and none chosen never has a value.
export function missingMainSensor(c: { sources: SensorSource[]; primary_entity_id: string | null; aggregation: string }): boolean {
  return c.aggregation === "primary" && c.sources.length > 1 && c.primary_entity_id === null;
}
export function canonicalRoleSources(c: RoleSourceInput, entities: HAEntity[]): RoleSourceInput {
  const primary = c.sources.find(s => s.entity_id === c.primary_entity_id);
  return { ...structuredClone(c), sources: c.sources.map(s => {
    const entry = resolveSource(s, entities);
    return entry ? { entity_id: entry.entity_id, registry_id: entry.id } : { ...s };
  }), primary_entity_id: primary ? resolveSource(primary, entities)?.entity_id ?? primary.entity_id : null };
}
// Generic metadata warning parameterised by the role's expected device_class and
// accepted units (the moisture equivalent is sourceWarning).
export function roleSourceWarning(source: SensorSource, entities: HAEntity[], states: Record<string, HAState>, spec: RoleSourceSpec, l: Localizer = ENGLISH): string {
  const registered = resolveSource(source, entities);
  if (source.registry_id && !registered) return l.t("source_warning.missing_registered");
  if (registered?.platform === "smart_plants") return l.t("source_warning.own_sensor");
  const state = states[registered?.entity_id ?? source.entity_id];
  const warnings = [];
  if (!registered) warnings.push(l.t("source_warning.unregistered"));
  if (!state || ["unknown", "unavailable"].includes(state.state)) warnings.push(l.t("source_warning.unavailable"));
  if (state) {
    const unit = state.attributes.unit_of_measurement;
    const cls = state.attributes.device_class;
    if (typeof unit !== "string" || !spec.acceptedUnits.includes(unit) || cls !== spec.deviceClass) warnings.push(l.t("source_warning.role_metadata", { role: roleLabel(spec.role, l), device_class: spec.deviceClass, units: spec.acceptedUnits.join(" / ") }));
  }
  return warnings.join(l.t("source_warning.separator"));
}
export function tags(raw: string): string[] { return [...new Set(raw.split(",").map(s => s.trim()).filter(Boolean))]; }
export function validateTaxonomy(category: string, values: string[], l: Localizer = ENGLISH): string | null {
  return !withinChars(category, 60) || values.length > 32 || values.some(t => !withinChars(t, 60)) ? l.t("validation.taxonomy") : null;
}
