import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "lit";
import { SmartPlantsPanel } from "./panel.js";
import { ENGLISH } from "./localize.js";
import { renderPhotoPicker } from "./views/care-photos.js";
import { validResponse } from "./validation.js";
import { capabilities, click, deferred, harness, sample, settle } from "./test-helpers.js";
import type { CareEvent, CareTask, PlantRecord } from "./types.js";
import type { PickedPhoto } from "./views/care-photos.js";

// The care form as an overlay over the Care tab, "Show older" in the care
// history and the Plan chip, with a synthetic backend.

afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });

const PESTS_ID = "7c9e6679742540de944be07fc1f90ae7";
const pests: CareTask = { id: PESTS_ID, type: "pests", name: null, schedule: { kind: "interval", every: 2, unit: "weeks", growing_season_only: false }, instructions: null, baseline_done_on: null, last_done_at: null, last_skipped_on: null, created_on: "2026-09-01" };
const eventId = (n: number) => `e6e6553a-f34c-4d88-864c-${String(n).padStart(12, "0")}`;
// Waterings one day apart, the newest first.
function waterings(count: number): CareEvent[] {
  return Array.from({ length: count }, (_, i) => {
    const at = new Date(Date.UTC(2026, 10, 30, 8) - i * 86400000).toISOString().replace(".000Z", "+00:00");
    return { schema_version: 2, id: eventId(i + 1), kind: "watering", provenance: "manual", task_id: null, occurred_at: at, local_date: at.slice(0, 10), created_at: at, updated_at: at, payload: { note: `Watering ${i + 1}` } } as CareEvent;
  });
}

function backend(initial: Partial<PlantRecord> = {}, hooks: { add?: () => Promise<void>; photos?: boolean; takeOver?: boolean } = {}) {
  const plant: PlantRecord = { ...structuredClone(sample), care_events: [], care_tasks: [], rest_period: null, ...initial };
  let next = 100;
  const sorted = () => [...plant.care_events ?? []].sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at));
  const summary = () => {
    const watering = sorted().filter(e => e.kind === "watering");
    return { watering_count: watering.length, last_watered_at: watering[0]?.occurred_at ?? null, last_watered_local_date: watering[0]?.local_date ?? null };
  };
  const event = (kind: CareEvent["kind"], occurred: string, payload: CareEvent["payload"], taskId: string | null = null, id = eventId(next++)): CareEvent =>
    ({ schema_version: 2, id, kind, provenance: "manual", task_id: taskId, occurred_at: occurred, local_date: occurred.slice(0, 10), created_at: occurred, updated_at: occurred, payload });
  const h = harness([plant], msg => {
    switch (msg.type) {
      case "smart_plants/panel/info": return hooks.photos ? { ...capabilities, care_photo_limits: { per_entry: 4, per_plant: 100, total: 2000 } } : undefined;
      case "smart_plants/plants/list": return { plants: [structuredClone(plant)] };
      case "smart_plants/care/list": return { revision: plant.revision, events: sorted(), summary: summary() };
      case "smart_plants/care/add": {
        const add = () => {
          // A logged watering replaces a detected one and keeps its note when
          // it has none itself.
          const detected = hooks.takeOver && msg.kind === "watering" ? plant.care_events?.find(item => item.provenance === "sensor") : undefined;
          const payload = msg.payload as CareEvent["payload"];
          const added = event(msg.kind as CareEvent["kind"], msg.occurred_at as string, detected ? { ...payload, note: payload.note ?? detected.payload.note ?? null } : payload);
          plant.care_events = [added, ...(plant.care_events ?? []).filter(item => item !== detected)]; plant.revision++;
          return { plant: structuredClone(plant), event: added, summary: summary() };
        };
        return hooks.add ? hooks.add().then(add) : add();
      }
      case "smart_plants/care/edit": {
        const edited = event(msg.kind as CareEvent["kind"], msg.occurred_at as string, msg.payload as CareEvent["payload"], null, msg.event_id as string);
        plant.care_events = (plant.care_events ?? []).map(item => item.id === edited.id ? edited : item); plant.revision++;
        return { plant: structuredClone(plant), event: edited, summary: summary() };
      }
      case "smart_plants/care_tasks/complete": {
        const done = event("task", msg.occurred_at as string, { note: (msg.note as string | null) ?? null }, msg.task_id as string);
        plant.care_events = [done, ...plant.care_events ?? []]; plant.revision++;
        return { plant: structuredClone(plant), event_id: done.id };
      }
      default: return undefined;
    }
  });
  return { h, plant };
}

