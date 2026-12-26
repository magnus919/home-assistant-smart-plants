import { afterEach, describe, expect, it } from "vitest";
import rainCases from "../../tests/fixtures/rain_reach.json";
import { placementLabel, wateringDetectionText } from "./editors.js";
import { ENGLISH } from "./localize.js";
import { detectsWaterings, movedTo, rainReach } from "./model.js";
import { SmartPlantsPanel } from "./panel.js";
import { click, deferred, harness, role, sample, settle } from "./test-helpers.js";
import type { PlantPlacement, PlantRecord } from "./types.js";

// Where a plant stands, whether rain reaches it, and whether waterings are
// logged from its soil moisture sensor: the rule and the settings card.
const at = (mode: string, rain: string | null = null): PlantPlacement => ({ mode, exposure: "shade", rain_exposure: rain, container: true });
const soil = { ...role, sources: [{ entity_id: "sensor.mock_soil", registry_id: null }], primary_entity_id: "sensor.mock_soil" };
const plantAt = (placement: PlantPlacement | null, choice: boolean | null = null, withSensor = true): PlantRecord =>
  ({ ...structuredClone(sample), placement, watering_detection: choice, roles: { moisture: withSensor ? soil : role } });

describe("rain reach", () => {
  it.each(rainCases)("gives the backend's answer for $mode with $rain_exposure", ({ mode, rain_exposure, reach }) => {
    expect(rainReach(at(mode, rain_exposure))).toBe(reach);
    expect(detectsWaterings(null, at(mode, rain_exposure))).toBe(reach === "covered");
  });
  it("is unknown without a placement, and an own choice wins", () => {
    expect(rainReach(null)).toBe("unknown"); expect(detectsWaterings(null, null)).toBe(false);
    expect(detectsWaterings(true, at("outdoor"))).toBe(true); expect(detectsWaterings(false, at("indoor"))).toBe(false);
  });
  it("starts the rain question over in another placement and keeps sun and container", () => {
    expect(movedTo(at("outdoor", "none"), "balcony")).toEqual(at("balcony"));
    expect(movedTo(null, "shed")).toEqual({ mode: "shed", exposure: null, rain_exposure: null, container: null });
    expect(movedTo(at("indoor"), "")).toBeNull();
  });
  it("shows covered outdoor as outdoors and an unknown placement as stored", () => {
    expect(placementLabel(ENGLISH, "covered_outdoor")).toBe("outdoors");
    expect(placementLabel(ENGLISH, "roof_top")).toBe("roof top");
  });
  it("says why detection is on or off", () => {
    const say = (choice: boolean | null, placement: PlantPlacement | null) => wateringDetectionText(ENGLISH, choice, placement);
    expect(say(null, at("indoor"))).toBe("When soil moisture jumps, a watering is logged.");
    expect(say(true, at("outdoor"))).toContain("Rain counts as a watering here too.");
    expect(say(true, at("balcony"))).toContain("Rain may count as a watering here too.");
    expect(say(null, at("outdoor"))).toBe("Off, because rain would count as a watering here.");
    expect(say(null, at("balcony"))).toBe("Off until you say whether rain reaches it.");
    expect(say(null, null)).toBe("Off until you choose a placement.");
    // Off by the plant's own choice: an answer above would not turn it on.
    for (const placement of [at("indoor"), at("outdoor"), at("balcony"), null]) expect(say(false, placement)).toBe("Waterings aren't logged by themselves.");
  });
});

