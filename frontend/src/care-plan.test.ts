import { afterEach, describe, expect, it, vi } from "vitest";
import { SmartPlantsPanel } from "./panel.js";
import { ENGLISH, createLocalizer } from "./localize.js";
import { careLine, careNote, careOnlyChange, careSuggestions, draftFromTask, draftSummary, forecastEntities, forecastMissing, forecastShortText, forecastShortUntil, forecastUnit, fromCelsius, lastDone, localDate, matchingTask, mergeTaskChanges, monthsInRange, numericSensor, pickMonth, pickSource, plantReadingRoles, presetDraft, readingSuggestion, restDraft, restSentence, restTaskChanges, resumeDate, scheduleText, shortDate, sourceUnit, taskChanges, taskChip, validateDraft, validateRest, winterDraft, winterSourceMissing } from "./care-plan.js";
import { matchesFilter } from "./overview-model.js";
import type { CareTaskSummary, PlantOverview } from "./overview-model.js";
import type { CareEvent, CareTask, HAEntity, HAState, HomeAssistantLike, PlantRecord, PlantSpecies, RestPeriod } from "./types.js";
import { browserClose, click, closeWithoutCancel, deferred, harness, overviewFor, sample, settle } from "./test-helpers.js";

const l = ENGLISH;
const TODAY = "2026-10-19";
const FERTILIZE_ID = "0f8fad5bd9cb469fa16570867728950e";
const PESTS_ID = "7c9e6679742540de944be07fc1f90ae7";
const fertilize: CareTask = { id: FERTILIZE_ID, type: "fertilize", name: null, schedule: { kind: "interval", every: 4, unit: "weeks", growing_season_only: true }, instructions: null, baseline_done_on: null, last_done_at: null, last_skipped_on: null, created_on: "2026-09-01" };
const pests: CareTask = { id: PESTS_ID, type: "pests", name: null, schedule: { kind: "interval", every: 2, unit: "weeks", growing_season_only: false }, instructions: null, baseline_done_on: null, last_done_at: null, last_skipped_on: null, created_on: "2026-09-01" };
const state = (task_id: string, changes: Partial<CareTaskSummary> = {}): CareTaskSummary => ({ task_id, type: "fertilize", name: null, status: "scheduled", is_due: false, next_due: "2026-10-22", days: 3, window_end: null, resume_on: null, reading: null, unit: null, due_since: null, due_at: null, forecast: null, forecast_until: null, ...changes });

afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); vi.unstubAllGlobals(); localStorage.clear(); });

describe("care plan wording", () => {
  it("reads schedules back in words", () => {
    expect(scheduleText(l, fertilize.schedule, null)).toBe("Every 4 weeks");
    expect(scheduleText(l, fertilize.schedule, { start_month: 11, end_month: 2 })).toBe("Every 4 weeks · growing season only");
    expect(scheduleText(l, { kind: "interval", every: 1, unit: "days", growing_season_only: false }, null)).toBe("Every day");
    expect(scheduleText(l, { kind: "yearly", start_month: 3, end_month: 4 }, null)).toBe("Once a year, March–April");
    expect(scheduleText(l, { kind: "yearly", start_month: 11, end_month: 11 }, null)).toBe("Once a year, November");
    expect(scheduleText(createLocalizer({ language: "de" }), fertilize.schedule, { start_month: 11, end_month: 2 })).toBe("Alle 4 Wochen · nur in der Wachstumszeit");
  });

  it("labels every task state, with overdue in words and an icon", () => {
    const interval = fertilize.schedule; const yearly = { kind: "yearly" as const, start_month: 3, end_month: 4 };
    expect(taskChip(l, state(FERTILIZE_ID, { status: "overdue", is_due: true, days: 3 }), interval, TODAY)).toEqual({ tone: "overdue", icon: "mdi:alarm", text: "Overdue 3 days" });
    expect(taskChip(l, state(FERTILIZE_ID, { status: "due", is_due: true, days: null }), interval, TODAY).text).toBe("Due today");
    expect(taskChip(l, state(FERTILIZE_ID, { status: "due", is_due: true, window_end: "2027-04-30" }), yearly, TODAY).text).toBe("Due until Apr 30, 2027");
    expect(taskChip(l, state(FERTILIZE_ID, { status: "resting", resume_on: "2027-03-01" }), interval, TODAY)).toMatchObject({ tone: "resting", text: "Resting until Mar 1, 2027" });
    expect(taskChip(l, state(FERTILIZE_ID, { status: "scheduled", days: 1 }), interval, TODAY).text).toBe("Tomorrow");
    expect(taskChip(l, state(FERTILIZE_ID, { status: "scheduled", days: 3 }), interval, TODAY).text).toBe("In 3 days");
    expect(taskChip(l, state(FERTILIZE_ID, { status: "scheduled", days: 21 }), interval, TODAY).text).toBe("In 3 weeks");
    expect(taskChip(l, state(FERTILIZE_ID, { status: "scheduled", days: 150 }), interval, TODAY).text).toBe("In 5 months");
    expect(taskChip(l, state(FERTILIZE_ID, { status: "scheduled", next_due: "2026-12-01" }), yearly, TODAY).text).toBe("From Dec 1");
    expect(taskChip(l, state(FERTILIZE_ID, { status: "missed" }), yearly, TODAY)).toMatchObject({ tone: "later", text: "Missed this year" });
    expect(taskChip(l, state(FERTILIZE_ID, { status: "done" }), yearly, TODAY)).toMatchObject({ tone: "done", text: "Done for this year" });
    expect(taskChip(l, state(FERTILIZE_ID, { status: "skipped" }), yearly, TODAY).text).toBe("Skipped this year");
  });

  it("formats short dates with the year only when it differs", () => {
    expect(shortDate(l, "2026-03-01", TODAY)).toBe("Mar 1");
    expect(shortDate(l, "2027-03-01", TODAY)).toBe("Mar 1, 2027");
  });

  it("uses the Home Assistant time zone for the last done date", () => {
    // 23:30 UTC is already the next day in Berlin.
    expect(localDate("2026-10-18T23:30:00+00:00", "Europe/Berlin")).toBe("2026-10-19");
    expect(localDate("2026-10-18T23:30:00+00:00", "America/New_York")).toBe("2026-10-18");
    expect(lastDone({ ...fertilize, last_done_at: "2026-10-18T23:30:00+00:00", baseline_done_on: "2026-10-01" }, "Europe/Berlin")).toBe("2026-10-19");
    expect(lastDone({ ...fertilize, baseline_done_on: "2026-10-01" }, "Europe/Berlin")).toBe("2026-10-01");
    expect(lastDone(fertilize, "Europe/Berlin")).toBeNull();
  });
});

describe("care task draft", () => {
  it("picks contiguous month ranges, also across New Year", () => {
    let range = pickMonth(null, null, 11);
    expect(range).toEqual({ startMonth: 11, endMonth: 11 });
    range = pickMonth(range.startMonth, range.endMonth, 2);
    expect(range).toEqual({ startMonth: 11, endMonth: 2 });
    expect(monthsInRange(11, 2)).toEqual([11, 12, 1, 2]);
    expect(pickMonth(range.startMonth, range.endMonth, 5)).toEqual({ startMonth: 5, endMonth: 5 });
  });

  it("validates like the backend and reports every problem inline", () => {
    const custom = { ...presetDraft("custom"), every: "0", instructions: "x".repeat(4001), lastDone: "2026-10-20" };
    expect(validateDraft(custom, TODAY).errors).toEqual({ name: "care_plan.error_name_required", every: "care_plan.error_every", instructions: "care_plan.error_instructions_length", lastDone: "care_plan.error_last_done_future" });
    expect(validateDraft({ ...presetDraft("prune"), startMonth: null, endMonth: null }, TODAY).errors).toEqual({ months: "care_plan.error_months" });
    expect(validateDraft({ ...presetDraft("fertilize"), name: "  " }, TODAY).input).toEqual({ task_type: "fertilize", name: null, schedule: { kind: "interval", every: 4, unit: "weeks", growing_season_only: true }, instructions: null, baseline_done_on: null });
    expect(validateDraft({ ...presetDraft("custom"), name: " Mist leaves ", instructions: " Rain water ", lastDone: TODAY }, TODAY).input).toMatchObject({ name: "Mist leaves", instructions: "Rain water", baseline_done_on: TODAY });
  });

  it("sends only changed fields when editing", () => {
    const draft = { ...draftFromTask(fertilize), every: "6" };
    const input = validateDraft(draft, TODAY).input!;
    expect(taskChanges(fertilize, input)).toEqual({ schedule: { kind: "interval", every: 6, unit: "weeks", growing_season_only: true } });
    expect(taskChanges(fertilize, validateDraft(draftFromTask(fertilize), TODAY).input!)).toEqual({});
  });

  it("finds the task a care entry also completes", () => {
    expect(matchingTask([fertilize, pests], "fertilizing")).toBe(fertilize);
    expect(matchingTask([fertilize, pests], "task")).toBeUndefined();
    expect(matchingTask([pests], "pruning")).toBeUndefined();
  });

  it("tells care-only changes apart from edits to the plant", () => {
    const before = { ...sample, care_tasks: [], care_events: [], rest_period: null };
    expect(careOnlyChange(before, { ...before, revision: 2, care_tasks: [fertilize] })).toBe(true);
    expect(careOnlyChange(before, { ...before, revision: 2, rest_period: { start_month: 11, end_month: 2 } })).toBe(true);
    expect(careOnlyChange(before, { ...before, revision: 2, name: "Office Aloe" })).toBe(false);
  });
});

// A small care task backend: every write bumps the revision and returns the
// whole plant, like Home Assistant does.
function careBackend(initial: PlantRecord, states: (plant: PlantRecord) => CareTaskSummary[] = () => [], entities: HAEntity[] = [], extra: Partial<PlantOverview> = {}) {
  let plant = structuredClone(initial);
  let nextEvent = 1;
  // Off by default; on, a write with an outdated revision fails like in Home Assistant.
  let checkRevisions = false;
  const bump = (changes: Partial<PlantRecord>) => { plant = { ...plant, ...changes, revision: plant.revision + 1 }; return structuredClone(plant); };
  const overview = (p: PlantRecord): PlantOverview => ({ ...overviewFor(p), ...extra, care: states(p) });
  const h = harness([plant], msg => {
    const tasks = plant.care_tasks ?? [];
    if (checkRevisions && typeof msg.expected_revision === "number" && msg.expected_revision !== plant.revision) throw { code: "revision_conflict", message: "stale" };
    switch (msg.type) {
      case "smart_plants/plants/list": return { plants: [plant] };
      case "config/entity_registry/list": return entities;
      case "smart_plants/plants/overview": return { plants: [overview(plant)] };
      case "smart_plants/care/list": {
        const events = plant.care_events ?? [];
        return { revision: plant.revision, events, summary: { watering_count: 0, last_watered_at: null, last_watered_local_date: null } };
      }
      case "smart_plants/care_tasks/create": {
        const task: CareTask = { id: "9b2f3c1d4e5f40718293a4b5c6d7e8f9", type: msg.task_type as CareTask["type"], name: msg.name as string | null, schedule: msg.schedule as CareTask["schedule"], instructions: msg.instructions as string | null, baseline_done_on: msg.baseline_done_on as string | null, last_done_at: null, last_skipped_on: null, created_on: TODAY };
        return { plant: bump({ care_tasks: [...tasks, task] }), task_id: task.id };
      }
      case "smart_plants/care_tasks/update": {
        const changes = Object.fromEntries(["name", "schedule", "instructions", "baseline_done_on"].filter(key => Object.hasOwn(msg, key)).map(key => [key, msg[key]]));
        return { plant: bump({ care_tasks: tasks.map(task => task.id === msg.task_id ? { ...task, ...changes } : task) }) };
      }
      case "smart_plants/plants/set_rest_period": return { plant: bump({ rest_period: msg.rest_period as RestPeriod | null }) };
      case "smart_plants/care_tasks/delete": return { plant: bump({ care_tasks: tasks.filter(task => task.id !== msg.task_id) }) };
      case "smart_plants/care_tasks/complete": {
        const task = tasks.find(item => item.id === msg.task_id)!;
        const kind = ({ fertilize: "fertilizing", prune: "pruning", repot: "repotting", pests: "task", winter_protection: "task", custom: "task" } as const)[task.type];
        const payload = kind === "fertilizing" ? { product: null, amount: null, unit: null, note: (msg.note as string | undefined) ?? null } : { note: (msg.note as string | undefined) ?? null };
        const occurred = (msg.occurred_at as string | undefined) ?? `${TODAY}T09:00:00+00:00`;
        const event: CareEvent = { schema_version: 2, id: `00000000-0000-4000-8000-00000000000${nextEvent++}`, kind, provenance: "manual", task_id: task.id, occurred_at: occurred, local_date: occurred.slice(0, 10), created_at: occurred, updated_at: occurred, payload };
        return { plant: bump({ care_events: [event, ...(plant.care_events ?? [])], care_tasks: tasks.map(item => item.id === task.id ? { ...item, last_done_at: new Date(occurred).toISOString().replace(".000Z", "Z") } : item) }), event_id: event.id };
      }
      case "smart_plants/care_tasks/skip": {
        const previous = tasks.find(item => item.id === msg.task_id)!.last_skipped_on;
        return { plant: bump({ care_tasks: tasks.map(item => item.id === msg.task_id ? { ...item, last_skipped_on: TODAY } : item) }), previous_skipped_on: previous };
      }
      case "smart_plants/care_tasks/undo_skip": return { plant: bump({ care_tasks: tasks.map(item => item.id === msg.task_id ? { ...item, last_skipped_on: msg.previous_skipped_on as string | null } : item) }) };
      case "smart_plants/care/delete": {
        const events = (plant.care_events ?? []).filter(event => event.id !== msg.event_id);
        const next = bump({ care_events: events, care_tasks: tasks.map(item => ({ ...item, last_done_at: null })) });
        return { plant: next, summary: { watering_count: 0, last_watered_at: null, last_watered_local_date: null } };
      }
      default: return undefined;
    }
  });
  h.hass.config = { time_zone: "Europe/Berlin" };
  return { h, current: () => plant, change: (next: PlantRecord) => { plant = next; }, checkRevisions: () => { checkRevisions = true; } };
}

