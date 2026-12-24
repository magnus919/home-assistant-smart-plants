import { describe, expect, it } from "vitest";
import { ENGLISH, createLocalizer } from "./localize.js";
import { ageInMonths, ageText, dayLabel, groupTimeline, isPlainWatering, isRun, mergeEntries, monthLabel, rangeLabel, timelineParts, timelinePhotos } from "./timeline-model.js";
import type { TimelineDay, TimelineRun } from "./timeline-model.js";
import type { CareEvent } from "./types.js";

let n = 0;
const entry = (date: string, patch: Partial<CareEvent> = {}): CareEvent => ({
  schema_version: 2, id: `e${++n}`, kind: "note", provenance: "manual", task_id: null, occurred_at: `${date}T10:00:00+01:00`, local_date: date,
  created_at: `${date}T09:00:00Z`, updated_at: `${date}T09:00:00Z`, payload: { text: "Leaf" }, ...patch,
});
const water = (date: string, patch: Partial<CareEvent> = {}) => entry(date, { kind: "watering", payload: { note: null }, ...patch });
const day = (item: TimelineDay | TimelineRun) => item as TimelineDay;

describe("grouping the care timeline", () => {
  it("groups by month and by the day an entry was recorded on, across a year's end", () => {
    const months = groupTimeline([entry("2027-01-02"), entry("2027-01-02"), entry("2026-12-31"), entry("2026-11-30")]);
    expect(months.map(m => m.month)).toEqual(["2027-01", "2026-12", "2026-11"]);
    expect(months[0]!.days.map(d => day(d).date)).toEqual(["2027-01-02"]);
    expect(day(months[0]!.days[0]!).rows).toHaveLength(2);
  });

  it("uses the recorded day, not the instant, for an entry from another time zone", () => {
    const late = entry("2026-12-01", { occurred_at: "2026-12-01T23:30:00-08:00" });
    expect(groupTimeline([late]).map(m => m.month)).toEqual(["2026-12"]);
  });

  it("orders days and months by the recorded day when offsets differ, and the photos with them", () => {
    // A is the later instant but was recorded on the earlier day.
    const a = entry("2026-12-01", { occurred_at: "2026-12-01T23:30:00-08:00", photos: ["pa"] });
    const b = entry("2026-12-02", { occurred_at: "2026-12-02T08:00:00+01:00", photos: ["pb"] });
    const c = entry("2026-11-30", { occurred_at: "2026-12-01T00:30:00+01:00", photos: ["pc"] });
    const months = groupTimeline([a, c, b]);
    expect(months.map(m => m.month)).toEqual(["2026-12", "2026-11"]);
    expect(months[0]!.days.map(d => day(d).date)).toEqual(["2026-12-02", "2026-12-01"]);
    expect(timelinePhotos([a, c, b]).map(p => p.photoId)).toEqual(["pb", "pa", "pc"]);
  });

  it("doesn't fold while only one kind is shown", () => {
    const months = groupTimeline([water("2026-12-03"), water("2026-12-03"), water("2026-12-02")]);
    expect(months[0]!.days.every(d => !isRun(d))).toBe(true);
    expect(day(months[0]!.days[0]!).rows.map(r => r.type)).toEqual(["entry", "entry"]);
  });

  it("folds a day's plain waterings into one row and runs of such days into a range", () => {
    const note = entry("2026-12-05");
    const months = groupTimeline([note, water("2026-12-05"), water("2026-12-04"), water("2026-12-04"), water("2026-12-02"), entry("2026-12-01")]);
    const days = months[0]!.days;
    expect(day(days[0]!).rows.map(r => r.type)).toEqual(["waterings", "entry"]);
    expect(isRun(days[1]!)).toBe(true);
    expect((days[1] as TimelineRun).run.map(d => d.date)).toEqual(["2026-12-04", "2026-12-02"]);
    expect(isRun(days[2]!)).toBe(false);
  });

  it("keeps waterings with a note or photos as entries", () => {
    expect(isPlainWatering(water("2026-12-01"))).toBe(true);
    expect(isPlainWatering(water("2026-12-01", { payload: { note: "Rain water" } }))).toBe(false);
    expect(isPlainWatering(water("2026-12-01", { photos: ["p1"] }))).toBe(false);
    expect(isPlainWatering(entry("2026-12-01"))).toBe(false);
  });

  it("adds a further page once per entry and folds across the page boundary", () => {
    const first = [entry("2026-12-05"), water("2026-12-04")];
    const second = [first[1]!, water("2026-12-03")];
    const merged = mergeEntries(first, second);
    expect(merged.map(e => e.id)).toEqual([first[0]!.id, first[1]!.id, second[1]!.id]);
    const days = groupTimeline(merged)[0]!.days;
    expect((days[1] as TimelineRun).run.map(d => d.date)).toEqual(["2026-12-04", "2026-12-03"]);
  });

  it("lists the photos newest entry first, each entry's in upload order", () => {
    const a = entry("2026-12-05", { photos: ["p3", "p4"] }); const b = entry("2026-12-01"); const c = entry("2026-11-20", { photos: ["p1"] });
    expect(timelinePhotos([a, b, c]).map(p => p.photoId)).toEqual(["p3", "p4", "p1"]);
  });
});

