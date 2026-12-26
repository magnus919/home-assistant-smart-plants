import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./api.js";
import { ENGLISH } from "./localize.js";
import { SmartPlantsPanel } from "./panel.js";
import { FILTER_AT_FIRST, activeFilters, ageLabel, wateringsByPlant } from "./timeline-model.js";
import type { TimelineFilter } from "./timeline-model.js";
import { TIMELINE_PAGE, resetTimelineChoice, timelineChoice } from "./views/timeline.js";
import type { SmartPlantsTimeline, TimelineOpenDetail } from "./views/timeline.js";
import { harness, sample, settle } from "./test-helpers.js";
import type { WaterDay } from "./water-model.js";
import type { ArchivedPlantSummary, CareEvent, HomeAssistantLike, PlantRecord } from "./types.js";

const hex = (n: number) => n.toString(16).padStart(32, "0");
const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;
const meta = (n: number) => ({ w: 1600, h: 1200, thumbhash: "b9gVDYT4V2eGeXd7hXeIeQd5hG+4", added_at: "2026-11-12T10:00:00Z", v: `${n}`.padStart(16, "a") });
type Entry = CareEvent & { plant_id: string; retired: boolean };
function entry(n: number, plantId: string, day: string, patch: Partial<CareEvent> = {}, retired = false): Entry {
  const at = `${day}T10:00:00Z`;
  return { schema_version: 2, id: uuid(n), kind: "note", provenance: "manual", task_id: null, occurred_at: at, local_date: day, created_at: at, updated_at: at, payload: { text: `Note ${n}` }, ...patch, plant_id: plantId, retired };
}
const aloe: PlantRecord = { ...structuredClone(sample), id: "aloe", name: "Aloe", acquired_at: "2025-08-01" };
const fern: PlantRecord = { ...structuredClone(sample), id: "fern", name: "Fern" };
const basil: ArchivedPlantSummary = { id: "basil", revision: 2, name: "Basil", created_at: "2024-01-01T00:00:00Z", acquired_at: null, archived_at: "2026-11-01T00:00:00Z", species: null, category: null, image: null, area_name: null, event_count: 1 };

// A backend that pages `entries` like the real command and records each
// timeline request.
function backend(entries: Entry[], options: { retired?: ArchivedPlantSummary[]; fail?: (msg: Record<string, unknown>) => boolean; hasCarePhotos?: boolean; water?: WaterDay[] } = {}) {
  const requests: Record<string, unknown>[] = [];
  const h = harness([aloe, fern], msg => {
    if (msg.type === "smart_plants/plants/list") return { plants: [aloe, fern], archived_count: options.retired?.length ?? 0, has_care_photos: options.hasCarePhotos ?? entries.some(e => e.photos?.length) };
    if (msg.type === "smart_plants/archive/list") return { plants: options.retired ?? [], photo_meta: {} };
    if (msg.type !== "smart_plants/care/timeline") return undefined;
    requests.push(structuredClone(msg));
    if (options.fail?.(msg)) return Promise.reject({ code: "unknown_error", message: "nope" });
    const scope = entries.filter(e => !msg.plant_id || e.plant_id === msg.plant_id);
    let list = scope.filter(e => (!msg.kinds || (msg.kinds as string[]).includes(e.kind)) && (e.photos?.length || !(msg.with_photos || (msg.photo_kinds as string[] | undefined)?.includes(e.kind))));
    if (msg.cursor) { const index = list.findIndex(e => e.id === msg.cursor); list = list.slice(index + 1); }
    const limit = Number(msg.limit ?? 50); const page = list.slice(0, limit);
    const care_photos = Object.fromEntries(page.flatMap(e => e.photos ?? []).map(id => [id, meta(parseInt(id, 16))]));
    return { events: structuredClone(page), care_photos, next_cursor: list.length > limit ? page.at(-1)!.id : null,
      facets: msg.cursor ? null : { kinds: [...new Set(scope.map(e => e.kind))], has_photos: scope.some(e => e.photos?.length), ...options.water ? { water: [...new Set(options.water.map(day => day.kind))] } : {} },
      ...msg.water ? { water: options.water!.filter(day => (msg.water as string[]).includes(day.kind)), ...msg.care === false ? { events: [] } : {} } : {} };
  });
  return { ...h, requests };
}

async function mountPage(hass: HomeAssistantLike, plants: PlantRecord[] = [aloe, fern], archivedCount = 0): Promise<SmartPlantsTimeline> {
  const page = document.createElement("smart-plants-timeline");
  page.l = ENGLISH; page.plants = plants; page.archivedCount = archivedCount; page.hass = hass;
  document.body.append(page);
  for (let i = 0; i < 4; i++) await settle(page);
  return page;
}
const shadow = (page: SmartPlantsTimeline) => page.shadowRoot!;
// An IntersectionObserver the test reports to by hand.
class FakeObserver {
  static all: FakeObserver[] = [];
  targets: Element[] = [];
  constructor(private readonly callback: IntersectionObserverCallback) { FakeObserver.all.push(this); }
  observe(target: Element): void { this.targets.push(target); }
  unobserve(): void { this.targets = []; }
  disconnect(): void { this.targets = []; }
  takeRecords(): IntersectionObserverEntry[] { return []; }
  static show(): void { for (const o of FakeObserver.all) if (o.targets.length) o.callback(o.targets.map(target => ({ isIntersecting: true, target }) as IntersectionObserverEntry), o as unknown as IntersectionObserver); }
}
const flushTimers = async (page: SmartPlantsTimeline) => { await new Promise(resolve => setTimeout(resolve, 200)); for (let i = 0; i < 3; i++) await settle(page); };

beforeEach(() => {
  resetTimelineChoice(); FakeObserver.all = [];
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
  vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(function (this: HTMLDialogElement) { this.open = true; });
  vi.spyOn(HTMLDialogElement.prototype, "close").mockImplementation(function (this: HTMLDialogElement) { this.open = false; });
});
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); history.replaceState(null, "", "/"); });

describe("care timeline model, for all plants", () => {
  it("says the age in full words", () => {
    expect(ageLabel(ENGLISH, "2025-08-01", "2026-11-12")).toBe("1 year, 3 months");
    expect(ageLabel(ENGLISH, "2025-08-01", "2026-08-01")).toBe("1 year");
    expect(ageLabel(ENGLISH, "2026-11-01", "2026-11-12")).toBe("less than a month");
    expect(ageLabel(ENGLISH, null, "2026-11-12")).toBe("");
  });
  it("counts the active filters", () => {
    const kinds: CareEvent["kind"][] = ["watering", "note", "pruning"];
    const count = (changes: Partial<TimelineFilter>, available = kinds) => activeFilters({ ...FILTER_AT_FIRST, ...changes }, available);
    // Waterings without photos are left out at first: that counts as no filter.
    expect(count({})).toBe(0);
    expect(count({ plainWaterings: true })).toBe(1);
    expect(count({ hidden: new Set(["watering"]) })).toBe(1);
    expect(count({ hidden: new Set(["watering", "note"]), photos: true })).toBe(3);
    // Waterings without photos can't show without waterings, or with photos only.
    expect(count({ hidden: new Set(["watering"]), plainWaterings: true })).toBe(1);
    expect(count({ photos: true, plainWaterings: true })).toBe(1);
    // Kinds the plant has none of don't count.
    expect(count({ hidden: new Set(["repotting"]) })).toBe(0);
    expect(count({ plainWaterings: true }, ["note"])).toBe(0);
  });
  it("names the plants of folded waterings with their count", () => {
    const names: Record<string, string> = { a: "Aloe", f: "Fern" };
    const events = [entry(1, "f", "2026-11-12"), entry(2, "a", "2026-11-12"), entry(3, "f", "2026-11-12")];
    expect(wateringsByPlant(events, event => names[(event as Entry).plant_id]!)).toBe("Fern 2×, Aloe");
  });
});