async function openCare(backend: ReturnType<typeof careBackend>) {
  const el = new SmartPlantsPanel(); el.hass = backend.h.hass; document.body.append(el);
  await settle(el); await click(el, "Aloe"); await settle(el); await click(el, "Care"); await settle(el);
  return el;
}
const carePlan = (el: SmartPlantsPanel) => el.shadowRoot!.querySelector<HTMLElement>(".care-plan")!;
const dialog = (el: SmartPlantsPanel) => el.shadowRoot!.querySelector<HTMLDialogElement>("dialog.care-dialog");
const dialogButton = (el: SmartPlantsPanel, name: string) => [...dialog(el)!.querySelectorAll<HTMLButtonElement>("button")].find(b => b.textContent?.trim() === name || b.getAttribute("aria-label") === name || b.getAttribute("aria-description") === name)!;
const menu = async (el: SmartPlantsPanel, index: number, value: string) => {
  carePlan(el).querySelectorAll("ha-dropdown.task-menu")[index]!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value } } })); await settle(el);
};
const typeInto = async (el: SmartPlantsPanel, input: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  input.value = value; input.dispatchEvent(new Event("input", { bubbles: true })); await settle(el);
};
const plantWith = (changes: Partial<PlantRecord>): PlantRecord => ({ ...structuredClone(sample), care_events: [], care_tasks: [], rest_period: null, ...changes });

describe("care plan card", () => {
  it("offers an empty plan quietly below the care history and adds a task from a preset", async () => {
    const backend = careBackend(plantWith({}));
    const toasts: string[] = [];
    const el = await openCare(backend);
    el.addEventListener("hass-notification", e => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
    const plan = carePlan(el);
    expect(plan.textContent).toContain("Get reminders for fertilizing, repotting and more.");
    // Care logging leads the tab; the unused plan is no primary action.
    expect(plan.compareDocumentPosition(el.shadowRoot!.querySelector("#care-heading")!) & Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
    expect(plan.querySelector("button.btn.filled")).toBeNull();
    plan.querySelector<HTMLButtonElement>("button.btn.tonal")!.click(); await settle(el);
    expect(dialog(el)?.textContent).toContain("What do you want to be reminded of?");
    [...dialog(el)!.querySelectorAll<HTMLButtonElement>("button.preset")].find(b => b.textContent?.includes("Fertilize"))!.click(); await settle(el);
    expect(dialog(el)?.textContent).toContain("Fertilize · Every 4 weeks");
    // Without a rest period, the growing season option is not offered.
    expect(dialog(el)?.textContent).not.toContain("Only in the growing season");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/create")).toEqual({ type: "smart_plants/care_tasks/create", plant_id: sample.id, expected_revision: 1, task_type: "fertilize", name: null, schedule: { kind: "interval", every: 4, unit: "weeks", growing_season_only: true }, instructions: null, baseline_done_on: null });
    expect(dialog(el)).toBeNull();
    expect(toasts).toContain("Fertilize added to the care plan");
    expect(carePlan(el).textContent).toContain("Fertilize");
    expect(carePlan(el).textContent).toContain("Not done yet");
    // With a task the plan leads the tab again.
    expect(carePlan(el).compareDocumentPosition(el.shadowRoot!.querySelector("#care-heading")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("keeps the task editor open while it saves when the browser closes it, and closes it as Cancel when idle", async () => {
    const backend = careBackend(plantWith({}));
    const send = backend.h.hass.connection.sendMessagePromise;
    const held = deferred<void>();
    backend.h.hass.connection.sendMessagePromise = (async (msg: Record<string, unknown>) => {
      if (msg.type === "smart_plants/care_tasks/create") await held.promise;
      return send(msg);
    }) as typeof send;
    const el = await openCare(backend);
    const opener = carePlan(el).querySelector<HTMLButtonElement>("button.btn.tonal")!;
    opener.focus(); opener.click(); await settle(el);
    // Idle: closes as Cancel, focus goes back and the editor opens again.
    // The cancel event Chromium sends first already closes it; the close
    // without a cancel event reaches the close handling.
    browserClose(dialog(el)!); await settle(el);
    expect(dialog(el)).toBeNull();
    expect(el.shadowRoot!.activeElement).toBe(opener);
    opener.click(); await settle(el);
    closeWithoutCancel(dialog(el)!); await settle(el);
    expect(dialog(el)).toBeNull();
    expect(el.shadowRoot!.activeElement).toBe(opener);
    opener.click(); await settle(el);
    [...dialog(el)!.querySelectorAll<HTMLButtonElement>("button.preset")].find(b => b.textContent?.includes("Fertilize"))!.click(); await settle(el);
    const save = dialogButton(el, "Add task");
    save.click(); await settle(el);
    // Saving: the editor opens again at once, keeps its step and gives focus
    // to its heading, since the Add task button is disabled.
    browserClose(dialog(el)!); await settle(el);
    expect(dialog(el)?.open).toBe(true);
    expect(el.shadowRoot!.activeElement).toBe(dialog(el)!.querySelector("#dialog-title"));
    expect(dialog(el)?.textContent).toContain("Fertilize · Every 4 weeks");
    held.resolve(); await settle(el); await settle(el);
    expect(dialog(el)).toBeNull();
    expect(backend.h.calls.filter(c => c.type === "smart_plants/care_tasks/create")).toHaveLength(1);
  });

  it("validates the editor inline and disables presets that already exist", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize] }));
    const el = await openCare(backend);
    carePlan(el).querySelector<HTMLButtonElement>(".card-h button")!.click(); await settle(el);
    const tiles = [...dialog(el)!.querySelectorAll<HTMLButtonElement>("button.preset")];
    expect(tiles.find(b => b.textContent?.includes("Fertilize"))!.disabled).toBe(true);
    expect(tiles.find(b => b.textContent?.includes("Fertilize"))!.textContent).toContain("Already in the care plan");
    tiles.find(b => b.textContent?.includes("Custom task"))!.click(); await settle(el);
    await typeInto(el, dialog(el)!.querySelector<HTMLInputElement>('input[type="number"]')!, "0");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(dialog(el)!.textContent).toContain("Enter a name for this task.");
    expect(dialog(el)!.textContent).toContain("Enter a whole number from 1 to 999.");
    expect(backend.h.calls.some(c => c.type === "smart_plants/care_tasks/create")).toBe(false);
    // Once a year needs months; errors follow the edits.
    dialogButton(el, "Once a year").click(); await settle(el);
    dialogButton(el, "Add task").click(); await settle(el);
    expect(dialog(el)!.textContent).toContain("Pick at least one month.");
    dialogButton(el, "November").click(); dialogButton(el, "February").click(); await settle(el);
    expect(dialog(el)!.textContent).not.toContain("Pick at least one month.");
    expect(dialog(el)!.textContent).toContain("Once a year, November–February");
    await typeInto(el, dialog(el)!.querySelector<HTMLInputElement>('input[type="text"]')!, "Mist leaves");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/create")).toMatchObject({ task_type: "custom", name: "Mist leaves", schedule: { kind: "yearly", start_month: 11, end_month: 2 } });
  });

  it("marks a due task as done with Undo and skips with Undo", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize] }), plant => {
      const task = plant.care_tasks![0]!;
      return task.last_done_at || task.last_skipped_on ? [state(task.id, { next_due: "2026-11-16", days: 28 })] : [state(task.id, { status: "due", is_due: true, next_due: TODAY, days: null })];
    });
    const actions: { text: string; action: () => void }[] = [];
    const el = await openCare(backend);
    el.addEventListener("hass-notification", e => { const detail = (e as CustomEvent<{ action?: { text: string; action: () => void } }>).detail; if (detail.action) actions.push(detail.action); });
    expect(carePlan(el).textContent).toContain("Due today");
    const done = [...carePlan(el).querySelectorAll<HTMLButtonElement>("button")].find(b => b.getAttribute("aria-label") === "Mark Fertilize as done")!;
    done.click(); await settle(el); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/complete")).toEqual({ type: "smart_plants/care_tasks/complete", plant_id: sample.id, task_id: FERTILIZE_ID, expected_revision: 1 });
    expect(carePlan(el).textContent).toContain("In 4 weeks");
    expect(carePlan(el).textContent).toContain("Last done: Oct 19");
    actions.at(-1)!.action(); await settle(el); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care/delete")).toMatchObject({ event_id: "00000000-0000-4000-8000-000000000001" });
    expect(carePlan(el).textContent).toContain("Due today");

    await menu(el, 0, "skip"); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/skip")).toMatchObject({ task_id: FERTILIZE_ID });
    actions.at(-1)!.action(); await settle(el); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/undo_skip")).toMatchObject({ task_id: FERTILIZE_ID, previous_skipped_on: null });
  });

  it("logs a pest check from the Log care form and says which task a care entry completes", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize, pests] }));
    const el = await openCare(backend);
    await menu(el, 1, "mark_done");
    const form = el.shadowRoot!.querySelector<HTMLElement>("#care-form")!;
    // The heading names the task; no second line repeats it.
    expect(form.querySelector("h2")?.textContent?.trim()).toBe("Check for pests done");
    expect(form.textContent).not.toContain("as done.");
    expect(form.querySelector("select")).toBeNull();
    const when = form.querySelector<HTMLInputElement>('input[type="datetime-local"]')!;
    when.value = "2026-10-18T09:30"; when.dispatchEvent(new Event("input", { bubbles: true }));
    const note = [...form.querySelectorAll("label")].find(label => label.textContent?.includes("Note (optional)"))!.querySelector("input")!;
    await typeInto(el, note, "Checked under the leaves");
    [...form.querySelectorAll<HTMLButtonElement>("button")].find(b => b.textContent?.trim() === "Done")!.click(); await settle(el); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/complete")).toMatchObject({ task_id: PESTS_ID, note: "Checked under the leaves" });
    expect(String(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/complete")!.occurred_at)).toMatch(/^2026-10-18T09:30:00[+-]\d\d:\d\d$/);
    // The history names the task instead of a generic "Care task".
    expect(el.shadowRoot!.querySelector('ul[aria-label="Plant care events"]')!.textContent).toContain("Check for pests");

    // A fertilizing entry completes the Fertilize task on its own.
    el.shadowRoot!.querySelector<HTMLButtonElement>(".care-history .card-h button.btn")!.click(); await settle(el);
    const kind = el.shadowRoot!.querySelector<HTMLSelectElement>("#care-form select")!;
    kind.value = "fertilizing"; kind.dispatchEvent(new Event("change", { bubbles: true })); await settle(el);
    expect(el.shadowRoot!.querySelector("#care-form")!.textContent).toContain("Also marks Fertilize as done.");
  });

  it("edits a task with only the changed fields and deletes it after confirming", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize], rest_period: { start_month: 11, end_month: 2 } }));
    const el = await openCare(backend);
    expect(carePlan(el).textContent).toContain("Every 4 weeks · growing season only");
    await menu(el, 0, "edit");
    expect(dialog(el)!.textContent).toContain("Edit care task");
    expect(dialog(el)!.textContent).toContain("Waits during the rest period (November–February).");
    await typeInto(el, dialog(el)!.querySelector<HTMLInputElement>('input[type="number"]')!, "6");
    dialogButton(el, "Save").click(); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/update")).toEqual({ type: "smart_plants/care_tasks/update", plant_id: sample.id, task_id: FERTILIZE_ID, expected_revision: 1, schedule: { kind: "interval", every: 6, unit: "weeks", growing_season_only: true } });

    const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true); vi.stubGlobal("confirm", confirm);
    await menu(el, 0, "delete");
    expect(confirm.mock.calls[0]![0]).toBe("Delete Fertilize? Automations that use it stop working.");
    expect(backend.h.calls.some(c => c.type === "smart_plants/care_tasks/delete")).toBe(false);
    await menu(el, 0, "delete"); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/delete")).toMatchObject({ task_id: FERTILIZE_ID, expected_revision: 2 });
    expect(carePlan(el).textContent).toContain("Get reminders for fertilizing, repotting and more.");
  });

  it("lists the task's entities for automations", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize] }));
    const send = backend.h.hass.connection.sendMessagePromise;
    backend.h.hass.connection.sendMessagePromise = (async (msg: Record<string, unknown>) => msg.type === "config/entity_registry/list"
      ? [{ id: "r1", entity_id: "binary_sensor.aloe_fertilize", device_id: null, unique_id: `smart_plants:${sample.id}:care_task:${FERTILIZE_ID}:due`, platform: "smart_plants" },
        { id: "r2", entity_id: "binary_sensor.aloe_care_due", device_id: null, unique_id: `smart_plants:${sample.id}:care_due`, platform: "smart_plants" }]
      : send(msg)) as typeof send;
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    const el = await openCare(backend);
    await menu(el, 0, "automate");
    const text = dialog(el)!.textContent!;
    expect(text).toContain("Automate “Fertilize”");
    expect(text).toContain("binary_sensor.aloe_fertilize");
    expect(text).toContain("binary_sensor.aloe_care_due");
    expect(text).toContain("Disabled by default");
    expect(text).toContain("smart_plants.log_care");
    dialogButton(el, "Copy binary_sensor.aloe_fertilize").click(); await settle(el);
    expect(writeText).toHaveBeenCalledWith("binary_sensor.aloe_fertilize");
  });

  it("takes over care-only changes made elsewhere without pausing saving", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize] }));
    const el = await openCare(backend);
    const current = backend.current();
    backend.change({ ...current, revision: current.revision + 1, care_tasks: [{ ...fertilize, last_done_at: "2026-10-19T08:00:00Z" }] });
    backend.h.events.get("ready")!(); await settle(el); await settle(el);
    expect(el.shadowRoot!.textContent).not.toContain("This plant was changed somewhere else");
    expect(carePlan(el).textContent).toContain("Last done: Oct 19");
  });
});

