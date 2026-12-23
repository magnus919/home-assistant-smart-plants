import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { getConfigForm, getStubConfig } from "./plant-card.js";
import type { SmartPlantsPlantCardContent } from "./plant-card.js";
import { CARD_TYPE, SmartPlantsPlantCard, defineCard } from "./loader.js";
import { PICKER_TEXT, pickerText } from "./picker.js";
import { en } from "../translations/en.js";
import { de } from "../translations/de.js";
import { DEVICE, PLANT_ID, cardHass, loggedReply } from "./card-test-helpers.js";
import type { CardState } from "./plant-state.js";

beforeAll(() => { SmartPlantsPlantCard.load = () => import("./plant-card.js"); });
afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });

type Hass = ReturnType<typeof cardHass>;
async function mount(hass: Hass, config: Record<string, unknown> = {}): Promise<SmartPlantsPlantCardContent> {
  const card = document.createElement(CARD_TYPE) as SmartPlantsPlantCard;
  card.setConfig({ type: `custom:${CARD_TYPE}`, device_id: DEVICE, ...config });
  card.hass = hass;
  document.body.append(card);
  await SmartPlantsPlantCard.module();
  await new Promise(resolve => setTimeout(resolve, 0));
  const content = card.shadowRoot!.querySelector("smart-plants-plant-card-content") as SmartPlantsPlantCardContent;
  await content.updateComplete;
  return content;
}
const text = (root: Element) => (root.shadowRoot!.textContent ?? "").replace(/\s+/g, " ").trim();
const deepText = (root: Element): string => {
  const parts: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) parts.push(node.textContent ?? "");
    if (node instanceof Element && node.shadowRoot) walk(node.shadowRoot);
    node.childNodes.forEach(walk);
  };
  walk(root.shadowRoot!);
  return parts.join(" ").replace(/\s+/g, " ").trim();
};
const $ = <T extends Element = HTMLElement>(content: Element, selector: string) => content.shadowRoot!.querySelector(selector) as T | null;
const unavailable = (id: string): CardState => ({ entity_id: id, state: "unavailable", attributes: {} });

describe("registry swap", () => {
  it("defines the card again in a registry that replaced the native one", () => {
    const native = window.customElements;
    const defined = new Map<string, CustomElementConstructor>();
    const swapped = { get: (name: string) => defined.get(name), define: (name: string, cls: CustomElementConstructor) => { if (defined.has(name)) throw new Error("used"); defined.set(name, cls); } };
    Object.defineProperty(window, "customElements", { value: swapped, configurable: true, writable: true });
    try {
      defineCard();
      defineCard();
      expect(defined.get(CARD_TYPE)).toBe(SmartPlantsPlantCard);
      expect(defined.size).toBe(1);
    } finally {
      Object.defineProperty(window, "customElements", { value: native, configurable: true, writable: true });
    }
    expect(window.customElements.get(CARD_TYPE)).toBe(SmartPlantsPlantCard);
  });
});

describe("loader retry", () => {
  const statics = SmartPlantsPlantCard as unknown as { _module: Promise<unknown> | null; retryDelayMs: number };
  const realLoad = SmartPlantsPlantCard.load;
  afterEach(() => { SmartPlantsPlantCard.load = realLoad; statics.retryDelayMs = 10_000; });
  const failOnce = () => {
    statics._module = null;
    statics.retryDelayMs = 300;
    const attempts: number[] = [];
    SmartPlantsPlantCard.load = attempt => { attempts.push(attempt); return attempts.length === 1 ? Promise.reject(new Error("offline")) : import("./plant-card.js"); };
    return attempts;
  };
  const place = (count: number, language = "en") => Array.from({ length: count }, () => {
    const card = document.createElement(CARD_TYPE) as SmartPlantsPlantCard;
    card.setConfig({ type: `custom:${CARD_TYPE}`, device_id: DEVICE });
    card.hass = cardHass({}, { language });
    document.body.append(card);
    return card;
  });
  const content = (card: SmartPlantsPlantCard) => card.shadowRoot!.querySelector("smart-plants-plant-card-content");
  const error = (card: SmartPlantsPlantCard) => card.shadowRoot!.querySelector(".error")?.textContent ?? null;
  it("shows an error and loads the card on the next attempt", async () => {
    const attempts = failOnce();
    const [card] = place(1, "de");
    await vi.waitFor(() => expect(error(card!)).toBe("Die Pflanzenkarte konnte nicht geladen werden. Gleich folgt ein neuer Versuch."));
    expect(card!.shadowRoot!.querySelector(".error")!.getAttribute("role")).toBe("alert");
    await vi.waitFor(() => expect(content(card!)).not.toBeNull());
    expect(error(card!)).toBeNull();
    expect(attempts.length).toBe(2);
    expect(attempts[1]).toBeGreaterThan(attempts[0]!);
  });
  it("retries once for several cards", async () => {
    const attempts = failOnce();
    const cards = place(3);
    await vi.waitFor(() => expect(cards.map(error)).toEqual(Array(3).fill("The plant card could not be loaded. Trying again shortly.")));
    await vi.waitFor(() => expect(cards.every(card => content(card) !== null)).toBe(true));
    expect(cards.map(error)).toEqual([null, null, null]);
    expect(attempts).toHaveLength(2);
  });
});

