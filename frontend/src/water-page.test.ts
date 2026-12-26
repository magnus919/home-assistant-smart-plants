import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ENGLISH } from "./localize.js";
import { wateringDetectionText } from "./editors.js";
import { SmartPlantsPanel } from "./panel.js";
import { click, harness, sample, settle } from "./test-helpers.js";
import type { CareEvent, PlantPlacement, PlantRecord } from "./types.js";
import { SmartPlantsWaterPage } from "./views/water.js";
import type { IrrigationCheck, IrrigationRun, PlantRise, RainCheck, RainDay, WaterHistory, WaterSource } from "./water-model.js";

const NOW = Date.parse("2026-06-12T12:00:00Z");
const RAIN = "sensor.mock_rain";
const STATES = [
  { entity_id: RAIN, state: "3", attributes: { device_class: "precipitation", friendly_name: "Rain gauge" } },
  { entity_id: "binary_sensor.mock_tray", state: "off", attributes: { device_class: "moisture", friendly_name: "Tray" } },
];
const placement = (mode: string, rain_exposure: string | null = null) => ({ mode, exposure: null, rain_exposure, container: true }) as unknown as PlantPlacement;
const plant = (id: string, name: string, place: PlantPlacement | null): PlantRecord => ({ ...structuredClone(sample), id, name, placement: place });
const CHECK: RainCheck = { error: null, reading: "counter", question: null, days: [{ date: "2026-06-11", amount_mm: 8, estimated: false }] };
const SOURCE: WaterSource = { id: "0".repeat(32), kind: "rain", name: null, reading: "counter", entity_id: RAIN, plant_mode: "except", plant_ids: [], has_data: true, no_data_since: null, missing: false, last_rain: { date: "2026-06-11", amount_mm: 8 }, irrigation: null };
const DRIP: WaterSource = { ...SOURCE, id: "1".repeat(32), kind: "irrigation", name: "Drip line", reading: "switch", entity_id: "switch.mock_drip", plant_mode: "only", plant_ids: ["p1"], last_rain: null, irrigation: { on_since: null, long_run: false, last_run: { start: "2026-06-12T06:00:00Z", minutes: 20 } } };
const QUIET: IrrigationCheck = { error: null, on_since: null, long_run: false, runs: 7, last_run: { start: "2026-06-12T06:00:00Z", minutes: 20 }, logged_plant_ids: [] };
const past = (part: Partial<WaterHistory>): WaterHistory => ({ rain: [], irrigation: [], unclear: [], logged_event_ids: [], causes: ["rain"], ...part });
const day = (date: string, amount: number, part: Partial<RainDay> = {}): RainDay => ({ date, amount_mm: amount, estimated: false, late: false, running: false, moisture_before: 22, moisture_after: 40, rise_id: `rise-${date}`, record_ids: [`r-${date}`], ...part });
const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, " ").trim() ?? "";

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"], now: NOW }); });
afterEach(() => { document.body.replaceChildren(); vi.useRealTimers(); vi.restoreAllMocks(); history.replaceState(null, "", "/"); });

