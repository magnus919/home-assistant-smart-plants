// The backend keeps "Needs water" and "Too wet" off for 24 hours after a
// watering, so a soil moisture reading can lie outside its target without an
// alert. These helpers find such a reading from the last watering and word when
// the check runs again.
import { localDate } from "./care-plan.js";
import type { Localizer } from "./localize.js";
import type { PlantOverview, RoleReading } from "./overview-model.js";

const REST_MS = 24 * 3_600_000;
// A device's clock can run a little behind Home Assistant's, which would put a
// watering logged just now into the future.
const CLOCK_SKEW_MS = 5 * 60_000;

function localTime(time: number, timeZone: string | undefined): string {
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

// "tomorrow 23:02" while the soil moisture check rests and the reading is
// outside its range, else null. A reading in range needs no hint, and one that
// is not updating, or that still has an alert, keeps its own state.
export function wateringRest(l: Localizer, overview: PlantOverview | undefined, timeZone: string | undefined, now: number = Date.now()): string | null {
  const reading = overview?.roles.moisture;
  if (!overview || !reading || reading.state !== "ok" || !outside(reading) || overview.status === "paused" || !overview.last_watered_at) return null;
  const watered = Date.parse(overview.last_watered_at);
  const end = watered + REST_MS;
  if (!Number.isFinite(watered) || watered > now + CLOCK_SKEW_MS || end <= now) return null;
  const today = localDate(new Date(now).toISOString(), timeZone)!; const date = localDate(new Date(end).toISOString(), timeZone)!;
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  // Only a clock change can put the end past tomorrow; then the weekday says it.
  const day = days <= 1 ? new Intl.RelativeTimeFormat(l.language, { numeric: "auto" }).format(days, "day") : l.calendar(date, { weekday: "long" });
  return `${day} ${l.recordedTime(`T${localTime(end, timeZone)}`)}`;
}