describe("rest period and care summaries", () => {
  const rest = { start_month: 11, end_month: 2 };
  it("describes the season and the tasks that wait", () => {
    const tasks = [fertilize, pests];
    expect(restSentence(l, rest, tasks, "2026-10-19")).toEqual({ resting: false, season: "Growing season", tasks: "1 task off during rest" });
    expect(restSentence(l, rest, tasks, "2026-12-10")).toEqual({ resting: true, season: "Resting until Mar 1, 2027", tasks: "1 task off" });
    expect(restSentence(l, rest, tasks, "2027-01-10").season).toBe("Resting until Mar 1");
    expect(restSentence(l, rest, [pests], "2026-10-19").tasks).toBe("all tasks keep running");
    expect(resumeDate({ start_month: 6, end_month: 6 }, "2026-06-15")).toBe("2026-07-01");
  });

  it("drafts, validates and diffs rest period settings", () => {
    const manualFertilize: CareTask = { ...fertilize, schedule: { kind: "interval", every: 4, unit: "weeks", growing_season_only: false } };
    // A new rest period pauses fertilizing by default.
    expect([...restDraft(null, [manualFertilize, pests]).off]).toEqual([FERTILIZE_ID]);
    expect(restDraft(rest, [manualFertilize]).off.size).toBe(0);
    expect(validateRest({ startMonth: null, endMonth: null, off: new Set(), stored: new Set() }).error).toBe("care_plan.rest_error_months");
    expect(validateRest({ startMonth: 1, endMonth: 12, off: new Set(), stored: new Set() }).error).toBe("care_plan.rest_error_whole_year");
    expect(validateRest({ startMonth: 11, endMonth: 2, off: new Set(), stored: new Set() }).rest).toEqual(rest);
    expect(restTaskChanges([fertilize, pests], { off: new Set([PESTS_ID]), stored: new Set([FERTILIZE_ID]) })).toEqual([
      { task: fertilize, schedule: { ...fertilize.schedule, growing_season_only: false } },
      { task: pests, schedule: { ...pests.schedule, growing_season_only: true } },
    ]);
    // Only the settings the person changed, on the schedule as it is now.
    const slower: CareTask = { ...pests, schedule: { ...pests.schedule, every: 3 } as CareTask["schedule"] };
    expect(restTaskChanges([fertilize, slower], { off: new Set([FERTILIZE_ID, PESTS_ID]), stored: new Set([FERTILIZE_ID]) })).toEqual([
      { task: slower, schedule: { kind: "interval", every: 3, unit: "weeks", growing_season_only: true } },
    ]);
    // A task the editor did not know about, or one already set that way, needs no write.
    expect(restTaskChanges([fertilize, pests], { off: new Set(), stored: new Set() })).toEqual([]);
    expect(restTaskChanges([{ ...pests, schedule: { ...pests.schedule, growing_season_only: true } as CareTask["schedule"] }], { off: new Set([PESTS_ID]), stored: new Set() })).toEqual([]);
    expect(restDraft(rest, [fertilize, pests]).stored).toEqual(new Set([FERTILIZE_ID]));
  });

  it("names due tasks in one line", () => {
    const due = [state(PESTS_ID, { type: "pests", status: "overdue", is_due: true }), state(FERTILIZE_ID, { status: "due", is_due: true }), state("c".repeat(32), { type: "custom", name: "Mist leaves", status: "due", is_due: true })];
    expect(careLine(l, due)).toBe("Check for pests, Fertilize +1");
    expect(careLine(l, due.slice(0, 1))).toBe("Check for pests");
    expect(matchesFilter("care", "healthy", true)).toBe(true);
    expect(matchesFilter("care", "needs_water", false)).toBe(false);
  });
});

describe("rest period editor, header chips and overview", () => {
  afterEach(() => { vi.useRealTimers(); });
  const at = (iso: string) => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date(iso)); };

  it("keeps the rest period editor open while it saves when the browser closes it, and closes it as Cancel when idle", async () => {
    at("2026-10-19T10:00:00Z");
    const backend = careBackend(plantWith({ care_tasks: [fertilize] }));
    const send = backend.h.hass.connection.sendMessagePromise;
    const held = deferred<void>();
    backend.h.hass.connection.sendMessagePromise = (async (msg: Record<string, unknown>) => {
      if (msg.type === "smart_plants/plants/set_rest_period") await held.promise;
      return send(msg);
    }) as typeof send;
    const el = await openCare(backend);
    const open = async () => { carePlan(el).querySelector("ha-dropdown:not(.task-menu)")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "rest" } } })); await settle(el); };
    await open();
    closeWithoutCancel(dialog(el)!); await settle(el);
    expect(dialog(el)).toBeNull();
    await open();
    dialogButton(el, "November").click(); await settle(el); dialogButton(el, "February").click(); await settle(el);
    dialogButton(el, "Save").click(); await settle(el);
    browserClose(dialog(el)!); await settle(el);
    expect(dialog(el)?.open).toBe(true);
    expect(el.shadowRoot!.activeElement).toBe(dialog(el)!.querySelector("#dialog-title"));
    held.resolve(); await settle(el); await settle(el);
    expect(dialog(el)).toBeNull();
    expect(backend.h.calls.filter(c => c.type === "smart_plants/plants/set_rest_period")).toHaveLength(1);
  });

  it("sets a rest period with the tasks that wait, and removes it again", async () => {
    at("2026-10-19T10:00:00Z");
    const backend = careBackend(plantWith({ care_tasks: [fertilize, pests] }));
    const toasts: string[] = [];
    const el = await openCare(backend);
    el.addEventListener("hass-notification", e => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
    expect(carePlan(el).querySelector(".restline")).toBeNull();
    carePlan(el).querySelector("ha-dropdown:not(.task-menu)")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "rest" } } })); await settle(el);
    expect(dialog(el)!.textContent).toContain("Months with little growth, for example winter for outdoor plants.");
    const box = (name: string) => [...dialog(el)!.querySelectorAll<HTMLLabelElement>("label.check")].find(label => label.textContent?.includes(name))!.querySelector("input")!;
    expect(box("Fertilize").checked).toBe(true);
    expect(box("Check for pests").checked).toBe(false);
    dialogButton(el, "Save").click(); await settle(el);
    expect(dialog(el)!.textContent).toContain("Pick the rest months.");
    const january = dialogButton(el, "Jan");
    expect([january.hasAttribute("aria-label"), january.getAttribute("aria-description")]).toEqual([false, "January"]);
    dialogButton(el, "January").click(); await settle(el); dialogButton(el, "December").click(); await settle(el);
    dialogButton(el, "Save").click(); await settle(el);
    expect(dialog(el)!.textContent).toContain("A rest period can't cover the whole year.");
    dialogButton(el, "November").click(); await settle(el); dialogButton(el, "February").click(); await settle(el);
    box("Check for pests").click(); await settle(el);
    dialogButton(el, "Save").click(); await settle(el); await settle(el);
    expect(backend.h.calls.filter(c => c.type === "smart_plants/plants/set_rest_period" || c.type === "smart_plants/care_tasks/update")).toEqual([
      { type: "smart_plants/plants/set_rest_period", plant_id: sample.id, expected_revision: 1, rest_period: { start_month: 11, end_month: 2 } },
      { type: "smart_plants/care_tasks/update", plant_id: sample.id, task_id: PESTS_ID, expected_revision: 2, schedule: { ...pests.schedule, growing_season_only: true } },
    ]);
    expect(toasts).toContain("Rest period saved");
    const row = carePlan(el).querySelector<HTMLElement>(".restline")!;
    expect(row.textContent?.replace(/\s+/g, " ")).toContain("Growing season · 2 tasks off during rest");
    expect(row.querySelector(".months")!.getAttribute("aria-label")).toBe("Rest months: November–February");
    expect([...row.querySelectorAll(".months i.on")].map(i => i.textContent)).toEqual(["J", "F", "N", "D"]);
    expect(row.querySelector(".months i.now")!.textContent).toBe("O");

    row.querySelector<HTMLButtonElement>("button")!.click(); await settle(el);
    dialogButton(el, "Remove").click(); await settle(el); await settle(el);
    expect(backend.h.calls.filter(c => c.type === "smart_plants/plants/set_rest_period").at(-1)).toMatchObject({ rest_period: null });
    expect(carePlan(el).querySelector(".restline")).toBeNull();
  });

  it("says when the plant rests and until when", async () => {
    at("2026-12-10T10:00:00Z");
    const backend = careBackend(plantWith({ care_tasks: [fertilize], rest_period: { start_month: 11, end_month: 2 } }));
    const el = await openCare(backend);
    expect(carePlan(el).querySelector(".restline")!.textContent?.replace(/\s+/g, " ")).toContain("Resting until Mar 1, 2027 · 1 task off");
  });

  it("shows due tasks in the header and on the overview with a Care due filter", async () => {
    const custom: CareTask = { ...pests, id: "c".repeat(32), type: "custom", name: "Mist leaves" };
    const states = () => [state(PESTS_ID, { type: "pests", status: "overdue", is_due: true, days: 2 }), state(FERTILIZE_ID, { status: "due", is_due: true, days: null }), state(custom.id, { type: "custom", name: "Mist leaves", status: "due", is_due: true, days: null })];
    const backend = careBackend(plantWith({ care_tasks: [fertilize, pests, custom] }), states);
    const el = new SmartPlantsPanel(); el.hass = backend.h.hass; document.body.append(el); await settle(el);
    const overview = el.shadowRoot!.querySelector("smart-plants-overview")!; await settle(overview);
    const tiles = [...overview.shadowRoot!.querySelectorAll<HTMLButtonElement>(".tile")];
    expect(tiles.map(tile => tile.textContent?.replace(/\s+/g, " ").trim())).toContain("1Care due");
    expect(overview.shadowRoot!.querySelector(".care")!.textContent).toContain("Care: Check for pests, Fertilize +1");
    tiles.find(tile => tile.textContent?.includes("Care due"))!.click(); await settle(overview);
    expect(overview.shadowRoot!.textContent).toContain("Care due");
    expect(overview.shadowRoot!.querySelectorAll("article.card")).toHaveLength(1);
    await click(el, "Aloe"); await settle(el);
    const chips = el.shadowRoot!.querySelector<HTMLElement>(".care-chips")!;
    expect(chips.getAttribute("aria-label")).toBe("Care due");
    expect([...chips.querySelectorAll("li")].map(li => li.textContent?.replace(/\s+/g, " ").trim())).toEqual(["Check for pests (Overdue 2 days)", "Fertilize", "+1and 1 more due"]);
    expect(chips.querySelector("li")!.className).toContain("tone-overdue");
  });

  it("leaves the overview tiles alone while no plant has care tasks", async () => {
    const backend = careBackend(plantWith({}));
    const el = new SmartPlantsPanel(); el.hass = backend.h.hass; document.body.append(el); await settle(el);
    const overview = el.shadowRoot!.querySelector("smart-plants-overview")!; await settle(overview);
    expect(overview.shadowRoot!.querySelectorAll(".tile")).toHaveLength(4);
    expect(overview.shadowRoot!.querySelector(".care")).toBeNull();
  });

  it("hides the Care due tile while no task is due", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize] }), () => [state(FERTILIZE_ID)]);
    const el = new SmartPlantsPanel(); el.hass = backend.h.hass; document.body.append(el); await settle(el);
    const overview = el.shadowRoot!.querySelector("smart-plants-overview")!; await settle(overview);
    expect(overview.shadowRoot!.querySelectorAll(".tile")).toHaveLength(4);
    expect(overview.shadowRoot!.textContent).not.toContain("Care due");
  });
});