interface Setup { plants?: PlantRecord[]; sources?: WaterSource[]; check?: (msg: Record<string, unknown>) => RainCheck; history?: WaterHistory; events?: CareEvent[]; states?: unknown[]; irrigation?: IrrigationCheck; rises?: PlantRise[]; failures?: Record<string, string> }
async function mount(setup: Setup = {}) {
  const plants = setup.plants ?? [plant("p1", "Tomato", placement("outdoor")), plant("p2", "Aloe", placement("indoor"))];
  let sources = setup.sources ?? [];
  let rises = setup.rises ?? [];
  const h = harness(plants, msg => {
    const failure = setup.failures?.[msg.type as string];
    if (failure) throw { code: failure, message: "synthetic" };
    switch (msg.type) {
      case "get_states": return (setup.states ?? STATES).map(item => ({ last_changed: "2026-06-12T10:00:00Z", last_updated: "2026-06-12T10:00:00Z", ...item as object }));
      case "smart_plants/water/sources": return { sources };
      case "smart_plants/water/check_rain_sensor": return (setup.check ?? (() => CHECK))(msg);
      case "smart_plants/water/set_rain_sensor": sources = [{ ...SOURCE, plant_ids: msg.excluded_plant_ids as string[] }]; return { source: sources[0] };
      case "smart_plants/water/remove_source": sources = []; return {};
      case "smart_plants/water/history": return setup.history ?? past({});
      case "smart_plants/water/check_irrigation": return setup.irrigation ?? QUIET;
      case "smart_plants/water/set_irrigation": sources = [...sources.filter(item => item.id !== msg.source_id), { ...DRIP, name: msg.name as string, entity_id: msg.entity_id as string, plant_ids: msg.plant_ids as string[] }]; return { source: sources.at(-1) };
      case "smart_plants/water/unclear": return { rises };
      case "smart_plants/water/answer": rises = rises.filter(rise => rise.id !== msg.record_id); return {};
      case "smart_plants/water/hide": return {};
      case "smart_plants/care/list": return setup.events ? { revision: 1, events: setup.events, summary: { watering_count: 1, last_watered_at: setup.events[0]!.occurred_at, last_watered_local_date: setup.events[0]!.local_date } } : undefined;
      default: return undefined;
    }
  });
  h.hass.config = { time_zone: "UTC" };
  const el = new SmartPlantsPanel(); el.hass = h.hass; document.body.append(el); await settle(el); await settle(el);
  return { el, h, root: () => el.shadowRoot! };
}
async function openPage(el: SmartPlantsPanel): Promise<SmartPlantsWaterPage> {
  const menu = el.shadowRoot!.querySelector(".panel-appbar ha-dropdown")!;
  menu.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value: "water" } } })); await settle(el);
  const page = el.shadowRoot!.querySelector("smart-plants-water-page")!; await settle(page); return page;
}
const sent = (h: { calls: Record<string, unknown>[] }, type: string) => h.calls.filter(call => call.type === `smart_plants/water/${type}`);
const save = (page: SmartPlantsWaterPage) => page.shadowRoot!.querySelector<HTMLButtonElement>("dialog .primary")!;

