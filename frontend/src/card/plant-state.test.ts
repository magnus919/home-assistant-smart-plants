import { describe, expect, it } from "vitest";
import fixture from "../../../tests/fixtures/plant_status_cases.json";
import { deriveStatus, plantDevices, plantEntities, plantView, statusInput } from "./plant-state.js";
import { cardReason } from "../overview-model.js";
import { createLocalizer } from "../localize.js";
import type { CardState, PlantView, StatusInput } from "./plant-state.js";
import { DEVICE, PLANT_ID, cardHass } from "./card-test-helpers.js";

interface Case { name: string; entities: StatusInput; status: string; problems: unknown[]; card?: { status: string; problems: unknown[] } }
const cases = (fixture as unknown as { cases: Case[] }).cases;

describe("status cases shared with plant_status.py", () => {
  it.each(cases.map(c => [c.name, c] as const))("%s", (_name, c) => {
    const expected = c.card ?? { status: c.status, problems: c.problems };
    expect(deriveStatus(c.entities)).toEqual(expected);
  });
  it("covers every status", () => {
    expect(new Set(cases.map(c => c.status))).toEqual(new Set(["healthy", "needs_water", "too_wet", "problem", "stale", "no_sensors", "paused"]));
  });
});

const view = (hass = cardHass()): PlantView => {
  const result = plantView(hass, DEVICE);
  if (result.kind !== "plant") throw new Error("plant missing");
  return result;
};

describe("plant entities", () => {
  it("finds only the plant's own Smart Plants entities", () => {
    const entities = plantEntities(cardHass(), DEVICE);
    expect(entities.get("sensor.moisture")).toBe("sensor.office_aloe_soil_moisture");
    expect(entities.get("binary_sensor.low_light")).toBe("binary_sensor.office_aloe_low_light");
    expect([...entities.values()]).not.toContain("sensor.mock_unrelated");
  });
  it("lists plant devices only", () => {
    expect(plantDevices(cardHass()).map(d => d.id)).toEqual([DEVICE]);
  });
});