const root = (panel: SmartPlantsPanel) => panel.shadowRoot!;
const sheet = (panel: SmartPlantsPanel) => root(panel).querySelector("sp-care-sheet");
const heading = (panel: SmartPlantsPanel) => root(panel).querySelector("#care-form-heading")?.textContent?.trim();
const closeButton = (panel: SmartPlantsPanel) => sheet(panel)!.shadowRoot!.querySelector<HTMLButtonElement>("button.close")!;
const escape = async (panel: SmartPlantsPanel) => { sheet(panel)!.shadowRoot!.querySelector("dialog")!.dispatchEvent(new Event("cancel", { cancelable: true })); await settle(panel); };
const backdrop = async (panel: SmartPlantsPanel) => { const dialog = sheet(panel)!.shadowRoot!.querySelector("dialog")!; dialog.dispatchEvent(new Event("pointerdown", { bubbles: true })); dialog.click(); await settle(panel); };
const rows = (panel: SmartPlantsPanel) => [...root(panel).querySelectorAll<HTMLElement>(".care-history li[data-event]")];
const historyButton = (panel: SmartPlantsPanel, name: string) => [...root(panel).querySelectorAll<HTMLButtonElement>(".care-history button")].find(b => b.textContent?.trim() === name);
async function mount(b: ReturnType<typeof backend>, tab = "Care") {
  const panel = new SmartPlantsPanel(); panel.hass = b.h.hass; document.body.append(panel);
  await settle(panel); await click(panel, "Aloe"); if (tab) await click(panel, tab); await settle(panel);
  return panel;
}
async function type(panel: SmartPlantsPanel, control: HTMLInputElement, value: string) {
  control.value = value; control.dispatchEvent(new Event("input", { bubbles: true })); await settle(panel);
}
// The panel's own state, for the cases a synthetic backend can't easily
// reach.
interface PanelState {
  _refresh(show: boolean): Promise<void>; _edit(part: { name?: string }): void;
  _edits: { name: string } | null; _conflict: object | null; _notice: string;
  _careSavedId: string | null; _photoRetry: { plantId: string; eventId: string; kind: string; photos: PickedPhoto[]; total: number; message: string } | null;
}
const state = (panel: SmartPlantsPanel) => panel as unknown as PanelState;
const noteInput = (panel: SmartPlantsPanel) => [...root(panel).querySelectorAll("#care-form label")].find(label => label.textContent?.includes("Note (optional)"))!.querySelector("input")!;