describe("Rain page", () => {
  it("shows one sentence and one button until there is a sensor", async () => {
    const { el } = await mount(); const page = await openPage(el);
    expect(location.pathname).toMatch(/\/water$/); expect(text(el.shadowRoot!.querySelector("h1"))).toBe("Rain and irrigation");
    expect(text(page.shadowRoot!.querySelector(".water-page"))).toBe("Rain Shows rain in the care history and doesn't mistake it for watering. Choose a rain sensor");
  });
  it("doesn't take a failed read for no rain sensor", async () => {
    const failures: Record<string, string> = { "smart_plants/water/sources": "integration_not_loaded" };
    const { el, h } = await mount({ failures, sources: [SOURCE] }); const page = await openPage(el);
    expect(text(page.shadowRoot!.querySelector("[role=alert]"))).toContain("Rain and irrigation couldn't be loaded: Smart Plants isn't running.");
    expect(page.shadowRoot!.querySelector(".water-empty")).toBeNull();
    delete failures["smart_plants/water/sources"];
    await click(page, "Try again"); await settle(el); await settle(page);
    expect(page.shadowRoot!.querySelector("[role=alert]")).toBeNull();
    expect(text(page.shadowRoot!.querySelector(".source"))).toContain("Rain gauge");
    // What is known stays when a later read fails.
    failures["smart_plants/water/sources"] = "integration_not_loaded";
    page.dispatchEvent(new CustomEvent("water-changed", { detail: { message: "" } })); await settle(el); await settle(el); await settle(page);
    expect(page.shadowRoot!.querySelector("[role=alert]")).not.toBeNull();
    expect(text(page.shadowRoot!.querySelector(".source"))).toContain("Rain gauge");
    expect(sent(h, "sources").length).toBeGreaterThan(2);
  });
  it.each([["already_set_up", "There is a rain sensor already. Close this window to see it."], ["unsuitable_sensor", "This sensor doesn't measure rain. Choose another one."]])("says why saving failed: %s", async (code, message) => {
    const { el } = await mount({ failures: { "smart_plants/water/set_rain_sensor": code } }); const page = await openPage(el);
    await click(page, "Choose a rain sensor"); await settle(page);
    save(page).click(); await settle(page); await settle(el); await settle(page);
    expect(text(page.shadowRoot!.querySelector("dialog [role=alert]"))).toBe(message);
  });
  it("previews the only rain sensor and saves it with the plants it counts for", async () => {
    const plants = [plant("p1", "Tomato", placement("outdoor")), plant("p2", "Aloe", placement("indoor")), plant("p3", "Fern", placement("balcony")), plant("p4", "Olive", placement("outdoor", "none"))];
    const { el, h } = await mount({ plants }); const page = await openPage(el); const root = page.shadowRoot!;
    await click(page, "Choose a rain sensor"); await settle(page);
    expect(sent(h, "check_rain_sensor")).toEqual([{ type: "smart_plants/water/check_rain_sensor", entity_id: RAIN }]);
    expect([...root.querySelectorAll(".week li")].map(text)).toEqual(["no rain Sat", "no rain Sun", "no rain Mon", "no rain Tue", "no rain Wed", "8 Thu", "no rain Today"]);
    // First the open question, then the plants in the open; the others can't get rain.
    expect([...root.querySelectorAll(".reached li")].map(li => text(li.querySelector("b, label")))).toEqual(["Fern", "Tomato"]);
    root.querySelector<HTMLInputElement>("#rain-p1")!.click(); await settle(page);
    [...root.querySelectorAll<HTMLButtonElement>(".asks button")][1]!.click(); await settle(page);
    save(page).click(); await settle(page); await settle(el); await settle(page);
    expect(h.calls.find(call => call.type === "smart_plants/plants/update")).toMatchObject({ plant_id: "p3", placement: { mode: "balcony", rain_exposure: "none", container: true } });
    expect(sent(h, "set_rain_sensor")).toEqual([{ type: "smart_plants/water/set_rain_sensor", entity_id: RAIN, excluded_plant_ids: ["p1"] }]);
    expect(root.querySelector("dialog")).toBeNull();
    expect(text(root.querySelector(".source"))).toBe("Rain gaugeLast yesterday, 8 mm · 0 plants");
  });
  it("asks what the sensor shows only when its values don't tell", async () => {
    const check = (msg: Record<string, unknown>): RainCheck => msg.answer === "rolling_sum" ? { error: "rolling_sum", reading: null, question: null, days: null }
      : msg.answer ? CHECK : { error: null, reading: null, question: ["counter", "report", "rolling_sum"], days: null };
    const { el, h } = await mount({ check }); const page = await openPage(el); const root = page.shadowRoot!;
    await click(page, "Choose a rain sensor"); await settle(page);
    expect(root.querySelectorAll("input[type=radio]")).toHaveLength(3); expect(save(page).disabled).toBe(true); expect(root.querySelector(".week")).toBeNull();
    const choose = async (value: string) => { const radio = root.querySelector<HTMLInputElement>(`input[value=${value}]`)!; radio.checked = true; radio.dispatchEvent(new Event("change")); await settle(page); await settle(page); };
    await choose("rolling_sum");
    expect(text(root.querySelector("[role=alert]"))).toContain("always shows the last 24 hours"); expect(save(page).disabled).toBe(true);
    await choose("counter");
    expect(root.querySelector("[role=alert]")).toBeNull(); expect(root.querySelector(".week")).not.toBeNull();
    save(page).click(); await settle(page);
    expect(sent(h, "set_rain_sensor")[0]).toMatchObject({ answer: "counter" });
  });
  it("never offers a plant's water tray, and picks nothing when there are several sensors", async () => {
    const tomato = plant("p1", "Tomato", placement("outdoor"));
    (tomato.roles as Record<string, unknown>).water_presence = { sources: [{ entity_id: "binary_sensor.mock_tray", registry_id: null }] };
    const more = [...STATES, { entity_id: "sensor.mock_rate", state: "0", attributes: { device_class: "precipitation_intensity", friendly_name: "Rain rate" } }];
    const { el, h } = await mount({ plants: [tomato], states: more }); const page = await openPage(el);
    await click(page, "Choose a rain sensor"); await settle(page);
    expect([...page.shadowRoot!.querySelectorAll("#rain-sensor option")].map(text)).toEqual(["Choose a rain sensor", "Rain gauge", "Rain rate"]);
    expect(sent(h, "check_rain_sensor")).toEqual([]);
  });
  it("says when the sensor sends nothing or is gone", async () => {
    for (const [part, expected] of [[{ has_data: false, no_data_since: "2026-06-12T07:30:00Z" }, "No data since today 7:30 AM"], [{ missing: true }, "This sensor no longer exists"]] as const) {
      const { el } = await mount({ sources: [{ ...SOURCE, ...part }] }); const page = await openPage(el);
      expect(text(page.shadowRoot!.querySelector(".li-sub"))).toBe(expected); el.remove(); history.replaceState(null, "", "/");
    }
  });
  it("removes the sensor after a confirmation", async () => {
    const confirm = vi.fn(() => false); vi.stubGlobal("confirm", confirm);
    const { el, h } = await mount({ sources: [SOURCE] }); const page = await openPage(el);
    page.shadowRoot!.querySelector<HTMLButtonElement>(".source")!.click(); await settle(page);
    await click(page, "Remove"); expect(sent(h, "remove_source")).toEqual([]);
    confirm.mockReturnValue(true); await click(page, "Remove"); await settle(el); await settle(page);
    expect(sent(h, "remove_source")).toEqual([{ type: "smart_plants/water/remove_source", source_id: SOURCE.id }]);
    expect(page.shadowRoot!.querySelector(".water-empty")).not.toBeNull();
    vi.unstubAllGlobals();
  });
});