describe("api.careTimeline", () => {
  it("sends only the filters that are set and drops malformed entries", async () => {
    const good = entry(1, "aloe", "2026-11-12", { photos: [hex(1)] });
    const { hass, send } = harness([], () => ({ events: [good, { ...good, id: "bad", plant_id: undefined }, { ...good, id: uuid(2), payload: { text: 5 } }], care_photos: { [hex(1)]: meta(1) }, next_cursor: "c1", facets: { kinds: ["note"], has_photos: true } }));
    const page = await api.careTimeline(hass, { plantId: null, kinds: [], withPhotos: true, limit: 50 });
    expect(send.mock.calls[0]![0]).toEqual({ type: "smart_plants/care/timeline", with_photos: true, limit: 50 });
    expect(page.events.map(e => e.id)).toEqual([good.id]);
    expect(page.events[0]).toMatchObject({ plant_id: "aloe", retired: false });
    expect(page.nextCursor).toBe("c1");
    expect(page.facets).toEqual({ kinds: ["note"], hasPhotos: true, water: [] });
    expect(Object.keys(page.carePhotos)).toEqual([hex(1)]);
    await api.careTimeline(hass, { plantId: "aloe", kinds: ["note", "pruning"] }, "c1");
    expect(send.mock.calls[1]![0]).toEqual({ type: "smart_plants/care/timeline", plant_id: "aloe", kinds: ["note", "pruning"], cursor: "c1" });
    await api.careTimeline(hass, { photoKinds: ["watering"] });
    expect(send.mock.calls[2]![0]).toEqual({ type: "smart_plants/care/timeline", photo_kinds: ["watering"] });
  });
});

