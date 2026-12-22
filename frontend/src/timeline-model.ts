// The care timeline as data: entries grouped by month and day, plain
// waterings folded into one slim row, the plant's age on each day, and the
// photos of the timeline in the order the photo viewer pages through them.
// Rendering lives in views/care-timeline.ts.
import type { Localizer } from "./localize.js";
import type { CareEvent } from "./types.js";

// One row of a day: an entry card, or the day's plain waterings as one line.
export type TimelineRow =
  | { type: "entry"; event: CareEvent }
  | { type: "waterings"; events: CareEvent[] };

export interface TimelineDay {
  // YYYY-MM-DD, the date the entries were recorded on.
  date: string;
  rows: TimelineRow[];
}

// Consecutive days that hold nothing but plain waterings, shown as one row
// with a date range. Newest day first.
export interface TimelineRun {
  run: TimelineDay[];
}

export interface TimelineMonth {
  // YYYY-MM.
  month: string;
  days: (TimelineDay | TimelineRun)[];
}

export const isRun = (day: TimelineDay | TimelineRun): day is TimelineRun => "run" in day;

// A watering with nothing to tell: no note and no photos.
export function isPlainWatering(event: CareEvent): boolean {
  const note = event.payload.note;
  return event.kind === "watering" && !(event.photos?.length) && !(typeof note === "string" && note.trim());
}

// Groups entries (newest first, as the care history holds them) by month
// and by the day they were recorded on. Folding only helps while more than
// one kind is shown: a day's plain waterings then become one row, and days
// with nothing else in a row merge into one range.
export function groupTimeline(events: readonly CareEvent[]): TimelineMonth[] {
  const fold = new Set(events.map(event => event.kind)).size > 1;
  const months = new Map<string, Map<string, CareEvent[]>>();
  for (const event of byDay(events)) {
    const date = event.local_date;
    const month = date.slice(0, 7);
    let days = months.get(month);
    if (!days) { days = new Map(); months.set(month, days); }
    const list = days.get(date);
    if (list) list.push(event); else days.set(date, [event]);
  }
  return [...months].map(([month, days]) => {
    const out: (TimelineDay | TimelineRun)[] = [];
    for (const [date, items] of days) {
      const plain = fold ? items.filter(isPlainWatering) : [];
      const rows: TimelineRow[] = [];
      if (plain.length) rows.push({ type: "waterings", events: plain });
      for (const event of items) if (!plain.includes(event)) rows.push({ type: "entry", event });
      const day: TimelineDay = { date, rows };
      const only = plain.length === items.length;
      const previous = out.at(-1);
      if (fold && only && previous && isRun(previous)) previous.run.push(day);
      else out.push(fold && only ? { run: [day] } : day);
    }
    return { month, days: out };
  });
}

// Newest day first. Entries are held by instant; one recorded with another
// UTC offset can have a later instant but an earlier day. Within a day the
// order stays.
export function byDay(events: readonly CareEvent[]): CareEvent[] {
  return [...events].sort((a, b) => b.local_date.localeCompare(a.local_date));
}

// Entries of a further page added to the ones already loaded, each once.
export function mergeEntries(loaded: readonly CareEvent[], page: readonly CareEvent[]): CareEvent[] {
  const seen = new Set(loaded.map(event => event.id));
  return [...loaded, ...page.filter(event => !seen.has(event.id) && seen.add(event.id))];
}

// The plant's age on a day, in whole months, counted from its acquisition
// date. Null without an acquisition date, and on or before it.
export function ageInMonths(acquiredAt: string | null | undefined, date: string): number | null {
  const start = /^(\d{4})-(\d\d)-(\d\d)/.exec(acquiredAt ?? "");
  const day = /^(\d{4})-(\d\d)-(\d\d)$/.exec(date);
  if (!start || !day || date <= acquiredAt!.slice(0, 10)) return null;
  const months = (Number(day[1]) - Number(start[1])) * 12 + Number(day[2]) - Number(start[2]) - (Number(day[3]) < Number(start[3]) ? 1 : 0);
  return Math.max(0, months);
}

// "1 y 3 m", "3 m", "2 y", "< 1 m"; "" when the age isn't known.
export function ageText(l: Localizer, acquiredAt: string | null | undefined, date: string): string {
  const months = ageInMonths(acquiredAt, date);
  if (months === null) return "";
  const years = Math.floor(months / 12); const rest = months % 12;
  if (!years && !rest) return l.t("timeline.age_new");
  if (!years) return l.t("timeline.age_months", { months: rest });
  if (!rest) return l.t("timeline.age_years", { years });
  return l.t("timeline.age", { years, months: rest });
}

// A photo as the viewer pages through a timeline.
export interface TimelinePhoto {
  event: CareEvent;
  photoId: string;
}

// Every photo of the entries in timeline order: entries by day, newest
// first, the photos of one entry in upload order.
export function timelinePhotos(events: readonly CareEvent[]): TimelinePhoto[] {
  return byDay(events).flatMap(event => (event.photos ?? []).map(photoId => ({ event, photoId })));
}

// "December 2026" for YYYY-MM.
export const monthLabel = (l: Localizer, month: string): string => l.calendar(month, { month: "long", year: "numeric" });

// "Fri, 5 Dec" for YYYY-MM-DD.
export const dayLabel = (l: Localizer, date: string): string => l.calendar(date, { weekday: "short", day: "numeric", month: "short" });

// "2 Dec – 5 Dec" for a run of days (newest first); one day as dayLabel.
export function rangeLabel(l: Localizer, run: TimelineRun): string {
  const newest = run.run[0]!.date; const oldest = run.run.at(-1)!.date;
  if (newest === oldest) return dayLabel(l, newest);
  const short = { day: "numeric", month: "short" } as const;
  return l.t("timeline.range", { from: l.calendar(oldest, short), to: l.calendar(newest, short) });
}