describe("plant view", () => {
  it("builds the overview from entity states", () => {
    const plant = view();
    expect(plant).toMatchObject({ plantId: PLANT_ID, name: "Office Aloe", area: "Office", species: "Aloe vera", careDue: false, lastWatered: "2026-09-11T12:00:00+00:00", moreInfoEntity: "sensor.office_aloe_soil_moisture" });
    expect(plant.overview.status).toBe("needs_water");
    expect(plant.overview.roles.moisture).toMatchObject({ value: 12, state: "low", range: { min: 20, target: 40, max: 60 }, clear: { min: 22, max: 58 } });
    expect(plant.overview.roles.temperature).toMatchObject({ value: 21.5, unit: "°C", state: "ok", range: { min: 10, max: 28 }, clear: { min: 11, max: 27 } });
    expect(plant.overview.roles.illuminance).toMatchObject({ value: 1120, range: { min: 500, max: null } });
    expect(Object.keys(plant.overview.roles)).toEqual(["moisture", "temperature", "illuminance", "battery"]);
  });
  it("shows the water contact and its verdict without a separate entity", () => {
    const id = "binary_sensor.office_aloe_sensor_stale";
    const hass = cardHass({ [id]: { entity_id: id, state: "off", attributes: { sources: 0, water_presence: "dry", stress_problems: { water_presence: "unexpected_dry" } } } });
    const result = view(hass).overview;
    expect(result.roles.water_presence).toMatchObject({ water_state: "dry", state: "high" });
    expect(result.problems).toContainEqual({ role: "water_presence", kind: "unexpected_dry" });
  });
  it("reads the photo id from the stale sensor", () => {
    const stale = (attributes: Record<string, unknown>, value = "off") => cardHass({ "binary_sensor.office_aloe_sensor_stale": { entity_id: "binary_sensor.office_aloe_sensor_stale", state: value, attributes } });
    const photoId = (hass: ReturnType<typeof cardHass>) => (plantView(hass, DEVICE) as PlantView).photoId;
    expect(photoId(stale({ sources: 1, photo_id: "fedcba9876543210fedcba9876543210" }))).toBe("fedcba9876543210fedcba9876543210");
    expect(photoId(stale({ sources: 1, photo_id: null }))).toBeNull();
    expect(photoId(stale({ sources: 1, photo_id: "" }))).toBeNull();
    // Unavailable entities drop their attributes, so a paused plant doesn't say.
    expect(photoId(stale({}, "unavailable"))).toBeUndefined();
  });
  it("marks the reading that is out of range", () => {
    const hass = cardHass({
      "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: { last_watered: null } },
      "sensor.office_aloe_temperature": { entity_id: "sensor.office_aloe_temperature", state: "29.5", attributes: { unit_of_measurement: "°C" } },
      "binary_sensor.office_aloe_temperature_stress": { entity_id: "binary_sensor.office_aloe_temperature_stress", state: "on", attributes: { reason: "hot_stress", cold_threshold_celsius: 10, hot_threshold_celsius: 28 } },
    });
    const plant = view(hass);
    expect(plant.overview.status).toBe("problem");
    expect(plant.overview.roles.temperature?.state).toBe("high");
    expect(plant.overview.roles.moisture?.state).toBe("ok");
    expect(plant.lastWatered).toBeNull();
  });
  it("reads care due, the snooze and a missing last watering", () => {
    const hass = cardHass({
      "binary_sensor.office_aloe_care_due": { entity_id: "binary_sensor.office_aloe_care_due", state: "on", attributes: {} },
      "binary_sensor.office_aloe_sensor_stale": { entity_id: "binary_sensor.office_aloe_sensor_stale", state: "off", attributes: { snoozed: true, snoozed_until: "2026-11-01T23:59:59+00:00" } },
      "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "unavailable", attributes: {} },
      "sensor.office_aloe_soil_moisture": { entity_id: "sensor.office_aloe_soil_moisture", state: "unavailable", attributes: {} },
    });
    const plant = view(hass);
    expect(plant.careDue).toBe(true);
    expect(plant.overview.snoozed_until).toBe("2026-11-01T23:59:59+00:00");
    expect(plant.lastWatered).toBeUndefined();
    // Without moisture sensors the plant is judged on its other readings.
    expect(plant.overview).toMatchObject({ status: "healthy", problems: [] });
    expect(plant.overview.roles.moisture).toBeUndefined();
    expect(plant.moreInfoEntity).toBe("sensor.office_aloe_temperature");
  });
  it("reads the winter state like the snooze", () => {
    const stale = (attributes: Record<string, unknown>) => cardHass({ "binary_sensor.office_aloe_sensor_stale": { entity_id: "binary_sensor.office_aloe_sensor_stale", state: "off", attributes } });
    expect(view(stale({ winter_values: true, winter_reason: "rest_period" })).overview.winter).toEqual({ active: true, reason: "rest_period", until: null, roles: [] });
    expect(view(stale({ winter_values: false, winter_reason: null })).overview.winter).toEqual({ active: false, reason: null, until: null, roles: [] });
    expect(view(stale({ snoozed: false })).overview.winter).toBeNull();
  });
  it("shows a paused plant without readings", () => {
    const hass = cardHass();
    for (const id of Object.keys(hass.states)) if (id.startsWith("sensor.office") || id.startsWith("binary_sensor.office")) hass.states[id] = { entity_id: id, state: "unavailable", attributes: {} };
    const plant = view(hass);
    expect(plant.overview.status).toBe("paused");
    expect(plant.overview.roles).toEqual({});
    expect(plant.careDue).toBe(false);
  });
  it("reports a removed plant", () => {
    const hass = cardHass();
    delete hass.devices![DEVICE];
    expect(plantView(hass, DEVICE)).toEqual({ kind: "missing" });
    expect(plantView(hass, "device-other")).toEqual({ kind: "missing" });
  });
  it("leaves out the default device model", () => {
    const hass = cardHass();
    hass.devices![DEVICE] = { ...hass.devices![DEVICE]!, model: "Plant", name_by_user: "Desk Aloe", area_id: null };
    expect(view(hass)).toMatchObject({ species: null, name: "Desk Aloe", area: null });
  });
});