describe("the plant's age", () => {
  it("counts whole months after the acquisition date", () => {
    expect(ageInMonths(null, "2026-12-05")).toBeNull();
    expect(ageInMonths("2024-03-10T00:00:00.000Z", "2024-03-10")).toBeNull();
    expect(ageInMonths("2024-03-10T00:00:00.000Z", "2024-02-01")).toBeNull();
    expect(ageInMonths("2024-03-10T00:00:00.000Z", "2024-04-09")).toBe(0);
    expect(ageInMonths("2024-03-10", "2025-06-10")).toBe(15);
    expect(ageInMonths("2025-03-14T00:00:00+00:00", "2026-12-08")).toBe(20);
    // Month ends: from Jan 31, Feb 28 is under a month, Mar 1 is one.
    expect(ageInMonths("2026-01-31", "2026-02-28")).toBe(0);
    expect(ageInMonths("2026-01-31", "2026-03-01")).toBe(1);
  });

  it("names years and months", () => {
    expect(ageText(ENGLISH, "2024-03-10", "2024-03-20")).toBe("< 1 m");
    expect(ageText(ENGLISH, "2024-03-10", "2024-06-10")).toBe("3 m");
    expect(ageText(ENGLISH, "2024-03-10", "2026-03-10")).toBe("2 y");
    expect(ageText(ENGLISH, "2024-03-10", "2025-06-12")).toBe("1 y 3 m");
    expect(ageText(createLocalizer({ language: "de" }), "2024-03-10", "2025-06-12")).toBe("1 J. 3 M.");
    expect(ageText(ENGLISH, null, "2025-06-12")).toBe("");
  });
});

describe("timeline dates", () => {
  it("names months, days and ranges in the panel's language", () => {
    expect(monthLabel(ENGLISH, "2026-12")).toBe("December 2026");
    expect(dayLabel(ENGLISH, "2026-12-05")).toBe("Sat, Dec 5");
    expect(dayLabel(createLocalizer({ language: "de" }), "2026-12-05")).toBe("Sa., 5. Dez.");
    expect(rangeLabel(ENGLISH, { run: [{ date: "2026-12-05", rows: [] }, { date: "2026-12-02", rows: [] }] })).toBe("Dec 2 – Dec 5");
    expect(rangeLabel(ENGLISH, { run: [{ date: "2026-12-05", rows: [] }] })).toBe("Sat, Dec 5");
  });

  it("shows the recorded wall-clock time as Home Assistant's time format asks", () => {
    expect(ENGLISH.recordedTime("2026-12-05T14:05:00+01:00")).toMatch(/^2:05\sPM$/);
    expect(createLocalizer({ language: "en", locale: { language: "en", time_format: "24" } as never }).recordedTime("2026-12-05T14:05:00-08:00")).toBe("14:05");
  });
});

describe("the months of a wide timeline", () => {
  const photo = (date: string) => entry(date, { photos: [`p${date}`] });

  it("puts the photos of a month first and everything else after them, each newest first", () => {
    const events = [photo("2026-12-09"), entry("2026-12-08"), photo("2026-12-07"), entry("2026-12-06"), entry("2026-10-05")];
    const months = timelineParts(events);
    expect(months.map(m => [m.period, m.photos.map(e => e.local_date), m.small.map(d => day(d).date)])).toEqual([
      ["2026-12", ["2026-12-09", "2026-12-07"], ["2026-12-08", "2026-12-06"]], ["2026-10", [], ["2026-10-05"]]]);
  });

  it("puts the photos of a year together for one plant", () => {
    const years = timelineParts([photo("2026-12-09"), entry("2026-11-02"), photo("2026-03-01"), entry("2026-02-01"), photo("2024-05-01")], "year");
    expect(years.map(y => [y.period, y.photos.map(e => e.local_date), y.small.map(d => day(d).date)])).toEqual([
      ["2026", ["2026-12-09", "2026-03-01"], ["2026-11-02", "2026-02-01"]], ["2024", ["2024-05-01"], []]]);
  });

  it("merges waterings into one range across a day that only has a photo", () => {
    const [month] = timelineParts([water("2026-12-09"), photo("2026-12-08"), water("2026-12-07")]);
    expect(month!.small).toHaveLength(1);
    expect(isRun(month!.small[0]!) && month!.small[0]!.run.map(d => d.date)).toEqual(["2026-12-09", "2026-12-07"]);
  });
});
