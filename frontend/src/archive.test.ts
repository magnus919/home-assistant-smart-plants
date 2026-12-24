import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SmartPlantsPanel, retiredSensors } from "./panel.js";
import { ENGLISH, createLocalizer } from "./localize.js";
import { daysBetween, durationText, monthsBetween } from "./views/archive.js";
import type { SmartPlantsArchive } from "./views/archive.js";
import { button, click, closeWithoutCancel, harness, manualVisibility, sample, settle } from "./test-helpers.js";
import type { ArchivedPlantSummary, ArchivedPlantView, HomeAssistantLike, PlantRecord, RestoreCheck } from "./types.js";

const summary: ArchivedPlantSummary = {
  id: "old", revision: 5, name: "Basil", created_at: "2023-03-20T08:00:00Z", acquired_at: "2023-03-14", archived_at: "2026-11-02T10:00:00Z",
  species: null, category: null, image: null, area_name: "Kitchen", event_count: 2,
};
const view: ArchivedPlantView = {
  ...summary, placement: null, tags: [], sources: { moisture: ["sensor.mock_moisture"] },
  events: [
    { schema_version: 2, id: "e2", kind: "note", provenance: "manual", task_id: null, occurred_at: "2026-11-02T10:00:00Z", local_date: "2026-11-02", created_at: "2026-11-02T10:00:00Z", updated_at: "2026-11-02T10:00:00Z", payload: { text: "Retired" } },
    { schema_version: 2, id: "e1", kind: "watering", provenance: "manual", task_id: null, occurred_at: "2026-10-28T10:00:00Z", local_date: "2026-10-28", created_at: "2026-10-28T10:00:00Z", updated_at: "2026-10-28T10:00:00Z", payload: { note: null } },
  ],
  summary: { watering_count: 1, last_watered_at: "2026-10-28T10:00:00Z", last_watered_local_date: "2026-10-28" },
};
const noConflicts: RestoreCheck = { name_taken: false, suggested_name: "Basil", sources_in_use: [], sources_missing: [], area_missing: false, blocked: null };

function withSensor(plant: PlantRecord): PlantRecord {
  const copy = structuredClone(plant);
  copy.roles = { ...copy.roles!, moisture: { ...copy.roles!.moisture, sources: [{ entity_id: "sensor.mock_moisture", registry_id: null }], primary_entity_id: "sensor.mock_moisture" } };
  return copy;
}
async function mount(hass: HomeAssistantLike): Promise<SmartPlantsPanel> {
  const el = new SmartPlantsPanel(); el.hass = hass; document.body.append(el); await settle(el); return el;
}
function menuValues(el: SmartPlantsPanel): string[] {
  const menu = el.shadowRoot!.querySelector(".panel-appbar ha-dropdown")!;
  return [...menu.querySelectorAll("ha-dropdown-item")].map(item => item.getAttribute("value") ?? "");
}
async function choose(el: SmartPlantsPanel, value: string): Promise<void> {
  // Retire and Delete sit in the plant card's menu, the rest in the header menu.
  const menu = value === "retire-plant" || value === "delete-plant" ? ".plant-menu" : ".panel-appbar ha-dropdown";
  el.shadowRoot!.querySelector(menu)!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value } } }));
  await settle(el);
}
async function archivePage(el: SmartPlantsPanel): Promise<SmartPlantsArchive> {
  const page = el.shadowRoot!.querySelector("smart-plants-archive")!;
  await settle(page); await settle(page);
  return page;
}

beforeEach(() => {
  vi.spyOn(HTMLDialogElement.prototype, "showModal").mockImplementation(function (this: HTMLDialogElement) { this.open = true; });
  vi.spyOn(HTMLDialogElement.prototype, "close").mockImplementation(function (this: HTMLDialogElement) { this.open = false; });
});
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); history.replaceState(null, "", "/"); });