describe("loader", () => {
  it("lists the card in the picker once, with the catalog's name", async () => {
    const cards = (window as unknown as { customCards: { type: string; name: string; preview?: boolean }[] }).customCards;
    expect(cards.filter(card => card.type === CARD_TYPE)).toEqual([expect.objectContaining({ name: "Smart Plants plant card", preview: true })]);
    expect(PICKER_TEXT.en).toEqual({ name: en["plant_card.name"], description: en["plant_card.description"], load_error: en["plant_card.load_error"] });
    expect(PICKER_TEXT.de).toEqual({ name: de["plant_card.name"], description: de["plant_card.description"], load_error: de["plant_card.load_error"] });
    expect(pickerText("de-AT").name).toBe("Smart Plants Pflanzenkarte");
    expect(pickerText("fr").name).toBe("Smart Plants plant card");
  });
  it("sizes the card for masonry and sections views", () => {
    const card = document.createElement(CARD_TYPE) as SmartPlantsPlantCard;
    card.setConfig({ type: CARD_TYPE, device_id: DEVICE });
    expect(card.getCardSize()).toBe(6);
    card.setConfig({ type: CARD_TYPE, device_id: DEVICE, show_readings: false });
    expect(card.getCardSize()).toBe(4);
    card.setConfig({ type: CARD_TYPE, device_id: DEVICE, show_readings: false, show_watering: false });
    expect(card.getCardSize()).toBe(3);
    expect(card.getGridOptions()).toEqual({ columns: 6, min_columns: 6, rows: "auto" });
    expect(() => card.setConfig(null as unknown as { type: string })).toThrow();
  });
  it("offers the editor form and a stub config", async () => {
    const form = await SmartPlantsPlantCard.getConfigForm() as ReturnType<typeof getConfigForm>;
    expect(form.schema).toEqual([
      { name: "device_id", required: true, selector: { device: { filter: { integration: "smart_plants" } } } },
      { name: "show_readings", default: true, selector: { boolean: {} } },
      { name: "show_watering", default: true, selector: { boolean: {} } },
    ]);
    expect(await SmartPlantsPlantCard.getStubConfig(cardHass())).toEqual({ type: `custom:${CARD_TYPE}`, device_id: DEVICE, show_readings: true, show_watering: true });
    expect(getStubConfig({ states: {}, devices: {} })).toEqual({ show_readings: true, show_watering: true });
  });
  it("labels the editor in the document language", () => {
    document.documentElement.lang = "de";
    try {
      const form = getConfigForm() as { computeLabel: (s: { name: string }) => string; computeHelper: (s: { name: string }) => string | undefined };
      expect(form.computeLabel({ name: "device_id" })).toBe("Pflanze");
      expect(form.computeHelper({ name: "show_watering" })).toBe("Trägt Gießen für diese Pflanze ein");
      expect(form.computeHelper({ name: "device_id" })).toBeUndefined();
    } finally { document.documentElement.lang = ""; }
  });
});