describe("care history defaults", () => {
  const watering = (id: number, date: string): CareEvent => ({ schema_version: 2, id: `00000000-0000-4000-8000-00000000010${id}`, kind: "watering", provenance: "manual", task_id: null, occurred_at: `${date}T09:00:00+00:00`, local_date: date, created_at: `${date}T09:00:00+00:00`, updated_at: `${date}T09:00:00+00:00`, payload: { note: null } });
  const history = (el: SmartPlantsPanel) => el.shadowRoot!.querySelector<HTMLElement>(".care-history")!;

  it("shows no filters or summary on an empty history", async () => {
    const el = await openCare(careBackend(plantWith({})));
    expect(history(el).textContent).toContain("No care recorded yet.");
    expect(history(el).querySelector(".care-filters")).toBeNull();
  });

  it("shows filters only once the history holds more than one kind", async () => {
    const note = (id: number, date: string): CareEvent => ({ ...watering(id, date), kind: "note", payload: { text: "New leaf" } });
    const el = await openCare(careBackend(plantWith({ care_events: [note(1, "2026-10-18"), note(2, "2026-10-11")] })));
    expect(history(el).querySelector(".care-filters [role=status]")).not.toBeNull();
    expect(history(el).querySelector(".care-filters [role=group]")).toBeNull();
    document.body.replaceChildren();
    const pruning: CareEvent = { ...watering(3, "2026-10-19"), kind: "pruning", payload: { part: null, note: null } };
    const el2 = await openCare(careBackend(plantWith({ care_events: [pruning, note(1, "2026-10-18")] })));
    expect(history(el2).querySelectorAll(".care-filters [role=group] button")).not.toHaveLength(0);
  });

  it("keeps the Log care form free of explanations", async () => {
    const el = await openCare(careBackend(plantWith({})));
    history(el).querySelector<HTMLButtonElement>(".card-h button")!.click(); await settle(el);
    expect(el.shadowRoot!.querySelector("#care-form")!.textContent).not.toContain("irrigation");
  });
});

// An OpenPlantBook species with the given care texts, valid for the panel's
// plant record checks (every populated field is attributed).
function openPlantBook(careText: Record<string, string>): PlantSpecies {
  const attribution = "OpenPlantBook";
  const populated = ["latin_name", ...Object.keys(careText)];
  return { provider: "openplantbook", snapshot: { provider: "openplantbook", provider_id: "olea europaea", provider_ref: "olea europaea", fetched_at: "2026-10-01T00:00:00Z", locale: "en", source_status: "provider", attribution, common_name: null, latin_name: "Olea europaea", category: null, confidence: null, care_text: careText, field_sources: Object.fromEntries(populated.map(key => [key, attribution])), threshold_defaults: {} } };
}
const FEED = "Feed every 3-4 weeks in spring and summer; none in winter.";
const PRUNE = "Prune in late winter or early spring to keep the crown open. Remove suckers from the base and any shoots that cross the centre, and shorten long branches by a third so light reaches the inner leaves.";
const SOIL = "Free-draining mix with grit.";

describe("care suggestions", () => {
  it("offers fertilizing and pruning texts from OpenPlantBook only", () => {
    const plant = plantWith({ species: openPlantBook({ fertilization: FEED, pruning: PRUNE, soil: SOIL, watering: "Water when dry." }) });
    expect(careSuggestions(plant)).toEqual([{ type: "fertilize", text: FEED }, { type: "prune", text: PRUNE }]);
    expect(careNote(plant, "repot")).toBe(SOIL);
    expect(careNote(plant, "pests")).toBeNull();
    expect(careSuggestions(plantWith({ species: openPlantBook({ fertilization: "  " }) }))).toEqual([]);
    const manual = openPlantBook({ fertilization: FEED });
    expect(careSuggestions(plantWith({ species: { provider: "manual", snapshot: { ...manual.snapshot, provider: "manual" } } }))).toEqual([]);
    expect(careSuggestions(plantWith({}))).toEqual([]);
  });

  it("adds a task from a suggestion with the care text as instructions", async () => {
    const backend = careBackend(plantWith({ species: openPlantBook({ fertilization: FEED, pruning: PRUNE }) }));
    const el = await openCare(backend);
    expect(carePlan(el).textContent).not.toContain("OpenPlantBook");
    carePlan(el).querySelector<HTMLButtonElement>("button.btn.tonal")!.click(); await settle(el);
    const box = dialog(el)!.querySelector<HTMLElement>(".suggestions")!;
    expect(box.textContent).toContain("Suggestions for Olea europaea");
    expect(box.textContent).toContain("OpenPlantBook · fertilizing");
    expect(dialog(el)!.textContent).toContain("Or start from scratch");
    // Long texts are clamped until Show more is pressed; short ones are not.
    const quotes = box.querySelectorAll("q");
    expect(quotes[0]!.classList.contains("clamped")).toBe(false);
    expect(quotes[1]!.classList.contains("clamped")).toBe(true);
    dialogButton(el, "Show more").click(); await settle(el);
    expect(box.querySelectorAll("q")[1]!.classList.contains("clamped")).toBe(false);
    expect(dialogButton(el, "Show less").getAttribute("aria-expanded")).toBe("true");
    dialogButton(el, "Add Prune task").click(); await settle(el);
    expect(dialog(el)!.querySelector("textarea")!.value).toBe(PRUNE);
    expect(dialog(el)!.textContent).toContain("From OpenPlantBook");
    expect(dialog(el)!.textContent).toContain("Prune · Once a year, March–April");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/create")).toMatchObject({ task_type: "prune", instructions: PRUNE, schedule: { kind: "yearly", start_month: 3, end_month: 4 } });
  });

  it("keeps an empty plan to its offer when only a minimum temperature is known", async () => {
    const species = openPlantBook({});
    const snapshot = { ...species.snapshot, min_temperature: 5, field_sources: { ...species.snapshot.field_sources, min_temperature: "OpenPlantBook" } };
    const el = await openCare(careBackend(plantWith({ species: { ...species, snapshot } })));
    expect(carePlan(el).querySelector(".empty-box")).not.toBeNull();
    expect(carePlan(el).textContent).not.toContain("OpenPlantBook");
  });

  it("keeps the text of a task that already exists but offers no second task", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize], species: openPlantBook({ fertilization: FEED }) }));
    const el = await openCare(backend);
    carePlan(el).querySelector<HTMLButtonElement>(".card-h button")!.click(); await settle(el);
    const row = dialog(el)!.querySelector<HTMLElement>(".suggestion")!;
    expect(row.textContent).toContain(FEED);
    expect(row.textContent).toContain("Already in the care plan");
    expect(row.querySelector("button")).toBeNull();
  });

  it("hints at the care note under Instructions and stops once the text is edited", async () => {
    const backend = careBackend(plantWith({ species: openPlantBook({ soil: SOIL }) }));
    const el = await openCare(backend);
    // The soil text is not a suggestion of its own.
    expect(carePlan(el).querySelector(".suggestion")).toBeNull();
    carePlan(el).querySelector<HTMLButtonElement>("button.btn.tonal")!.click(); await settle(el);
    expect(dialog(el)!.querySelector(".suggestions")).toBeNull();
    [...dialog(el)!.querySelectorAll<HTMLButtonElement>("button.preset")].find(b => b.textContent?.includes("Repot"))!.click(); await settle(el);
    expect(dialog(el)!.textContent).toContain("OpenPlantBook has a care note for this");
    dialogButton(el, "Use as instructions").click(); await settle(el);
    const textarea = dialog(el)!.querySelector("textarea")!;
    expect(textarea.value).toBe(SOIL);
    expect(dialog(el)!.textContent).toContain("From OpenPlantBook");
    await typeInto(el, textarea, `${SOIL} Use a pot one size larger.`);
    expect(dialog(el)!.textContent).not.toContain("From OpenPlantBook.");
    expect(dialog(el)!.textContent).not.toContain("OpenPlantBook has a care note for this");
  });

  it("accepts instructions up to 4,000 characters", () => {
    const draft = { ...presetDraft("custom"), name: "Notes", instructions: "x".repeat(4000) };
    expect(validateDraft(draft, TODAY).errors).toBeNull();
    expect(validateDraft({ ...draft, instructions: "x".repeat(4001) }, TODAY).errors).toEqual({ instructions: "care_plan.error_instructions_length" });
  });
});

