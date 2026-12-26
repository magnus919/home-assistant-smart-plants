// Rain and irrigation as the panel shows them: where they are read, what they
// did to one plant, and how they fit into the plant's care history. Amounts arrive in
// millimetres and are shown in the unit Home Assistant uses for rain.
import { localDate, shortDate } from "./care-plan.js";
import type { Localizer } from "./localize.js";
import { rainReach } from "./model.js";
import type { CareEvent, HAState, PlantRecord } from "./types.js";

export interface WaterSource {
  id: string;
  kind: "rain" | "irrigation";
  name: string | null;
  reading: string;
  entity_id: string;
  plant_mode: "except" | "only";
  plant_ids: string[];
  has_data: boolean;
  no_data_since: string | null;
  missing: boolean;
  last_rain: { date: string; amount_mm: number | null } | null;
  // Null for rain.
  irrigation: { on_since: string | null; long_run: boolean; last_run: LastRun | null } | null;
}
export interface LastRun { start: string; minutes: number | null }
export interface IrrigationCheck {
  error: string | null;
  on_since: string | null;
  // On for longer than water is likely to run.
  long_run: boolean;
  // Runs of the last week, null without a history.
  runs: number | null;
  last_run: LastRun | null;
  // The user's own automation already logs waterings for these plants.
  logged_plant_ids: string[];
}
export interface RainPreviewDay { date: string; amount_mm: number | null; estimated: boolean }
export interface RainCheck { error: string | null; reading: string | null; question: string[] | null; days: RainPreviewDay[] | null }
export interface RainDay {
  date: string;
  amount_mm: number | null;
  estimated: boolean;
  late: boolean;
  running: boolean;
  moisture_before: number | null;
  moisture_after: number | null;
  // The record that raised the soil moisture, to correct what it was.
  rise_id: string | null;
  record_ids: string[];
}
// The soil got wet and nobody knows why.
export interface UnclearRise { id: string; at: string; date: string; reason: string; moisture_before: number | null; moisture_after: number | null }
export interface IrrigationRun {
  id: string;
  start: string;
  end: string;
  minutes: number | null;
  running: boolean;
  // Only the last time it was known to be on is known.
  open_end: boolean;
  long_run: boolean;
  moisture_before: number | null;
  moisture_after: number | null;
  raised: boolean;
  // The plant needed water and the run didn't change that.
  still_dry: boolean;
  // An automation logged a watering for it. That entry has no line of its own,
  // so what someone wrote on it is shown with the run.
  logged: boolean;
  notes: string[];
}
// The runs of one irrigation on one day, newest first.
export interface IrrigationDay { date: string; source_id: string | null; name: string | null; runs: IrrigationRun[] }
export interface WaterHistory {
  rain: RainDay[];
  irrigation: IrrigationDay[];
  unclear: UnclearRise[];
  // Care entries that stand on the line of a run.
  logged_event_ids: string[];
  // The kinds of water that can reach the plant now.
  causes: string[];
}
// An unclear rise of any plant.
export interface PlantRise extends UnclearRise { plant_id: string; causes: string[] }
export type WaterAnswer = "watering" | "rain" | "irrigation" | "other";
export type WaterKind = "rain" | "irrigation";

// Rain, or one irrigation, on one day of the timeline of all plants.
export interface WaterDay {
  id: string;
  kind: WaterKind;
  date: string;
  at: string;
  amount_mm: number | null;
  estimated: boolean;
  name: string | null;
  runs: number;
  // One of the runs was on for unusually long.
  long_run: boolean;
  minutes: number | null;
  plant_ids: string[];
}

const DAY_MS = 86_400_000;
const INCH_MM = 25.4;

export function amountValue(l: Localizer, mm: number): string {
  if (l.precipitationUnit === "in") return l.number(mm / INCH_MM, { maximumFractionDigits: 2 });
  return l.number(mm, { maximumFractionDigits: mm < 10 ? 1 : 0 });
}
export function amountText(l: Localizer, mm: number): string {
  return `${amountValue(l, mm)}\u00a0${l.precipitationUnit}`;
}

export function reachesPlant(source: WaterSource | undefined, plant: PlantRecord): boolean {
  return !!source && source.plant_ids.includes(plant.id) === (source.plant_mode === "only") && rainReach(plant.placement) === "open";
}

// Entities that can tell when water runs. The user has to know what a switch
// or a plain on/off sensor stands for.
export function isIrrigation(state: HAState, taken: ReadonlySet<string>): boolean {
  const kind = state.attributes.device_class;
  if (taken.has(state.entity_id)) return false;
  if (state.entity_id.startsWith("valve.")) return !kind || kind === "water";
  if (state.entity_id.startsWith("binary_sensor.")) return !kind || kind === "running";
  return state.entity_id.startsWith("switch.");
}

