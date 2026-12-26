import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cardHass, DEVICE } from "./card/card-test-helpers.js";
import { SmartPlantsPlantCardContent } from "./card/plant-card.js";
import { createLocalizer, ENGLISH } from "./localize.js";
import type { PlantOverview } from "./overview-model.js";
import { SmartPlantsPanel } from "./panel.js";
import { click, harness, overviewFor, overviewOf, role, sample, settle } from "./test-helpers.js";
import type { PlantRecord } from "./types.js";
import { headerReason } from "./views/plant.js";
import { restsAfterRain, wateringRest } from "./watering-rest.js";

const NOW = Date.parse("2026-09-28T21:30:00Z");
const WATERED = "2026-09-28T21:02:00+00:00";
const UNTIL = "2026-09-29T21:02:00+00:00";
const plant: PlantRecord = { ...structuredClone(sample), roles: { moisture: { ...role, sources: [{ entity_id: "sensor.mock_soil", registry_id: null }], primary_entity_id: "sensor.mock_soil" } } };
// Too dry for its target, but healthy because the check rests after a watering.
function rested(part: Partial<PlantOverview> = {}, state: "ok" | "low" | "stale" = "ok"): PlantOverview {
  const base = overviewFor(plant);
  return { ...base, last_watered_at: WATERED, moisture_rest: { needs_water_until: UNTIL, too_wet_until: UNTIL }, roles: { moisture: { ...base.roles.moisture!, value: 34, state, range: { min: 60, target: 70, max: 85 } } }, ...part };
}
const text = (node: Element | null | undefined) => (node?.shadowRoot ?? node)?.textContent?.replace(/\s+/g, " ").trim() ?? "";

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"], now: NOW }); });
afterEach(() => { document.body.replaceChildren(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("soil moisture check after a watering", () => {
  it("says when the check runs again, in Home Assistant's time zone", () => {
    expect(wateringRest(ENGLISH, rested(), "UTC", NOW)).toBe("tomorrow 9:02 PM");
    expect(wateringRest(createLocalizer({ language: "de" }), rested(), "Europe/Berlin", NOW)).toBe("morgen 23:02");
    // Watered yesterday evening: the check runs again later today.
    expect(wateringRest(ENGLISH, rested(), "UTC", NOW + 12 * 3_600_000)).toBe("today 9:02 PM");
  });
  it("ends when the backend says and never covers a reading that has a verdict of its own", () => {
    const end = Date.parse(WATERED) + 24 * 3_600_000;
    expect(wateringRest(ENGLISH, rested(), "UTC", end - 1000)).not.toBeNull();
    expect(wateringRest(ENGLISH, rested(), "UTC", end)).toBeNull();
    expect(wateringRest(ENGLISH, rested({ moisture_rest: { needs_water_until: null, too_wet_until: null } }), "UTC", NOW)).toBeNull();
    expect(wateringRest(ENGLISH, rested({}, "low"), "UTC", NOW)).toBeNull();
    expect(wateringRest(ENGLISH, rested({}, "stale"), "UTC", NOW)).toBeNull();
    expect(wateringRest(ENGLISH, rested({ status: "paused" }), "UTC", NOW)).toBeNull();
    expect(wateringRest(ENGLISH, rested({ roles: {} }), "UTC", NOW)).toBeNull();
    expect(wateringRest(ENGLISH, undefined, "UTC", NOW)).toBeNull();
  });
  it("only concerns a reading outside the range in effect, whose limits still belong to it", () => {
    const at = (value: number | null, range = { min: 60, target: 70, max: 85 } as { min: number | null; target: number | null; max: number | null }) => {
      const base = rested(); return wateringRest(ENGLISH, { ...base, roles: { moisture: { ...base.roles.moisture!, value, range, normal_range: { min: 30, target: 45, max: 60 } } } }, "UTC", NOW);
    };
    for (const inside of [60, 70, 85]) expect(at(inside)).toBeNull();
    for (const outside of [0, 59.9, 85.1, 100]) expect(at(outside)).toBe("tomorrow 9:02 PM");
    expect(at(null)).toBeNull();
    // A limit an older backend doesn't send can't be missed.
    expect(at(10, { min: null, target: null, max: 85 })).toBeNull();
  });
  it("knows rain from a watering, and rain only pauses Too wet", () => {
    const wet = (rest: NonNullable<PlantOverview["moisture_rest"]>, value = 90) => { const base = rested({ moisture_rest: rest }); return { ...base, roles: { moisture: { ...base.roles.moisture!, value } } }; };
    const rain = wet({ needs_water_until: null, too_wet_until: UNTIL });
    expect(wateringRest(ENGLISH, rain, "UTC", NOW)).toBe("tomorrow 9:02 PM"); expect(restsAfterRain(rain)).toBe(true);
    expect(headerReason(ENGLISH, rain, NOW, "tomorrow 9:02 PM")).toBe("The soil got wet recently. Soil moisture is checked again from tomorrow 9:02 PM.");
    expect(wateringRest(ENGLISH, wet({ needs_water_until: null, too_wet_until: UNTIL }, 34), "UTC", NOW)).toBeNull();
    // Rain after the watering: the later end counts, and the rain is the reason.
    expect(restsAfterRain(wet({ needs_water_until: WATERED, too_wet_until: UNTIL }))).toBe(true);
    expect(restsAfterRain(wet({ needs_water_until: UNTIL, too_wet_until: UNTIL }))).toBe(false);
  });
  it("replaces the all-is-well sentence, but not a real problem", () => {
    expect(headerReason(ENGLISH, rested(), NOW, "tomorrow 9:02 PM")).toBe("Recently watered. Soil moisture is checked again from tomorrow 9:02 PM.");
    const cold = rested({ status: "problem", problems: [{ role: "temperature", kind: "too_cold" }] });
    expect(headerReason(ENGLISH, cold, NOW, "tomorrow 9:02 PM")).toBe("Temperature is outside its target");
  });
  it("shows the reading neutrally on the plant page and the overview, and as usual once it is in range", async () => {
    let value = 34;
    const reply = () => { const base = rested(); return { ...base, roles: { moisture: { ...base.roles.moisture!, value } } }; };
    const h = harness([plant], msg => msg.type === "smart_plants/plants/overview" ? { plants: [reply()] } : undefined);
    h.hass.config = { time_zone: "UTC" };
    const el = new SmartPlantsPanel(); el.hass = h.hass; document.body.append(el); await settle(el); await settle(el);
    const bar = overviewOf(el).shadowRoot!.querySelector("sp-moisture-bar")!;
    expect(bar.shadowRoot!.querySelector(".dot")!.classList.contains("resting")).toBe(true);
    expect(text(bar)).toContain("Checked again from tomorrow 9:02 PM");
    await click(el, "Aloe"); await settle(el);
    const page = el.shadowRoot!;
    expect(text(page.querySelector(".hero-status .reason"))).toBe("Recently watered. Soil moisture is checked again from tomorrow 9:02 PM.");
    const row = page.querySelector("#detail-panel ul.list li")!;
    expect(text(row)).toContain("Checked again from tomorrow 9:02 PM"); expect(text(row)).not.toContain("In range");
    expect(row.querySelector(".tone-ok")).toBeNull();
    // The water reaches the sensor: in range, everything looks as it always does.
    value = 72; await (el as unknown as { _refresh(quiet: boolean): Promise<void> })._refresh(false); await settle(el); await settle(el);
    expect(text(page.querySelector(".hero-status .reason"))).toBe("All readings are within target.");
    const now = page.querySelector("#detail-panel ul.list li")!;
    expect(text(now)).toContain("In range"); expect(text(now)).not.toContain("Checked again"); expect(now.querySelector(".tone-ok")).not.toBeNull();
    // It drains past the maximum: neutral again.
    value = 90; await (el as unknown as { _refresh(quiet: boolean): Promise<void> })._refresh(false); await settle(el); await settle(el);
    expect(text(page.querySelector("#detail-panel ul.list li"))).toContain("Checked again from tomorrow 9:02 PM");
  });
  it("shows the reading neutrally on the dashboard card", async () => {
    const card = new SmartPlantsPlantCardContent();
    card.setConfig({ type: "custom:smart-plants-plant-card", device_id: DEVICE });
    card.hass = cardHass({ "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: { last_watered: WATERED, resting_until: UNTIL } } });
    document.body.append(card); await settle(card);
    const bar = card.shadowRoot!.querySelector("sp-moisture-bar")!;
    expect(bar.shadowRoot!.querySelector(".dot")!.classList.contains("resting")).toBe(true);
    expect(text(bar)).toContain("Checked again from tomorrow 9:02 PM");
    // In range while the check still rests: as usual.
    const dry = card.hass!; const moisture = dry.states["sensor.office_aloe_soil_moisture"]!;
    card.hass = { ...dry, states: { ...dry.states, [moisture.entity_id]: { ...moisture, state: "45.0" } } }; await settle(card);
    expect(bar.shadowRoot!.querySelector(".dot")!.classList.contains("resting")).toBe(false);
    expect(text(bar)).not.toContain("Checked again");
    card.hass = dry; await settle(card);
    expect(text(bar)).toContain("Checked again");
    // The day after, the reading has its verdict back.
    vi.setSystemTime(NOW + 25 * 3_600_000); card.hass = { ...card.hass }; await settle(card);
    expect(bar.shadowRoot!.querySelector(".dot")!.classList.contains("resting")).toBe(false);
    expect(text(bar)).not.toContain("Checked again");
  });
});