describe("time together", () => {
  it("counts whole months", () => {
    expect(monthsBetween("2023-03-14", "2026-11-02T10:00:00Z")).toBe(43);
    expect(monthsBetween("2026-10-30T00:00:00Z", "2026-11-02T00:00:00Z")).toBe(0);
    expect(monthsBetween("2026-11-02T00:00:00Z", "2026-10-01T00:00:00Z")).toBe(0);
  });
  it("names years and months", () => {
    expect(durationText(ENGLISH, 43)).toBe("3 years, 7 months");
    expect(durationText(ENGLISH, 12)).toBe("1 year");
    expect(durationText(ENGLISH, 1)).toBe("1 month");
    expect(durationText(ENGLISH, 0)).toBe("0 months");
    expect(durationText(createLocalizer({ language: "de" }), 25)).toBe("2 Jahre, 1 Monat");
  });
  it("names days under a month", () => {
    expect(daysBetween("2026-10-27T08:00:00Z", "2026-11-08T00:33:00Z")).toBe(11);
    expect(durationText(ENGLISH, 0, 11)).toBe("11 days");
    expect(durationText(ENGLISH, 0, 1)).toBe("1 day");
    expect(durationText(ENGLISH, 0, 0)).toBe("Less than a day");
    expect(durationText(createLocalizer({ language: "de" }), 0, 11)).toBe("11 Tage");
    expect(durationText(ENGLISH, 2, 70)).toBe("2 months");
  });
});