// Entities that can tell when it rains. `taken` are the plants' own sensors: a
// leak sensor under a pot has the same device class as a wet/dry rain sensor.
export function isRainSensor(state: HAState, taken: ReadonlySet<string>): boolean {
  const kind = state.attributes.device_class;
  if (taken.has(state.entity_id)) return false;
  if (state.entity_id.startsWith("sensor.")) return kind === "precipitation" || kind === "precipitation_intensity";
  return state.entity_id.startsWith("binary_sensor.") && kind === "moisture";
}

export function plantSensorIds(plants: readonly PlantRecord[]): Set<string> {
  return new Set(plants.flatMap(plant => Object.values(plant.roles ?? {}).flatMap(role => {
    const sources = (role as { sources?: { entity_id?: unknown }[] } | undefined)?.sources;
    return Array.isArray(sources) ? sources.map(source => source.entity_id).filter((id): id is string => typeof id === "string") : [];
  })));
}

// ---- Rain and irrigation in the care history ----

export type HistoryItem =
  | { type: "care"; id: string; event: CareEvent }
  | { type: "rain"; id: string; day: RainDay }
  | { type: "irrigation"; id: string; day: IrrigationDay }
  | { type: "unclear"; id: string; rise: UnclearRise }
  // Days in a row with nothing but water become one line.
  | { type: "days"; id: string; days: RainDay[]; irrigation: IrrigationDay[] };
type FoldedItem = Extract<HistoryItem, { type: "rain" | "irrigation" }>;

// Today's runs stand alone; from yesterday on a day has one line per irrigation.
export function irrigationItems(days: readonly IrrigationDay[], today: string): Extract<HistoryItem, { type: "irrigation" }>[] {
  return days.flatMap(day => day.date === today ? day.runs.map(run => ({ type: "irrigation" as const, id: `run-${run.id}`, day: { ...day, runs: [run] } }))
    : [{ type: "irrigation" as const, id: `irrigation-${day.source_id ?? "other"}-${day.date}`, day }]);
}
// A run that needs a look, or that someone wrote about, never disappears in a summary.
const needsLook = (day: IrrigationDay): boolean => day.runs.some(run => run.running || run.long_run || run.still_dry || run.notes.length);

// Care entries, rain and irrigation, newest first. Within a day the entries
// with a time come first, the day's rain last. Only today's water always
// stands alone. An entry an automation logged for a run is on the
// line of that run.
export function historyItems(events: readonly CareEvent[], water: WaterHistory | null, today: string, timeZone: string | undefined): HistoryItem[] {
  if (!water || (!water.rain.length && !water.irrigation.length && !water.unclear.length)) return events.map(event => ({ type: "care", id: event.id, event }));
  const logged = new Set(water.logged_event_ids);
  interface Timed { date: string; at: number; item: HistoryItem }
  const timed: Timed[] = [
    ...events.filter(event => !logged.has(event.id)).map((event): Timed => ({ date: localDate(event.occurred_at, timeZone) ?? event.local_date, at: Date.parse(event.occurred_at), item: { type: "care", id: event.id, event } })),
    ...water.unclear.map((rise): Timed => ({ date: rise.date, at: Date.parse(rise.at), item: { type: "unclear", id: rise.id, rise } })),
    ...irrigationItems(water.irrigation, today).map((item): Timed => ({ date: item.day.date, at: Date.parse(item.day.runs[0]!.start), item })),
    ...water.rain.map((day): Timed => ({ date: day.date, at: -Infinity, item: { type: "rain", id: `rain-${day.date}`, day } })),
  ];
  const folds = (item: HistoryItem): item is FoldedItem => item.type === "rain" || (item.type === "irrigation" && !needsLook(item.day));
  const busy = new Set(timed.filter(entry => !folds(entry.item)).map(entry => entry.date));
  timed.sort((a, b) => a.date === b.date ? (a.at === b.at ? 0 : b.at - a.at) : a.date < b.date ? 1 : -1);
  const items: HistoryItem[] = [];
  let run: FoldedItem[] = [];
  const flush = () => {
    const last = run[0]?.day.date; const first = run.at(-1)?.day.date;
    if (first !== last) items.push({ type: "days", id: `water-${first}-${last}`, days: run.flatMap(item => item.type === "rain" ? [item.day] : []), irrigation: run.flatMap(item => item.type === "irrigation" ? [item.day] : []) });
    else items.push(...run);
    run = [];
  };
  for (const { date, item } of timed) {
    if (folds(item) && date !== today && !busy.has(date)) {
      // A line per month at most, so a summer without care stays readable.
      if (run.length && run[0]!.day.date.slice(0, 7) !== date.slice(0, 7)) flush();
      run.push(item);
      continue;
    }
    flush();
    items.push(item);
  }
  flush();
  return items;
}