describe("rain in a plant's care history", () => {
  const watering = { schema_version: 2, id: "e6e6553a-f34c-4d88-864c-000000000001", kind: "watering", provenance: "manual", task_id: null, occurred_at: "2026-06-05T08:00:00+00:00", local_date: "2026-06-05", created_at: "2026-06-05T08:00:00+00:00", updated_at: "2026-06-05T08:00:00+00:00", payload: { note: null } } as unknown as CareEvent;
  const water: WaterHistory = past({
    rain: [day("2026-06-12", 2), day("2026-06-11", 8, { late: true, moisture_after: null, rise_id: null }), day("2026-06-10", 4)],
    unclear: [{ id: "u1", at: "2026-06-08T14:20:00Z", date: "2026-06-08", reason: "after_rain", moisture_before: 30, moisture_after: 52 }],
  });
  const open = async (setup: Setup) => { const m = await mount({ sources: [SOURCE], ...setup }); await click(m.el, "Tomato"); await settle(m.el); await click(m.el, "Care"); await settle(m.el); return { ...m, rows: () => [...m.root().querySelectorAll(".care-history li")] }; };
  const choose = async (el: SmartPlantsPanel, row: Element, value: string) => { row.querySelector("ha-dropdown")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value } } })); await settle(el); await settle(el); };

  it("changes nothing without rain", async () => {
    const { rows, root } = await open({ events: [watering], sources: [] });
    expect(rows()).toHaveLength(1); expect(root().querySelector(".fchip")).toBeNull();
  });
  it("puts earlier rainy days on one line and opens it", async () => {
    const { el, rows, root } = await open({ events: [watering], history: water });
    expect(rows().map(row => text(row.querySelector(".li-title")))).toEqual(["Rain 2 mm", "2 rainy days, 12 mm", "Soil got wet", "Watering"]);
    expect([...root().querySelectorAll(".fchip")].map(text)).toEqual(["All", "Watering", "Rain"]);
    rows()[1]!.querySelector("button")!.click(); await settle(el);
    expect(rows().slice(2, 4).map(row => text(row.querySelector(".li-main")))).toEqual(["Rain 8 mmJun 11, 2026 · Exact time unknown", "Rain 4 mmJun 10, 2026 · Soil 22 → 40%"]);
    expect(rows()[1]!.querySelector("button")!.getAttribute("aria-expanded")).toBe("true");
  });
  it("filters by rain with the sum of the last 30 days, and never counts rain as a watering", async () => {
    const { el, rows, root } = await open({ events: [watering], history: water });
    expect(text(root().querySelector(".care-status p"))).toContain("Watered 1×");
    await click(el, "Rain"); expect(rows()).toHaveLength(3);
    expect(text(root().querySelector(".care-status p"))).toBe("Last 30 days: 3 rainy days, 14 mm");
    await click(el, "Watering"); expect(rows()).toHaveLength(1);
  });
  it("asks what wet soil was and can take the answer back", async () => {
    const { el, h, rows } = await open({ events: [watering], history: water });
    const question = rows()[2]!; expect(text(question.querySelector(".li-sub"))).toBe("Jun 8, 2026, 2:20 PM · Soil 30 → 52% · Some hours after rain");
    expect([...question.querySelectorAll("button")].map(text)).toEqual(["Watering", "Rain", "False reading"]);
    question.querySelectorAll("button")[1]!.click(); await settle(el); await settle(el);
    expect(sent(h, "answer")).toEqual([{ type: "smart_plants/water/answer", plant_id: "p1", record_id: "u1", answer: "rain" }]);
    expect(sent(h, "history").length).toBeGreaterThan(1);
  });
  it("corrects rain to a watering, or hides it", async () => {
    const { el, h, rows } = await open({ events: [watering], history: water });
    await choose(el, rows()[0]!, "watering"); await choose(el, rows()[0]!, "hide");
    expect(sent(h, "answer")[0]).toMatchObject({ record_id: "rise-2026-06-12", answer: "watering" });
    expect(sent(h, "hide")[0]).toMatchObject({ record_ids: ["r-2026-06-12"], hidden: true });
  });
  it("offers no correction for rain that didn't reach the soil", async () => {
    const { rows } = await open({ history: past({ rain: [day("2026-06-12", 2, { rise_id: null })] }) });
    expect([...rows()[0]!.querySelectorAll("ha-dropdown-item")].map(item => item.getAttribute("value"))).toEqual(["hide"]);
  });
});