describe("the care timeline page", () => {
  const photoEntries = () => [
    entry(1, "aloe", "2026-11-12", { kind: "repotting", payload: { container: null, medium: null, note: "Bigger pot" }, photos: [hex(1), hex(2)] }),
    entry(2, "fern", "2026-11-10", { kind: "watering", payload: { note: null } }),
    entry(3, "basil", "2026-10-28", { photos: [hex(3)] }, true),
  ];

  // As the page asks for at first: all but waterings without a photo.
  const usual = { photo_kinds: ["watering"] };
  const box = (page: SmartPlantsTimeline, name: string) => [...shadow(page).querySelectorAll<HTMLLabelElement>(".fopt")].find(o => o.textContent?.trim() === name)!.querySelector("input")!;

  it("starts with everything but waterings without a photo, each with a button to its plant", async () => {
    const b = backend(photoEntries(), { retired: [basil] });
    const page = await mountPage(b.hass, [aloe, fern], 1);
    expect(b.requests).toEqual([{ type: "smart_plants/care/timeline", ...usual, limit: TIMELINE_PAGE }]);
    const cards = [...shadow(page).querySelectorAll<HTMLElement>(".tl-entry")];
    expect(cards.map(c => c.querySelector(".tl-plant")?.getAttribute("aria-label"))).toEqual(["Open Aloe", "Open Basil"]);
    // A retired plant's entry says so.
    expect(cards[1]!.querySelector(".tl-retired")?.textContent).toBe("Retired");
    expect(cards[0]!.querySelector(".tl-retired")).toBeNull();
    // No age while entries of several plants are shown.
    expect(shadow(page).querySelector(".tl-age")).toBeNull();
    expect(shadow(page).querySelector("h2.sr-only")?.textContent).toBe("Entries");
    expect([...shadow(page).querySelectorAll(".tl-month-h")].map(h => h.getAttribute("aria-level"))).toEqual(["3", "3"]);
    const filter = shadow(page).querySelector<HTMLButtonElement>("button.fbtn")!;
    expect(filter.getAttribute("aria-label")).toBe("Filter");
    expect(filter.getAttribute("aria-haspopup")).toBe("dialog");
    expect(shadow(page).querySelector(".badge")).toBeNull();
    expect(shadow(page).querySelector(".tl-photos button")?.getAttribute("aria-label")).toBe("Open photo 1 of 2: Aloe: Repotting on Nov 12, 2026");
  });

  it("opens a plant from its button, a retired one too", async () => {
    const b = backend(photoEntries(), { retired: [basil] });
    const page = await mountPage(b.hass, [aloe, fern], 1);
    const opened: TimelineOpenDetail[] = [];
    page.addEventListener("timeline-open-plant", e => opened.push(e.detail));
    shadow(page).querySelectorAll<HTMLButtonElement>(".tl-plant").forEach(button => button.click());
    expect(opened).toEqual([{ plantId: "aloe", eventId: uuid(1), retired: false }, { plantId: "basil", eventId: uuid(3), retired: true }]);
  });

  it("shows waterings with a photo at first, all of them or none as the filter says", async () => {
    const b = backend([entry(1, "aloe", "2026-11-12"), entry(2, "fern", "2026-11-10", { kind: "watering", payload: { note: null } }), entry(3, "fern", "2026-11-08", { kind: "watering", payload: { note: null }, photos: [hex(3)] })]);
    const page = await mountPage(b.hass);
    const shown = () => [...shadow(page).querySelectorAll<HTMLElement>("[data-kind]")].map(row => row.dataset.event ?? "plain");
    expect(shown()).toEqual([uuid(1), uuid(3)]);
    shadow(page).querySelector<HTMLButtonElement>("button.fbtn")!.click(); await settle(page);
    expect([...shadow(page).querySelectorAll(".fopt")].map(o => [o.textContent?.trim(), o.querySelector("input")!.checked])).toEqual([["Watering", true], ["Waterings without photos", false], ["Note", true], ["Only entries with photos", false]]);
    expect(shadow(page).querySelector(".factions")).toBeNull();
    box(page, "Waterings without photos").click(); await flushTimers(page);
    expect(b.requests.at(-1)).toEqual({ type: "smart_plants/care/timeline", limit: TIMELINE_PAGE });
    expect(shown()).toEqual([uuid(1), "plain", uuid(3)]);
    expect([".tl-title", ".tl-sub"].map(part => shadow(page).querySelector(`.tl-slim ${part}`)?.textContent)).toEqual(["Fern", "Watering"]);
    expect(shadow(page).querySelector(".badge")?.textContent).toBe("1");
    // With photos only, or without waterings, the choice below them rests.
    box(page, "Only entries with photos").click(); await flushTimers(page);
    expect(box(page, "Waterings without photos").disabled).toBe(true);
    expect(shown()).toEqual([uuid(3)]);
    box(page, "Only entries with photos").click(); box(page, "Watering").click(); await flushTimers(page);
    expect(box(page, "Waterings without photos").disabled).toBe(true);
    expect(b.requests.at(-1)).toEqual({ type: "smart_plants/care/timeline", kinds: ["fertilizing", "pruning", "repotting", "pest_control", "note", "task"], limit: TIMELINE_PAGE });
    expect(shown()).toEqual([uuid(1)]);
    // Reset goes back to the start.
    shadow(page).querySelector<HTMLButtonElement>(".factions button")!.click(); await flushTimers(page);
    expect(b.requests.at(-1)).toMatchObject(usual);
    expect(b.requests.at(-1)?.kinds).toBeUndefined();
    expect(shadow(page).querySelector(".badge")).toBeNull();
    expect(shown()).toEqual([uuid(1), uuid(3)]);
  });

  it("says so when there are only waterings, and shows them on request", async () => {
    const b = backend([entry(2, "fern", "2026-11-10", { kind: "watering", payload: { note: null } })]);
    const page = await mountPage(b.hass);
    const empty = shadow(page).querySelector("sp-empty-state")!;
    expect(empty.heading).toBe("Only waterings recorded so far.");
    expect(empty.querySelector("button")?.textContent).toBe("Show waterings");
    empty.querySelector<HTMLButtonElement>("button")!.click(); await flushTimers(page);
    expect(shadow(page).querySelector("sp-empty-state")).toBeNull();
    expect(shadow(page).querySelectorAll(".tl-slim")).toHaveLength(1);
  });

  it("draws an entry without photos small, with no picture, and new pots and cuts with more weight", async () => {
    const b = backend([entry(1, "aloe", "2026-11-12", { kind: "fertilizing", payload: { product: null, amount: null, unit: null, note: null } }), entry(2, "aloe", "2026-11-11", { kind: "repotting", payload: { container: "Clay", medium: null, note: "Bigger" } })]);
    const page = await mountPage(b.hass);
    const [plain, pot] = [...shadow(page).querySelectorAll<HTMLElement>(".tl-entry")];
    expect(shadow(page).querySelector(".tl-photos, .tl-card")).toBeNull();
    expect(plain!.querySelector(".tl-sub")?.textContent).toBe("Fertilizing");
    expect(plain!.querySelector(".tl-note")).toBeNull();
    expect(plain!.classList.contains("major")).toBe(false);
    expect(pot!.classList.contains("major")).toBe(true);
    expect(pot!.querySelector(".tl-sub")?.textContent).toBe("Repotting · Clay");
    expect(pot!.querySelector(".tl-note")?.textContent).toBe("Bigger");
  });

  it("shows an empty state without any care", async () => {
    const b = backend([]);
    const page = await mountPage(b.hass);
    const empty = shadow(page).querySelector("sp-empty-state")!;
    expect(empty.heading).toBe("No care recorded yet");
    expect(shadow(page).querySelector(".fbar")).toBeNull();
  });

  it("applies a filter at once and offers Reset filters when nothing matches", async () => {
    const b = backend(photoEntries());
    const page = await mountPage(b.hass);
    shadow(page).querySelector<HTMLButtonElement>("button.fbtn")!.click(); await settle(page);
    expect(shadow(page).querySelector(".fpanel")?.getAttribute("role")).toBe("dialog");
    expect(shadow(page).querySelector("button.fbtn")?.getAttribute("aria-expanded")).toBe("true");
    box(page, "Only entries with photos").click(); box(page, "Repotting").click(); box(page, "Note").click(); await flushTimers(page);
    expect(b.requests.at(-1)).toMatchObject({ kinds: ["watering", "fertilizing", "pruning", "pest_control", "task"], with_photos: true });
    expect(shadow(page).querySelector<HTMLButtonElement>("button.fbtn")!.getAttribute("aria-label")).toBe("Filter, 3 active");
    const empty = shadow(page).querySelector("sp-empty-state")!;
    expect(empty.heading).toBe("No entries with photos for this selection.");
    empty.querySelector<HTMLButtonElement>("button")!.click(); await flushTimers(page);
    expect(b.requests.at(-1)).toEqual({ type: "smart_plants/care/timeline", ...usual, limit: TIMELINE_PAGE });
    expect(shadow(page).querySelectorAll(".tl-entry, .tl-slim")).toHaveLength(2);
  });

  it("ticking the waterings without photos asks for every entry", async () => {
    const b = backend(photoEntries());
    const page = await mountPage(b.hass);
    shadow(page).querySelector<HTMLButtonElement>("button.fbtn")!.click(); await settle(page);
    box(page, "Waterings without photos").click();
    await flushTimers(page);
    expect(b.requests.at(-1)).toEqual({ type: "smart_plants/care/timeline", limit: TIMELINE_PAGE });
    expect(shadow(page).querySelector(".badge")?.textContent).toBe("1");
    // Escape closes the filter and focus goes back to its button.
    shadow(page).querySelector(".fwrap")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await settle(page);
    expect(shadow(page).querySelector(".fpanel")).toBeNull();
    expect(shadow(page).activeElement).toBe(shadow(page).querySelector("button.fbtn"));
  });

  it("shows one plant's entries with its age, picked from the plant chip", async () => {
    const b = backend(photoEntries(), { retired: [basil] });
    const page = await mountPage(b.hass, [aloe, fern], 1);
    const items = [...shadow(page).querySelectorAll("ha-dropdown ha-dropdown-item")];
    expect(items.map(item => item.getAttribute("value"))).toEqual(["all", "plant:aloe", "plant:fern", "plant:basil"]);
    // Retired plants follow the live ones, after a divider, marked as retired.
    expect(shadow(page).querySelector("ha-dropdown wa-divider")?.nextElementSibling).toBe(items[3]);
    expect(items[3]!.querySelector("[slot=details]")?.textContent).toBe("Retired");
    shadow(page).querySelector("ha-dropdown")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "plant:aloe" } } }));
    for (let i = 0; i < 4; i++) await settle(page);
    expect(b.requests.at(-1)).toMatchObject({ plant_id: "aloe", ...usual });
    expect(shadow(page).querySelector("button.pick")?.getAttribute("aria-label")).toBe("Plant: Aloe");
    expect(shadow(page).querySelector(".tl-plant")).toBeNull();
    expect(shadow(page).querySelector(".tl-age")?.textContent?.trim()).toBe("· 1 y 3 m");
    expect(shadow(page).querySelector(".tl-date .sr-only")?.textContent).toBe(", 1 year, 3 months");
  });

  it("loads older entries with Show older, focusing the first new one, and keeps them when a page fails", async () => {
    const many = Array.from({ length: 60 }, (_, i) => entry(10 + i, "fern", `2026-${String(11 - Math.floor(i / 28)).padStart(2, "0")}-${String(28 - (i % 28)).padStart(2, "0")}`, { photos: [hex(10 + i)] }));
    let failMore = true;
    const b = backend(many, { fail: msg => !!msg.cursor && failMore });
    const page = await mountPage(b.hass);
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(TIMELINE_PAGE);
    const more = () => shadow(page).querySelector<HTMLButtonElement>(".more button")!;
    expect(more().textContent?.trim()).toBe("Show older");
    more().click(); for (let i = 0; i < 3; i++) await settle(page);
    expect(shadow(page).querySelector(".more [role=alert]")?.textContent).toBe("Couldn't load older entries.");
    expect(more().textContent?.trim()).toBe("Try again");
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(TIMELINE_PAGE);
    failMore = false;
    more().click(); for (let i = 0; i < 4; i++) await settle(page);
    expect(b.requests.at(-1)?.cursor).toBe(many[TIMELINE_PAGE - 1]!.id);
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(60);
    expect(shadow(page).querySelector(".more")).toBeNull();
    expect((shadow(page).activeElement as HTMLElement | null)?.dataset.event).toBe(many[TIMELINE_PAGE]!.id);
  });

  it("keeps each watering on its own row, or in its day's, when a later page brings other care", async () => {
    const waterings = Array.from({ length: TIMELINE_PAGE }, (_, i) => entry(10 + i, "fern", "2026-11-20", { kind: "watering", payload: { note: null } }));
    const b = backend([...waterings, entry(99, "aloe", "2026-11-02")]);
    const page = await mountPage(b.hass);
    shadow(page).querySelector<HTMLButtonElement>("button.fbtn")!.click(); await settle(page);
    box(page, "Waterings without photos").click(); await flushTimers(page);
    // The page knows from the start that there is a note too.
    expect(shadow(page).querySelectorAll(".tl-slim")).toHaveLength(1);
    FakeObserver.show(); for (let i = 0; i < 4; i++) await settle(page);
    expect(shadow(page).querySelectorAll(".tl-slim")).toHaveLength(1);
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(1);
    box(page, "Note").click(); await flushTimers(page);
    // Only waterings are left: each has its own row.
    expect(shadow(page).querySelectorAll(".tl-slim")).toHaveLength(TIMELINE_PAGE);
  });

  it("keeps what a failed page let show while it tries again", async () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1136);
    const b = backend([entry(1, "aloe", "2026-11-28", { photos: [hex(1)] }), ...Array.from({ length: 59 }, (_, i) => entry(10 + i, "fern", "2026-11-20"))], { fail: msg => !!msg.cursor });
    const page = await mountPage(b.hass);
    const small = () => shadow(page).querySelectorAll(".tl-lines .tl-entry").length;
    expect(shadow(page).querySelector(".tl.wide")).not.toBeNull();
    expect(small()).toBe(0);
    const more = () => shadow(page).querySelector<HTMLButtonElement>(".more button")!;
    more().click(); for (let i = 0; i < 3; i++) await settle(page);
    expect(small()).toBe(TIMELINE_PAGE - 1);
    more().click(); await page.updateComplete;
    expect(more().getAttribute("aria-disabled")).toBe("true");
    expect(small()).toBe(TIMELINE_PAGE - 1);
  });

  it("shows nothing for another plant while every kind is switched off", async () => {
    const kinds: CareEvent["kind"][] = ["watering", "fertilizing", "pruning", "repotting", "pest_control", "note", "task"];
    timelineChoice.filter = { ...FILTER_AT_FIRST, hidden: new Set(kinds) };
    const b = backend(photoEntries());
    const page = await mountPage(b.hass);
    // Asked once, for the kinds there are.
    expect(b.requests).toHaveLength(1);
    expect(shadow(page).querySelector(".tl-entry")).toBeNull();
    expect(shadow(page).querySelector("sp-empty-state")!.heading).toBe("No entries for this selection.");
    expect(shadow(page).querySelector("button.fbtn")).not.toBeNull();
  });

  it("loads the next page by itself when the end of the list comes near", async () => {
    const many = Array.from({ length: 60 }, (_, i) => entry(10 + i, "fern", `2026-${String(11 - Math.floor(i / 28)).padStart(2, "0")}-${String(28 - (i % 28)).padStart(2, "0")}`, { photos: [hex(10 + i)] }));
    const b = backend(many);
    const page = await mountPage(b.hass);
    expect(b.requests).toHaveLength(1);
    FakeObserver.show(); for (let i = 0; i < 4; i++) await settle(page);
    expect(b.requests).toHaveLength(2);
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(60);
    // Focus stays where it was.
    expect(shadow(page).activeElement).toBeNull();
  });

  it("pages the viewer across plants, newest first, and loads the next page at the end", async () => {
    const many = [entry(1, "aloe", "2026-11-28", { photos: [hex(1)] }), ...Array.from({ length: 50 }, (_, i) => entry(10 + i, "fern", "2026-11-20", { kind: "watering", payload: { note: null } })),
      entry(99, "fern", "2026-10-01", { photos: [hex(99)] })];
    const b = backend(many);
    resetTimelineChoice();
    const page = await mountPage(b.hass);
    // With the plain waterings.
    shadow(page).querySelector<HTMLButtonElement>("button.fbtn")!.click(); await settle(page);
    box(page, "Waterings without photos").click(); await flushTimers(page);
    expect(b.requests.at(-1)?.photo_kinds).toBeUndefined();
    shadow(page).querySelector<HTMLButtonElement>(".tl-photos button")!.click(); await settle(page);
    const viewer = shadow(page).querySelector("sp-photo-viewer")!; await settle(viewer);
    const v = viewer.shadowRoot!;
    expect(v.querySelector("h2")?.textContent).toBe("Aloe · Note · Nov 28, 2026");
    expect(v.querySelector(".meta")?.textContent).toContain("Aloe · 1 y 3 m");
    expect(v.querySelector(".position")?.textContent).toBe("Photo 1 of 1");
    // Read-only: download only.
    expect([...v.querySelectorAll("ha-dropdown-item")].map(item => item.textContent?.trim())).toEqual(["Download"]);
    const next = v.querySelector<HTMLButtonElement>("button[aria-label='Next photo']")!;
    expect(next.disabled).toBe(false);
    next.click();
    for (let i = 0; i < 6; i++) { await settle(page); await settle(viewer); }
    expect(b.requests.at(-1)?.cursor).toBeTruthy();
    expect(v.querySelector(".position")?.textContent).toBe("Photo 2 of 2");
    expect(v.querySelector("h2")?.textContent).toBe("Fern · Note · Oct 1, 2026");
    expect(v.querySelector<HTMLButtonElement>("button[aria-label='Next photo']")!.disabled).toBe(true);
    v.querySelector<HTMLButtonElement>("button[aria-label='Close photo']")!.click(); await settle(page); await settle(page);
    expect(shadow(page).activeElement?.getAttribute("data-photo")).toBe(hex(99));
  });

  it("asks for no further page of the old choice while a new one loads", async () => {
    const many = Array.from({ length: 60 }, (_, i) => entry(10 + i, "fern", "2026-11-20", { photos: [hex(10 + i)] }));
    const b = backend(many);
    const page = await mountPage(b.hass);
    let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
    const send = b.hass.connection!.sendMessagePromise.bind(b.hass.connection);
    b.hass.connection!.sendMessagePromise = (async (msg: Record<string, unknown>) => { const reply = await send(msg as never); if (!msg.cursor) await gate; return reply; }) as typeof send;
    page.refresh = 1; await settle(page);
    FakeObserver.show(); await settle(page);
    expect(b.requests.filter(r => r.cursor)).toHaveLength(0);
    release(); for (let i = 0; i < 3; i++) await settle(page);
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(TIMELINE_PAGE);
    FakeObserver.show(); for (let i = 0; i < 3; i++) await settle(page);
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(60);
  });

  it("keeps the entries shown when it reads again, and waits for the viewer to close", async () => {
    const many = Array.from({ length: 60 }, (_, i) => entry(10 + i, "fern", "2026-11-20", { photos: [hex(10 + i)] }));
    const b = backend(many);
    const page = await mountPage(b.hass);
    FakeObserver.show(); for (let i = 0; i < 3; i++) await settle(page);
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(60);
    shadow(page).querySelector<HTMLButtonElement>(".tl-photos button")!.click(); await settle(page);
    const asked = b.requests.length;
    page.refresh = 1; for (let i = 0; i < 3; i++) await settle(page);
    expect(b.requests).toHaveLength(asked);
    const viewer = shadow(page).querySelector("sp-photo-viewer")!; await settle(viewer);
    viewer.shadowRoot!.querySelector<HTMLButtonElement>("button[aria-label='Close photo']")!.click();
    for (let i = 0; i < 5; i++) await settle(page);
    expect(b.requests).toHaveLength(asked + 2);
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(60);
  });

  it("keeps the plant chip and the filter in place while another plant loads", async () => {
    const b = backend(photoEntries());
    const page = await mountPage(b.hass);
    const pick = shadow(page).querySelector("button.pick");
    shadow(page).querySelector("ha-dropdown")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "plant:aloe" } } }));
    await page.updateComplete;
    expect(shadow(page).querySelector(".tl-wait")).not.toBeNull();
    expect(shadow(page).querySelector("button.pick")).toBe(pick);
    expect(shadow(page).querySelector("button.fbtn")).not.toBeNull();
    for (let i = 0; i < 4; i++) await settle(page);
    expect(shadow(page).querySelector(".tl-wait")).toBeNull();
    expect(shadow(page).activeElement).toBe(pick);
  });

  // Holds back every first page until released.
  function gated(b: ReturnType<typeof backend>) {
    let release!: () => void; const gate = new Promise<void>(resolve => { release = resolve; });
    const send = b.hass.connection!.sendMessagePromise.bind(b.hass.connection);
    b.hass.connection!.sendMessagePromise = (async (msg: Record<string, unknown>) => { const reply = await send(msg as never); if (msg.type === "smart_plants/care/timeline" && !msg.cursor) await gate; return reply; }) as typeof send;
    return release;
  }

  it("leaves the photos of a viewer opened during a read alone, and reads once it is closed", async () => {
    const entries = photoEntries(); const b = backend(entries);
    const page = await mountPage(b.hass);
    const release = gated(b);
    page.refresh = 1; await settle(page);
    shadow(page).querySelector<HTMLButtonElement>(".tl-photos button")!.click(); await settle(page);
    // Meanwhile every photo went.
    for (const item of entries) delete item.photos;
    release(); for (let i = 0; i < 4; i++) await settle(page);
    const viewer = shadow(page).querySelector("sp-photo-viewer")!; await settle(viewer);
    expect(viewer.shadowRoot!.querySelector(".position")?.textContent).toBe("Photo 1 of 3");
    const asked = b.requests.length;
    viewer.shadowRoot!.querySelector<HTMLButtonElement>("button[aria-label='Close photo']")!.click(); for (let i = 0; i < 5; i++) await settle(page);
    expect(b.requests.length).toBeGreaterThan(asked);
  });

  it("says in the viewer that older photos couldn't be loaded, and Next tries again", async () => {
    const many = Array.from({ length: 51 }, (_, i) => entry(10 + i, "fern", "2026-11-20", { photos: [hex(10 + i)] }));
    let fail = true;
    const b = backend(many, { fail: msg => !!msg.cursor && fail });
    const page = await mountPage(b.hass);
    shadow(page).querySelectorAll<HTMLButtonElement>(".tl-photos button")[49]!.click(); await settle(page);
    const viewer = shadow(page).querySelector("sp-photo-viewer")!; await settle(viewer);
    const v = viewer.shadowRoot!; const next = () => v.querySelector<HTMLButtonElement>("button[aria-label='Next photo']")!;
    next().click(); for (let i = 0; i < 5; i++) { await settle(page); await settle(viewer); }
    expect(v.querySelector("[role=alert]")?.textContent).toBe("Couldn't load older entries.");
    expect(next().disabled).toBe(false); expect(next().getAttribute("aria-busy")).toBe("false");
    fail = false;
    next().click(); for (let i = 0; i < 5; i++) { await settle(page); await settle(viewer); }
    expect(v.querySelector(".position")?.textContent).toBe("Photo 51 of 51");
    expect(v.querySelector("[role=alert]")).toBeNull();
  });

  it("keeps the entries with a note when reading them again fails", async () => {
    let fail = false;
    const b = backend(photoEntries(), { fail: () => fail });
    const page = await mountPage(b.hass);
    fail = true; page.refresh = 1; for (let i = 0; i < 4; i++) await settle(page);
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(2);
    fail = false;
    shadow(page).querySelector<HTMLButtonElement>(".load-error button")!.click(); for (let i = 0; i < 4; i++) await settle(page);
    expect(shadow(page).querySelector(".load-error")).toBeNull();
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(2);
  });

  it("names a care task as on the plant's page, and lists the plants once per change", async () => {
    const task = { id: "00000000000040008000000000000001", type: "custom", name: "Mist the leaves" };
    const plants = [{ ...aloe, care_tasks: [task] } as unknown as PlantRecord, fern];
    const b = backend(Array.from({ length: 40 }, (_, i) => entry(10 + i, "aloe", "2026-11-20", { kind: "task", task_id: task.id, payload: { note: null }, photos: [hex(10 + i)] })));
    const collators = vi.spyOn(Intl, "Collator");
    const page = await mountPage(b.hass, plants);
    expect(shadow(page).querySelector(".tl-sub")?.textContent).toBe("Mist the leaves");
    const made = collators.mock.calls.length; expect(made).toBeGreaterThan(0);
    page.hass = { ...b.hass }; await settle(page);
    expect(collators.mock.calls).toHaveLength(made);
  });

  it.each([["with entries shown", true], ["before the first ones came", false]])("reads again after it was taken out during a read, %s", async (_, shown) => {
    const { hass } = backend(photoEntries());
    const hang = () => vi.spyOn(api, "careTimeline").mockImplementationOnce(() => new Promise(() => undefined));
    if (!shown) hang();
    const page = await mountPage(hass);
    if (shown) { hang(); page.refresh = 1; await settle(page); }
    expect(shadow(page).querySelectorAll(".tl-entry[data-event]").length > 0).toBe(shown);
    page.remove(); await settle(page); document.body.append(page);
    for (let i = 0; i < 6; i++) await settle(page);
    expect(shadow(page).querySelector("[aria-busy=true]")).toBeNull();
    expect(shadow(page).querySelectorAll(".tl-entry[data-event]").length).toBeGreaterThan(0);
  });

  it("shows a failed first page with Retry", async () => {
    let fail = true;
    const b = backend(photoEntries(), { fail: () => fail });
    const page = await mountPage(b.hass);
    expect(shadow(page).querySelector("[role=alert]")?.textContent).toContain("The care timeline couldn't be loaded:");
    fail = false;
    shadow(page).querySelector<HTMLButtonElement>(".load-error button")!.click(); for (let i = 0; i < 3; i++) await settle(page);
    expect(shadow(page).querySelectorAll(".tl-entry")).toHaveLength(2);
  });
});