describe("care changes made elsewhere", () => {
  const registry: HAEntity[] = [
    { id: "1", entity_id: "binary_sensor.mock_aloe_fertilize_due", device_id: "device-plant-1", unique_id: `smart_plants:plant-1:care_task:${FERTILIZE_ID}:due`, platform: "smart_plants" },
    { id: "2", entity_id: "binary_sensor.mock_aloe_care_due", device_id: "device-plant-1", unique_id: "smart_plants:plant-1:care_due", platform: "smart_plants" },
    { id: "3", entity_id: "sensor.mock_aloe_moisture", device_id: "device-plant-1", unique_id: "smart_plants:plant-1:moisture", platform: "smart_plants" },
  ];
  const entityState = (entity_id: string, value: string, attributes: Record<string, unknown> = {}): HAState => ({ entity_id, state: value, attributes, last_updated: "2026-10-19T09:00:00Z" });
  const initialStates = () => Object.fromEntries([
    entityState("binary_sensor.mock_aloe_fertilize_due", "on", { next_due: "2026-10-19" }),
    entityState("binary_sensor.mock_aloe_care_due", "on"),
    entityState("sensor.mock_aloe_moisture", "40"),
  ].map(s => [s.entity_id, s]));
  const reads = (backend: ReturnType<typeof careBackend>) => backend.h.calls.filter(c => c.type === "smart_plants/plants/list").length;
  const withStates = async (el: SmartPlantsPanel, hass: HomeAssistantLike, changes: HAState[]) => {
    el.hass = { ...hass, states: { ...el.hass!.states, ...Object.fromEntries(changes.map(s => [s.entity_id, s])) } }; await el.updateComplete;
  };
  const open = async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize] }), plant => plant.care_tasks![0]!.last_done_at ? [state(FERTILIZE_ID, { next_due: "2026-11-16", days: 28 })] : [state(FERTILIZE_ID, { status: "due", is_due: true, next_due: TODAY, days: null })], registry);
    const el = await openCare(backend);
    el.hass = { ...backend.h.hass, states: initialStates() }; await settle(el);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
    return { backend, el };
  };
  afterEach(() => { vi.useRealTimers(); });

  it("refreshes once after a burst of care entity changes", async () => {
    const { backend, el } = await open();
    const before = reads(backend);
    await withStates(el, backend.h.hass, [entityState("binary_sensor.mock_aloe_fertilize_due", "off", { next_due: "2026-11-16" })]);
    vi.advanceTimersByTime(200);
    await withStates(el, backend.h.hass, [entityState("binary_sensor.mock_aloe_care_due", "off")]);
    vi.advanceTimersByTime(399);
    expect(reads(backend)).toBe(before);
    vi.advanceTimersByTime(1);
    await vi.waitFor(() => expect(reads(backend)).toBe(before + 1));
    await vi.advanceTimersByTimeAsync(5000);
    expect(reads(backend)).toBe(before + 1);
  });

  it("refreshes when only the attributes of a care entity change", async () => {
    const { backend, el } = await open();
    const before = reads(backend);
    await withStates(el, backend.h.hass, [entityState("binary_sensor.mock_aloe_fertilize_due", "on", { next_due: "2026-10-20" })]);
    vi.advanceTimersByTime(400);
    await vi.waitFor(() => expect(reads(backend)).toBe(before + 1));
  });

  it("ignores changes of other entities and unchanged care states", async () => {
    const { backend, el } = await open();
    const before = reads(backend);
    await withStates(el, backend.h.hass, [entityState("sensor.mock_aloe_moisture", "35"), entityState("binary_sensor.mock_aloe_care_due", "on")]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(reads(backend)).toBe(before);
  });

  it("waits while an editor dialog is saving", async () => {
    const { backend, el } = await open();
    const before = reads(backend);
    (el as unknown as { _formBusy: boolean })._formBusy = true;
    await withStates(el, backend.h.hass, [entityState("binary_sensor.mock_aloe_fertilize_due", "off")]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(reads(backend)).toBe(before);
    // Once the dialog is done, the waiting refresh runs.
    (el as unknown as { _formBusy: boolean })._formBusy = false;
    await vi.advanceTimersByTimeAsync(400);
    await vi.waitFor(() => expect(reads(backend)).toBe(before + 1));
  });

  it("does not read again for the echo of its own write", async () => {
    const { backend, el } = await open();
    const before = reads(backend);
    [...carePlan(el).querySelectorAll<HTMLButtonElement>("button")].find(b => b.getAttribute("aria-label") === "Mark Fertilize as done")!.click();
    await vi.waitFor(() => expect(backend.h.calls.some(c => c.type === "smart_plants/care_tasks/complete")).toBe(true));
    await vi.waitFor(() => expect(reads(backend)).toBe(before + 1));
    await withStates(el, backend.h.hass, [entityState("binary_sensor.mock_aloe_fertilize_due", "off")]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(reads(backend)).toBe(before + 1);
  });

  it("stops the pending refresh when the panel is removed", async () => {
    const { backend, el } = await open();
    const before = reads(backend);
    await withStates(el, backend.h.hass, [entityState("binary_sensor.mock_aloe_fertilize_due", "off")]);
    el.remove();
    await vi.advanceTimersByTimeAsync(5000);
    expect(reads(backend)).toBe(before);
    expect(vi.getTimerCount()).toBe(0);
  });
});

// ---- Reading tasks ----

const WINTER_ID = "3d9e6679742540de944be07fc1f90ae7";
const winter: CareTask = { id: WINTER_ID, type: "winter_protection", name: null, schedule: { kind: "reading", source: { role: "temperature" }, condition: "below", value: 5, unit: "°C", for_minutes: 0, reset_value: null }, instructions: null, baseline_done_on: null, last_done_at: null, last_skipped_on: null, created_on: "2026-09-01" };
const temperatureRole = { sources: [{ entity_id: "sensor.mock_balcony_temperature", registry_id: null }], primary_entity_id: null, aggregation: "average", stale_after_seconds: 21600 };
const withMinimum = (min: number | null): PlantSpecies => {
  const species = openPlantBook({});
  species.snapshot.min_temperature = min;
  if (min !== null) species.snapshot.field_sources.min_temperature = "OpenPlantBook";
  return species;
};
const reading = (changes: Partial<CareTaskSummary> = {}) => state(WINTER_ID, { type: "winter_protection", status: "watching", next_due: null, days: null, reading: 9, unit: "°C", ...changes });
const fahrenheit: HAState = { entity_id: "sensor.mock_balcony_fahrenheit", state: "48.2", attributes: { friendly_name: "Balcony thermometer", unit_of_measurement: "°F", device_class: "temperature" }, last_updated: "2026-10-19T08:00:00Z" };
const humidity: HAState = { entity_id: "sensor.mock_balcony_humidity", state: "61", attributes: { friendly_name: "Balcony humidity", unit_of_measurement: "%", device_class: "humidity" }, last_updated: "2026-10-19T08:00:00Z" };
const states: Record<string, HAState> = { [fahrenheit.entity_id]: fahrenheit, [humidity.entity_id]: humidity, "sensor.mock_text": { ...humidity, entity_id: "sensor.mock_text", state: "on" } };

describe("reading task draft", () => {
  it("starts winter protection on the plant's temperature, if it has one", () => {
    expect(presetDraft("winter_protection", plantWith({ roles: { ...sample.roles!, temperature: temperatureRole } }))).toMatchObject({ mode: "reading", role: "temperature", entityId: null, condition: "below", value: "", readingUnit: "°C", forHours: "", resetValue: "" });
    expect(presetDraft("winter_protection", plantWith({}))).toMatchObject({ mode: "reading", role: null, readingUnit: null });
    expect(presetDraft("prune", plantWith({})).mode).toBe("yearly");
  });

  it("fills winter protection with the OpenPlantBook minimum temperature", () => {
    expect(winterDraft(plantWith({ species: withMinimum(5), roles: { ...sample.roles!, temperature: temperatureRole } }))).toMatchObject({ type: "winter_protection", role: "temperature", value: "5" });
    expect(winterDraft(plantWith({ species: withMinimum(null) }))).toBeNull();
    const manual = withMinimum(5); manual.provider = "manual"; manual.snapshot.provider = "manual";
    expect(winterDraft(plantWith({ species: manual }))).toBeNull();
  });

  it("validates reading drafts like the backend", () => {
    const empty = presetDraft("winter_protection", plantWith({}));
    expect(validateDraft(empty, TODAY).errors).toEqual({ source: "care_plan.error_source", value: "care_plan.error_value" });
    const draft = { ...empty, role: "temperature", readingUnit: "°C", value: "5" };
    expect(validateDraft({ ...draft, resetValue: "4" }, TODAY).errors).toEqual({ resetValue: "care_plan.error_reset_below" });
    expect(validateDraft({ ...draft, condition: "above", resetValue: "6" }, TODAY).errors).toEqual({ resetValue: "care_plan.error_reset_above" });
    for (const forHours of ["73", "72.5", "0.01", "-1", "x"]) expect(validateDraft({ ...draft, forHours }, TODAY).errors).toEqual({ forHours: "care_plan.error_for_hours" });
    for (const value of ["", "abc", "1.2345", "5 °C"]) expect(validateDraft({ ...draft, value }, TODAY).errors).toEqual({ value: "care_plan.error_value" });
    // "Last done" belongs to date schedules and is not sent for a reading task.
    expect(validateDraft({ ...draft, value: "4,5", forHours: "2", resetValue: "12", lastDone: "2026-10-01", instructions: " Cover the pot " }, TODAY).input).toEqual({ task_type: "winter_protection", name: null,
      schedule: { kind: "reading", source: { role: "temperature" }, condition: "below", value: 4.5, unit: "°C", for_minutes: 120, reset_value: 12 }, instructions: "Cover the pot", baseline_done_on: null });
    expect(validateDraft({ ...draft, entityId: "sensor.mock_x", role: null, readingUnit: null, value: "-3" }, TODAY).input!.schedule).toEqual({ kind: "reading", source: { entity_id: "sensor.mock_x" }, condition: "below", value: -3, unit: null, for_minutes: 0, reset_value: null });
  });

  it("round-trips a stored reading task and sends nothing when unchanged", () => {
    const stored: CareTask = { ...winter, schedule: { reset_value: 12, for_minutes: 120, unit: "°C", value: 5, condition: "below", source: { role: "temperature" }, kind: "reading" } };
    const draft = draftFromTask(stored);
    expect(draft).toMatchObject({ mode: "reading", role: "temperature", value: "5", forHours: "2", resetValue: "12" });
    expect(taskChanges(stored, validateDraft(draft, TODAY).input!)).toEqual({});
    expect(taskChanges(stored, validateDraft({ ...draft, value: "3" }, TODAY).input!)).toEqual({ schedule: { ...stored.schedule, value: 3 } });
    // A delay that is not whole hours (saved through the API) stays editable.
    const odd: CareTask = { ...stored, schedule: { kind: "reading", source: { role: "temperature" }, condition: "below", value: 5, unit: "°C", for_minutes: 90, reset_value: 12 } };
    const oddDraft = draftFromTask(odd);
    expect(oddDraft.forHours).toBe("1.5");
    expect(taskChanges(odd, validateDraft(oddDraft, TODAY).input!)).toEqual({});
    expect(validateDraft({ ...oddDraft, forHours: "0,25" }, TODAY).input!.schedule).toMatchObject({ for_minutes: 15 });
    // Switching to Reading keeps the name and the instructions.
    const feed = draftFromTask({ ...fertilize, name: "Feed", instructions: "Half dose" });
    expect(validateDraft({ ...feed, mode: "reading", role: "humidity", readingUnit: "%", value: "40" }, TODAY).input).toMatchObject({ name: "Feed", instructions: "Half dose", schedule: { kind: "reading", unit: "%" } });
  });

  it("converts the OpenPlantBook suggestion into the unit of the sensor", () => {
    const plant = plantWith({ species: withMinimum(5), roles: { ...sample.roles!, temperature: temperatureRole } });
    const draft = presetDraft("winter_protection", plant);
    expect(readingSuggestion(plant, draft, states)).toBe(5);
    expect(readingSuggestion(plant, { ...draft, condition: "above" }, states)).toBeNull();
    expect(readingSuggestion(plant, { ...draft, role: "humidity", readingUnit: "%" }, states)).toBeNull();
    expect(readingSuggestion(plant, { ...draft, role: "soil_temperature" }, states)).toBe(5);
    const other = { ...draft, role: null, entityId: fahrenheit.entity_id, readingUnit: "°F" };
    expect(readingSuggestion(plant, other, states)).toBe(41);
    expect(readingSuggestion(plant, { ...other, entityId: humidity.entity_id }, states)).toBeNull();
    expect(fromCelsius(5, "K")).toBe(278.2);
    expect(fromCelsius(-1.5, "°F")).toBe(29.3);
    expect(fromCelsius(5, "%")).toBeNull();
    // A suggested value follows into the new unit; a typed one stays.
    expect(pickSource({ ...draft, value: "5" }, { entity_id: fahrenheit.entity_id }, "°F", plant)).toEqual({ role: null, entityId: fahrenheit.entity_id, forecast: null, weatherEntityId: null, readingUnit: "°F", value: "41" });
    expect(pickSource({ ...draft, value: "7" }, { entity_id: fahrenheit.entity_id }, "°F", plant)).toEqual({ role: null, entityId: fahrenheit.entity_id, forecast: null, weatherEntityId: null, readingUnit: "°F" });
    expect(pickSource({ ...draft, role: null, readingUnit: null, value: "5" }, { role: "temperature" }, "°C", plant)).toEqual({ role: "temperature", entityId: null, forecast: null, weatherEntityId: null, readingUnit: "°C" });
    expect(sourceUnit({ entity_id: fahrenheit.entity_id }, states)).toBe("°F");
    expect(sourceUnit({ role: "conductivity" })).toBe("µS/cm");
    expect(Object.values(states).filter(numericSensor).map(s => s.entity_id)).toEqual([fahrenheit.entity_id, humidity.entity_id]);
  });

  it("lists the plant's sensor roles without battery", () => {
    expect(plantReadingRoles(plantWith({ roles: { ...sample.roles!, temperature: temperatureRole, battery: temperatureRole, humidity: { ...temperatureRole, sources: [] } } }))).toEqual(["temperature"]);
  });
});

describe("reading task wording", () => {
  const de = createLocalizer({ language: "de" });
  it("reads the rule back in the summary and the task row", () => {
    const draft = { ...presetDraft("winter_protection", plantWith({ roles: { ...sample.roles!, temperature: temperatureRole } })), value: "5" };
    expect(draftSummary(l, draft, null)).toBe("When the temperature is below 5 °C");
    expect(draftSummary(l, { ...draft, forHours: "2", resetValue: "12" }, null)).toBe("When the temperature is below 5 °C · for 2 h · due again above 12 °C");
    expect(draftSummary(l, { ...draft, forHours: "1", resetValue: "5" }, null)).toBe("When the temperature is below 5 °C · for 1 h");
    expect(draftSummary(l, { ...draft, value: "" }, null)).toBe("When the temperature is below … · enter a value");
    expect(draftSummary(l, { ...draft, role: null }, null)).toBe("Reading · pick a sensor");
    expect(draftSummary(l, { ...draft, role: null, entityId: humidity.entity_id, readingUnit: "%", condition: "above", value: "80", resetValue: "70" }, null, states)).toBe("When Balcony humidity is above 80% · due again below 70%");
    expect(draftSummary(de, { ...draft, forHours: "2", resetValue: "12" }, null)).toBe("Wenn die Temperatur unter 5 °C liegt · für 2 Std. · wieder fällig über 12 °C");
    expect(scheduleText(l, winter.schedule, null)).toBe("Below 5 °C · Temperature");
    expect(scheduleText(l, { ...winter.schedule, source: { entity_id: fahrenheit.entity_id }, unit: "°F", value: 41 } as CareTask["schedule"], null, states)).toBe("Below 41 °F · Balcony thermometer");
    expect(scheduleText(l, { ...winter.schedule, source: { entity_id: "sensor.mock_gone" } } as CareTask["schedule"], null, states)).toBe("Below 5 °C · sensor.mock_gone");
    expect(scheduleText(de, winter.schedule, null)).toBe("Unter 5 °C · Temperatur");
  });

  it("labels every reading state", () => {
    const schedule = winter.schedule as Extract<CareTask["schedule"], { kind: "reading" }>;
    expect(taskChip(l, reading(), schedule, TODAY)).toEqual({ tone: "later", icon: "mdi:gauge", text: "Not needed · 9 °C" });
    expect(taskChip(l, reading({ status: "due", is_due: true, reading: 3, due_since: "2026-10-19T20:10:00Z" }), schedule, TODAY)).toMatchObject({ tone: "care", text: "Due · 3 °C" });
    expect(taskChip(l, reading({ status: "waiting", reading: 3 }), schedule, TODAY, { lastDoneAt: "2026-10-12T08:00:00Z", timeZone: "Europe/Berlin" })).toEqual({ tone: "done", icon: "mdi:check", text: "Done Oct 12 · still cold" });
    expect(taskChip(l, reading({ status: "waiting", reading: 7 }), { ...schedule, reset_value: 12 }, TODAY, { lastDoneAt: "2026-10-12T08:00:00Z" }).text).toBe("Done Oct 12 · until above 12 °C");
    expect(taskChip(l, reading({ status: "waiting" }), { ...schedule, source: { role: "humidity" }, unit: "%", condition: "above", value: 80 }, TODAY).text).toBe("Waiting · until below 80%");
    expect(taskChip(l, reading({ status: "no_reading", reading: null }), schedule, TODAY)).toEqual({ tone: "later", icon: "mdi:help-circle-outline", text: "No reading" });
    expect(taskChip(l, reading({ due_at: "2026-10-19T22:10:00Z" }), { ...schedule, for_minutes: 120 }, TODAY, { timeZone: "UTC" }).text).toBe("Below 5 °C since 8:10 PM · due 10:10 PM");
    expect(taskChip(de, reading({ status: "waiting", reading: 3 }), schedule, TODAY, { lastDoneAt: "2026-11-12T08:00:00Z" }).text).toBe("Erledigt am 12. Nov. · noch kalt");
    expect(taskChip(de, reading(), schedule, TODAY).text).toBe("Nicht nötig · 9 °C");
  });
});

describe("reading tasks in the panel", () => {
  afterEach(() => { vi.useRealTimers(); });
  const plant = (changes: Partial<PlantRecord> = {}) => plantWith({ roles: { ...sample.roles!, temperature: temperatureRole }, ...changes });
  const temperatureReading: Partial<PlantOverview> = { roles: { ...overviewFor(sample).roles, temperature: { value: 9, unit: "°C", state: "ok", range: { min: 10, target: null, max: 30 }, clear: { min: null, max: null }, last_reported: "2026-10-19T08:00:00+00:00", sources: ["sensor.mock_balcony_temperature"] } } };
  const open = async (backend: ReturnType<typeof careBackend>) => { backend.h.hass.states = { ...states }; return openCare(backend); };
  const field = (el: SmartPlantsPanel, label: string) => [...dialog(el)!.querySelectorAll("label")].find(item => [...item.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join("").trim() === label)!.querySelector<HTMLInputElement & HTMLSelectElement>("input, select")!;
  const choose = async (el: SmartPlantsPanel, select: HTMLSelectElement, value: string) => { select.value = value; select.dispatchEvent(new Event("change", { bubbles: true })); await settle(el); };

  it("adds winter protection on the plant's temperature", async () => {
    const backend = careBackend(plant(), () => [], [], temperatureReading);
    const el = await open(backend);
    carePlan(el).querySelector<HTMLButtonElement>("button.btn.tonal")!.click(); await settle(el);
    const tile = [...dialog(el)!.querySelectorAll<HTMLButtonElement>("button.preset")].find(b => b.textContent?.includes("Winter protection"))!;
    expect(tile.textContent).toContain("When it gets cold");
    tile.click(); await settle(el);
    expect(dialog(el)!.querySelector(".task-summary")!.textContent).toContain("Winter protection · When the temperature is below … · enter a value");
    expect(dialogButton(el, "Reading").getAttribute("aria-pressed")).toBe("true");
    const source = field(el, "Reading");
    expect([...source.querySelectorAll("optgroup")].map(group => group.label)).toEqual(["This plant's sensors", "Other sensor"]);
    expect(source.selectedOptions[0]!.textContent).toBe("Temperature · 9 °C");
    expect(dialog(el)!.querySelector(".suffix")!.textContent).toBe("°C");
    expect(dialog(el)!.textContent).not.toContain("OpenPlantBook");
    expect(dialog(el)!.querySelector(".more-options")!.textContent).toContain("· delay, due again");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(dialog(el)!.textContent).toContain("Enter a number.");
    await typeInto(el, field(el, "Value"), "5");
    dialog(el)!.querySelector<HTMLButtonElement>(".more-options button")!.click(); await settle(el);
    expect(dialog(el)!.textContent).toContain("Due again after above");
    await typeInto(el, field(el, "Due again after above"), "3");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(dialog(el)!.textContent).toContain("Enter the value or a higher number.");
    await typeInto(el, field(el, "Due again after above"), "12");
    await typeInto(el, field(el, "Only after (optional)"), "2");
    expect(dialog(el)!.querySelector(".task-summary")!.textContent).toContain("When the temperature is below 5 °C · for 2 h · due again above 12 °C");
    await choose(el, field(el, "Due when"), "above");
    expect(dialog(el)!.textContent).toContain("Due again after below");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(dialog(el)!.textContent).toContain("Enter the value or a lower number.");
    await choose(el, field(el, "Due when"), "below");
    expect(dialog(el)!.textContent).not.toContain("Enter the value");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/create")).toEqual({ type: "smart_plants/care_tasks/create", plant_id: sample.id, expected_revision: 1, task_type: "winter_protection", name: null,
      schedule: { kind: "reading", source: { role: "temperature" }, condition: "below", value: 5, unit: "°C", for_minutes: 120, reset_value: 12 }, instructions: null, baseline_done_on: null });
    expect(dialog(el)).toBeNull();
  });

  it("suggests winter protection from the OpenPlantBook minimum temperature", async () => {
    const backend = careBackend(plant({ species: withMinimum(5) }), () => [], [], temperatureReading);
    const el = await open(backend);
    carePlan(el).querySelector<HTMLButtonElement>("button.btn.tonal")!.click(); await settle(el);
    const box = dialog(el)!.querySelector(".suggestions")!;
    expect(box.textContent).toContain("OpenPlantBook · minimum temperature");
    expect(box.textContent).toContain("Grows above 5 °C");
    dialogButton(el, "Add winter protection").click(); await settle(el);
    expect(field(el, "Value").value).toBe("5");
    expect(dialog(el)!.textContent).toContain("From OpenPlantBook's minimum temperature.");
    await typeInto(el, field(el, "Value"), "8");
    expect(dialog(el)!.textContent).toContain("OpenPlantBook: minimum 5 °C");
    // Another sensor reporting Fahrenheit gets the minimum converted.
    await typeInto(el, field(el, "Value"), "5");
    await choose(el, field(el, "Reading"), "other");
    const sensors = field(el, "Sensor");
    expect([...sensors.options].map(option => option.value)).toEqual(["", humidity.entity_id, fahrenheit.entity_id]);
    await choose(el, sensors, fahrenheit.entity_id);
    expect(field(el, "Value").value).toBe("41");
    expect(dialog(el)!.querySelector(".suffix")!.textContent).toBe("°F");
    expect(dialog(el)!.textContent).toContain("From OpenPlantBook's minimum temperature.");
    await typeInto(el, field(el, "Value"), "40");
    dialogButton(el, "Use the OpenPlantBook minimum of 41 °F").click(); await settle(el);
    expect(field(el, "Value").value).toBe("41");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/create")).toMatchObject({ schedule: { kind: "reading", source: { entity_id: fahrenheit.entity_id }, condition: "below", value: 41, unit: "°F" } });
  });

  it("shows a reading task without Skip and without a next due sensor", async () => {
    // Dates in a past year are shown with the year, so the test needs a fixed today.
    vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date("2026-10-19T10:00:00Z"));
    const backend = careBackend(plant({ species: withMinimum(5), care_tasks: [{ ...winter, last_done_at: "2026-10-12T08:00:00Z" }] }), () => [reading({ status: "waiting", reading: 3 })], [], temperatureReading);
    const el = await open(backend);
    expect(carePlan(el).textContent).toContain("Below 5 °C · Temperature");
    expect(carePlan(el).textContent).toContain("Done Oct 12 · still cold");
    expect([...carePlan(el).querySelectorAll("ha-dropdown.task-menu ha-dropdown-item")].map(item => item.getAttribute("value"))).toEqual(["mark_done", "edit", "automate", "delete"]);
    await menu(el, 0, "automate");
    expect(dialog(el)!.textContent).not.toContain("Next due date");
    dialogButton(el, "Close").click(); await settle(el);
    await menu(el, 0, "edit");
    expect(field(el, "Value").value).toBe("5");
    expect(dialog(el)!.textContent).toContain("From OpenPlantBook's minimum temperature.");
    // Switching the schedule kind keeps the name and the instructions.
    await typeInto(el, dialog(el)!.querySelector<HTMLInputElement>('input[type="text"]')!, "Cover the pot");
    dialogButton(el, "Repeating").click(); await settle(el);
    dialogButton(el, "Reading").click(); await settle(el);
    expect(dialog(el)!.querySelector<HTMLInputElement>('input[type="text"]')!.value).toBe("Cover the pot");
    dialogButton(el, "Save").click(); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/update")).toEqual({ type: "smart_plants/care_tasks/update", plant_id: sample.id, task_id: WINTER_ID, expected_revision: 1, name: "Cover the pot" });
    // In the add step, the suggestion says the task already exists.
    carePlan(el).querySelector<HTMLButtonElement>(".card-h button")!.click(); await settle(el);
    expect(dialog(el)!.querySelector(".suggestions")!.textContent).toContain("Already in the care plan");
  });
});