it("no longer says rain counts as a watering once a rain sensor covers the plant", () => {
  const garden = placement("outdoor");
  expect(wateringDetectionText(ENGLISH, true, garden)).toMatch(/rain/i); expect(wateringDetectionText(ENGLISH, true, garden, true)).not.toMatch(/rain/i);
});

describe("irrigation on the page", () => {
  const STATES_IRRIGATION = [...STATES, { entity_id: "switch.mock_drip", state: "off", attributes: { friendly_name: "Balcony drip" } }, { entity_id: "valve.mock_gas", state: "closed", attributes: { device_class: "gas", friendly_name: "Gas" } }];
  const section = async (setup: Setup = {}) => { const m = await mount({ states: STATES_IRRIGATION, ...setup }); const page = await openPage(m.el); const part = page.shadowRoot!.querySelector("smart-plants-irrigation")!; await settle(part); return { ...m, page, part, dom: part.shadowRoot! }; };
  const pick = async (dom: ShadowRoot, part: Element, value: string) => { const select = dom.querySelector<HTMLSelectElement>("#irrigation-entity")!; select.value = value; select.dispatchEvent(new Event("change")); await settle(part as never); await settle(part as never); };

  it("explains itself in one sentence until there is one", async () => {
    const { dom } = await section();
    expect(text(dom.querySelector("section"))).toBe("Irrigation Shows in the care history when water ran. Smart Plants never turns anything on or off. Add irrigation");
  });
  it("adds one with a name and the plants the user picks", async () => {
    const { h, part, dom, el } = await section();
    dom.querySelector<HTMLButtonElement>(".add")!.click(); await settle(part);
    const button = () => dom.querySelector<HTMLButtonElement>("dialog .primary")!;
    expect(button().disabled).toBe(true);
    expect([...dom.querySelectorAll("#irrigation-entity option")].map(text)).toEqual(["Choose what turns the water on", "Balcony drip"]);
    await pick(dom, part, "switch.mock_drip");
    expect(dom.querySelector<HTMLInputElement>("#irrigation-name")!.value).toBe("Balcony drip");
    expect(text(dom.querySelector("dialog [role=status]"))).toBe("7 runs in the last 7 days · Last today 6:00 AM, 20 min");
    expect([...dom.querySelectorAll<HTMLInputElement>(".reached input")].map(input => input.checked)).toEqual([false, false]);
    dom.querySelector<HTMLInputElement>("#irrigation-p1")!.click(); await settle(part);
    button().click(); await settle(part); await settle(el); await settle(part);
    expect(sent(h, "set_irrigation")).toEqual([{ type: "smart_plants/water/set_irrigation", entity_id: "switch.mock_drip", name: "Balcony drip", plant_ids: ["p1"] }]);
    expect(dom.querySelector("dialog")).toBeNull();
    expect(text(dom.querySelector(".source"))).toBe("Balcony dripLast today 6:00 AM, 20 min · 1 plant");
  });
  it("asks about a switch that has been on for days, and names plants an automation already logs", async () => {
    const { part, dom } = await section({ irrigation: { ...QUIET, on_since: "2026-06-09T06:00:00Z", long_run: true, logged_plant_ids: ["p1"] } });
    dom.querySelector<HTMLButtonElement>(".add")!.click(); await settle(part); await pick(dom, part, "switch.mock_drip");
    const notes = [...dom.querySelectorAll(".water-note")].map(text);
    expect(notes[0]).toBe("On for 3 days. Is this the switch for the automation?");
    expect(notes[1]).toContain("already logs a watering for these runs (Tomato)");
    expect(dom.querySelector<HTMLButtonElement>("dialog .primary")!.disabled).toBe(false);
  });
  it("names only chosen plants an automation logs, as another irrigation can run at the same time", async () => {
    const { part, dom } = await section({ irrigation: { ...QUIET, logged_plant_ids: ["p1"] } });
    dom.querySelector<HTMLButtonElement>(".add")!.click(); await settle(part); await pick(dom, part, "switch.mock_drip");
    const toggles = [...dom.querySelectorAll<HTMLInputElement>(".reached input")]; const other = toggles.find(input => input.id !== "irrigation-p1")!;
    expect(dom.querySelectorAll(".water-note")).toHaveLength(1);
    other.click(); await settle(part); expect(dom.querySelectorAll(".water-note")).toHaveLength(0);
    dom.querySelector<HTMLInputElement>("#irrigation-p1")!.click(); await settle(part); expect(text(dom.querySelector(".water-note"))).toContain("(Tomato)");
  });
  it("won't save what can't show when water runs", async () => {
    const { part, dom } = await section({ irrigation: { ...QUIET, error: "gas_valve", runs: null, last_run: null } });
    dom.querySelector<HTMLButtonElement>(".add")!.click(); await settle(part); await pick(dom, part, "switch.mock_drip");
    expect(text(dom.querySelector("[role=alert]"))).toBe("This valve isn't for water.");
    expect(dom.querySelector<HTMLButtonElement>("dialog .primary")!.disabled).toBe(true);
  });
  it.each([
    [{ missing: true }, "This valve or switch no longer exists"],
    [{ has_data: false, no_data_since: "2026-06-12T07:30:00Z" }, "No data since today 7:30 AM"],
    [{ irrigation: { on_since: "2026-06-09T06:00:00Z", long_run: true, last_run: null } }, "On for 3 days. Is this the switch for the automation?"],
    [{ irrigation: { on_since: "2026-06-12T11:50:00Z", long_run: false, last_run: null } }, "Running since today 11:50 AM · 1 plant"],
    [{ irrigation: { on_since: null, long_run: false, last_run: null }, plant_ids: [] }, "Hasn't run yet · no plants chosen"],
  ] as [Partial<WaterSource>, string][])("says how it is doing: %o", async (part, expected) => {
    const { dom } = await section({ sources: [{ ...DRIP, ...part }] });
    expect(text(dom.querySelector(".source .li-sub"))).toBe(expected);
  });
  it("edits and removes one", async () => {
    vi.stubGlobal("confirm", vi.fn(() => true));
    const { h, part, dom, el } = await section({ sources: [DRIP] });
    dom.querySelector<HTMLButtonElement>(".source")!.click(); await settle(part); await settle(part);
    expect(dom.querySelector<HTMLInputElement>("#irrigation-p1")!.checked).toBe(true);
    dom.querySelector<HTMLButtonElement>("dialog .primary")!.click(); await settle(part); await settle(el); await settle(part);
    expect(sent(h, "set_irrigation")[0]).toMatchObject({ source_id: DRIP.id, name: "Drip line", plant_ids: ["p1"] });
    dom.querySelector<HTMLButtonElement>(".source")!.click(); await settle(part); await settle(part);
    dom.querySelector<HTMLButtonElement>("dialog .danger-text")!.click(); await settle(part); await settle(el); await settle(part);
    expect(sent(h, "remove_source")[0]).toMatchObject({ source_id: DRIP.id }); expect(dom.querySelector(".water-empty")).not.toBeNull();
    vi.unstubAllGlobals();
  });
  it("lists wet soil nobody can explain, only while there is any", async () => {
    const rise: PlantRise = { plant_id: "p1", causes: ["irrigation"], id: "u1", at: "2026-06-11T14:20:00Z", date: "2026-06-11", reason: "after_irrigation", moisture_before: 30, moisture_after: 52 };
    const { h, page, el } = await section({ sources: [DRIP], rises: [rise] });
    const row = page.shadowRoot!.querySelector(".water-unclear")!;
    expect(text(row.querySelector(".li-main"))).toBe("TomatoJun 11, 2026, 2:20 PM · Soil 30 → 52% · Some hours after irrigation");
    expect([...row.querySelectorAll("button")].map(text)).toEqual(["Watering", "Irrigation", "False reading"]);
    row.querySelectorAll("button")[1]!.click(); await settle(page); await settle(el); await settle(page);
    expect(sent(h, "answer")).toEqual([{ type: "smart_plants/water/answer", plant_id: "p1", record_id: "u1", answer: "irrigation" }]);
    expect(page.shadowRoot!.querySelector("#unclear-heading")).toBeNull();
  });
});