describe("the care timeline in the panel", () => {
  async function mount(hass: HomeAssistantLike): Promise<SmartPlantsPanel> {
    const el = new SmartPlantsPanel(); el.hass = hass; document.body.append(el);
    for (let i = 0; i < 3; i++) await settle(el);
    return el;
  }
  const menuValues = (el: SmartPlantsPanel) => [...el.shadowRoot!.querySelectorAll(".panel-appbar ha-dropdown ha-dropdown-item")].map(item => item.getAttribute("value"));

  it("is in the menu without photos; the header button comes only with a photo", async () => {
    const el = await mount(backend([entry(1, "aloe", "2026-11-12")]).hass);
    expect(menuValues(el)).toContain("timeline");
    expect(el.shadowRoot!.querySelector(".header-timeline")).toBeNull();
    const withPhoto = await mount(backend(photoEntries()).hass);
    expect(withPhoto.shadowRoot!.querySelector(".header-timeline")).not.toBeNull();
    // Only on the overview.
    withPhoto.shadowRoot!.querySelector<HTMLElement>("smart-plants-overview")!.dispatchEvent(new CustomEvent("open-plant", { detail: { plantId: "aloe" } }));
    await settle(withPhoto);
    expect(withPhoto.shadowRoot!.querySelector(".header-timeline")).toBeNull();
  });

  it("opens from the menu at its own address, and Back returns to the overview", async () => {
    const el = await mount(backend(photoEntries()).hass);
    el.shadowRoot!.querySelector(".panel-appbar ha-dropdown")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "timeline" } } }));
    await settle(el);
    expect(location.pathname).toBe("/smart-plants/timeline");
    // Home Assistant hands the new address back as the route.
    el.route = { prefix: "/smart-plants", path: "/timeline" }; await settle(el);
    expect(el.shadowRoot!.querySelector("h1")?.textContent).toBe("Care timeline");
    expect(el.shadowRoot!.querySelector("smart-plants-timeline")).not.toBeNull();
    el.shadowRoot!.querySelector<HTMLElement>(".back")!.click(); await settle(el);
    expect(el.shadowRoot!.querySelector("smart-plants-timeline")).toBeNull();
    expect(location.pathname).toBe("/smart-plants");
  });

  it("follows a link to /timeline", async () => {
    const el = new SmartPlantsPanel(); el.route = { prefix: "/smart-plants", path: "/timeline" }; el.hass = backend(photoEntries()).hass; document.body.append(el);
    for (let i = 0; i < 3; i++) await settle(el);
    expect(el.shadowRoot!.querySelector("smart-plants-timeline")).not.toBeNull();
  });

  it("opens a plant's Care tab with the entry highlighted, and a retired plant's page", async () => {
    // A watering: the test backend's care summary counts every entry as one.
    const aloeEntry = entry(1, "aloe", "2026-11-12", { kind: "watering", payload: { note: "Rain water" }, photos: [hex(1)] });
    const b = backend([aloeEntry, entry(3, "basil", "2026-10-28", { photos: [hex(3)] }, true)], { retired: [basil] });
    aloe.care_events = [{ ...aloeEntry, plant_id: undefined, retired: undefined } as unknown as CareEvent];
    try {
      const el = await mount(b.hass);
      el.shadowRoot!.querySelector(".panel-appbar ha-dropdown")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "timeline" } } }));
      await settle(el);
      const page = el.shadowRoot!.querySelector("smart-plants-timeline")!;
      for (let i = 0; i < 4; i++) await settle(page);
      page.shadowRoot!.querySelector<HTMLButtonElement>(".tl-plant")!.click();
      for (let i = 0; i < 4; i++) await settle(el);
      const row = el.shadowRoot!.querySelector<HTMLElement>(`.care-history [data-event="${aloeEntry.id}"]`)!;
      expect(row).not.toBeNull();
      expect(row.classList.contains("flash")).toBe(true);
      expect(el.shadowRoot!.activeElement).toBe(row);
      // Back on the timeline, a retired plant's button opens its page.
      el.shadowRoot!.querySelector(".panel-appbar ha-dropdown")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "back-to-overview" } } }));
      await settle(el);
      el.shadowRoot!.querySelector(".panel-appbar ha-dropdown")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "timeline" } } }));
      await settle(el);
      const again = el.shadowRoot!.querySelector("smart-plants-timeline")!;
      for (let i = 0; i < 4; i++) await settle(again);
      [...again.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tl-plant")].at(-1)!.click(); await settle(el);
      expect(location.pathname).toBe("/smart-plants/retired/basil");
      expect(el.shadowRoot!.querySelector("smart-plants-archive")).not.toBeNull();
    } finally { delete aloe.care_events; }
  });

  describe("Back from a plant opened on it", () => {
    // Home Assistant hands every new address to the panel as its route.
    let follow: (() => void) | undefined;
    afterEach(() => { if (follow) { window.removeEventListener("location-changed", follow); window.removeEventListener("popstate", follow); follow = undefined; } });
    const entries = () => [entry(1, "aloe", "2026-11-12", { photos: [hex(1)] }), entry(2, "fern", "2026-11-10", { photos: [hex(2)] }), entry(3, "basil", "2026-10-28", { photos: [hex(3)] }, true)];
    async function open(list: Entry[]) {
      history.replaceState(null, "", "/smart-plants");
      const b = backend(list, { retired: [basil] });
      const el = await mount(b.hass);
      follow = () => { el.route = { prefix: "/smart-plants", path: location.pathname.slice("/smart-plants".length) }; };
      window.addEventListener("location-changed", follow); window.addEventListener("popstate", follow);
      await menu(el, "timeline"); await rest(el);
      return { ...b, el };
    }
    const menu = async (el: SmartPlantsPanel, value: string) => { el.shadowRoot!.querySelector(".panel-appbar ha-dropdown")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value } } })); await settle(el); };
    const rest = async (el: SmartPlantsPanel) => { await new Promise(resolve => setTimeout(resolve, 20)); for (let i = 0; i < 6; i++) await settle(el); };
    const timeline = (el: SmartPlantsPanel) => el.shadowRoot!.querySelector("smart-plants-timeline");
    const heading = (el: SmartPlantsPanel) => el.shadowRoot!.querySelector("h1")!.textContent;
    const press = async (el: SmartPlantsPanel) => { el.shadowRoot!.querySelector<HTMLElement>(".back")!.click(); await rest(el); };
    const openPlant = async (el: SmartPlantsPanel, name: string) => { timeline(el)!.shadowRoot!.querySelector<HTMLButtonElement>(`.tl-plant[aria-label="Open ${name}"]`)!.click(); await rest(el); };
    const focusedEntry = (el: SmartPlantsPanel) => timeline(el)!.shadowRoot!.activeElement?.closest<HTMLElement>("[data-event]")?.dataset.event;

    it("returns to the same page, read again, with focus on the entry", async () => {
      const { el, requests } = await open(entries());
      const page = timeline(el)!;
      await openPlant(el, "Fern");
      expect(location.pathname).toBe("/smart-plants/plant/fern");
      expect(page.isConnected && page.hasAttribute("hidden")).toBe(true);
      const before = requests.length;
      await press(el);
      expect(location.pathname).toBe("/smart-plants/timeline");
      expect(timeline(el)).toBe(page);
      expect(page.hasAttribute("hidden")).toBe(false);
      expect(focusedEntry(el)).toBe(uuid(2));
      expect(page.shadowRoot!.activeElement!.matches(".tl-plant")).toBe(true);
      expect(requests.length).toBe(before + 1);
      // Back once more leads to the overview, and the page is gone.
      await press(el);
      expect(timeline(el)).toBeNull();
    });

    it("does the same with the browser's Back, and Forward opens the plant again", async () => {
      const { el } = await open(entries());
      await openPlant(el, "Fern");
      history.back(); await rest(el);
      expect(heading(el)).toBe("Care timeline");
      expect(focusedEntry(el)).toBe(uuid(2));
      history.forward(); await rest(el);
      expect(heading(el)).toBe("Fern");
      expect(location.pathname).toBe("/smart-plants/plant/fern");
      await press(el);
      expect(heading(el)).toBe("Care timeline");
      expect(focusedEntry(el)).toBe(uuid(2));
    });

    it("returns from a retired plant's page too", async () => {
      const { el } = await open(entries());
      await openPlant(el, "Basil");
      expect(location.pathname).toBe("/smart-plants/retired/basil");
      await press(el);
      expect(location.pathname).toBe("/smart-plants/timeline");
      expect(focusedEntry(el)).toBe(uuid(3));
    });

    it("lands on the next older entry when the entry is gone, then on a newer one, then on the page", async () => {
      const list = entries();
      const { el } = await open(list);
      await openPlant(el, "Fern");
      list.splice(1, 1); await press(el);
      expect(focusedEntry(el)).toBe(uuid(3));
      await openPlant(el, "Basil");
      list.splice(1, 1); await press(el);
      expect(focusedEntry(el)).toBe(uuid(1));
      await openPlant(el, "Aloe");
      list.splice(0, 1); await press(el);
      expect(timeline(el)!.shadowRoot!.activeElement?.tagName).toBe("H2");
    });

    it("reads on down to the entry when newer ones came", async () => {
      const list = Array.from({ length: TIMELINE_PAGE + 5 }, (_, i) => entry(100 + i, "aloe", new Date(Date.UTC(2026, 9, 1) - i * 86400000).toISOString().slice(0, 10), { photos: [hex(100 + i)] }));
      list[TIMELINE_PAGE - 1] = { ...list[TIMELINE_PAGE - 1]!, plant_id: "fern" };
      const { el } = await open(list);
      await openPlant(el, "Fern");
      list.unshift(entry(1, "aloe", "2026-11-12", { photos: [hex(1)] })); await press(el);
      expect(focusedEntry(el)).toBe(uuid(100 + TIMELINE_PAGE - 1));
    });

    it("keeps the way back over the plant's Notifications page", async () => {
      const { el } = await open(entries());
      await openPlant(el, "Fern");
      await menu(el, "notifications"); await rest(el);
      expect(heading(el)).toBe("Notifications");
      await press(el);
      expect(heading(el)).toBe("Fern");
      await press(el);
      expect(heading(el)).toBe("Care timeline");
      expect(location.pathname).toBe("/smart-plants/timeline");
      expect(focusedEntry(el)).toBe(uuid(2));
    });

    const openFromOverview = async (el: SmartPlantsPanel, plantId: string) => { el.shadowRoot!.querySelector<HTMLElement>("smart-plants-overview")!.dispatchEvent(new CustomEvent("open-plant", { detail: { plantId } })); await rest(el); };
    it("leads to the overview from a plant opened there, also after the timeline was used", async () => {
      const { el } = await open(entries());
      await openPlant(el, "Fern"); await press(el); await press(el);
      await openFromOverview(el, "fern");
      expect(timeline(el)).toBeNull();
      await press(el);
      expect(heading(el)).toBe("Smart Plants");
      expect(timeline(el)).toBeNull();
    });

    it("asks before the browser's Back drops picked photos, and stays on the plant", async () => {
      const { el } = await open(entries());
      await openPlant(el, "Fern");
      vi.spyOn(el as unknown as { _photosUnsaved(): boolean }, "_photosUnsaved").mockReturnValue(true);
      const confirm = vi.fn(() => false); vi.stubGlobal("confirm", confirm);
      history.back(); await rest(el);
      expect(confirm).toHaveBeenCalledTimes(1);
      expect(heading(el)).toBe("Fern");
      expect(location.pathname).toBe("/smart-plants/plant/fern");
      confirm.mockReturnValue(true); await press(el);
      expect(confirm).toHaveBeenCalledTimes(2);
      expect(heading(el)).toBe("Care timeline");
    });

    it("asks before the panel's own address drops picked photos, and keeps the way back on no", async () => {
      const { el } = await open(entries());
      await openPlant(el, "Fern");
      vi.spyOn(el as unknown as { _photosUnsaved(): boolean }, "_photosUnsaved").mockReturnValue(true);
      const confirm = vi.fn(() => false); vi.stubGlobal("confirm", confirm);
      // "Smart Plants" in Home Assistant's sidebar.
      const sidebar = async () => { history.pushState(null, "", "/smart-plants"); window.dispatchEvent(new CustomEvent("location-changed")); await rest(el); };
      await sidebar();
      expect(confirm).toHaveBeenCalledTimes(1);
      expect(heading(el)).toBe("Fern");
      expect(location.pathname).toBe("/smart-plants/plant/fern");
      confirm.mockReturnValue(true); await press(el);
      expect(heading(el)).toBe("Care timeline");
      expect(location.pathname).toBe("/smart-plants/timeline");
      await openPlant(el, "Fern"); await sidebar();
      expect(heading(el)).toBe("Smart Plants");
    });

    it("keeps picked photos on a plant opened by a link, also when the address comes late", async () => {
      const { el } = await open(entries());
      await press(el);
      history.pushState(null, "", "/smart-plants/plant/aloe"); window.dispatchEvent(new CustomEvent("location-changed")); await rest(el);
      expect(heading(el)).toBe("Aloe");
      const show = vi.spyOn(el as unknown as { _show(): void }, "_show");
      vi.spyOn(el as unknown as { _photosUnsaved(): boolean }, "_photosUnsaved").mockReturnValue(true);
      const confirm = vi.fn(() => false); vi.stubGlobal("confirm", confirm);
      window.removeEventListener("location-changed", follow!);
      history.pushState(null, "", "/smart-plants"); follow!(); await rest(el);
      el.requestUpdate(); await rest(el);
      expect(confirm).toHaveBeenCalledTimes(1);
      follow!(); await rest(el);
      expect(location.pathname).toBe("/smart-plants/plant/aloe");
      expect(show).not.toHaveBeenCalled();
    });

    it.each(["_loading", "_blocked"] as const)("goes back from a plant opened while the panel was not ready (%s)", async flag => {
      const { el } = await open(entries());
      const state = el as unknown as Record<typeof flag, boolean>;
      state[flag] = true; await settle(el);
      await openPlant(el, "Fern");
      expect(heading(el)).toBe("Fern");
      history.back(); await rest(el);
      expect(heading(el)).toBe("Care timeline");
      state[flag] = false; await rest(el);
      expect(heading(el)).toBe("Care timeline");
    });

    it("doesn't render while a plant is shown, and is up to date when it shows again", async () => {
      const { el } = await open(entries());
      await openPlant(el, "Fern");
      const page = timeline(el)!;
      const render = vi.spyOn(page as unknown as { render(): unknown }, "render");
      for (let i = 0; i < 3; i++) { el.hass = { ...el.hass! }; await settle(el); }
      const panel = el as unknown as { _plants: PlantRecord[] };
      panel._plants = panel._plants.map(p => p.id === "aloe" ? { ...p, name: "Aloe vera" } : p); await rest(el);
      expect(render).not.toHaveBeenCalled();
      await press(el);
      expect(page.shadowRoot!.querySelector(".tl-plant")!.textContent).toContain("Aloe vera");
      expect(focusedEntry(el)).toBe(uuid(2));
    });

    it("reads again when a change is saved only after going back", async () => {
      const { el, requests } = await open(entries());
      await openPlant(el, "Fern");
      let done!: () => void;
      const saving = (el as unknown as { _mutate(operation: () => Promise<void>): Promise<void> })._mutate(() => new Promise<void>(resolve => { done = resolve; }));
      history.back(); await rest(el);
      const before = requests.length;
      done(); await saving; await rest(el);
      expect(requests.length).toBe(before + 1);
    });

    it("doesn't lead Forward to a plant that is gone", async () => {
      const { el } = await open(entries());
      await openPlant(el, "Fern"); await press(el);
      (el as unknown as { _plants: PlantRecord[] })._plants = [aloe]; await settle(el);
      history.forward(); await rest(el);
      expect(heading(el)).toBe("Smart Plants");
      expect(location.pathname).toBe("/smart-plants");
    });
  });

  function photoEntries() { return [entry(1, "aloe", "2026-11-12", { photos: [hex(1)] })]; }
});