describe("card", () => {
  it("shows the plant like the panel's overview card", async () => {
    const content = await mount(cardHass());
    const all = deepText(content);
    expect(all).toContain("Office Aloe");
    expect(all).toContain("Office · Aloe vera");
    expect(all).toContain("Needs water");
    expect(all).toContain("Soil moisture 12% is below the minimum of 20%");
    expect(all).toContain("Target 20–60%");
    expect(all).toContain("21.5 °C");
    expect(all).toMatch(/Watered \d+ (days|weeks|months) ago|Watered last/);
    expect([...content.shadowRoot!.querySelectorAll("sp-reading-chip")].map(chip => (chip as unknown as { role: string }).role)).toEqual(["temperature", "illuminance", "battery"]);
    expect($(content, ".tonal")!.getAttribute("aria-label")).toBe("Watered: Office Aloe");
  });
  it("keeps a short watering time next to the sentence for narrow cards", async () => {
    const at = new Date(Date.now() - 3 * 86_400_000).toISOString();
    const content = await mount(cardHass({ "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: { last_watered: at } } }, { language: "de" }));
    const last = $<HTMLElement>(content, ".last")!;
    expect(last.title).toBe("Zuletzt gegossen: vor 3 Tagen");
    expect($(content, ".last .long")!.textContent).toBe("Zuletzt gegossen: vor 3 Tagen");
    expect($(content, ".last .short")!.textContent).toBe("Vor 3 Tagen");
    expect($(content, ".last .short")!.getAttribute("aria-hidden")).toBe("true");
    document.body.replaceChildren();
    const now = await mount(cardHass({ "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: { last_watered: new Date().toISOString() } } }));
    expect($(now, ".last .short")!.textContent).toBe("Just now");
    expect($<HTMLElement>(now, ".last")!.title).toBe("Watered just now");
    document.body.replaceChildren();
    const never = await mount(cardHass({ "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: { last_watered: null } } }));
    expect($(never, ".last .short")).toBeNull();
    expect(deepText(never)).toContain("Not watered yet");
  });
  it("hides the readings and the watering when turned off", async () => {
    const content = await mount(cardHass(), { show_readings: false, show_watering: false });
    expect($(content, "sp-moisture-bar")).toBeNull();
    expect($(content, ".foot")).toBeNull();
    expect(text(content)).toContain("Office Aloe");
  });
  it("shows the care line, the snooze and a problem with more issues", async () => {
    const content = await mount(cardHass({
      "binary_sensor.office_aloe_care_due": { entity_id: "binary_sensor.office_aloe_care_due", state: "on", attributes: {} },
      "binary_sensor.office_aloe_sensor_stale": { entity_id: "binary_sensor.office_aloe_sensor_stale", state: "off", attributes: { snoozed: true, snoozed_until: "2099-11-01T23:59:59+00:00" } },
      "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: { last_watered: null } },
      "sensor.office_aloe_temperature": { entity_id: "sensor.office_aloe_temperature", state: "29.5", attributes: { unit_of_measurement: "°C" } },
      "binary_sensor.office_aloe_temperature_stress": { entity_id: "binary_sensor.office_aloe_temperature_stress", state: "on", attributes: { reason: "hot_stress", hot_threshold_celsius: 28, hot_clear_celsius: 27 } },
      "binary_sensor.office_aloe_low_battery": { entity_id: "binary_sensor.office_aloe_low_battery", state: "on", attributes: { reason: "low_battery", threshold_percent: 90 } },
    }));
    const all = deepText(content);
    expect(all).toContain("Care due");
    expect(all).toContain("Snoozed until");
    expect(all).toContain("Too hot");
    expect(all).toContain("+1");
    expect(all).toContain("Temperature 29.5 °C is above the maximum of 28 °C");
    expect(all).toContain("Not watered yet");
  });
  it("shows only a snowflake next to the status while winter values apply", async () => {
    const winterState = (active: boolean) => ({ entity_id: "binary_sensor.office_aloe_sensor_stale", state: "off", attributes: { snoozed: false, snoozed_until: null, winter_values: active, winter_reason: active ? "dormant_storage" : null } });
    const active = await mount(cardHass({ "binary_sensor.office_aloe_sensor_stale": winterState(true) }));
    const icon = $(active, ".chiprow sp-winter-icon") as HTMLElement & { label: string };
    expect(icon.label).toBe("Winter values apply");
    await (icon as unknown as { updateComplete: Promise<unknown> }).updateComplete;
    expect(icon.shadowRoot!.querySelector("[role=img]")?.getAttribute("aria-label")).toBe("Winter values apply");
    expect(deepText(active)).not.toContain("Winter");
    document.body.replaceChildren();
    const inactive = await mount(cardHass({ "binary_sensor.office_aloe_sensor_stale": winterState(false) }));
    expect($(inactive, "sp-winter-icon")).toBeNull();
    document.body.replaceChildren();
    // A plant without winter values has no such attributes.
    expect($(await mount(cardHass()), "sp-winter-icon")).toBeNull();
  });
  it("shows no sensors with an Assign link for admins only", async () => {
    const empty = { "sensor.office_aloe_soil_moisture": unavailable("sensor.office_aloe_soil_moisture"), "binary_sensor.office_aloe_needs_water": unavailable("binary_sensor.office_aloe_needs_water"),
      "binary_sensor.office_aloe_sensor_stale": { entity_id: "binary_sensor.office_aloe_sensor_stale", state: "off", attributes: { sources: 0 } },
      "sensor.office_aloe_temperature": null, "sensor.office_aloe_illuminance": null, "sensor.office_aloe_battery": null,
      // Problem sensors are unavailable without a reading.
      "binary_sensor.office_aloe_temperature_stress": null, "binary_sensor.office_aloe_low_light": null, "binary_sensor.office_aloe_low_battery": null };
    const user = await mount(cardHass(empty));
    expect(deepText(user)).toContain("No sensors");
    expect($(user, ".empty-box button")).toBeNull();
    expect($(user, ".last")).toBeNull();
    document.body.replaceChildren();
    const navigate = vi.fn();
    window.addEventListener("location-changed", navigate);
    const admin = await mount(cardHass(empty, { admin: true }));
    $(admin, ".empty-box button")!.click();
    expect(location.pathname).toBe(`/smart-plants/plant/${PLANT_ID}/sensors`);
    expect(navigate).toHaveBeenCalledOnce();
    window.removeEventListener("location-changed", navigate);
  });
  it("tells a moisture sensor that stopped reporting from no sensors", async () => {
    const content = await mount(cardHass({
      "sensor.office_aloe_soil_moisture": unavailable("sensor.office_aloe_soil_moisture"),
      "binary_sensor.office_aloe_needs_water": unavailable("binary_sensor.office_aloe_needs_water"),
      "binary_sensor.office_aloe_too_wet": unavailable("binary_sensor.office_aloe_too_wet"),
    }, { admin: true }));
    const all = deepText(content);
    expect(all).toContain("No recent data");
    expect(all).toContain("Soil moisture: sensor is not reporting");
    expect(all).not.toContain("No sensors");
    // The band and the last watering are not reported while the sensors are unavailable.
    expect(all).not.toContain("Target");
    expect($(content, ".last")).toBeNull();
    expect($<HTMLButtonElement>(content, ".tonal")!.disabled).toBe(false);
  });
  it("disables the button of a paused plant", async () => {
    const hass = cardHass();
    for (const id of Object.keys(hass.states)) if (id.includes("office_aloe")) hass.states[id] = unavailable(id);
    const content = await mount(hass);
    expect(deepText(content)).toContain("Paused");
    expect(deepText(content)).toContain("Monitoring is paused");
    expect($<HTMLButtonElement>(content, ".tonal")!.disabled).toBe(true);
    expect($(content, "sp-moisture-bar")).toBeNull();
  });
  it("warns when the plant is gone or not chosen", async () => {
    const hass = cardHass();
    delete hass.devices![DEVICE];
    const content = await mount(hass);
    expect($(content, "[role='alert']")!.textContent).toContain("Plant not found");
    document.body.replaceChildren();
    const unset = await mount(cardHass(), { device_id: undefined });
    expect(text(unset)).toContain("Pick a plant in the card editor.");
  });
  it("says the plant was retired when the archive knows its device", async () => {
    const hass = cardHass();
    delete hass.devices![DEVICE];
    hass.callWS = async <T,>(msg: Record<string, unknown>): Promise<T> => {
      hass.ws.push(msg);
      return (msg.type === "smart_plants/archive/card_info" && msg.device_id === DEVICE ? { plant_id: "old", name: "Basil", image_id: null } : {}) as T;
    };
    const content = await mount(hass);
    await new Promise(resolve => setTimeout(resolve, 0)); await content.updateComplete;
    expect(hass.ws).toContainEqual({ type: "smart_plants/archive/card_info", device_id: DEVICE });
    expect(text(content)).toContain("Basil was retired.");
    expect($(content, "[role='alert']")).toBeNull();
  });
  it("speaks German when Home Assistant does", async () => {
    const content = await mount(cardHass({}, { language: "de" }));
    const all = deepText(content);
    expect(all).toContain("Braucht Wasser");
    expect(all).toContain("Bodenfeuchte 12 % liegt unter dem Minimum von 20 %");
    expect($(content, ".tonal")!.textContent).toContain("Gegossen");
  });
});

describe("tap on the name", () => {
  it("opens the plant in the panel for admins", async () => {
    const content = await mount(cardHass({}, { admin: true }));
    const name = $(content, ".name")!;
    expect(name.getAttribute("title")).toBe("Open Office Aloe in Smart Plants");
    name.click();
    expect(location.pathname).toBe(`/smart-plants/plant/${PLANT_ID}`);
  });
  it("opens the more-info dialog for other users", async () => {
    const content = await mount(cardHass());
    const more = vi.fn();
    content.addEventListener("hass-more-info", more);
    $(content, ".name")!.click();
    expect((more.mock.calls[0]![0] as CustomEvent).detail).toEqual({ entityId: "sensor.office_aloe_soil_moisture" });
  });
});

describe("Watered button", () => {
  const toasts = (content: Element) => {
    const seen: { message: string; action?: { text: string; action: () => void } }[] = [];
    content.addEventListener("hass-notification", e => { seen.push((e as CustomEvent).detail); });
    return seen;
  };
  it("logs a watering with the action and offers Undo to admins", async () => {
    const hass = cardHass({}, { admin: true });
    const content = await mount(hass);
    const seen = toasts(content);
    $(content, ".tonal")!.click();
    await vi.waitFor(() => expect(seen).toHaveLength(1));
    const [domain, service, data, target, notify, returnResponse] = hass.calls[0]!;
    expect([domain, service, target, notify, returnResponse]).toEqual(["smart_plants", "log_care", { device_id: DEVICE }, false, true]);
    expect(data).toMatchObject({ kind: "watering" });
    expect((data as { occurred_at: string }).occurred_at).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/);
    expect(seen[0]).toMatchObject({ message: "Watering logged for Office Aloe", action: { text: "Undo" } });
    seen[0]!.action!.action();
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    expect(hass.ws).toEqual([
      { type: "smart_plants/care/list", plant_id: PLANT_ID },
      { type: "smart_plants/care/delete", plant_id: PLANT_ID, expected_revision: 7, event_id: "event-1" },
    ]);
    expect(seen[1]!.message).toBe("Watering removed for Office Aloe");
  });
  it("logs without Undo for other users", async () => {
    const hass = cardHass();
    const content = await mount(hass);
    const seen = toasts(content);
    $(content, ".tonal")!.click();
    await vi.waitFor(() => expect(seen).toHaveLength(1));
    expect(seen[0]).toEqual({ message: "Watering logged for Office Aloe", duration: 4000 });
  })
  // A care history whose log_care action records the watering through `record`,
  // which returns the id of the event it created.
  const history = (hass: ReturnType<typeof cardHass>, events: { id: string; kind: string; occurred_at: string }[], record: (submitted: string) => string) => {
    hass.callService = async (...args: unknown[]) => { hass.calls.push(args); return loggedReply(record((args[2] as { occurred_at: string }).occurred_at)); };
    hass.callWS = async <T>(msg: Record<string, unknown>): Promise<T> => { hass.ws.push(msg); return (msg.type === "smart_plants/care/list" ? { revision: 3, events: events.map(e => ({ ...e })) } : {}) as T; };
  };
  const undo = async (hass: ReturnType<typeof cardHass>) => {
    const content = await mount(hass);
    const seen = toasts(content);
    $(content, ".tonal")!.click();
    await vi.waitFor(() => expect(seen).toHaveLength(1));
    seen[0]!.action!.action();
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    return { seen, deleted: hass.ws.filter(m => m.type === "smart_plants/care/delete").map(m => m.event_id) };
  };
  it("undoes its own watering after the backend moved its time", async () => {
    const hass = cardHass({}, { admin: true });
    const events = [{ id: "earlier", kind: "watering", occurred_at: "2026-09-11T12:00:00+00:00" }];
    // Another watering already has the submitted second; the backend records ours a little earlier.
    history(hass, events, submitted => {
      events[0]!.occurred_at = submitted;
      events.push({ id: "mine", kind: "watering", occurred_at: new Date(Date.parse(submitted) - 3000).toISOString() });
      return "mine";
    });
    const { seen, deleted } = await undo(hass);
    expect(deleted).toEqual(["mine"]);
    expect(seen[1]!.message).toBe("Watering removed for Office Aloe");
  });
  it("removes its own watering when another one was logged meanwhile", async () => {
    const hass = cardHass({}, { admin: true });
    const events: { id: string; kind: string; occurred_at: string }[] = [{ id: "fertilizer", kind: "fertilizing", occurred_at: "2026-09-11T12:00:00+00:00" }];
    history(hass, events, submitted => {
      events.push({ id: "mine", kind: "watering", occurred_at: submitted });
      events.push({ id: "someone-else", kind: "watering", occurred_at: submitted });
      return "mine";
    });
    const { deleted } = await undo(hass);
    expect(deleted).toEqual(["mine"]);
  });
  it("asks before Undo deletes a watering that took over photos", async () => {
    const hass = cardHass({}, { admin: true });
    const events: { id: string; kind: string; occurred_at: string; photos?: unknown[] }[] = [];
    // The logged watering replaced a detected one and took over its two photos.
    history(hass, events, submitted => { events.push({ id: "mine", kind: "watering", occurred_at: submitted, photos: [{}, {}] }); return "mine"; });
    const confirm = vi.fn(() => false); vi.stubGlobal("confirm", confirm);
    try {
      const content = await mount(hass);
      const seen = toasts(content);
      $(content, ".tonal")!.click();
      await vi.waitFor(() => expect(seen).toHaveLength(1));
      seen[0]!.action!.action();
      await vi.waitFor(() => expect(confirm).toHaveBeenCalledWith("Also removes 2 photos. Continue?"));
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(hass.ws.filter(m => m.type === "smart_plants/care/delete")).toEqual([]);
      expect(seen).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("deletes a watering with photos once Undo is confirmed", async () => {
    const hass = cardHass({}, { admin: true });
    const events: { id: string; kind: string; occurred_at: string; photos?: unknown[] }[] = [];
    history(hass, events, submitted => { events.push({ id: "mine", kind: "watering", occurred_at: submitted, photos: [{}] }); return "mine"; });
    const confirm = vi.fn(() => true); vi.stubGlobal("confirm", confirm);
    try {
      const { seen, deleted } = await undo(hass);
      expect(confirm).toHaveBeenCalledWith("Also removes 1 photo. Continue?");
      expect(deleted).toEqual(["mine"]);
      expect(seen[1]!.message).toBe("Watering removed for Office Aloe");
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it("leaves a later watering alone when its own one is gone", async () => {
    const hass = cardHass({}, { admin: true });
    const events: { id: string; kind: string; occurred_at: string }[] = [];
    history(hass, events, submitted => { events.push({ id: "mine", kind: "watering", occurred_at: submitted }); return "mine"; });
    const content = await mount(hass);
    const seen = toasts(content);
    $(content, ".tonal")!.click();
    await vi.waitFor(() => expect(seen).toHaveLength(1));
    // Someone removes this watering and logs another one before Undo.
    events.splice(0, events.length, { id: "someone-else", kind: "watering", occurred_at: new Date().toISOString() });
    seen[0]!.action!.action();
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    expect(hass.ws.filter(m => m.type === "smart_plants/care/delete")).toEqual([]);
    expect(seen[1]!.message).toBe("Watering could not be removed for Office Aloe");
  });
  it("offers no Undo when the action returns no event", async () => {
    const hass = cardHass({}, { admin: true });
    hass.callService = async (...args: unknown[]) => { hass.calls.push(args); return { context: { id: "context" }, response: { events: [] } }; };
    const content = await mount(hass);
    const seen = toasts(content);
    $(content, ".tonal")!.click();
    await vi.waitFor(() => expect(seen).toHaveLength(1));
    expect(seen[0]).toEqual({ message: "Watering logged for Office Aloe", duration: 4000 });
    expect(hass.calls).toHaveLength(1);
  });
  it("keeps the action call unchanged for other users", async () => {
    const hass = cardHass();
    const content = await mount(hass);
    $(content, ".tonal")!.click();
    await vi.waitFor(() => expect(hass.calls).toHaveLength(1));
    expect(hass.calls[0]).toHaveLength(5);
    expect(hass.ws).toEqual([]);
  });
  it("explains a refused watering", async () => {
    const hass = cardHass({}, { language: "de" });
    hass.callService = async () => { throw { code: "unauthorized", message: "Unauthorized" }; };
    const content = await mount(hass);
    const seen = toasts(content);
    $(content, ".tonal")!.click();
    await vi.waitFor(() => expect(seen).toHaveLength(1));
    expect(seen[0]!.message).toBe("Du darfst keine Pflege eintragen");
    hass.callService = async () => { throw { code: "home_assistant_error", message: "x" }; };
    $(content, ".tonal")!.click();
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    expect(seen[1]!.message).toBe("Gießen für Office Aloe konnte nicht eingetragen werden");
  });
  it("says so when Undo cannot find the watering", async () => {
    const hass = cardHass({}, { admin: true });
    hass.callWS = async <T>() => ({ revision: 1, events: [] }) as T;
    const content = await mount(hass);
    const seen = toasts(content);
    $(content, ".tonal")!.click();
    await vi.waitFor(() => expect(seen).toHaveLength(1));
    seen[0]!.action!.action();
    await vi.waitFor(() => expect(seen).toHaveLength(2));
    expect(seen[1]!.message).toBe("Watering could not be removed for Office Aloe");
  });
});

describe("photo", () => {
  const PHOTO = "fedcba9876543210fedcba9876543210";
  const STALE = "binary_sensor.office_aloe_sensor_stale";
  const stale = (attributes: Record<string, unknown>, value = "off"): CardState => ({ entity_id: STALE, state: value, attributes: { sources: 1, ...attributes } });
  const photoUrl = (id: string) => `/api/smart_plants/plants/${PLANT_ID}/image?v=${id}&size=thumb`;
  const avatar = (content: Element) => $<HTMLElement & { src: string | null }>(content, "sp-plant-avatar")!;
  function serve(hass: Hass): string[] {
    const fetches: string[] = [];
    hass.fetchWithAuth = async (path: string) => { fetches.push(path); return new Response(new Blob(["x"], { type: "image/webp" })); };
    return fetches;
  }
  const flush = () => new Promise(resolve => setTimeout(resolve, 0));

  it.each([false, true])("is shown to every user (admin: %s)", async admin => {
    const hass = cardHass({ [STALE]: stale({ photo_id: PHOTO }) }, { admin });
    const fetches = serve(hass);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:photo");
    const content = await mount(hass);
    await vi.waitFor(() => expect(avatar(content).src).toBe("blob:photo"));
    expect(fetches).toEqual([photoUrl(PHOTO)]);
  });

  it("is not requested for a plant without a photo, or when the sensor doesn't say", async () => {
    for (const attributes of [{ photo_id: null }, {}]) {
      const hass = cardHass({ [STALE]: stale(attributes) });
      const fetches = serve(hass);
      const content = await mount(hass);
      await flush();
      expect(avatar(content).src).toBeNull();
      expect(fetches).toEqual([]);
      document.body.replaceChildren();
    }
  });

  it("follows a new photo, stays while the plant is paused and goes when it is removed", async () => {
    const hass = cardHass({ [STALE]: stale({ photo_id: PHOTO }) });
    const fetches = serve(hass);
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    let n = 0;
    vi.spyOn(URL, "createObjectURL").mockImplementation(() => `blob:photo-${++n}`);
    const content = await mount(hass);
    await vi.waitFor(() => expect(avatar(content).src).toBe("blob:photo-1"));
    const card = content.getRootNode() as ShadowRoot;
    const update = async (attributes: Record<string, unknown>, value = "off") => {
      (card.host as SmartPlantsPlantCard).hass = { ...hass, states: { ...hass.states, [STALE]: { ...stale(attributes, value), attributes: value === "unavailable" ? {} : { sources: 1, ...attributes } } } };
      await flush(); await content.updateComplete;
    };

    await update({ photo_id: "00112233445566778899aabbccddeeff" });
    await vi.waitFor(() => expect(avatar(content).src).toBe("blob:photo-2"));
    expect(fetches).toEqual([photoUrl(PHOTO), photoUrl("00112233445566778899aabbccddeeff")]);

    await update({}, "unavailable");
    expect(avatar(content).src).toBe("blob:photo-2");
    expect(fetches).toHaveLength(2);

    await update({ photo_id: null });
    expect(avatar(content).src).toBeNull();
    expect(revoke).toHaveBeenCalledWith("blob:photo-2");
    expect(fetches).toHaveLength(2);
  });

  it("isn't requested again when it cannot be shown", async () => {
    const hass = cardHass({ [STALE]: stale({ photo_id: PHOTO }) });
    const fetches = serve(hass);
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:photo");
    vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const content = await mount(hass);
    await vi.waitFor(() => expect(avatar(content).src).toBe("blob:photo"));
    avatar(content).dispatchEvent(new CustomEvent("photo-error", { bubbles: true, composed: true }));
    await flush(); await content.updateComplete;
    expect(avatar(content).src).toBeNull();
    expect(fetches).toHaveLength(1);
    const card = (content.getRootNode() as ShadowRoot).host as SmartPlantsPlantCard;
    for (const connected of [false, true]) {
      card.hass = { ...card.hass!, connected } as Hass;
      await flush(); await content.updateComplete;
    }
    expect(fetches).toHaveLength(1);
  });

  describe("after a failed download", () => {
    let now = 1_000_000;
    const answers: (() => Promise<Response>)[] = [];
    const ok = () => Promise.resolve(new Response(new Blob(["x"], { type: "image/webp" })));
    const unavailable = () => Promise.resolve(new Response("", { status: 503 }));
    const offline = () => Promise.reject(new TypeError("Failed to fetch"));

    async function setup() {
      now = 1_000_000;
      vi.spyOn(Date, "now").mockImplementation(() => now);
      vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:photo");
      vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
      const hass = cardHass({ [STALE]: stale({ photo_id: PHOTO }) });
      const fetches: string[] = [];
      hass.fetchWithAuth = (path: string) => { fetches.push(path); return (answers.shift() ?? ok)(); };
      const content = await mount(hass);
      const card = (content.getRootNode() as ShadowRoot).host as SmartPlantsPlantCard;
      // Any later hass update, for example a sensor reading, rerenders the card.
      const tick = async (seconds: number, extra: Partial<Hass> = {}) => {
        now += seconds * 1000;
        const base = card.hass as Hass;
        card.hass = { ...base, ...extra, states: { ...base.states } };
        await flush(); await content.updateComplete; await flush();
      };
      await flush();
      return { content, fetches, tick };
    }

    it("is retried on a later update once the backoff has passed, then kept", async () => {
      answers.splice(0, answers.length, offline, unavailable);
      const { content, fetches, tick } = await setup();
      expect(fetches).toHaveLength(1);
      expect(avatar(content).src).toBeNull();

      // Updates right after the failure don't hammer the server.
      for (let i = 0; i < 5; i++) await tick(1);
      expect(fetches).toHaveLength(1);

      await tick(60);
      expect(fetches).toHaveLength(2);
      expect(avatar(content).src).toBeNull();

      // The wait grows after each failure.
      await tick(20);
      expect(fetches).toHaveLength(2);
      await tick(60);
      await vi.waitFor(() => expect(avatar(content).src).toBe("blob:photo"));
      expect(fetches).toEqual([photoUrl(PHOTO), photoUrl(PHOTO), photoUrl(PHOTO)]);

      // A photo that loaded is not fetched again.
      for (let i = 0; i < 3; i++) await tick(600);
      expect(fetches).toHaveLength(3);
    });

    it("sends one request at a time", async () => {
      let release!: (response: Response) => void;
      answers.splice(0, answers.length, offline, () => new Promise<Response>(resolve => { release = resolve; }));
      const { content, fetches, tick } = await setup();
      await tick(60);
      expect(fetches).toHaveLength(2);
      for (let i = 0; i < 3; i++) await tick(600);
      expect(fetches).toHaveLength(2);
      release(new Response(new Blob(["x"], { type: "image/webp" })));
      await vi.waitFor(() => expect(avatar(content).src).toBe("blob:photo"));
    });

    it("gives up after a few attempts until the connection comes back", async () => {
      answers.splice(0, answers.length, ...Array<() => Promise<Response>>(20).fill(unavailable));
      const { fetches, tick } = await setup();
      for (let i = 0; i < 20; i++) await tick(3600);
      const attempts = fetches.length;
      expect(attempts).toBe(5);

      // While Home Assistant is unreachable nothing is requested.
      await tick(1, { connected: false } as Partial<Hass>);
      expect(fetches).toHaveLength(attempts);
      answers.splice(0, answers.length);
      await tick(1, { connected: true } as Partial<Hass>);
      expect(fetches).toHaveLength(attempts + 1);
    });
  });
});