describe("irrigation in a plant's care history", () => {
  const run = (at: string, part: Partial<IrrigationRun> = {}): IrrigationRun => ({ id: `run-${at}`, start: at, end: at, minutes: 20, running: false, open_end: false, long_run: false, moisture_before: null, moisture_after: null, raised: false, still_dry: false, logged: false, notes: [], ...part });
  const water = past({ causes: ["irrigation"], irrigation: [
    { date: "2026-06-12", source_id: DRIP.id, name: "Drip line", runs: [run("2026-06-12T06:00:00Z", { moisture_before: 22, moisture_after: 48, raised: true, logged: true })] },
    { date: "2026-06-11", source_id: DRIP.id, name: "Drip line", runs: [run("2026-06-11T18:00:00Z", { moisture_before: 18, moisture_after: 18 }), run("2026-06-11T06:00:00Z")] },
  ] });
  const watering = { schema_version: 2, id: "e6e6553a-f34c-4d88-864c-000000000001", kind: "watering", provenance: "manual", task_id: null, occurred_at: "2026-06-05T08:00:00+00:00", local_date: "2026-06-05", created_at: "2026-06-05T08:00:00+00:00", updated_at: "2026-06-05T08:00:00+00:00", payload: { note: null } } as unknown as CareEvent;
  const open = async () => { const m = await mount({ sources: [DRIP], history: water, events: [watering] }); await click(m.el, "Tomato"); await settle(m.el); await click(m.el, "Care"); await settle(m.el); return { ...m, rows: () => [...m.root().querySelectorAll(".care-history li")] }; };

  it("shows runs, opens the runs of a day and filters by them", async () => {
    const { el, rows, root } = await open();
    expect(rows().map(row => text(row.querySelector(".li-main")))).toEqual([
      "Irrigation, 20 minJun 12, 2026, 6:00 AM · Drip line · Soil 22 → 48% · Also logged by an automation", "Irrigation 2×, 40 minJun 11, 2026 · Drip line · Soil 18% afterwards", "WateringJun 5, 2026, 8:00 AM (UTC+00:00)"]);
    rows()[1]!.querySelector("button")!.click(); await settle(el); expect(rows()).toHaveLength(5);
    await click(el, "Irrigation"); expect(text(root().querySelector(".care-status p"))).toBe("Last 30 days: Irrigation 3×, 60 min");
  });
  it("shows what someone wrote on an entry that has no line of its own", async () => {
    const logged = { ...watering, id: "e6e6553a-f34c-4d88-864c-000000000002", provenance: "automation", occurred_at: "2026-06-10T06:10:00+00:00", local_date: "2026-06-10", created_at: "2026-06-10T06:10:00+00:00", updated_at: "2026-06-10T08:00:00+00:00", payload: { note: "With fertilizer" } } as unknown as CareEvent;
    const day = (date: string, runs: IrrigationRun[]) => ({ date, source_id: DRIP.id, name: "Drip line", runs });
    const history = past({ causes: ["irrigation"], logged_event_ids: [logged.id], irrigation: [
      day("2026-06-10", [run("2026-06-10T18:00:00Z"), run("2026-06-10T06:00:00Z", { logged: true, notes: ["With fertilizer"] })]), day("2026-06-09", [run("2026-06-09T06:00:00Z")]), day("2026-06-08", [run("2026-06-08T06:00:00Z")]),
    ] });
    const { el, root } = await mount({ sources: [DRIP], history, events: [logged] });
    await click(el, "Tomato"); await settle(el); await click(el, "Care"); await settle(el);
    const rows = () => [...root().querySelectorAll(".care-history li")];
    // Neither the line of its day nor the one of several days hides it.
    expect(rows().map(row => text(row.querySelector(".li-main")))).toEqual([
      "Irrigation 2×, 40 minJun 10, 2026 · Drip line · Note: With fertilizer", expect.stringMatching(/^Irrigation 2×Jun 8\s–\s9, 2026$/)]);
    rows()[0]!.querySelector("button")!.click(); await settle(el);
    expect(text(rows()[2]!.querySelector(".li-main"))).toBe("Irrigation, 20 minJun 10, 2026, 6:00 AM · Drip line · Also logged by an automation · Note: With fertilizer");
    expect(text(rows()[2]!.querySelector(".prose"))).toBe("Note: With fertilizer");
  });
  it("corrects a run that wet the soil and hides any run", async () => {
    const { el, h, rows } = await open();
    const choose = async (row: Element, value: string) => { row.querySelector("ha-dropdown")!.dispatchEvent(new CustomEvent("wa-select", { detail: { item: { value } } })); await settle(el); await settle(el); };
    expect([...rows()[0]!.querySelectorAll("ha-dropdown-item")].map(item => item.getAttribute("value"))).toEqual(["watering", "hide"]);
    await choose(rows()[0]!, "watering"); await choose(rows()[0]!, "hide");
    expect(sent(h, "answer")[0]).toMatchObject({ record_id: "run-2026-06-12T06:00:00Z", answer: "watering" });
    expect(sent(h, "hide")[0]).toMatchObject({ record_ids: ["run-2026-06-12T06:00:00Z"], hidden: true });
  });
});