// The two parts of a summary line, newest first.
export function foldedDays(days: readonly RainDay[], irrigation: readonly IrrigationDay[]): FoldedItem[] {
  return [
    ...irrigation.map((day): FoldedItem => ({ type: "irrigation", id: `irrigation-${day.source_id ?? "other"}-${day.date}`, day })),
    ...days.map((day): FoldedItem => ({ type: "rain", id: `rain-${day.date}`, day })),
  ].sort((a, b) => a.day.date < b.day.date ? 1 : a.day.date > b.day.date ? -1 : 0);
}

const WHOLE_HOURS_FROM = 120;
// "today", "yesterday" or the date.
export function dayWord(l: Localizer, date: string, today: string): string {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / DAY_MS);
  return days === 0 || days === -1 ? new Intl.RelativeTimeFormat(l.language, { numeric: "auto" }).format(days, "day") : shortDate(l, date, today);
}
// "On for 3 days. Is this the switch for the automation?"
export function onSinceText(l: Localizer, since: string, now: number): string {
  const hours = Math.max(1, Math.floor((now - Date.parse(since)) / 3_600_000));
  const days = Math.floor(hours / 24);
  return days ? l.tn(days, "irrigation.on_days_one", "irrigation.on_days_other") : l.tn(hours, "irrigation.on_hours_one", "irrigation.on_hours_other");
}
// "20 min", and from two hours on "3.5 hr".
export function minutesText(l: Localizer, minutes: number): string {
  const long = minutes >= WHOLE_HOURS_FROM;
  return new Intl.NumberFormat(l.language, { style: "unit", unit: long ? "hour" : "minute", unitDisplay: "short", maximumFractionDigits: long ? 1 : 0 }).format(long ? minutes / 60 : minutes);
}
const allMinutes = (runs: readonly { minutes: number | null }[]): number => runs.reduce((sum, run) => sum + (run.minutes ?? 0), 0);

// "Irrigation, 20 min", or "Irrigation 3×, 60 min" for several runs.
export function irrigationTitle(l: Localizer, count: number, minutes: number): string {
  const name = count > 1 ? l.t("irrigation.times", { count: l.number(count) }) : l.t("irrigation.irrigation");
  return minutes ? l.t("irrigation.with_time", { name, time: minutesText(l, minutes) }) : name;
}
export const irrigationSum = (l: Localizer, days: readonly IrrigationDay[]): string => {
  const runs = days.flatMap(day => day.runs);
  return irrigationTitle(l, runs.length, allMinutes(runs));
};
// "5 rainy days, 32 mm · Irrigation 7×"
export function foldedSum(l: Localizer, days: readonly RainDay[], irrigation: readonly IrrigationDay[]): string {
  const runs = irrigation.reduce((sum, day) => sum + day.runs.length, 0);
  return [...days.length ? [rainSum(l, days)] : [], ...runs ? [l.t("irrigation.times", { count: l.number(runs) })] : []].join(" · ");
}
// "Soil 22 → 48%" for a run that raised it, "Soil 18% afterwards" for one that didn't.
export function runSoilText(l: Localizer, run: IrrigationRun): string | null {
  if (run.moisture_after === null) return null;
  return run.raised ? soilText(l, run.moisture_before, run.moisture_after) : l.t("irrigation.soil_after", { value: l.percent(Math.round(run.moisture_after)) });
}

// "Rain on 5 days, 32 mm"; without an amount only the days.
export function rainSum(l: Localizer, days: readonly RainDay[]): string {
  const known = days.filter(day => day.amount_mm !== null);
  const count = l.tn(days.length, "rainfall.days_one", "rainfall.days_other");
  return known.length ? l.t("rainfall.days_amount", { days: count, amount: amountText(l, known.reduce((sum, day) => sum + day.amount_mm!, 0)) }) : count;
}

export const RAIN_SUM_DAYS = 30;
export function recentDays<T extends { date: string }>(days: readonly T[], today: string): T[] {
  const first = new Date(Date.parse(today) - (RAIN_SUM_DAYS - 1) * DAY_MS).toISOString().slice(0, 10);
  return days.filter(day => day.date >= first);
}

export function rainTitle(l: Localizer, day: Pick<RainDay, "amount_mm" | "estimated">): string {
  if (day.amount_mm === null) return l.t("rainfall.rain");
  return l.t(day.estimated ? "rainfall.rain_about" : "rainfall.rain_amount", { amount: amountText(l, day.amount_mm) });
}