describe("the care form overlay", () => {
  it("opens over the page from the history, the plant's header, the Overview tab and the chart", async () => {
    const b = backend();
    const panel = await mount(b, "");
    // The plant's header, on the Overview tab: the Care tab opens under the overlay.
    const hero = [...root(panel).querySelectorAll<HTMLButtonElement>(".hero-buttons button")].find(btn => btn.textContent?.trim() === "Log care")!;
    hero.focus(); hero.click(); await settle(panel);
    expect(sheet(panel)?.id).toBe("care-form");
    expect(heading(panel)).toBe("Log care");
    expect(root(panel).querySelector(".care-history")).not.toBeNull();
    // It is not part of the page's flow: no form card in the tab.
    expect(root(panel).querySelector(".tabpanel section#care-form")).toBeNull();
    closeButton(panel).click(); await settle(panel);
    expect(sheet(panel)).toBeNull();
    // Closed without saving, the page goes back to the tab it came from.
    expect(root(panel).querySelector(".care-history")).toBeNull();
    expect(root(panel).activeElement).toBe(hero);

    // The empty Recent care box on the Overview tab. The box is drawn again
    // when the tab comes back; focus goes to the new button.
    const recent = () => [...root(panel).querySelectorAll<HTMLButtonElement>(".empty-box button")].find(btn => btn.textContent?.trim() === "Log care")!;
    recent().focus(); recent().click(); await settle(panel);
    expect(heading(panel)).toBe("Log care");
    closeButton(panel).click(); await settle(panel);
    expect(root(panel).activeElement).toBe(recent());

    // The care history's header.
    await click(panel, "Care");
    historyButton(panel, "Log care")!.click(); await settle(panel);
    expect(heading(panel)).toBe("Log care");
    closeButton(panel).click(); await settle(panel);

    // A time picked on the History chart.
    (panel as unknown as { _logCareAt(kind: CareEvent["kind"], t: number): void })._logCareAt("fertilizing", Date.now() - 3600000); await settle(panel);
    expect(heading(panel)).toBe("Log care");
    expect(root(panel).querySelector<HTMLSelectElement>("#care-form select")!.value).toBe("fertilizing");
  });

  it("opens to edit an entry, to add photos and to mark a task done", async () => {
    const b = backend({ care_events: waterings(1), care_tasks: [pests] });
    const panel = await mount(b);
    const menu = () => root(panel).querySelector(".care-history ha-dropdown")!;
    menu().dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "edit" } } })); await settle(panel);
    expect(heading(panel)).toBe("Edit watering");
    expect(noteInput(panel).value).toBe("Watering 1");
    closeButton(panel).click(); await settle(panel);

    root(panel).querySelector(".care-plan ha-dropdown.task-menu")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "mark_done" } } })); await settle(panel);
    expect(heading(panel)).toBe("Check for pests done");
    expect([...root(panel).querySelectorAll("#care-form .care-actions button")].map(btn => btn.textContent?.trim())).toEqual(["Cancel", "Done"]);
  });

  it("starts on the first field with a mouse and on the heading on a phone", async () => {
    const b = backend();
    const panel = await mount(b);
    historyButton(panel, "Log care")!.focus();
    historyButton(panel, "Log care")!.click(); await settle(panel); await settle(sheet(panel)!);
    expect(root(panel).activeElement).toBe(root(panel).querySelector("#care-form select"));
    closeButton(panel).click(); await settle(panel);
    // Focus goes back to where the overlay was opened from.
    expect(root(panel).activeElement).toBe(historyButton(panel, "Log care"));

    vi.spyOn(window, "matchMedia").mockImplementation(query => ({ matches: query.includes("max-width: 600px"), media: query, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false }) as MediaQueryList);
    historyButton(panel, "Log care")!.click(); await settle(panel); await settle(sheet(panel)!);
    expect(root(panel).activeElement).toBe(root(panel).querySelector("#care-form-heading"));
  });

  it("closes at once when nothing changed, and asks before dropping changes", async () => {
    const b = backend();
    const panel = await mount(b);
    historyButton(panel, "Log care")!.click(); await settle(panel);
    await escape(panel);
    expect(sheet(panel)).toBeNull();

    historyButton(panel, "Log care")!.click(); await settle(panel);
    await type(panel, noteInput(panel), "Half a can");
    closeButton(panel).click(); await settle(panel);
    const ask = root(panel).querySelector("#care-form .care-ask")!;
    expect(ask.getAttribute("role")).toBe("alertdialog");
    expect(ask.textContent).toContain("Discard?");
    expect([...ask.querySelectorAll("button")].map(btn => btn.textContent?.trim())).toEqual(["Keep editing", "Discard"]);
    expect(root(panel).activeElement).toBe(ask.querySelector(".keep"));
    // Escape keeps editing, with the note.
    await escape(panel); await settle(panel);
    expect(root(panel).querySelector("#care-form .care-ask")).toBeNull();
    expect(noteInput(panel).value).toBe("Half a can");
    // A tap beside the question keeps editing too.
    closeButton(panel).click(); await settle(panel);
    root(panel).querySelector<HTMLElement>("#care-form .care-ask-layer")!.click(); await settle(panel);
    expect(sheet(panel)).not.toBeNull();
    // A selection dragged from a field onto the backdrop does not close.
    const dialog = sheet(panel)!.shadowRoot!.querySelector("dialog")!;
    noteInput(panel).dispatchEvent(new Event("pointerdown", { bubbles: true, composed: true })); dialog.click(); await settle(panel);
    expect(root(panel).querySelector("#care-form .care-ask")).toBeNull();
    // A tap on the backdrop asks as well; Discard closes.
    dialog.dispatchEvent(new Event("pointerdown", { bubbles: true })); dialog.click(); await settle(panel);
    root(panel).querySelector<HTMLButtonElement>("#care-form .care-ask .go")!.click(); await settle(panel);
    expect(sheet(panel)).toBeNull();
    expect(b.h.calls.some(c => c.type === "smart_plants/care/add")).toBe(false);
  });

  it("can't be closed while it saves, and shows a failed save inside", async () => {
    const gate = deferred<void>();
    let fail = true;
    const b = backend({}, { add: async () => { await gate.promise; if (fail) { fail = false; throw { code: "storage_failed", message: "disk" }; } } });
    const panel = await mount(b);
    historyButton(panel, "Log care")!.click(); await settle(panel);
    const save = root(panel).querySelector<HTMLButtonElement>("#care-form .care-actions .save")!;
    save.focus(); save.click(); await settle(panel);
    expect(closeButton(panel).disabled).toBe(true);
    expect(save.getAttribute("aria-disabled")).toBe("true");
    expect(save.textContent?.trim()).toBe("Saving…");
    await escape(panel);
    closeButton(panel).click(); await backdrop(panel);
    expect(sheet(panel)).not.toBeNull();
    expect(root(panel).querySelector("#care-form .care-ask")).toBeNull();
    gate.resolve(); await settle(panel); await settle(panel);
    // The error sits right above the save button, and focus stays on it.
    const foot = root(panel).querySelector("#care-form [slot=footer]")!;
    expect(foot.querySelector(".care-error[role=alert]")).not.toBeNull();
    expect(foot.lastElementChild?.contains(save)).toBe(true);
    expect(root(panel).activeElement).toBe(save);
    expect(root(panel).querySelector(".panel-content > p.error")).toBeNull();
  });

  it("closes after saving and highlights and focuses the new entry for a moment", async () => {
    const timers: Array<() => void> = [];
    const setTimer = window.setTimeout.bind(window);
    vi.spyOn(window, "setTimeout").mockImplementation(((handler: () => void, delay?: number) => {
      if (delay === 2000) { timers.push(handler); return 0; }
      return setTimer(handler, delay);
    }) as typeof window.setTimeout);
    const b = backend({ care_events: waterings(3) });
    const panel = await mount(b);
    historyButton(panel, "Log care")!.click(); await settle(panel);
    await type(panel, noteInput(panel), "Fresh one");
    root(panel).querySelector<HTMLButtonElement>("#care-form .care-actions .save")!.click(); await settle(panel); await settle(panel);
    expect(sheet(panel)).toBeNull();
    const row = rows(panel)[0]!;
    expect(row.textContent).toContain("Fresh one");
    expect(row.classList.contains("flash")).toBe(true);
    expect(root(panel).activeElement).toBe(row);
    expect(root(panel).querySelector(".care-history .care-announce")?.textContent).toBe("Saved");
    timers.forEach(run => run()); await settle(panel);
    expect(rows(panel)[0]!.classList.contains("flash")).toBe(false);
  });

  it("shows a form that can't save with a short reason and Reload", async () => {
    const b = backend();
    const panel = await mount(b);
    historyButton(panel, "Log care")!.click(); await settle(panel);
    expect(root(panel).querySelector("#care-form .care-stale")).toBeNull();
    // The care history was read for an older revision of the plant.
    b.plant.revision++;
    await (panel as unknown as { _refresh(show: boolean): Promise<void> })._refresh(false);
    (panel as unknown as { _careHistory: { revision: number } })._careHistory = { ...(panel as unknown as { _careHistory: object })._careHistory, revision: 0 };
    await settle(panel);
    const stale = root(panel).querySelector("#care-form .care-stale")!;
    expect(stale.textContent).toContain("Changed elsewhere.");
    expect(root(panel).querySelector<HTMLFieldSetElement>("#care-form fieldset")!.disabled).toBe(true);
    stale.querySelector("button")!.click(); await settle(panel); await settle(panel);
    expect(root(panel).querySelector("#care-form .care-stale")).toBeNull();
    expect(root(panel).querySelector<HTMLFieldSetElement>("#care-form fieldset")!.disabled).toBe(false);
  });
});