// ---- Forecast readings ----

const weatherHome: HAState = { entity_id: "weather.mock_home", state: "cloudy", attributes: { friendly_name: "Home", temperature: 8, temperature_unit: "°C", supported_features: 3 }, last_updated: "2026-10-19T08:00:00Z" };
const weatherCabin: HAState = { entity_id: "weather.mock_cabin", state: "sunny", attributes: { friendly_name: "Cabin", temperature: 46, temperature_unit: "°F", supported_features: 1 }, last_updated: "2026-10-19T08:00:00Z" };
const weatherPlain: HAState = { entity_id: "weather.mock_plain", state: "sunny", attributes: { friendly_name: "No forecast", temperature: 8, temperature_unit: "°C", supported_features: 0 }, last_updated: "2026-10-19T08:00:00Z" };
const FROST_ID = "4e9e6679742540de944be07fc1f90ae7";
const frostSchedule = { kind: "reading" as const, source: { forecast: { entity_id: weatherHome.entity_id, reading: "low" as const, hours: 24 } }, condition: "below" as const, value: 2, unit: "°C", for_minutes: 0, reset_value: 5 };
const frost: CareTask = { ...winter, id: FROST_ID, schedule: frostSchedule };
const forecastState = (changes: Partial<CareTaskSummary> = {}) => state(FROST_ID, { type: "winter_protection", status: "watching", next_due: null, days: null, reading: 6, unit: "°C", forecast: "low", forecast_until: null, ...changes });