// "Soil 22 → 48%". Without a value from after the rain there is nothing to say.
export function soilText(l: Localizer, before: number | null, after: number | null): string | null {
  if (after === null) return null;
  const to = l.percent(Math.round(after));
  return before === null ? l.t("rainfall.soil", { value: to }) : l.t("rainfall.soil_change", { before: l.number(Math.round(before)), after: to });
}

// The last seven days for the preview, oldest first, with null for a dry one.
export function previewWeek(days: readonly RainPreviewDay[], today: string): { date: string; rain: RainPreviewDay | null }[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.parse(today) - (6 - index) * DAY_MS).toISOString().slice(0, 10);
    return { date, rain: days.find(day => day.date === date) ?? null };
  });
}

// ---- Checks of the replies ----

const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const numberOrNull = (v: unknown): boolean => v === null || (typeof v === "number" && Number.isFinite(v) && v >= 0);
const day = (v: unknown): boolean => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v));
const time = (v: unknown): boolean => typeof v === "string" && Number.isFinite(Date.parse(v));
const timeOrNull = (v: unknown): boolean => v === null || time(v);
const lastRun = (v: unknown): boolean => v === null || (record(v) && time(v.start) && numberOrNull(v.minutes));
const strings = (v: unknown): boolean => Array.isArray(v) && v.every(item => typeof item === "string");

export function validWaterSource(v: unknown): v is WaterSource {
  return record(v) && typeof v.id === "string" && typeof v.kind === "string" && typeof v.reading === "string" && typeof v.entity_id === "string" &&
    (v.plant_mode === "except" || v.plant_mode === "only") && strings(v.plant_ids) && typeof v.has_data === "boolean" && typeof v.missing === "boolean" &&
    (v.last_rain === null || (record(v.last_rain) && day(v.last_rain.date) && numberOrNull(v.last_rain.amount_mm))) &&
    (v.irrigation === null || (record(v.irrigation) && timeOrNull(v.irrigation.on_since) && typeof v.irrigation.long_run === "boolean" && lastRun(v.irrigation.last_run)));
}
export function validIrrigationCheck(v: unknown): v is IrrigationCheck {
  return record(v) && (v.error === null || typeof v.error === "string") && timeOrNull(v.on_since) && typeof v.long_run === "boolean" && numberOrNull(v.runs) && lastRun(v.last_run) && strings(v.logged_plant_ids);
}
export function validPlantRise(v: unknown): v is PlantRise {
  return validRise(v) && typeof (v as unknown as PlantRise).plant_id === "string" && strings((v as unknown as PlantRise).causes);
}
export function validRainCheck(v: unknown): v is RainCheck {
  return record(v) && (v.error === null || typeof v.error === "string") && (v.question === null || strings(v.question)) &&
    (v.days === null || (Array.isArray(v.days) && v.days.every(item => record(item) && day(item.date) && numberOrNull(item.amount_mm))));
}
const validRise = (v: unknown): v is UnclearRise => record(v) && typeof v.id === "string" && time(v.at) && day(v.date) && numberOrNull(v.moisture_before) && numberOrNull(v.moisture_after);
const validRun = (v: unknown): v is IrrigationRun => record(v) && typeof v.id === "string" && time(v.start) && time(v.end) && numberOrNull(v.minutes) && numberOrNull(v.moisture_before) && numberOrNull(v.moisture_after) &&
  [v.running, v.open_end, v.long_run, v.raised, v.still_dry, v.logged].every(flag => typeof flag === "boolean") && strings(v.notes);
export function validWaterHistory(v: unknown): v is WaterHistory {
  return record(v) && Array.isArray(v.rain) && v.rain.every(item => record(item) && day(item.date) && numberOrNull(item.amount_mm) && numberOrNull(item.moisture_before) &&
      numberOrNull(item.moisture_after) && strings(item.record_ids)) &&
    Array.isArray(v.irrigation) && v.irrigation.every(item => record(item) && day(item.date) && (item.name === null || typeof item.name === "string") && Array.isArray(item.runs) && item.runs.length > 0 && item.runs.every(validRun)) &&
    Array.isArray(v.unclear) && v.unclear.every(validRise) && strings(v.logged_event_ids) && strings(v.causes);
}
export function validWaterDay(v: unknown): v is WaterDay {
  return record(v) && typeof v.id === "string" && (v.kind === "rain" || v.kind === "irrigation") && day(v.date) && time(v.at) && numberOrNull(v.amount_mm) && (v.name === null || typeof v.name === "string") &&
    numberOrNull(v.runs) && typeof v.long_run === "boolean" && numberOrNull(v.minutes) && strings(v.plant_ids);
}