describe("rain and irrigation in the timeline", () => {
  const wet: WaterDay[] = [
    { id: "rain-2026-11-11", kind: "rain", date: "2026-11-11", at: "2026-11-11T00:00:00Z", amount_mm: 8, estimated: false, name: null, runs: 0, long_run: false, minutes: null, plant_ids: ["aloe", "fern"] },
    { id: "irrigation-s-2026-11-10", kind: "irrigation", date: "2026-11-10", at: "2026-11-10T06:00:00Z", amount_mm: null, estimated: false, name: "Drip line", runs: 2, long_run: false, minutes: 40, plant_ids: ["fern"] },
  ];
  const option = (page: SmartPlantsTimeline, label: string) => [...shadow(page).querySelectorAll<HTMLElement>(".fopt")].find(item => item.textContent?.trim() === label)?.querySelector("input");
  const show = async (page: SmartPlantsTimeline, label: string) => { option(page, label)!.click(); await flushTimers(page); };
  const titles = (page: SmartPlantsTimeline) => [...shadow(page).querySelectorAll("[data-kind=rain], [data-kind=irrigation]")].map(row => row.querySelector(".tl-line")?.textContent?.replace(/\s+/g, " ").trim());

  const openFilter = async (page: SmartPlantsTimeline) => { shadow(page).querySelector<HTMLButtonElement>("button.fbtn")!.click(); await settle(page); };

  it("offers no such filter without rain or irrigation", async () => {
    const { hass } = backend([entry(1, "aloe", "2026-11-12")]); const page = await mountPage(hass); await openFilter(page);
    expect(option(page, "Rain")).toBeUndefined(); expect(option(page, "Irrigation")).toBeUndefined();
  });
  it("leaves both out at first and shows them with their plants", async () => {
    const { hass, requests } = backend([entry(1, "aloe", "2026-11-12")], { water: wet }); const page = await mountPage(hass); await openFilter(page);
    expect(requests[0]).not.toHaveProperty("water"); expect(titles(page)).toEqual([]); expect(option(page, "Rain")!.checked).toBe(false);
    await show(page, "Rain"); expect(requests.at(-1)).toMatchObject({ water: ["rain"] }); expect(titles(page)).toEqual(["Rain 8 mmAloe, Fern"]);
    await show(page, "Irrigation"); expect(titles(page)).toEqual(["Rain 8 mmAloe, Fern", "Irrigation 2×, 40 minDrip line · Fern"]);
    expect(activeFilters(timelineChoice.filter, ["note"], ["rain", "irrigation"])).toBe(2);
  });
  it("says when an irrigation was on for unusually long", async () => {
    const { hass } = backend([entry(1, "aloe", "2026-11-12")], { water: [{ ...wet[1]!, runs: 1, long_run: true, minutes: 1440 }] }); const page = await mountPage(hass); await openFilter(page);
    await show(page, "Irrigation"); expect(titles(page)).toEqual(["Irrigation, 24 hrDrip line · On for unusually long · Fern"]);
  });
  it("shows water alone when every kind of care is off", async () => {
    const { hass, requests } = backend([entry(1, "aloe", "2026-11-12")], { water: wet }); const page = await mountPage(hass); await openFilter(page);
    await show(page, "Note"); expect(titles(page)).toEqual([]);
    await show(page, "Rain");
    expect(titles(page)).toEqual(["Rain 8 mmAloe, Fern"]); expect(shadow(page).querySelector(".tl-entry")).toBeNull();
    expect(requests.at(-1)).toMatchObject({ water: ["rain"] });
  });
});