describe("the care form overlay, when things go wrong", () => {
  // The plant renamed elsewhere while the form is open.
  async function conflicted(panel: SmartPlantsPanel, b: ReturnType<typeof backend>) {
    b.plant.name = "Renamed elsewhere"; b.plant.revision++;
    await state(panel)._refresh(false); await settle(panel);
  }

  it("keeps unsaved plant settings when Reload takes over a change made elsewhere", async () => {
    const b = backend();
    const panel = await mount(b);
    state(panel)._edit({ name: "Name not saved yet" });
    historyButton(panel, "Log care")!.click(); await settle(panel);
    const note = noteInput(panel); note.focus();
    await conflicted(panel, b);
    expect(state(panel)._conflict).not.toBeNull();
    // The locked form leaves no field focused: focus goes to Reload.
    const reload = root(panel).querySelector<HTMLButtonElement>("#care-form .care-stale .reload")!;
    expect(root(panel).activeElement).toBe(reload);
    reload.click(); await settle(panel); await settle(panel);
    expect(state(panel)._conflict).toBeNull();
    expect(state(panel)._edits?.name).toBe("Name not saved yet");
    expect(root(panel).querySelector("#care-form .care-stale")).toBeNull();
    // Reload is gone: focus goes to the heading.
    expect(root(panel).activeElement).toBe(root(panel).querySelector("#care-form-heading"));
  });

  it("offers Reload next to a failed photo upload, and asks only about the photos", async () => {
    const b = backend({ care_events: waterings(1) }, { photos: true });
    const panel = await mount(b);
    historyButton(panel, "Log care")!.click(); await settle(panel);
    // The entry is saved; one photo failed.
    const photo = { key: 1, photoKey: "k", file: new File([], "leaf.webp"), url: "blob:leaf", status: "failed" } as PickedPhoto;
    state(panel)._careSavedId = eventId(1);
    state(panel)._photoRetry = { plantId: b.plant.id, eventId: eventId(1), kind: "watering", photos: [photo], total: 1, message: "1 photo was not uploaded." };
    await settle(panel);
    const retry = () => root(panel).querySelector<HTMLButtonElement>("#care-form .photo-alert .retry")!;
    expect(retry().disabled).toBe(false);
    // Saved with a failed photo, then changed elsewhere: Retry waits for
    // Reload, which is shown instead of leaving no way on.
    await conflicted(panel, b);
    expect(retry().disabled).toBe(true);
    root(panel).querySelector<HTMLButtonElement>("#care-form .care-stale .reload")!.click(); await settle(panel); await settle(panel);
    expect(retry().disabled).toBe(false);
    // Closing asks about the photos, not about the saved entry.
    closeButton(panel).click(); await settle(panel);
    expect(root(panel).querySelector("#care-form .care-ask")?.textContent).toContain("Discard photos?");
    expect([...root(panel).querySelectorAll("#care-form .care-ask button")].map(btn => btn.textContent?.trim())).toEqual(["Keep", "Discard"]);
  });

  it("gives focus back to the field after Keep editing", async () => {
    const b = backend();
    const panel = await mount(b);
    historyButton(panel, "Log care")!.click(); await settle(panel);
    const note = noteInput(panel);
    note.focus(); await type(panel, note, "Half a can");
    await escape(panel);
    root(panel).querySelector<HTMLButtonElement>("#care-form .care-ask .keep")!.click(); await settle(panel);
    expect(root(panel).activeElement).toBe(note);
  });

  it("confirms a saved entry with a toast, not with a bar that moves the page", async () => {
    const panel = await mount(backend());
    const toasts: string[] = []; panel.addEventListener("hass-notification", e => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
    historyButton(panel, "Log care")!.click(); await settle(panel);
    root(panel).querySelector<HTMLButtonElement>("#care-form .care-actions .save")!.click(); await settle(panel); await settle(panel);
    expect(toasts).toEqual(["Saved"]);
    expect(root(panel).querySelector(".panel-content > p.notice")).toBeNull();
  });

  it("sums up the waterings in a short line", async () => {
    const panel = await mount(backend({ care_events: waterings(3) }));
    expect(root(panel).querySelector(".care-status p")?.textContent?.trim()).toMatch(/^Watered 3× · last Nov 30(, 2026)?$/);
  });
});

describe("show older", () => {
  it("shows the newest ten entries, ten more on each press, and starts over with a new filter", async () => {
    const events = waterings(23);
    events[22] = { ...events[22]!, kind: "note", payload: { text: "Oldest note" } };
    const b = backend({ care_events: events });
    const panel = await mount(b);
    expect(rows(panel)).toHaveLength(10);
    historyButton(panel, "Show older")!.click(); await settle(panel);
    expect(rows(panel)).toHaveLength(20);
    // Focus moves to the first entry just shown.
    expect(root(panel).activeElement).toBe(rows(panel)[10]);
    historyButton(panel, "Show older")!.click(); await settle(panel);
    expect(rows(panel)).toHaveLength(23);
    expect(historyButton(panel, "Show older")).toBeUndefined();
    historyButton(panel, "Watering")!.click(); await settle(panel);
    expect(rows(panel)).toHaveLength(10);
    historyButton(panel, "All")!.click(); await settle(panel);
    expect(rows(panel)).toHaveLength(10);
  });

  it("always shows an entry just saved, even beyond the first ten or outside the filter", async () => {
    const events = waterings(23);
    events[22] = { ...events[22]!, kind: "note", payload: { text: "Oldest note" } };
    const b = backend({ care_events: events });
    const panel = await mount(b);
    historyButton(panel, "Watering")!.click(); await settle(panel);
    (panel as unknown as { _editCare(event: CareEvent): void; _showCareSheet(): void })._editCare(events[22]!);
    (panel as unknown as { _showCareSheet(): void })._showCareSheet(); await settle(panel);
    await type(panel, root(panel).querySelector<HTMLInputElement>("#care-form input[type=text]")!, "Oldest note, edited");
    root(panel).querySelector<HTMLButtonElement>("#care-form .care-actions .save")!.click(); await settle(panel); await settle(panel);
    expect(sheet(panel)).toBeNull();
    expect(root(panel).querySelector(".care-history .fchip[aria-pressed=true]")?.textContent?.trim()).toBe("All");
    expect(rows(panel)).toHaveLength(23);
    const row = rows(panel).find(item => item.dataset.event === events[22]!.id)!;
    expect(row.textContent).toContain("Oldest note, edited");
    expect(root(panel).activeElement).toBe(row);
  });
});

describe("the Plan chip", () => {
  it("sits in the status line only while there is no plan and there are entries, and leads to the plan", async () => {
    const empty = await mount(backend());
    expect(root(empty).querySelector(".plan-chip")).toBeNull();
    document.body.replaceChildren();

    const panel = await mount(backend({ care_events: waterings(2) }));
    const chip = root(panel).querySelector<HTMLButtonElement>(".care-status .plan-chip")!;
    expect(chip.textContent?.trim()).toBe("Plan");
    // Its name is the text it shows.
    expect(chip.hasAttribute("aria-label")).toBe(false);
    // The plan waits below the history.
    const order = [...root(panel).querySelectorAll(".care-history, .care-plan")].map(node => node.classList.contains("care-plan") ? "plan" : "history");
    expect(order).toEqual(["history", "plan"]);
    chip.click(); await settle(panel);
    expect(root(panel).activeElement).toBe(root(panel).querySelector(".care-plan .empty-box button"));
    expect(root(panel).querySelector(".care-plan")!.classList.contains("flash")).toBe(true);
    document.body.replaceChildren();

    const planned = await mount(backend({ care_events: waterings(2), care_tasks: [pests] }));
    expect(root(planned).querySelector(".plan-chip")).toBeNull();
    expect([...root(planned).querySelectorAll(".care-history, .care-plan")].map(node => node.classList.contains("care-plan") ? "plan" : "history")).toEqual(["plan", "history"]);
  });
});

describe("the Add photo tile", () => {
  const draw = (patch: Partial<Parameters<typeof renderPhotoPicker>[0]>) => {
    const container = document.createElement("div"); document.body.append(container);
    render(renderPhotoPicker({ l: ENGLISH, hass: undefined, plantId: "plant-1", event: undefined, photos: {}, removed: new Set(), picked: [], preparing: 0, full: "", multiple: true, accept: "image/*", disabled: false, dropping: false,
      onPick: () => undefined, onRemovePicked: () => undefined, onToggleStored: () => undefined, ...patch }), container);
    return container;
  };
  const picked = (key: number) => ({ key, photoKey: `${key}`.padStart(32, "a"), file: new File(["x"], "leaf.webp", { type: "image/webp" }), url: `blob:${key}`, status: "picked" as const, progress: 0, announced: 0, position: 0, error: "" });

  it("takes the next free place after the photos under a Photos heading, and leaves at the limit", () => {
    const container = draw({ picked: [picked(1), picked(2)], preparing: 1 });
    expect(container.querySelector(".photo-field .field-label")?.textContent).toBe("Photos");
    expect(container.querySelector(".photo-field")?.getAttribute("role")).toBe("group");
    const items = [...container.querySelectorAll(".photo-previews > li")].map(item => item.className);
    expect(items).toEqual(["picked", "picked", "preparing", "photo-add"]);
    const tile = container.querySelector(".photo-add label.add-tile")!;
    expect(tile.textContent?.trim()).toBe("Add photo");
    expect(tile.querySelector("input[type=file]")).not.toBeNull();

    const full = draw({ picked: [picked(1), picked(2), picked(3), picked(4)], full: "This entry has the most photos it can take (4)." });
    expect(full.querySelector(".photo-add")).toBeNull();
    expect(full.querySelector(".photo-full")?.textContent).toContain("most photos");
  });
});

describe("a logged watering that replaces a detected one", () => {
  const detected = (): CareEvent => { const at = new Date(Date.now() - 3_600_000).toISOString(); return { schema_version: 2, id: eventId(1), kind: "watering", provenance: "sensor", task_id: null, occurred_at: at, local_date: at.slice(0, 10), created_at: at, updated_at: at, payload: { note: "Bottom watered" } }; };
  it("saves once and shows and highlights the entry with the note it took over", async () => {
    const b = backend({ care_events: [detected()] }, { takeOver: true });
    const panel = await mount(b);
    const toasts: string[] = []; panel.addEventListener("hass-notification", e => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
    await click(panel, "Log care"); await click(panel, "Log care"); await settle(panel);
    expect(b.h.calls.filter(c => c.type === "smart_plants/care/add").map(c => c.payload)).toEqual([{ note: null }]);
    expect(root(panel).querySelector("p.error")).toBeNull();
    expect(root(panel).querySelector("#care-form")).toBeNull();
    expect(toasts).toEqual(["Saved"]);
    expect(rows(panel)).toHaveLength(1);
    expect(rows(panel)[0]!.dataset.event).toBe(eventId(100));
    expect(rows(panel)[0]!.textContent).toContain("Bottom watered");
    expect(rows(panel)[0]!.textContent).not.toContain("from sensor");
    expect(rows(panel)[0]!.classList.contains("flash")).toBe(true);
  });
});

describe("the reply to a saved care entry", () => {
  const at = "2026-09-20T10:00:00+02:00";
  const saved = (kind: CareEvent["kind"], payload: CareEvent["payload"]): CareEvent => ({ schema_version: 2, id: eventId(7), kind, provenance: "manual", task_id: null, occurred_at: at, local_date: "2026-09-20", created_at: "2026-09-20T08:00:00Z", updated_at: "2026-09-20T08:00:00Z", payload });
  const reply = (event: CareEvent) => ({ plant: { ...structuredClone(sample), revision: 2, care_events: [event] }, event,
    summary: event.kind === "watering" ? { watering_count: 1, last_watered_at: at, last_watered_local_date: "2026-09-20" } : { watering_count: 0, last_watered_at: null, last_watered_local_date: null } });
  const base = { plant_id: sample.id, expected_revision: 1, occurred_at: at };
  const quick = (note: string | null) => ({ ...base, type: "smart_plants/care/add_watering", note });
  const form = (kind: CareEvent["kind"], payload: CareEvent["payload"]) => ({ ...base, type: "smart_plants/care/add", kind, payload });
  it("may hold a note for a watering sent without one", () => {
    for (const note of [null, "Bottom watered"]) {
      expect(validResponse(quick(null), reply(saved("watering", { note })))).toBe(true);
      expect(validResponse(form("watering", { note: null }), reply(saved("watering", { note })))).toBe(true);
    }
  });
  it("must hold the note that was sent", () => {
    for (const note of [null, "Bottom watered"]) {
      expect(validResponse(quick("Mine"), reply(saved("watering", { note })))).toBe(false);
      expect(validResponse(form("watering", { note: "Mine" }), reply(saved("watering", { note })))).toBe(false);
    }
    expect(validResponse(quick("Mine"), reply(saved("watering", { note: "Mine" })))).toBe(true);
  });
  it("stays strict for an edit, for other kinds and for the time", () => {
    const watering = saved("watering", { note: "Bottom watered" });
    expect(validResponse({ ...form("watering", { note: null }), type: "smart_plants/care/edit", event_id: watering.id }, reply(watering))).toBe(false);
    expect(validResponse(form("pruning", { part: null, note: null }), reply(saved("pruning", { part: null, note: "Other" })))).toBe(false);
    expect(validResponse({ ...quick(null), occurred_at: "2026-09-20T11:00:00+02:00" }, reply(watering))).toBe(false);
  });
});