describe("retiring a plant", () => {
  it("keeps the main sensor of each reading for a new plant", () => {
    expect(retiredSensors(withSensor(sample))).toEqual([{ role: "moisture", entity_id: "sensor.mock_moisture" }]);
    expect(retiredSensors(sample)).toEqual([]);
  });

  it("shows the archive menu item only once a plant is retired", async () => {
    const empty = await mount(harness().hass);
    expect(menuValues(empty)).not.toContain("archive");
    document.body.replaceChildren();
    const h = harness([sample], msg => msg.type === "smart_plants/plants/list" ? { plants: [sample], archived_count: 2 } : undefined);
    const el = await mount(h.hass);
    expect(menuValues(el)).toContain("archive");
    expect(el.shadowRoot!.querySelector('ha-dropdown-item[value="archive"] .menu-count')!.textContent).toBe("2");
  });

  it("retires from the delete dialog and offers a new plant with the sensors", async () => {
    const plant = withSensor(sample); let retired = false;
    const toasts: unknown[] = [];
    const h = harness([plant], msg => {
      if (msg.type === "smart_plants/plants/list") return { plants: retired ? [] : [plant], archived_count: retired ? 1 : 0 };
      if (msg.type === "smart_plants/plants/archive") { retired = true; return { archived: { ...summary, id: plant.id } }; }
      return undefined;
    });
    const el = await mount(h.hass);
    el.addEventListener("hass-notification", e => toasts.push((e as CustomEvent).detail));
    await click(el, "Aloe");
    await choose(el, "delete-plant");
    const dialog = el.shadowRoot!.querySelector("dialog")!;
    expect(dialog.textContent).toContain("retire the plant instead");
    button(el.shadowRoot!, "Retire instead").click(); await settle(el);
    expect(el.shadowRoot!.querySelector("dialog h2")!.textContent).toBe("Retire Aloe?");
    expect(el.shadowRoot!.querySelector("dialog")!.textContent).toContain("1 automation uses this plant's entities");
    await click(el, "Retire"); await settle(el); await settle(el);
    expect(h.calls.find(c => c.type === "smart_plants/plants/archive")).toMatchObject({ plant_id: plant.id, expected_revision: plant.revision });
    expect(h.calls.some(c => c.type === "smart_plants/plants/delete")).toBe(false);
    expect(menuValues(el)).toContain("archive");
    expect(toasts).toEqual([expect.objectContaining({ message: "Aloe retired", action: expect.objectContaining({ text: "Add plant with its sensors" }) })]);
  });

  it("goes to the overview after retiring, although the device's removal refreshed the panel first", async () => {
    const plant = withSensor(sample); let retired = false;
    const listeners = new Map<string, () => void>();
    const h = harness([plant], msg => {
      if (msg.type === "smart_plants/plants/list") return { plants: retired ? [] : [plant], archived_count: retired ? 1 : 0 };
      if (msg.type === "smart_plants/plants/archive") {
        // Home Assistant announces the removed device before the reply arrives.
        retired = true; listeners.get("device_registry_updated")!();
        return new Promise(resolve => setTimeout(() => resolve({ archived: { ...summary, id: plant.id } }), 20));
      }
      return undefined;
    });
    h.hass.connection.subscribeEvents = (async <T,>(callback: (event: T) => void, event: string) => { listeners.set(event, () => callback({} as T)); return () => undefined; }) as NonNullable<HomeAssistantLike["connection"]["subscribeEvents"]>;
    const el = await mount(h.hass);
    await click(el, "Aloe");
    await choose(el, "retire-plant");
    await click(el, "Retire");
    await new Promise(resolve => setTimeout(resolve, 40)); await settle(el); await settle(el);
    expect(el.shadowRoot!.textContent).not.toContain("deleted in another session");
    expect(overviewHidden(el)).toBe(false);
    expect(el.shadowRoot!.querySelector("h1")!.textContent).toBe("Smart Plants");
  });

  it.each([["retire-plant", "Retire", "archive"], ["delete-plant", "Delete", "delete"]])("keeps the plant page as it is while %s runs", async (item, confirm, command) => {
    const plant = withSensor(sample); let gone = false; let finish!: () => void;
    const listeners = new Map<string, () => void>();
    const h = harness([plant], msg => {
      if (msg.type === "smart_plants/plants/list") return { plants: gone ? [] : [plant], archived_count: 0 };
      if (msg.type === "config/device_registry/list" && gone) return [];
      if (msg.type === `smart_plants/plants/${command}`) {
        gone = true; listeners.get("device_registry_updated")!();
        return new Promise(resolve => { finish = () => resolve(command === "archive" ? { archived: { ...summary, id: plant.id } } : {}); });
      }
      return undefined;
    });
    h.hass.connection.subscribeEvents = (async <T,>(callback: (event: T) => void, event: string) => { listeners.set(event, () => callback({} as T)); return () => undefined; }) as NonNullable<HomeAssistantLike["connection"]["subscribeEvents"]>;
    const el = await mount(h.hass);
    await click(el, "Aloe"); await choose(el, item); await click(el, confirm);
    await settle(el); await settle(el); await settle(el);
    expect(el.shadowRoot!.textContent).not.toContain("Plant not found");
    expect(el.shadowRoot!.textContent).not.toContain("area changed");
    expect(el.shadowRoot!.querySelector(".hero-name")!.textContent).toBe("Aloe");
    // The overview never shows the plant that is gone, not even for a moment.
    const seen: number[] = [];
    const show = (el as unknown as { _show(view: unknown, force?: boolean): void })._show.bind(el);
    (el as unknown as { _show(view: unknown, force?: boolean): void })._show = (view, force) => { show(view, force); seen.push((el as unknown as { _plants: unknown[] })._plants.length); };
    finish(); await settle(el); await settle(el);
    expect(seen).toEqual([0]); expect(overviewHidden(el)).toBe(false);
  });

  it("reads the plants again when retiring fails after the device was removed", async () => {
    const plant = withSensor(sample); let gone = false; let fail!: () => void;
    const listeners = new Map<string, () => void>();
    const h = harness([plant], msg => {
      if (msg.type === "smart_plants/plants/list") return { plants: gone ? [] : [plant], archived_count: 0 };
      if (msg.type === "smart_plants/plants/archive") {
        gone = true; listeners.get("device_registry_updated")!();
        return new Promise((_, reject) => { fail = () => reject({ code: "unknown_error", message: "lost" }); });
      }
      return undefined;
    });
    h.hass.connection.subscribeEvents = (async <T,>(callback: (event: T) => void, event: string) => { listeners.set(event, () => callback({} as T)); return () => undefined; }) as NonNullable<HomeAssistantLike["connection"]["subscribeEvents"]>;
    const el = await mount(h.hass);
    await click(el, "Aloe"); await choose(el, "retire-plant"); await click(el, "Retire"); await settle(el);
    fail(); await settle(el); await settle(el);
    expect(el.shadowRoot!.textContent).toContain("deleted in another session");
  });

  it("puts a Retired plants button next to the bell on the overview", async () => {
    const h = harness([sample], msg => {
      if (msg.type === "smart_plants/plants/list") return { plants: [sample], archived_count: 1 };
      if (msg.type === "smart_plants/archive/list") return { plants: [summary] };
      return undefined;
    });
    const el = await mount(h.hass);
    const archiveButton = el.shadowRoot!.querySelector<HTMLElement & { label: string }>(".panel-appbar .header-archive")!;
    expect(archiveButton.label).toBe("Retired plants");
    archiveButton.click(); await settle(el);
    expect(el.shadowRoot!.querySelector("h1")!.textContent).toBe("Retired plants");
    expect(el.shadowRoot!.querySelector(".header-archive")).toBeNull();
    document.body.replaceChildren();
    const none = await mount(harness([sample]).hass);
    expect(none.shadowRoot!.querySelector(".header-archive")).toBeNull();
  });

  it("starts the new plant in the retired plant's area after its device is gone", async () => {
    const plant = withSensor(sample); let retired = false;
    const toasts: { action?: { action: () => void } }[] = [];
    const h = harness([plant], msg => {
      if (msg.type === "smart_plants/plants/list") return { plants: retired ? [] : [plant], archived_count: retired ? 1 : 0 };
      if (msg.type === "smart_plants/plants/archive") { retired = true; return { archived: { ...summary, id: plant.id } }; }
      if (msg.type === "config/device_registry/list") return retired ? [] : [{ id: `device-${plant.id}`, area_id: "garden", identifiers: [["smart_plants", plant.id]] }];
      if (msg.type === "get_states") return [{ entity_id: "sensor.mock_moisture", state: "30", attributes: { device_class: "moisture", unit_of_measurement: "%" }, last_changed: "2026-09-10T00:00:00+00:00", last_updated: "2026-09-10T00:00:00+00:00" }];
      return undefined;
    });
    const el = await mount(h.hass);
    el.addEventListener("hass-notification", e => toasts.push((e as CustomEvent).detail));
    await click(el, "Aloe");
    await choose(el, "retire-plant");
    await click(el, "Retire"); await settle(el); await settle(el);
    expect(h.calls.filter(c => c.type === "config/device_registry/list").length).toBeGreaterThan(1);
    toasts[0]!.action!.action(); await settle(el);
    const wizard = el.shadowRoot!.querySelector("smart-plants-wizard")!;
    await settle(wizard); await settle(wizard);
    const chosen = wizard as unknown as { area: string; moisture: { primary_entity_id: string | null } };
    expect(chosen.area).toBe("garden");
    expect(chosen.moisture.primary_entity_id).toBe("sensor.mock_moisture");
  });
});