describe("forecast reading draft", () => {
  const withWeather = { ...states, [weatherHome.entity_id]: weatherHome, [weatherCabin.entity_id]: weatherCabin, [weatherPlain.entity_id]: weatherPlain };

  it("lists weather entities that offer a forecast", () => {
    expect(forecastEntities(l, withWeather).map(s => s.entity_id)).toEqual([weatherCabin.entity_id, weatherHome.entity_id]);
    expect(forecastEntities(l, states)).toEqual([]);
    expect(forecastEntities(l, { x: { ...weatherHome, attributes: { ...weatherHome.attributes, supported_features: 4 } } })).toHaveLength(1);
    expect(forecastEntities(l, { x: { ...weatherHome, attributes: { ...weatherHome.attributes, supported_features: "3" } } })).toEqual([]);
    expect(forecastEntities(l, { x: { ...weatherHome, entity_id: "sensor.mock_weather" } })).toEqual([]);
    expect(forecastUnit(weatherCabin.entity_id, withWeather)).toBe("°F");
    expect(forecastUnit(weatherHome.entity_id, { [weatherHome.entity_id]: { ...weatherHome, attributes: { supported_features: 3 } } })).toBeNull();
  });

  it("starts winter protection on the forecast low without a temperature sensor", () => {
    const home = { [weatherHome.entity_id]: weatherHome };
    expect(presetDraft("winter_protection", plantWith({}), home, l)).toMatchObject({ mode: "reading", role: null, entityId: null, forecast: "low", weatherEntityId: weatherHome.entity_id, forecastHours: 24, readingUnit: "°C" });
    // The plant's temperature still comes first, and without a forecast the draft stays empty.
    expect(presetDraft("winter_protection", plantWith({ roles: { ...sample.roles!, temperature: temperatureRole } }), home, l)).toMatchObject({ role: "temperature", forecast: null });
    expect(presetDraft("winter_protection", plantWith({}), states, l)).toMatchObject({ role: null, entityId: null, forecast: null, readingUnit: null });
    // The first weather entity by name, with the minimum converted into its unit.
    expect(winterDraft(plantWith({ species: withMinimum(5) }), withWeather, l)).toMatchObject({ forecast: "low", weatherEntityId: weatherCabin.entity_id, readingUnit: "°F", value: "41" });
  });

  it("knows when winter protection has neither a temperature sensor nor a forecast", () => {
    expect(winterSourceMissing(plantWith({}), { [weatherPlain.entity_id]: weatherPlain, ...states }, l)).toBe(true);
    expect(winterSourceMissing(plantWith({}), { [weatherHome.entity_id]: weatherHome }, l)).toBe(false);
    expect(winterSourceMissing(plantWith({ roles: { ...sample.roles!, temperature: temperatureRole } }), states, l)).toBe(false);
  });

  it("saves a forecast without a delay and validates it like the backend", () => {
    const draft = { ...presetDraft("winter_protection", plantWith({}), withWeather, l), weatherEntityId: weatherHome.entity_id, readingUnit: "°C", value: "2", resetValue: "5", forHours: "3" };
    expect(validateDraft(draft, TODAY, withWeather).input!.schedule).toEqual(frostSchedule);
    expect(validateDraft({ ...draft, forecastHours: 72, forecast: "high", condition: "above", value: "32", resetValue: "" }, TODAY, withWeather).input!.schedule)
      .toEqual({ kind: "reading", source: { forecast: { entity_id: weatherHome.entity_id, reading: "high", hours: 72 } }, condition: "above", value: 32, unit: "°C", for_minutes: 0, reset_value: null });
    // A hidden "only after" never blocks a forecast.
    expect(validateDraft({ ...draft, forHours: "x" }, TODAY, withWeather).errors).toBeNull();
    expect(validateDraft({ ...draft, weatherEntityId: "weather.mock_gone" }, TODAY, withWeather).errors).toEqual({ source: "care_plan.error_weather_missing" });
    // While states are still loading, the weather entity does not count as gone.
    expect(validateDraft({ ...draft, weatherEntityId: "weather.mock_gone" }, TODAY, {}).errors).toBeNull();
    expect(validateDraft({ ...draft, readingUnit: null }, TODAY, withWeather).errors).toEqual({ source: "care_plan.error_weather_unit" });
    expect(forecastMissing({ ...draft, weatherEntityId: "weather.mock_gone" }, withWeather)).toBe(true);
    expect(forecastMissing({ ...draft, weatherEntityId: "weather.mock_gone", role: "temperature" }, withWeather)).toBe(false);
  });

  it("round-trips a stored forecast task and picks other sources", () => {
    const draft = draftFromTask(frost);
    expect(draft).toMatchObject({ mode: "reading", role: null, entityId: null, forecast: "low", weatherEntityId: weatherHome.entity_id, forecastHours: 24, forHours: "" });
    expect(taskChanges(frost, validateDraft(draft, TODAY, withWeather).input!)).toEqual({});
    expect(taskChanges(frost, validateDraft({ ...draft, forecastHours: 48 }, TODAY, withWeather).input!).schedule).toMatchObject({ source: { forecast: { hours: 48 } } });
    // Another source clears the forecast but keeps the look-ahead for later.
    const plant = plantWith({});
    expect(pickSource({ ...draft, forecastHours: 72 }, { role: "temperature" }, "°C", plant)).toEqual({ role: "temperature", entityId: null, forecast: null, weatherEntityId: null, readingUnit: "°C" });
    expect(pickSource(draft, { forecast: { entity_id: weatherCabin.entity_id, reading: "high", hours: 48 } }, "°F", plant)).toEqual({ role: null, entityId: null, forecast: "high", weatherEntityId: weatherCabin.entity_id, forecastHours: 48, readingUnit: "°F" });
    expect(sourceUnit(frostSchedule.source, withWeather)).toBe("°C");
  });

  it("suggests the OpenPlantBook minimum for a forecast low below a value only", () => {
    const plant = plantWith({ species: withMinimum(5) });
    const draft = { ...presetDraft("winter_protection", plant, { [weatherCabin.entity_id]: weatherCabin }, l), value: "" };
    expect(readingSuggestion(plant, draft, withWeather)).toBe(41);
    expect(readingSuggestion(plant, { ...draft, forecast: "high" }, withWeather)).toBeNull();
    expect(readingSuggestion(plant, { ...draft, condition: "above" }, withWeather)).toBeNull();
  });
});

describe("forecast reading wording", () => {
  const de = createLocalizer({ language: "de" });
  const withWeather = { [weatherHome.entity_id]: weatherHome };

  it("reads the forecast rule back in the summary and the task row", () => {
    const draft = draftFromTask(frost);
    expect(draftSummary(l, draft, null, withWeather)).toBe("When the forecast low for the next 24 hours is below 2 °C · due again above 5 °C");
    expect(draftSummary(l, { ...draft, forecast: "high", condition: "above", value: "32", resetValue: "", forecastHours: 72, forHours: "2" }, null, withWeather)).toBe("When the forecast high for the next 3 days is above 32 °C");
    expect(draftSummary(de, draft, null, withWeather)).toBe("Wenn der vorhergesagte Tiefstwert der nächsten 24 Stunden unter 2 °C liegt · wieder fällig über 5 °C");
    expect(scheduleText(l, frostSchedule, null, withWeather)).toBe("Forecast low below 2 °C · Home");
    expect(scheduleText(l, { ...frostSchedule, source: { forecast: { ...frostSchedule.source.forecast, hours: 48 } } }, null, {})).toBe("Forecast low below 2 °C · next 2 days · weather.mock_home");
    expect(scheduleText(de, frostSchedule, null, withWeather)).toBe("Vorhergesagter Tiefstwert unter 2 °C · Home");
  });

  it("labels forecast states with the word forecast", () => {
    expect(taskChip(l, forecastState(), frostSchedule, TODAY)).toEqual({ tone: "later", icon: "mdi:gauge", text: "Not needed · forecast 6 °C" });
    expect(taskChip(l, forecastState({ status: "due", is_due: true, reading: 1 }), frostSchedule, TODAY)).toMatchObject({ tone: "care", text: "Due · forecast 1 °C" });
    expect(taskChip(l, forecastState({ status: "no_reading", reading: null }), frostSchedule, TODAY)).toEqual({ tone: "later", icon: "mdi:help-circle-outline", text: "No forecast" });
    expect(taskChip(de, forecastState(), frostSchedule, TODAY).text).toBe("Nicht nötig · Vorhersage 6 °C");
    expect(taskChip(de, forecastState({ status: "no_reading", reading: null }), frostSchedule, TODAY).text).toBe("Keine Vorhersage");
  });

  it("tells when the forecast does not reach the end of the look-ahead", () => {
    const now = Date.parse("2026-10-19T12:00:00Z");
    const short = forecastState({ forecast_until: "2026-10-20T06:00:00Z" });
    expect(forecastShortUntil(short, frostSchedule, now)).toBe("2026-10-20T06:00:00Z");
    // A window counted from a fetch up to half an hour ago is still complete.
    expect(forecastShortUntil(forecastState({ forecast_until: "2026-10-20T11:30:00Z" }), frostSchedule, now)).toBeNull();
    expect(forecastShortUntil(forecastState(), frostSchedule, now)).toBeNull();
    expect(forecastShortUntil(short, winter.schedule, now)).toBeNull();
    expect(forecastShortText(l, "2026-10-20T06:00:00Z", "UTC")).toBe("Forecast only until Tue 6:00 AM");
  });
});