describe("open moisture verdict", () => {
  const dry = { entity_id: "sensor.office_aloe_soil_moisture", state: "12.0", attributes: { unit_of_measurement: "%", min_threshold_percent: 20, target_threshold_percent: 40, max_threshold_percent: 60 } };
  it.each([
    ["missing", null],
    ["unknown", { entity_id: "binary_sensor.office_aloe_needs_water", state: "unknown", attributes: {} }],
    ["unavailable", { entity_id: "binary_sensor.office_aloe_needs_water", state: "unavailable", attributes: {} }],
  ] as const)("is not healthy while Needs water is %s", (_name, needsWater) => {
    const hass = cardHass({ "sensor.office_aloe_soil_moisture": dry, "binary_sensor.office_aloe_needs_water": needsWater });
    if (needsWater === null) delete hass.entities!["binary_sensor.office_aloe_needs_water"];
    const input = statusInput(hass, plantEntities(hass, DEVICE));
    expect(input.needs_water).toBe(needsWater?.state ?? null);
    const plant = view(hass);
    expect(plant.overview.status).toBe("stale");
    expect(plant.overview.problems).toEqual([{ role: "moisture", kind: "unavailable" }]);
  });
  it("is not healthy while Too wet is missing", () => {
    const hass = cardHass({ "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: {} }, "binary_sensor.office_aloe_too_wet": null });
    expect(view(hass).overview.status).toBe("stale");
  });
  it("still reports needs water when Too wet is missing", () => {
    const hass = cardHass({ "binary_sensor.office_aloe_too_wet": null });
    expect(view(hass).overview).toMatchObject({ status: "needs_water", problems: [{ role: "moisture", kind: "needs_water" }] });
  });
});

describe("a reading whose problem sensor is disabled", () => {
  // The soil is fine, one moisture sensor, and the temperature reads 4 °C.
  const cold = (staleAttributes: Record<string, unknown> | null) => {
    const hass = cardHass({
      "sensor.office_aloe_soil_moisture": { entity_id: "sensor.office_aloe_soil_moisture", state: "35.0", attributes: { unit_of_measurement: "%", min_threshold_percent: 20, target_threshold_percent: 40, max_threshold_percent: 60 } },
      "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: {} },
      "sensor.office_aloe_temperature": { entity_id: "sensor.office_aloe_temperature", state: "4.0", attributes: { unit_of_measurement: "°C" } },
      "binary_sensor.office_aloe_temperature_stress": null,
      "binary_sensor.office_aloe_sensor_stale": staleAttributes && { entity_id: "binary_sensor.office_aloe_sensor_stale", state: "off", attributes: staleAttributes },
    });
    // A disabled entity has neither a state nor a display registry entry.
    delete hass.entities!["binary_sensor.office_aloe_temperature_stress"];
    if (!staleAttributes) delete hass.entities!["binary_sensor.office_aloe_sensor_stale"];
    return view(hass);
  };
  it("shows the problem the stale sensor reports", () => {
    const plant = cold({ sources: 1, input_problems: {}, stress_problems: { temperature: "too_cold" } });
    expect(plant.overview).toMatchObject({ status: "problem", problems: [{ role: "temperature", kind: "too_cold" }] });
    expect(plant.overview.roles.temperature).toMatchObject({ value: 4, state: "low" });
  });
  it("is healthy when the stale sensor reports no problem", () => {
    expect(cold({ sources: 1, input_problems: {}, stress_problems: {} }).overview).toMatchObject({ status: "healthy", problems: [] });
  });
  it.each([
    ["an older backend", { sources: 1, input_problems: {} }],
    ["a malformed attribute", { sources: 1, input_problems: {}, stress_problems: ["temperature"] }],
    ["a disabled stale sensor", null],
  ] as const)("is not healthy with %s", (_name, attributes) => {
    const plant = cold(attributes);
    expect(plant.overview.status).toBe("stale");
    expect(plant.overview.problems).toEqual([{ role: "temperature", kind: "unavailable" }]);
  });
  it("trusts the stale sensor over a problem sensor that hasn't caught up", () => {
    const hass = cardHass({
      "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: {} },
      "binary_sensor.office_aloe_sensor_stale": { entity_id: "binary_sensor.office_aloe_sensor_stale", state: "off", attributes: { sources: 1, input_problems: {}, stress_problems: { battery: "battery_low" } } },
    });
    expect(view(hass).overview).toMatchObject({ status: "problem", problems: [{ role: "battery", kind: "battery_low" }] });
  });
});

describe("a plant without a moisture sensor", () => {
  const noMoisture = (overrides: Record<string, CardState | null> = {}) => cardHass({
    "sensor.office_aloe_soil_moisture": { entity_id: "sensor.office_aloe_soil_moisture", state: "unavailable", attributes: {} },
    "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "unavailable", attributes: {} },
    "binary_sensor.office_aloe_too_wet": { entity_id: "binary_sensor.office_aloe_too_wet", state: "unavailable", attributes: {} },
    "binary_sensor.office_aloe_sensor_stale": { entity_id: "binary_sensor.office_aloe_sensor_stale", state: "off", attributes: { sources: 0, input_problems: {}, stress_problems: {} } },
    ...overrides,
  });
  it("is judged on its other readings", () => {
    const plant = view(noMoisture());
    expect(plant.overview).toMatchObject({ status: "healthy", problems: [] });
    expect(plant.overview.roles.moisture).toBeUndefined();
    expect(Object.keys(plant.overview.roles)).toEqual(["temperature", "illuminance", "battery"]);
    expect(plant.moreInfoEntity).toBe("sensor.office_aloe_temperature");
  });
  it("shows a problem of another reading", () => {
    const plant = view(noMoisture({ "binary_sensor.office_aloe_sensor_stale": { entity_id: "binary_sensor.office_aloe_sensor_stale", state: "off", attributes: { sources: 0, input_problems: {}, stress_problems: { illuminance: "low_light" } } } }));
    expect(plant.overview).toMatchObject({ status: "problem", problems: [{ role: "illuminance", kind: "low_light" }] });
  });
  it("has no sensors only when no reading has any", () => {
    const hass = noMoisture();
    for (const role of ["temperature", "illuminance", "battery"]) hass.states[`sensor.office_aloe_${role}`] = { entity_id: `sensor.office_aloe_${role}`, state: "unavailable", attributes: {} };
    for (const alert of ["temperature_stress", "low_light", "low_battery"]) hass.states[`binary_sensor.office_aloe_${alert}`] = { entity_id: `binary_sensor.office_aloe_${alert}`, state: "unavailable", attributes: {} };
    expect(view(hass).overview).toMatchObject({ status: "no_sensors", problems: [{ role: "moisture", kind: "no_sensors" }] });
  });
});

describe("temperature in Fahrenheit", () => {
  const l = createLocalizer({ language: "en" });
  const fahrenheit = (role: "temperature" | "soil_temperature", alert: string) => {
    const hass = cardHass({ "binary_sensor.office_aloe_needs_water": { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: {} } });
    const reading = `sensor.office_aloe_${role}`; const stress = `binary_sensor.office_aloe_${alert}`;
    hass.entities![reading] = { entity_id: reading, device_id: DEVICE, platform: "smart_plants", translation_key: role };
    hass.entities![stress] = { entity_id: stress, device_id: DEVICE, platform: "smart_plants", translation_key: alert };
    if (role === "soil_temperature") { delete hass.states["sensor.office_aloe_temperature"]; delete hass.states["binary_sensor.office_aloe_temperature_stress"]; }
    hass.states[reading] = { entity_id: reading, state: "86", attributes: { unit_of_measurement: "°F" } };
    hass.states[stress] = { entity_id: stress, state: "on", attributes: { reason: "hot_stress", cold_threshold_celsius: 10, hot_threshold_celsius: 28, cold_clear_celsius: 11, hot_clear_celsius: 27 } };
    return view(hass);
  };
  it.each([["temperature", "temperature_stress", "Temperature"], ["soil_temperature", "soil_temperature_stress", "Soil temperature"]] as const)("shows %s bounds in the reading's unit", (role, alert, label) => {
    const plant = fahrenheit(role, alert);
    expect(plant.overview.roles[role]).toMatchObject({ value: 86, unit: "°F", state: "high", range: { min: 50, max: 82.4 }, clear: { min: 51.8, max: 80.6 } });
    const reason = cardReason(l, plant.overview);
    expect(reason).toContain(label);
    expect(reason).toContain("82.4 °F");
    expect(reason).not.toContain("28 °F");
  });
  it("keeps Celsius bounds for a Celsius reading", () => {
    expect(view().overview.roles.temperature).toMatchObject({ unit: "°C", range: { min: 10, max: 28 } });
  });
});

describe("other sensors that give no value", () => {
  const ok = { entity_id: "binary_sensor.office_aloe_needs_water", state: "off", attributes: {} };
  const unavailable = (entity_id: string) => ({ entity_id, state: "unavailable", attributes: {} });
  const staleSensor = (inputProblems: Record<string, string>) => ({ entity_id: "binary_sensor.office_aloe_sensor_stale", state: "off", attributes: { sources: 1, input_problems: inputProblems } });

  it("are not reporting when the backend says so", () => {
    const hass = cardHass({ "binary_sensor.office_aloe_needs_water": ok, "binary_sensor.office_aloe_sensor_stale": staleSensor({ temperature: "unavailable" }), "sensor.office_aloe_temperature": unavailable("sensor.office_aloe_temperature"), "binary_sensor.office_aloe_temperature_stress": unavailable("binary_sensor.office_aloe_temperature_stress") });
    const plant = view(hass);
    expect(plant.overview).toMatchObject({ status: "stale", problems: [{ role: "temperature", kind: "unavailable" }] });
    expect(plant.overview.roles.temperature).toMatchObject({ value: null, state: "unavailable" });
  });
  it("are stale when one of several sensors went stale", () => {
    const hass = cardHass({ "binary_sensor.office_aloe_needs_water": ok, "binary_sensor.office_aloe_sensor_stale": staleSensor({ temperature: "stale" }), "binary_sensor.office_aloe_temperature_stress": unavailable("binary_sensor.office_aloe_temperature_stress") });
    const plant = view(hass);
    expect(plant.overview).toMatchObject({ status: "stale", problems: [{ role: "temperature", kind: "stale" }] });
    expect(plant.overview.roles.temperature).toMatchObject({ value: 21.5, state: "stale" });
  });
  it("show a sensor waiting for a main sensor as not reporting", () => {
    const hass = cardHass({ "binary_sensor.office_aloe_needs_water": ok, "binary_sensor.office_aloe_sensor_stale": staleSensor({ humidity: "no_main_sensor" }) });
    expect(view(hass).overview).toMatchObject({ status: "stale", problems: [{ role: "humidity", kind: "unavailable" }] });
  });
  it("leave a removed sensor alone even though its entities read unavailable", () => {
    const hass = cardHass({ "binary_sensor.office_aloe_needs_water": ok, "binary_sensor.office_aloe_sensor_stale": staleSensor({}), "sensor.office_aloe_temperature": unavailable("sensor.office_aloe_temperature"), "binary_sensor.office_aloe_temperature_stress": unavailable("binary_sensor.office_aloe_temperature_stress") });
    const plant = view(hass);
    expect(plant.overview).toMatchObject({ status: "healthy", problems: [] });
    expect(plant.overview.roles.temperature).toBeUndefined();
  });
  it("ignore a malformed attribute", () => {
    const hass = cardHass({ "binary_sensor.office_aloe_needs_water": ok, "binary_sensor.office_aloe_sensor_stale": { ...staleSensor({}), attributes: { sources: 1, input_problems: ["temperature"] } } });
    expect(view(hass).overview).toMatchObject({ status: "healthy", problems: [] });
  });
});