describe("the archive page", () => {
  function archiveHarness(handler?: (msg: Record<string, unknown>) => unknown) {
    return harness([sample], msg => {
      const custom = handler?.(msg); if (custom !== undefined) return custom;
      if (msg.type === "smart_plants/plants/list") return { plants: [sample], archived_count: 1 };
      if (msg.type === "smart_plants/archive/list") return { plants: [summary] };
      if (msg.type === "smart_plants/archive/get") return { plant: view };
      if (msg.type === "smart_plants/archive/restore_check") return noConflicts;
      return undefined;
    });
  }

  it("lists retired plants and shows one with its dates and care history", async () => {
    const el = await mount(archiveHarness().hass);
    await choose(el, "archive");
    expect(el.shadowRoot!.querySelector("h1")!.textContent).toBe("Retired plants");
    let page = await archivePage(el);
    const row = page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!;
    expect(row.textContent).toContain("Basil");
    expect(row.textContent).toContain("2023");
    row.click(); await settle(el); page = await archivePage(el);
    const text = page.shadowRoot!.textContent!;
    expect(text).toContain("Kitchen");
    expect(text).toContain("Monitored for");
    expect(text).toContain("3 years, 7 months");
    expect(page.shadowRoot!.querySelectorAll(".list .li")).toHaveLength(2);
    expect(text).toContain("Watering: 1 · Note: 1");
    expect(text).not.toContain("watering event");
    expect(text).not.toContain("With you");
  });

  it("offers the care timeline, read-only, once a retired plant's log has photos", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const photoId = "0".repeat(31) + "1";
    const withPhotos: ArchivedPlantView = { ...view, events: [{ ...view.events[0]!, photos: [photoId] }, view.events[1]!],
      care_photos: { [photoId]: { w: 1600, h: 1200, thumbhash: "b9gVDYT4V2eGeXd7hXeIeQd5hG+4", added_at: "2026-11-02T10:00:00Z", v: "aaaaaaaaaaaaaaa1" } } };
    const el = await mount(archiveHarness(msg => msg.type === "smart_plants/archive/get" ? { plant: withPhotos } : undefined).hass);
    await choose(el, "archive");
    let page = await archivePage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el); page = await archivePage(el);
    const chips = () => [...page.shadowRoot!.querySelectorAll<HTMLButtonElement>(".fchip")];
    expect(chips().map(c => [c.textContent?.trim(), c.getAttribute("aria-pressed")])).toEqual([["All", "true"], ["With photos", "false"]]);
    chips()[1]!.click(); await settle(page);
    const tl = page.shadowRoot!.querySelector(".tl")!;
    expect(page.shadowRoot!.querySelector(".list")).toBeNull();
    expect(tl.querySelectorAll(".tl-entry")).toHaveLength(1);
    // Read-only: no options menu on the entry.
    expect(tl.querySelector("ha-dropdown, button[aria-label^='Options']")).toBeNull();
    expect(tl.querySelector(".tl-day-h")?.textContent?.replace(/\s+/g, " ").trim()).toBe("Mon, Nov 2 · 3 y 7 m, 3 years, 7 months");
    tl.querySelector<HTMLButtonElement>(".tl-photos button")!.click(); await settle(page);
    const viewer = page.shadowRoot!.querySelector("sp-photo-viewer")!; await settle(viewer);
    expect([...viewer.shadowRoot!.querySelectorAll("ha-dropdown-item")].map(item => item.textContent?.trim())).toEqual(["Download"]);
    // One photo: no strip.
    expect(viewer.shadowRoot!.querySelector(".strip")).toBeNull();
  });

  it("returns focus to the photo shown last when the retired plant's viewer closes", async () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => undefined)));
    const ids = ["0".repeat(31) + "1", "0".repeat(31) + "2", "0".repeat(31) + "3"];
    const meta = (n: number) => ({ w: 1600, h: 1200, thumbhash: "b9gVDYT4V2eGeXd7hXeIeQd5hG+4", added_at: "2026-11-02T10:00:00Z", v: `aaaaaaaaaaaaaaa${n}` });
    const withPhotos: ArchivedPlantView = { ...view, events: [{ ...view.events[0]!, photos: [ids[0]!, ids[1]!] }, { ...view.events[1]!, payload: { note: "Last drink" }, photos: [ids[2]!] }],
      care_photos: { [ids[0]!]: meta(1), [ids[1]!]: meta(2), [ids[2]!]: meta(3) } };
    const el = await mount(archiveHarness(msg => msg.type === "smart_plants/archive/get" ? { plant: withPhotos } : undefined).hass);
    await choose(el, "archive");
    let page = await archivePage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el); page = await archivePage(el);
    [...page.shadowRoot!.querySelectorAll<HTMLButtonElement>(".fchip")][1]!.click(); await settle(page);
    page.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tl-photos button")[0]!.click(); await settle(page);
    const viewer = page.shadowRoot!.querySelector("sp-photo-viewer")!; await settle(viewer);
    expect(viewer.shadowRoot!.querySelector(".position")?.textContent).toBe("Photo 1 of 3");
    viewer.shadowRoot!.querySelector("dialog")!.dispatchEvent(new KeyboardEvent("keydown", { key: "End", bubbles: true })); await settle(viewer);
    expect(viewer.shadowRoot!.querySelector(".position")?.textContent).toBe("Photo 3 of 3");
    viewer.shadowRoot!.querySelector<HTMLButtonElement>("button[aria-label='Close photo']")!.click(); await settle(page); await settle(page);
    expect(page.shadowRoot!.querySelector("sp-photo-viewer")).toBeNull();
    expect(page.shadowRoot!.activeElement?.getAttribute("data-photo")).toBe(ids[2]);
  });

  it("shows no filter on a retired plant's log without photos", async () => {
    const el = await mount(archiveHarness().hass);
    await choose(el, "archive");
    let page = await archivePage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el); page = await archivePage(el);
    expect(page.shadowRoot!.querySelector(".fchip, .tl")).toBeNull();
  });

  it("asks for the retired plant's current photo by its id", async () => {
    const image = { id: "img-old", content_type: "image/webp", width: 1, height: 1, created_at: summary.created_at };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new Blob(["image"], { type: "image/webp" }))));
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:retired");
    try {
      const h = archiveHarness(msg => msg.type === "smart_plants/archive/list" ? { plants: [{ ...summary, image }] } : undefined);
      const el = await mount(h.hass);
      await choose(el, "archive"); await archivePage(el);
      await vi.waitFor(() => expect(vi.mocked(fetch).mock.calls.map(([url]) => String(url))).toContain("/api/smart_plants/plants/old/image?v=img-old&size=thumb"));
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("loads a retired plant's photo once it comes near the screen, small in the list and larger on its page", async () => {
    const imageId = "0123456789abcdef0123456789abcdef"; const hash = "b9gVDYT4V2eGeXd7hXeIeQd5hG+4";
    const image = { id: imageId, content_type: "image/webp", width: 1, height: 1, created_at: summary.created_at };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new Blob(["image"], { type: "image/webp" }))));
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:retired");
    const screen = manualVisibility();
    try {
      const h = archiveHarness(msg => msg.type === "smart_plants/archive/list" ? { plants: [{ ...summary, image }], photo_meta: { [imageId]: { thumbhash: hash } } }
        : msg.type === "smart_plants/archive/get" ? { plant: { ...view, image } } : undefined);
      const el = await mount(h.hass);
      await choose(el, "archive"); let page = await archivePage(el);
      const photo = () => page.shadowRoot!.querySelector("sp-plant-photo")!;
      expect(photo().thumbhash).toBe(hash);
      expect(fetch).not.toHaveBeenCalled();
      screen.show(photo());
      await vi.waitFor(() => expect(fetch).toHaveBeenCalledOnce());
      expect(String(vi.mocked(fetch).mock.calls[0]![0])).toBe(`/api/smart_plants/plants/old/image?v=${imageId}&size=thumb`);
      await settle(page);
      expect(photo().shadowRoot!.querySelector("img")?.getAttribute("src")).toBe("blob:retired");
      page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el); page = await archivePage(el);
      // The page keeps the preview it read with the list.
      expect(photo().thumbhash).toBe(hash);
      screen.show(photo());
      await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
      expect(String(vi.mocked(fetch).mock.calls[1]![0])).toBe(`/api/smart_plants/plants/old/image?v=${imageId}&size=thumb2x`);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("closes the restore dialog the browser closed as Cancel and opens it again", async () => {
    const h = archiveHarness(msg => msg.type === "smart_plants/archive/restore_check" ? noConflicts : undefined);
    const el = await mount(h.hass);
    await choose(el, "archive");
    let page = await archivePage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el); page = await archivePage(el);
    const restore = button(page.shadowRoot!, "Restore");
    restore.click(); await settle(page); await settle(page);
    closeWithoutCancel(page.shadowRoot!.querySelector("dialog")!); await settle(page); await settle(page);
    expect(page.shadowRoot!.querySelector("dialog")).toBeNull();
    expect(page.shadowRoot!.activeElement).toBe(restore);
    expect(h.calls.some(c => c.type === "smart_plants/archive/restore")).toBe(false);
    restore.click(); await settle(page); await settle(page);
    expect(page.shadowRoot!.querySelector("dialog")?.open).toBe(true);
  });

  it("restores without sensors other plants use unless asked", async () => {
    const restored = { ...structuredClone(sample), id: "old", name: "Basil 2" };
    const h = archiveHarness(msg => {
      if (msg.type === "smart_plants/archive/restore_check") return { ...noConflicts, name_taken: true, suggested_name: "Basil 2", sources_in_use: [{ role: "moisture", entity_id: "sensor.mock_moisture", plants: ["Basil"] }] };
      if (msg.type === "smart_plants/archive/restore") return { plant: restored };
      return undefined;
    });
    const el = await mount(h.hass);
    await choose(el, "archive");
    let page = await archivePage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el); page = await archivePage(el);
    button(page.shadowRoot!, "Restore").click(); await settle(page); await settle(page);
    const dialog = page.shadowRoot!.querySelector("dialog")!;
    expect(dialog.textContent).toContain("A plant named Basil already exists.");
    expect(page.shadowRoot!.querySelector<HTMLInputElement>("#restore-name")!.value).toBe("Basil 2");
    expect(dialog.textContent).toContain("sensor.mock_moisture → Basil");
    button(page.shadowRoot!, "Restore without them").click(); await settle(page); await settle(el);
    expect(h.calls.find(c => c.type === "smart_plants/archive/restore")).toMatchObject({ plant_id: "old", expected_revision: 5, name: "Basil 2", include_sources_in_use: false });
  });

  it("refuses a restore name over 200 characters before asking Home Assistant", async () => {
    const h = archiveHarness(msg => msg.type === "smart_plants/archive/restore_check" ? { ...noConflicts, name_taken: true, suggested_name: "Basil 2" } : undefined);
    const el = await mount(h.hass);
    await choose(el, "archive");
    let page = await archivePage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el); page = await archivePage(el);
    button(page.shadowRoot!, "Restore").click(); await settle(page); await settle(page);
    const input = page.shadowRoot!.querySelector<HTMLInputElement>("#restore-name")!;
    // An emoji counts as one character; 200 of them are allowed.
    input.value = String.fromCodePoint(0x1F331).repeat(201); input.dispatchEvent(new Event("input")); await settle(page);
    page.shadowRoot!.querySelector<HTMLButtonElement>("dialog button.primary")!.click(); await settle(page);
    expect(page.shadowRoot!.querySelector("dialog")!.textContent).toContain("Enter a name of up to 200 characters.");
    expect(h.calls.some(c => c.type === "smart_plants/archive/restore")).toBe(false);
  });

  it("deletes a retired plant for good after confirming", async () => {
    let deleted = false;
    const h = archiveHarness(msg => {
      if (msg.type === "smart_plants/archive/delete") { deleted = true; return {}; }
      if (msg.type === "smart_plants/plants/list") return { plants: [sample], archived_count: deleted ? 0 : 1 };
      return undefined;
    });
    const el = await mount(h.hass);
    await choose(el, "archive");
    let page = await archivePage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el); page = await archivePage(el);
    button(page.shadowRoot!, "Delete for good").click(); await settle(page);
    expect(page.shadowRoot!.querySelector("dialog h2")!.textContent).toBe("Delete Basil for good?");
    expect(h.calls.some(c => c.type === "smart_plants/archive/delete")).toBe(false);
    [...page.shadowRoot!.querySelectorAll<HTMLButtonElement>("dialog button")].find(b => b.textContent === "Delete for good")!.click();
    await settle(page); await settle(el); await settle(el);
    expect(h.calls.find(c => c.type === "smart_plants/archive/delete")).toMatchObject({ plant_id: "old", expected_revision: 5 });
    expect(el.shadowRoot!.querySelector("smart-plants-archive")).toBeNull();
    expect(menuValues(el)).not.toContain("archive");
  });

  it("checks again when the name or a sensor was taken after the dialog opened", async () => {
    const restored = { ...structuredClone(sample), id: "old", name: "Basil 2" };
    let checks = 0; let restores = 0;
    const h = archiveHarness(msg => {
      if (msg.type === "smart_plants/archive/restore_check") return ++checks === 1 ? noConflicts : { ...noConflicts, name_taken: true, suggested_name: "Basil 2", sources_in_use: [{ role: "moisture", entity_id: "sensor.mock_moisture", plants: ["Basil"] }] };
      if (msg.type === "smart_plants/archive/restore") return ++restores === 1 ? Promise.reject({ code: "conflict", message: "changed" }) : { plant: restored };
      return undefined;
    });
    const el = await mount(h.hass);
    await choose(el, "archive");
    let page = await archivePage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el); page = await archivePage(el);
    button(page.shadowRoot!, "Restore").click(); await settle(page); await settle(page);
    expect(page.shadowRoot!.querySelector("#restore-name")).toBeNull();
    [...page.shadowRoot!.querySelectorAll<HTMLButtonElement>("dialog button")].find(b => b.textContent === "Restore")!.click();
    await settle(page); await settle(page); await settle(page);
    expect(h.calls.filter(c => c.type === "smart_plants/archive/restore")[0]).toMatchObject({ name: "Basil", expected_name_taken: false, expected_sources_in_use: [] });
    const dialog = page.shadowRoot!.querySelector("dialog")!;
    expect(dialog.textContent).toContain("Another plant took this name or a sensor in the meantime.");
    expect(dialog.textContent).toContain("sensor.mock_moisture → Basil");
    expect(page.shadowRoot!.querySelector<HTMLInputElement>("#restore-name")!.value).toBe("Basil 2");
    button(page.shadowRoot!, "Restore without them").click(); await settle(page); await settle(el);
    expect(h.calls.filter(c => c.type === "smart_plants/archive/restore")[1]).toMatchObject({ name: "Basil 2", include_sources_in_use: false, expected_name_taken: true, expected_sources_in_use: ["sensor.mock_moisture"] });
  });

  it("offers a free name again when the chosen one was taken after the dialog opened", async () => {
    let checks = 0;
    const h = archiveHarness(msg => {
      if (msg.type === "smart_plants/archive/restore_check") return { ...noConflicts, name_taken: true, suggested_name: ++checks === 1 ? "Basil 2" : "Basil 3" };
      if (msg.type === "smart_plants/archive/restore") return Promise.reject({ code: "conflict", message: "changed" });
      return undefined;
    });
    const el = await mount(h.hass);
    await choose(el, "archive");
    let page = await archivePage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el); page = await archivePage(el);
    button(page.shadowRoot!, "Restore").click(); await settle(page); await settle(page);
    page.shadowRoot!.querySelector<HTMLButtonElement>("dialog button.primary")!.click();
    await settle(page); await settle(page); await settle(page);
    expect(h.calls.filter(c => c.type === "smart_plants/archive/restore")[0]).toMatchObject({ name: "Basil 2", expected_name_taken: true });
    expect(page.shadowRoot!.querySelector("dialog")!.textContent).toContain("Another plant took this name or a sensor in the meantime.");
    expect(page.shadowRoot!.querySelector<HTMLInputElement>("#restore-name")!.value).toBe("Basil 3");
  });

  it("gives the list and each retired plant an address", async () => {
    const el = await mount(archiveHarness().hass);
    el.route = { prefix: "/smart-plants", path: "" }; await settle(el);
    await choose(el, "archive");
    expect(location.pathname).toBe("/smart-plants/retired");
    el.route = { prefix: "/smart-plants", path: "/retired" }; await settle(el);
    let page = await archivePage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".archive-row")!.click(); await settle(el);
    expect(location.pathname).toBe("/smart-plants/retired/old");
    el.route = { prefix: "/smart-plants", path: "/retired/old" }; await settle(el); page = await archivePage(el);
    expect(page.plantId).toBe("old");
    // Back in the browser goes from the plant to the list, then out.
    el.route = { prefix: "/smart-plants", path: "/retired" }; await settle(el); page = await archivePage(el);
    expect(page.plantId).toBeNull();
    el.route = { prefix: "/smart-plants", path: "" }; await settle(el);
    expect(el.shadowRoot!.querySelector("smart-plants-archive")).toBeNull();
    expect(overviewHidden(el)).toBe(false);
  });

  it("opens a retired plant from its link and goes back to the list", async () => {
    const el = await mount(archiveHarness().hass);
    el.route = { prefix: "/smart-plants", path: "/retired/old" }; await settle(el);
    const page = await archivePage(el);
    expect(page.plantId).toBe("old");
    expect(page.shadowRoot!.textContent).toContain("Monitored for");
    el.shadowRoot!.querySelector<HTMLElement>(".panel-appbar .back")!.click(); await settle(el);
    expect(location.pathname).toBe("/smart-plants/retired");
    expect((await archivePage(el)).plantId).toBeNull();
  });

  it("refreshes when a retired plant is deleted in another browser", async () => {
    let count = 1;
    const h = archiveHarness(msg => msg.type === "smart_plants/plants/list" ? { plants: [sample], archived_count: count } : msg.type === "smart_plants/archive/list" ? { plants: count ? [summary] : [] } : undefined);
    const listeners = new Map<string, () => void>();
    h.hass.connection.subscribeEvents = (async <T,>(callback: (event: T) => void, event: string) => { listeners.set(event, () => callback({} as T)); return () => undefined; }) as NonNullable<HomeAssistantLike["connection"]["subscribeEvents"]>;
    const el = await mount(h.hass);
    await choose(el, "archive");
    let page = await archivePage(el);
    expect(page.shadowRoot!.querySelectorAll(".archive-row")).toHaveLength(1);
    expect(listeners.has("smart_plants_archive_updated")).toBe(true);
    count = 0; listeners.get("smart_plants_archive_updated")!();
    await settle(el); await settle(el); page = await archivePage(el);
    expect(page.shadowRoot!.querySelectorAll(".archive-row")).toHaveLength(0);
    expect(page.shadowRoot!.textContent).toContain("There are no retired plants.");
  });
});

function overviewHidden(el: SmartPlantsPanel): boolean {
  return el.shadowRoot!.querySelector("smart-plants-overview")!.hidden;
}