describe("forecast reading tasks in the panel", () => {
  const field = (el: SmartPlantsPanel, label: string) => [...dialog(el)!.querySelectorAll("label")].find(item => [...item.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join("").trim() === label)?.querySelector<HTMLInputElement & HTMLSelectElement>("input, select");
  const choose = async (el: SmartPlantsPanel, select: HTMLSelectElement, value: string) => { select.value = value; select.dispatchEvent(new Event("change", { bubbles: true })); await settle(el); };
  const open = async (backend: ReturnType<typeof careBackend>, extra: Record<string, HAState>) => { backend.h.hass.states = { ...states, ...extra }; return openCare(backend); };
  const addWinter = async (el: SmartPlantsPanel) => {
    carePlan(el).querySelector<HTMLButtonElement>("button.btn.tonal")!.click(); await settle(el);
    [...dialog(el)!.querySelectorAll<HTMLButtonElement>("button.preset")].find(b => b.textContent?.includes("Winter protection"))!.click(); await settle(el);
  };

  it("tells on the winter protection tile when there is nothing to follow", async () => {
    const hint = "Needs a temperature sensor or a weather forecast";
    const tile = (el: SmartPlantsPanel) => [...dialog(el)!.querySelectorAll<HTMLButtonElement>("button.preset")].find(b => b.textContent?.includes("Winter protection"))!;
    const show = async (el: SmartPlantsPanel) => { carePlan(el).querySelector<HTMLButtonElement>("button.btn.tonal")!.click(); await settle(el); };
    const bare = await open(careBackend(plantWith({})), { [weatherPlain.entity_id]: weatherPlain });
    await show(bare);
    expect(tile(bare).querySelector(".preset-hint")!.textContent).toBe(hint);
    expect(tile(bare).disabled).toBe(false);
    // The other tiles never carry it.
    expect(dialog(bare)!.querySelectorAll(".preset-hint")).toHaveLength(1);
    const forecast = await open(careBackend(plantWith({})), { [weatherHome.entity_id]: weatherHome });
    await show(forecast);
    expect(tile(forecast).textContent).not.toContain(hint);
    const sensor = await open(careBackend(plantWith({ roles: { ...sample.roles!, temperature: temperatureRole } })), {});
    await show(sensor);
    expect(tile(sensor).textContent).not.toContain(hint);
  });

  it("keeps the editor unchanged without a weather forecast", async () => {
    const el = await open(careBackend(plantWith({})), { [weatherPlain.entity_id]: weatherPlain });
    await addWinter(el);
    expect([...field(el, "Reading")!.querySelectorAll("optgroup")].map(group => group.label)).toEqual(["Other sensor"]);
    expect(dialog(el)!.textContent).not.toMatch(/forecast/i);
    expect(dialog(el)!.querySelector(".more-options")!.textContent).toContain("· delay, due again");
  });

  it("adds frost protection from the only weather forecast", async () => {
    const backend = careBackend(plantWith({ species: withMinimum(5) }));
    const el = await open(backend, { [weatherHome.entity_id]: weatherHome });
    await addWinter(el);
    const source = field(el, "Reading")!;
    expect([...source.querySelectorAll("optgroup")].map(group => group.label)).toEqual(["Other sensor", "Weather forecast · Home"]);
    expect(source.selectedOptions[0]!.textContent).toBe("Lowest temperature · next 24 h");
    expect(field(el, "Weather entity")).toBeUndefined();
    expect(dialog(el)!.querySelector(".suffix")!.textContent).toBe("°C");
    expect(dialog(el)!.textContent).toContain("OpenPlantBook: minimum 5 °C");
    dialogButton(el, "Use the OpenPlantBook minimum of 5 °C").click(); await settle(el);
    expect(dialog(el)!.querySelector(".more-options")!.textContent).toContain("· look ahead, due again");
    dialog(el)!.querySelector<HTMLButtonElement>(".more-options button")!.click(); await settle(el);
    expect(field(el, "Only after (optional)")).toBeUndefined();
    expect(dialog(el)!.textContent).toContain("Shorter times are more reliable.");
    await choose(el, field(el, "Look ahead")!, "48");
    expect(field(el, "Reading")!.selectedOptions[0]!.textContent).toBe("Lowest temperature · next 2 days");
    expect(dialog(el)!.querySelector(".task-summary")!.textContent).toContain("When the forecast low for the next 2 days is below 5 °C");
    // The highest temperature drops the OpenPlantBook minimum.
    await choose(el, field(el, "Reading")!, "forecast:high");
    expect(dialog(el)!.textContent).not.toContain("OpenPlantBook: minimum");
    await choose(el, field(el, "Reading")!, "forecast:low");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/create")).toMatchObject({ task_type: "winter_protection",
      schedule: { kind: "reading", source: { forecast: { entity_id: weatherHome.entity_id, reading: "low", hours: 48 } }, condition: "below", value: 5, unit: "°C", for_minutes: 0, reset_value: null } });
  });

  it("asks for the weather entity when there are several", async () => {
    const backend = careBackend(plantWith({ roles: { ...sample.roles!, temperature: temperatureRole } }));
    const el = await open(backend, { [weatherHome.entity_id]: weatherHome, [weatherCabin.entity_id]: weatherCabin });
    await addWinter(el);
    const source = field(el, "Reading")!;
    expect([...source.querySelectorAll("optgroup")].map(group => group.label)).toEqual(["This plant's sensors", "Other sensor", "Weather forecast"]);
    expect(field(el, "Weather entity")).toBeUndefined();
    await choose(el, source, "forecast:low");
    const weather = field(el, "Weather entity")!;
    expect([...weather.options].map(option => option.textContent)).toEqual(["Cabin", "Home"]);
    expect(dialog(el)!.querySelector(".suffix")!.textContent).toBe("°F");
    await choose(el, weather, weatherHome.entity_id);
    expect(dialog(el)!.querySelector(".suffix")!.textContent).toBe("°C");
    await typeInto(el, field(el, "Value")!, "1");
    dialogButton(el, "Add task").click(); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/create")).toMatchObject({ schedule: { source: { forecast: { entity_id: weatherHome.entity_id, reading: "low", hours: 24 } }, unit: "°C", for_minutes: 0 } });
  });

  it("shows a forecast task with its value and coverage, and a missing weather entity", async () => {
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-10-19T12:00:00Z"));
    const backend = careBackend(plantWith({ care_tasks: [frost] }), () => [forecastState({ forecast_until: "2026-10-20T06:00:00Z" })]);
    const el = await open(backend, { [weatherHome.entity_id]: weatherHome });
    expect(carePlan(el).textContent).toContain("Forecast low below 2 °C · Home");
    expect(carePlan(el).textContent).toContain("Not needed · forecast 6 °C");
    expect(carePlan(el).textContent).toContain("Forecast only until Tue");
    await menu(el, 0, "edit");
    expect(field(el, "Reading")!.selectedOptions[0]!.textContent).toBe("Lowest temperature · next 24 h · 6 °C");
    dialogButton(el, "Cancel").click(); await settle(el);
  });

  it("asks for another weather entity when the saved one is gone", async () => {
    const other: HAState = { ...weatherHome, entity_id: "weather.mock_other", attributes: { ...weatherHome.attributes, friendly_name: "Other" } };
    const backend = careBackend(plantWith({ care_tasks: [frost] }), () => [forecastState({ status: "no_reading", reading: null })]);
    const el = await open(backend, { [other.entity_id]: other });
    expect(carePlan(el).textContent).toContain("No forecast");
    await menu(el, 0, "edit");
    expect(dialog(el)!.textContent).toContain("Weather entity not found. Choose another one.");
    expect(dialogButton(el, "Save").disabled).toBe(true);
    await choose(el, field(el, "Weather entity")!, other.entity_id);
    expect(dialog(el)!.textContent).not.toContain("Weather entity not found");
    expect(dialogButton(el, "Save").disabled).toBe(false);
    dialogButton(el, "Save").click(); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/update")).toMatchObject({ schedule: { ...frostSchedule, source: { forecast: { ...frostSchedule.source.forecast, entity_id: other.entity_id } } } });
  });
});

describe("editing a task changed elsewhere", () => {
  it("merges only the edited fields onto the latest task", () => {
    const input = validateDraft({ ...draftFromTask(fertilize), every: "6" }, TODAY).input!;
    const latest = { ...fertilize, instructions: "Feed lightly" };
    expect(mergeTaskChanges(fertilize, latest, input)).toEqual({ changes: { schedule: { kind: "interval", every: 6, unit: "weeks", growing_season_only: true } }, overlaps: [] });
    // Both set the same value: nothing left to send.
    expect(mergeTaskChanges(fertilize, { ...fertilize, schedule: input.schedule }, input)).toEqual({ changes: {}, overlaps: [] });
    // Both changed the schedule to different values.
    const other = { ...fertilize, schedule: { ...fertilize.schedule, every: 8 } } as CareTask;
    expect(mergeTaskChanges(fertilize, other, input)).toEqual({ changes: { schedule: input.schedule }, overlaps: ["schedule"] });
  });

  it("keeps a change made elsewhere to a field the person did not touch", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize] }));
    const el = await openCare(backend);
    await menu(el, 0, "edit");
    // Another browser adds instructions while the editor is open.
    const plant = backend.current();
    backend.change({ ...plant, revision: plant.revision + 1, care_tasks: [{ ...fertilize, instructions: "Feed lightly" }] });
    await (el as unknown as { _refresh(showLoading: boolean): Promise<void> })._refresh(false); await settle(el);
    await typeInto(el, dialog(el)!.querySelector<HTMLInputElement>('input[type="number"]')!, "6");
    dialogButton(el, "Save").click(); await settle(el); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/update")).toEqual({ type: "smart_plants/care_tasks/update", plant_id: sample.id, task_id: FERTILIZE_ID, expected_revision: 2, schedule: { kind: "interval", every: 6, unit: "weeks", growing_season_only: true } });
    expect(backend.current().care_tasks![0]!.instructions).toBe("Feed lightly");
  });

  it("asks before overwriting a field that was changed elsewhere too", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize] }));
    const el = await openCare(backend);
    await menu(el, 0, "edit");
    const plant = backend.current();
    backend.change({ ...plant, revision: plant.revision + 1, care_tasks: [{ ...fertilize, schedule: { ...fertilize.schedule, every: 8 } as CareTask["schedule"] }] });
    await (el as unknown as { _refresh(showLoading: boolean): Promise<void> })._refresh(false); await settle(el);
    await typeInto(el, dialog(el)!.querySelector<HTMLInputElement>('input[type="number"]')!, "6");
    dialogButton(el, "Save").click(); await settle(el); await settle(el);
    expect(backend.h.calls.some(c => c.type === "smart_plants/care_tasks/update")).toBe(false);
    expect(dialog(el)!.textContent).toContain("This task was changed somewhere else while you edited it: when it's due.");
    expect(dialog(el)!.querySelector<HTMLInputElement>('input[type="number"]')!.value).toBe("6");
    // Saving again keeps the person's value.
    dialogButton(el, "Save").click(); await settle(el); await settle(el);
    expect(backend.h.calls.find(c => c.type === "smart_plants/care_tasks/update")).toMatchObject({ expected_revision: 2, schedule: { every: 6 } });
    expect(dialog(el)).toBeNull();
  });

  it("keeps an untouched field changed elsewhere when saving again after a conflict", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize] }));
    const el = await openCare(backend);
    await menu(el, 0, "edit");
    // Another browser changes the interval and adds instructions while the editor is open.
    const plant = backend.current();
    backend.change({ ...plant, revision: plant.revision + 1, care_tasks: [{ ...fertilize, schedule: { ...fertilize.schedule, every: 8 } as CareTask["schedule"], instructions: "Feed lightly" }] });
    await (el as unknown as { _refresh(showLoading: boolean): Promise<void> })._refresh(false); await settle(el);
    await typeInto(el, dialog(el)!.querySelector<HTMLInputElement>('input[type="number"]')!, "6");
    dialogButton(el, "Save").click(); await settle(el); await settle(el);
    expect(dialog(el)!.textContent).toContain("This task was changed somewhere else while you edited it: when it's due.");
    // The form shows the other change; only the overlapping field keeps the person's value.
    expect(dialog(el)!.querySelector<HTMLInputElement>('input[type="number"]')!.value).toBe("6");
    expect(dialog(el)!.querySelector<HTMLTextAreaElement>("textarea")!.value).toBe("Feed lightly");
    dialogButton(el, "Save").click(); await settle(el); await settle(el);
    expect(backend.h.calls.filter(c => c.type === "smart_plants/care_tasks/update")).toEqual([{ type: "smart_plants/care_tasks/update", plant_id: sample.id, task_id: FERTILIZE_ID, expected_revision: 2, schedule: { kind: "interval", every: 6, unit: "weeks", growing_season_only: true } }]);
    expect(backend.current().care_tasks![0]!.instructions).toBe("Feed lightly");
    expect(dialog(el)).toBeNull();
  });
});

describe("rest settings changed elsewhere", () => {
  const rest = { start_month: 11, end_month: 2 };
  const box = (el: SmartPlantsPanel, name: string) => [...dialog(el)!.querySelectorAll<HTMLLabelElement>("label.check")].find(label => label.textContent?.includes(name))!.querySelector("input")!;
  const openRest = async (el: SmartPlantsPanel) => { carePlan(el).querySelector<HTMLElement>(".restline button")!.click(); await settle(el); };

  it("keeps a task interval changed elsewhere while the rest editor was open", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize, pests], rest_period: rest }));
    backend.checkRevisions();
    const el = await openCare(backend);
    await openRest(el);
    // Another browser sets the pests interval to 3 weeks; the panel has not refreshed yet.
    const plant = backend.current();
    backend.change({ ...plant, revision: plant.revision + 1, care_tasks: [fertilize, { ...pests, schedule: { ...pests.schedule, every: 3 } as CareTask["schedule"] }] });
    box(el, "Check for pests").click(); await settle(el);
    dialogButton(el, "Save").click(); await settle(el); await settle(el); await settle(el);
    expect(backend.current().care_tasks!.find(task => task.id === PESTS_ID)!.schedule).toEqual({ kind: "interval", every: 3, unit: "weeks", growing_season_only: true });
    expect(backend.current().care_tasks!.find(task => task.id === FERTILIZE_ID)!.schedule).toEqual(fertilize.schedule);
    expect(dialog(el)).toBeNull();
  });

  it("leaves a task the rest editor did not show alone", async () => {
    const backend = careBackend(plantWith({ care_tasks: [fertilize], rest_period: rest }));
    backend.checkRevisions();
    const el = await openCare(backend);
    await openRest(el);
    // Another browser adds a task that waits during rest.
    const plant = backend.current();
    const added: CareTask = { ...pests, schedule: { ...pests.schedule, growing_season_only: true } as CareTask["schedule"] };
    backend.change({ ...plant, revision: plant.revision + 1, care_tasks: [fertilize, added] });
    dialogButton(el, "November").click(); await settle(el); dialogButton(el, "March").click(); await settle(el);
    dialogButton(el, "Save").click(); await settle(el); await settle(el); await settle(el);
    expect(backend.current().rest_period).toEqual({ start_month: 11, end_month: 3 });
    expect(backend.current().care_tasks!.find(task => task.id === PESTS_ID)!.schedule).toEqual(added.schedule);
    expect(backend.h.calls.some(c => c.type === "smart_plants/care_tasks/update")).toBe(false);
  });
});

it("round trips a two-hour tray task without numeric thresholds", async () => {
  const { draftSchedule, pickSource } = await import("./care-plan.js");
  const schedule = { kind: "reading", source: { role: "water_presence" }, condition: "is_dry", value: null, unit: null, reset_value: null, for_minutes: 120 } as const;
  const draft = draftFromTask({ ...fertilize, schedule });
  expect(draftSchedule(draft)).toEqual(schedule);
  expect(scheduleText(l, schedule, null)).toContain("Is dry");
  expect(draftSchedule({ ...draft, condition: "is_wet" })).toEqual({ ...schedule, condition: "is_wet" });
  expect(pickSource(draft, { role: "temperature" }, "°C", sample).condition).toBe("below");
});
