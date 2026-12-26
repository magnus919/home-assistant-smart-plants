// The backend keeps "Needs water" off for a while after a watering or irrigation,
// and "Too wet" after a watering, irrigation or rain, so a soil moisture reading
// can lie outside its target without an alert. It sends when each rest ends; these helpers find such
// a reading and word when the check runs again.
import { localDate } from "./care-plan.js";
import type { Localizer } from "./localize.js";
import type { PlantOverview, RoleReading } from "./overview-model.js";

export function localTime(time: number, timeZone: string | undefined): string {
  const options: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
  let format: Intl.DateTimeFormat;
  try { format = new Intl.DateTimeFormat("en-GB", { ...options, ...(timeZone ? { timeZone } : {}) }); }
  catch { format = new Intl.DateTimeFormat("en-GB", options); }
  return format.format(time);
}

// Outside the range in effect, by the rule that turns the alerts on: a value on
// a limit is still inside.
const outside = ({ value, range }: RoleReading): boolean =>
  value !== null && ((range.min !== null && value < range.min) || (range.max !== null && value > range.max));

function restEnd(overview: PlantOverview | undefined): string | null {
  const reading = overview?.roles.moisture;
  if (!overview || !reading || reading.state !== "ok" || !outside(reading) || overview.status === "paused") return null;
  const low = reading.range.min !== null && reading.value! < reading.range.min;
  return (low ? overview.moisture_rest?.needs_water_until : overview.moisture_rest?.too_wet_until) ?? null;
}

// "tomorrow 23:02" while the soil moisture check rests and the reading is
// outside its range, else null. A reading in range needs no hint, and one that
// is not updating, or that still has an alert, keeps its own state.
export function wateringRest(l: Localizer, overview: PlantOverview | undefined, timeZone: string | undefined, now: number = Date.now()): string | null {
  const end = Date.parse(restEnd(overview) ?? "");
  if (!Number.isFinite(end) || end <= now) return null;
  const today = localDate(new Date(now).toISOString(), timeZone)!; const date = localDate(new Date(end).toISOString(), timeZone)!;
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  // Only a clock change can put the end past tomorrow; then the weekday says it.
  const day = days <= 1 ? new Intl.RelativeTimeFormat(l.language, { numeric: "auto" }).format(days, "day") : l.calendar(date, { weekday: "long" });
  return `${day} ${l.recordedTime(`T${localTime(end, timeZone)}`)}`;
}

// Whether that rest comes from rain, irrigation, or soil that got wet by itself, and not
// from a watering.
export function restsAfterRain(overview: PlantOverview): boolean {
  const end = restEnd(overview); const watering = overview.moisture_rest?.needs_water_until;
  return !!end && (!watering || Date.parse(end) > Date.parse(watering));
}
