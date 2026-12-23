import { afterEach, describe, expect, it, vi } from "vitest";
import { ENGLISH } from "./localize.js";
import { THRESHOLD_RULES, builtin, invalidThresholdKeys, moistureTargetErrors } from "./model.js";
import { SmartPlantsPanel } from "./panel.js";
import { click, field, fill, harness, sample, settle } from "./test-helpers.js";
import type { PlantRecord } from "./types.js";

afterEach(() => { document.body.replaceChildren(); vi.restoreAllMocks(); });

const blank = { min: null, target: null, max: null };
const errors = (part: Partial<Record<"min" | "target" | "max", number | null>>, defaults = builtin) => moistureTargetErrors({ ...blank, ...part }, defaults, ENGLISH);

async function openSettings() {
  let plant: PlantRecord = structuredClone(sample);
  const h = harness([plant], msg => {
    if (msg.type === "smart_plants/plants/list") return { plants: [plant] };
    if (msg.type === "smart_plants/moisture/configure") { plant = { ...plant, revision: plant.revision + 1, roles: { moisture: { ...plant.roles?.moisture, ...(msg.moisture as object) } } } as PlantRecord; return { plant }; }
    return undefined;
  });
  const toasts: string[] = [];
  const el = new SmartPlantsPanel(); el.hass = h.hass; document.body.append(el);
  el.addEventListener("hass-notification", e => toasts.push((e as CustomEvent<{ message: string }>).detail.message));
  await settle(el); await click(el, "Aloe"); await click(el, "Settings");
  return { el, h, toasts };
}
async function openMoistureEditor(el: SmartPlantsPanel) {
  el.shadowRoot!.querySelector<HTMLButtonElement>('button.source-toggle[aria-controls="moisture-sources-editor"]')!.click(); await settle(el);
}
const described = (el: SmartPlantsPanel, input: Element) => (input.getAttribute("aria-describedby") ?? "").split(" ").map(id => el.shadowRoot!.getElementById(id)?.textContent?.trim()).join(" ");

describe("soil moisture target errors", () => {
  it("names the field to correct and the value it clashes with", () => {
    expect(errors({ min: 70, target: 40, max: 60 })).toEqual({ min: "Must be lower than “Ideal” (40%)." });
    expect(errors({ min: 20, target: 40, max: 30 })).toEqual({ max: "Must be higher than “Ideal” (40%)." });
    // Only the ideal value is the user's own, so that is the one to change.
    expect(errors({ target: 10 })).toEqual({ target: "Must be higher than “Needs water below” (15%)." });
    expect(errors({ target: 60 })).toEqual({ target: "Must be lower than “Too wet above” (55%)." });
    expect(errors({ min: 20, target: 21, max: 23 })).toEqual({ max: "Must be at least 24%." });
    expect(errors({ min: 97, target: 98, max: 99 })).toEqual({ min: "Must be 95% or lower." });
    expect(errors({ min: 0, target: 40.5 })).toEqual({ min: "Enter a whole number from 1 to 99.", target: "Enter a whole number from 1 to 99." });
    expect(errors({})).toEqual({}); expect(errors({ min: 20, target: 40, max: 60 })).toEqual({});
  });
});

describe("invalid fields of the other thresholds", () => {
  const rule = THRESHOLD_RULES.temperature_stress!;
  const input = { cold_threshold_celsius: "", cold_clear_celsius: "", hot_clear_celsius: "", hot_threshold_celsius: "" };
  const defaults = { cold_threshold_celsius: 10, cold_clear_celsius: 12, hot_clear_celsius: 32, hot_threshold_celsius: 35 };
  it("marks values out of bounds, and only the user's own value of a clashing pair", () => {
    expect(invalidThresholdKeys(rule, { ...input, hot_threshold_celsius: "200" }, defaults)).toEqual(["hot_threshold_celsius"]);
    expect(invalidThresholdKeys(rule, { ...input, cold_threshold_celsius: "20" }, defaults)).toEqual(["cold_threshold_celsius"]);
    expect(invalidThresholdKeys(rule, { ...input, cold_threshold_celsius: "20", cold_clear_celsius: "15" }, defaults)).toEqual(["cold_threshold_celsius", "cold_clear_celsius"]);
    expect(invalidThresholdKeys(rule, input, defaults)).toEqual([]);
  });
});

describe("feedback on the plant's settings", () => {
  it("shows an invalid soil moisture target at its field and focuses it", async () => {
    const { el, h } = await openSettings();
    await fill(el, "Needs water below", "70");
    await click(el, "Save targets");
    const input = field(el.shadowRoot!, "Needs water below");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(described(el, input)).toContain("Must be lower than “Ideal” (35%).");
    expect(el.shadowRoot!.activeElement).toBe(input);
    expect(field(el.shadowRoot!, "Ideal").getAttribute("aria-invalid")).toBe("false");
    // Nothing at the top of the page, and nothing saved.
    expect(el.shadowRoot!.querySelector(".panel-content > p.error")).toBeNull();
    expect(h.calls.some(c => c.type === "smart_plants/moisture/configure")).toBe(false);
    // The error goes as soon as the value fits.
    await fill(el, "Needs water below", "20");
    expect(input.getAttribute("aria-invalid")).toBe("false"); expect(described(el, input)).not.toContain("Must be");
  });
  it("confirms saved targets with a toast instead of a bar on top of the page", async () => {
    const { el, toasts } = await openSettings();
    await fill(el, "Needs water below", "20"); await click(el, "Save targets"); await settle(el);
    expect(toasts).toEqual(["Saved"]);
    expect(el.shadowRoot!.querySelector(".panel-content > p.notice")).toBeNull();
    // A new value is only checked on the next Save.
    await fill(el, "Needs water below", "70");
    expect(field(el.shadowRoot!, "Needs water below").getAttribute("aria-invalid")).toBe("false");
  });
  it("says at the sensors' own Save button that the unsaved targets don't fit", async () => {
    const { el, h } = await openSettings();
    await fill(el, "Needs water below", "70");
    await click(el, "Sensors");
    await openMoistureEditor(el); await click(el, "Save soil moisture sensors");
    const error = () => el.shadowRoot!.querySelector("#moisture-sources-editor p.error")?.textContent;
    expect(error()).toContain("soil moisture targets");
    expect(el.shadowRoot!.querySelector(".panel-content > p.error")).toBeNull();
    expect(h.calls.some(c => c.type === "smart_plants/moisture/configure")).toBe(false);
    // Corrected under Settings, the error is gone here too.
    await click(el, "Settings"); await fill(el, "Needs water below", "20"); await click(el, "Sensors");
    expect(error()).toBeUndefined();
  });
  it("says at Save targets that an unsaved sensor setting doesn't fit", async () => {
    const { el, h } = await openSettings();
    await click(el, "Sensors"); await openMoistureEditor(el);
    const stale = [...el.shadowRoot!.querySelectorAll<HTMLInputElement>('#moisture-sources-editor input[type="number"]')].at(-1)!;
    stale.value = "10"; stale.dispatchEvent(new Event("input")); await settle(el);
    await click(el, "Settings"); await click(el, "Save targets");
    expect(el.shadowRoot!.querySelector('[aria-labelledby="targets-heading"] p.error[role="alert"]')?.textContent).toBe("Unsaved change under Sensors: “Not updating after” must be a whole number from 60 to 604800 seconds.");
    expect(el.shadowRoot!.querySelector(".panel-content > p.error")).toBeNull();
    expect(h.calls.some(c => c.type === "smart_plants/moisture/configure")).toBe(false);
  });
});