describe("placement and water card", () => {
  afterEach(() => document.body.replaceChildren());
  async function open(plant: PlantRecord, onUpdate?: (msg: Record<string, unknown>) => unknown) {
    let current = plant; const writes: Record<string, unknown>[] = [];
    const h = harness([plant], msg => {
      if (msg.type === "smart_plants/plants/list") return { plants: [current] };
      if (msg.type !== "smart_plants/plants/update") return undefined;
      const { type: _type, plant_id: _id, expected_revision: _revision, ...changes } = msg; writes.push(changes);
      const save = () => { current = { ...current, ...changes, revision: current.revision + 1 }; return { plant: current }; };
      const wait = onUpdate?.(msg); return wait instanceof Promise ? wait.then(save) : save();
    });
    const el = new SmartPlantsPanel(); el.hass = h.hass; document.body.append(el); await settle(el); await click(el, "Aloe"); await click(el, "Settings");
    const card = () => el.shadowRoot!.querySelector<HTMLElement>(".placement-card")!;
    return { el, writes, card,
      select: () => card().querySelector<HTMLSelectElement>("#placement-select")!,
      toggle: () => card().querySelector<HTMLInputElement>("#detect-waterings")!,
      rain: () => [...card().querySelectorAll<HTMLButtonElement>(".seg button")].map(b => b.getAttribute("aria-pressed")),
      choose: async (mode: string) => { const s = card().querySelector<HTMLSelectElement>("#placement-select")!; s.value = mode; s.dispatchEvent(new Event("change")); await done(el); },
      flip: async () => { const t = card().querySelector<HTMLInputElement>("#detect-waterings")!; t.checked = !t.checked; t.dispatchEvent(new Event("change")); await done(el); },
      press: async (name: string) => { [...card().querySelectorAll("button")].find(b => b.textContent?.trim() === name)!.click(); await done(el); } };
  }
  async function done(el: SmartPlantsPanel) { await settle(el); await settle(el); }

  it("offers the six placements and asks for rain only where there can be a roof", async () => {
    const c = await open(plantAt(at("indoor")));
    expect([...c.select().options].map(o => o.textContent)).toEqual(["Not specified", "Indoors", "Greenhouse", "Shed or garage", "Balcony or patio", "Outdoors", "Winter quarters"]);
    expect(c.rain()).toEqual([]); expect(c.toggle().checked).toBe(true);
    await c.choose("balcony");
    expect(c.writes.at(-1)).toEqual({ placement: at("balcony") });
    expect(c.rain()).toEqual(["false", "false"]); expect(c.card().textContent).toContain("Not answered yet"); expect(c.toggle().checked).toBe(false);
    await c.press("No, covered");
    expect(c.writes.at(-1)).toEqual({ placement: at("balcony", "none") });
    expect(c.rain()).toEqual(["false", "true"]); expect(c.toggle().checked).toBe(true);
    await c.choose("outdoor");
    expect(c.writes.at(-1)).toEqual({ placement: at("outdoor") }); expect(c.rain()).toEqual(["true", "false"]);
    await c.choose("");
    expect(c.writes.at(-1)).toEqual({ placement: null });
    expect(c.writes).toHaveLength(4);
  });
  it("shows older values without rewriting them until the answer changes", async () => {
    const c = await open(plantAt(at("covered_outdoor", "partial"), false));
    expect(c.select().querySelector("option[selected]")?.getAttribute("value")).toBe("outdoor"); expect(c.rain()).toEqual(["false", "true"]);
    await c.press("No, covered"); expect(c.writes).toEqual([]);
    await c.press("Yes, open");
    expect(c.writes).toEqual([{ placement: at("covered_outdoor", "full") }]); expect(c.rain()).toEqual(["true", "false"]);
  });
  it("keeps a stored placement the panel doesn't know selectable", async () => {
    const c = await open(plantAt(at("roof_top", "sheltered")));
    expect(c.select().querySelector("option[selected]")?.textContent).toBe("Roof top");
    expect(c.rain()).toEqual([]); expect(c.toggle().checked).toBe(false);
  });
  it("stores an own choice only where it differs from the placement, with a way back", async () => {
    const c = await open(plantAt(at("outdoor")));
    expect(c.card().querySelector(".linkbtn")).toBeNull();
    await c.flip();
    expect(c.writes.at(-1)).toEqual({ watering_detection: true });
    expect(c.toggle().checked).toBe(true); expect(c.card().textContent).toContain("Rain counts as a watering here too.");
    await c.press("Use the default for this placement");
    expect(c.writes.at(-1)).toEqual({ watering_detection: null });
    expect(c.toggle().checked).toBe(false); expect(c.card().querySelector(".linkbtn")).toBeNull();
    await c.flip(); await c.flip();
    expect(c.writes.at(-1)).toEqual({ watering_detection: null });
  });
  it("offers the way back for a plant that has detection off since an update", async () => {
    const c = await open(plantAt(at("dormant_storage"), false));
    expect(c.toggle().checked).toBe(false);
    await c.press("Use the default for this placement");
    expect(c.writes).toEqual([{ watering_detection: null }]); expect(c.toggle().checked).toBe(true);
  });
  it("offers the default only while an own choice differs from it, and keeps the choice stored", async () => {
    const c = await open(plantAt(at("outdoor"), false));
    expect(c.toggle().checked).toBe(false); expect(c.card().querySelector(".linkbtn")).toBeNull();
    await c.choose("indoor");
    expect(c.writes).toHaveLength(1); expect(c.writes[0]).not.toHaveProperty("watering_detection");
    expect(c.toggle().checked).toBe(false); expect(c.card().querySelector(".linkbtn")?.textContent).toBe("Use the default for this placement");
    const on = await open(plantAt(at("indoor"), true));
    expect(on.toggle().checked).toBe(true); expect(on.card().querySelector(".linkbtn")).toBeNull();
  });
  it("can't be switched without a soil moisture sensor", async () => {
    const c = await open(plantAt(at("indoor"), null, false));
    expect(c.toggle().disabled).toBe(true); expect(c.toggle().checked).toBe(false);
    expect(c.card().textContent).toContain("Needs a soil moisture sensor.");
  });
  it("goes back to the stored value and says so when a change isn't saved", async () => {
    const c = await open(plantAt(at("indoor")), () => { throw { code: "storage_failed", message: "no" }; });
    await c.flip();
    expect(c.toggle().checked).toBe(true);
    expect(c.el.shadowRoot!.querySelector(".panel-content [role=alert]")).not.toBeNull();
  });
  it("keeps other unsaved changes and never sends them along", async () => {
    const c = await open(plantAt(at("indoor")));
    const name = c.el.shadowRoot!.querySelector<HTMLElement>("#setting-name")!; name.parentElement!.parentElement!.querySelector("button")!.click(); await done(c.el);
    const input = c.el.shadowRoot!.querySelector<HTMLInputElement>("#setting-name-editor input")!; input.value = "Renamed"; input.dispatchEvent(new Event("input")); await done(c.el);
    await c.choose("shed");
    expect(c.writes).toEqual([{ placement: at("shed") }]);
    expect(c.el.shadowRoot!.querySelector<HTMLInputElement>("#setting-name-editor input")!.value).toBe("Renamed");
  });
  it("is locked while a change is on its way", async () => {
    const pending = deferred<unknown>();
    const c = await open(plantAt(at("indoor")), () => pending.promise);
    await c.flip();
    expect(c.toggle().disabled).toBe(true); expect(c.select().disabled).toBe(true);
    pending.resolve(undefined); await done(c.el);
    expect(c.toggle().disabled).toBe(false); expect(c.toggle().checked).toBe(false);
  });
});
