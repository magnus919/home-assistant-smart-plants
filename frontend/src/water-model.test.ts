import { describe, expect, it } from "vitest";
import { createLocalizer, ENGLISH } from "./localize.js";
import type { CareEvent, HAState, PlantPlacement, PlantRecord } from "./types.js";
import { lastWatering, wateredText } from "./overview-model.js";
import { sample } from "./test-helpers.js";
import { amountText, foldedDays, foldedSum, historyItems, irrigationItems, irrigationTitle, isIrrigation, isRainSensor, onSinceText, plantSensorIds, previewWeek, rainSum, rainTitle, reachesPlant, recentDays, runSoilText, soilText, validIrrigationCheck, validPlantRise, validRainCheck, validWaterDay, validWaterHistory, validWaterSource } from "./water-model.js";
import type { IrrigationDay, IrrigationRun, RainDay, UnclearRise, WaterHistory, WaterSource } from "./water-model.js";

const day = (date: string, amount: number | null = 5, part: Partial<RainDay> = {}): RainDay => ({ date, amount_mm: amount, estimated: false, late: false, running: false, moisture_before: null, moisture_after: null, rise_id: null, record_ids: [`r-${date}`], ...part });
const care = (id: string, at: string): CareEvent => ({ id, kind: "watering", occurred_at: at, local_date: at.slice(0, 10), created_at: at, updated_at: at, provenance: "manual", task_id: null, schema_version: 2, payload: { note: null } }) as unknown as CareEvent;
const rise = (id: string, at: string, date = at.slice(0, 10)): UnclearRise => ({ id, at, date, reason: "after_rain", moisture_before: 20, moisture_after: 40 });
const history = (part: Partial<WaterHistory>): WaterHistory => ({ rain: [], irrigation: [], unclear: [], logged_event_ids: [], causes: [], ...part });
const source = (part: Partial<WaterSource> = {}): WaterSource => ({ id: "s1", kind: "rain", name: null, reading: "counter", entity_id: "sensor.mock_rain", plant_mode: "except", plant_ids: [], has_data: true, no_data_since: null, missing: false, last_rain: null, irrigation: null, ...part });
const placed = (mode: string, rain_exposure: string | null = null, id = "p1"): PlantRecord => ({ ...sample, id, placement: { mode, exposure: null, rain_exposure, container: true } as unknown as PlantPlacement });
const ids = (items: ReturnType<typeof historyItems>) => items.map(item => item.type === "days" ? `days:${item.days.map(d => d.date.slice(8)).join(",")}` : `${item.type}:${item.id}`);

describe("rain in the care history", () => {
  it("leaves a history without rain alone", () => {
    const events = [care("b", "2026-06-10T08:00:00+00:00"), care("a", "2026-06-09T08:00:00+00:00")];
    expect(ids(historyItems(events, null, "2026-06-12", "UTC"))).toEqual(["care:b", "care:a"]);
    expect(ids(historyItems(events, history({}), "2026-06-12", "UTC"))).toEqual(["care:b", "care:a"]);
  });
  it("puts a rainy week on one line, apart from today", () => {
    const rain = ["12", "11", "10", "08", "07"].map(d => day(`2026-06-${d}`));
    expect(ids(historyItems([], history({ rain }), "2026-06-12", "UTC"))).toEqual(["rain:rain-2026-06-12", "days:11,10,08,07"]);
  });
  it("keeps days with care or a question apart, and rain last within its day", () => {
    const rain = ["10", "09", "08", "07", "06"].map(d => day(`2026-06-${d}`));
    const items = historyItems([care("w", "2026-06-08T06:00:00+00:00")], history({ rain, unclear: [rise("u", "2026-06-08T20:00:00Z")] }), "2026-06-12", "UTC");
    expect(ids(items)).toEqual(["days:10,09", "unclear:u", "care:w", "rain:rain-2026-06-08", "days:07,06"]);
  });
  it("starts a new line with each month", () => {
    const rain = ["2026-07-02", "2026-07-01", "2026-06-30", "2026-06-29"].map(d => day(d));
    expect(ids(historyItems([], history({ rain }), "2026-07-12", "UTC"))).toEqual(["days:02,01", "days:30,29"]);
  });
  it("uses the day in Home Assistant's time zone", () => {
    // 23:30 UTC is already the 11th in Berlin.
    const items = historyItems([care("w", "2026-06-10T23:30:00+00:00")], history({ rain: [day("2026-06-11"), day("2026-06-10")] }), "2026-06-12", "Europe/Berlin");
    expect(ids(items)).toEqual(["care:w", "rain:rain-2026-06-11", "rain:rain-2026-06-10"]);
  });
  it("sums up the last 30 days and counts days without an amount", () => {
    const water = history({ rain: [day("2026-06-30", 10), day("2026-06-01", 4), day("2026-05-31", 7)] });
    expect(recentDays(water.rain, "2026-06-30").map(d => d.date)).toEqual(["2026-06-30", "2026-06-01"]);
    expect(rainSum(ENGLISH, recentDays(water.rain, "2026-06-30"))).toBe("2 rainy days, 14\u00a0mm");
    expect(rainSum(ENGLISH, [day("2026-06-30", null)])).toBe("1 rainy day");
    expect(rainSum(ENGLISH, [day("2026-06-30", null), day("2026-06-29", 3)])).toBe("2 rainy days, 3\u00a0mm");
  });
});

describe("rain texts", () => {
  it("uses the unit and number format of Home Assistant", () => {
    const inch = createLocalizer({ language: "en", config: { unit_system: { accumulated_precipitation: "in" } } } as never);
    const de = createLocalizer({ language: "de" });
    expect(amountText(ENGLISH, 12.4)).toBe("12\u00a0mm"); expect(amountText(de, 4.25)).toBe("4,3\u00a0mm");
    expect(amountText(inch, 12.7)).toBe("0.5\u00a0in"); expect(amountText(inch, 1.7)).toBe("0.07\u00a0in");
  });
  it("names rain without an amount, about an amount, and the soil only with a value from after it", () => {
    expect(rainTitle(ENGLISH, day("2026-06-10", null))).toBe("Rain");
    expect(rainTitle(ENGLISH, day("2026-06-10", 4))).toBe("Rain 4\u00a0mm");
    expect(rainTitle(ENGLISH, day("2026-06-10", 4, { estimated: true }))).toBe("Rain about 4\u00a0mm");
    expect(soilText(ENGLISH, 22.4, 48.2)).toBe("Soil 22 → 48%"); expect(soilText(ENGLISH, null, 48)).toBe("Soil 48%"); expect(soilText(ENGLISH, 22, null)).toBeNull();
  });
  it("lists the last seven days, oldest first", () => {
    const week = previewWeek([{ date: "2026-03-01", amount_mm: 2, estimated: false }, { date: "2026-02-20", amount_mm: 9, estimated: false }], "2026-03-02");
    expect(week.map(d => d.date)).toEqual(["2026-02-24", "2026-02-25", "2026-02-26", "2026-02-27", "2026-02-28", "2026-03-01", "2026-03-02"]);
    expect(week.filter(d => d.rain).map(d => d.date)).toEqual(["2026-03-01"]);
  });
});

describe("which sensors and plants", () => {
  it("suggests rain sensors, but never a tray, leak or soil sensor of a plant", () => {
    const entity = (entity_id: string, device_class?: string): HAState => ({ entity_id, state: "1", attributes: device_class ? { device_class } : {} }) as HAState;
    const plant = { ...sample, roles: { water_presence: { sources: [{ entity_id: "binary_sensor.mock_tray" }] }, moisture: { sources: [{ entity_id: "sensor.mock_soil" }] } } } as unknown as PlantRecord;
    const taken = plantSensorIds([plant, { ...sample, roles: undefined } as unknown as PlantRecord]);
    expect([...taken]).toEqual(["binary_sensor.mock_tray", "sensor.mock_soil"]);
    expect(isRainSensor(entity("binary_sensor.mock_tray", "moisture"), taken)).toBe(false);
    expect(isRainSensor(entity("binary_sensor.mock_rain", "moisture"), taken)).toBe(true);
    expect(isRainSensor(entity("sensor.mock_rain", "precipitation"), taken)).toBe(true);
    expect(isRainSensor(entity("sensor.mock_rate", "precipitation_intensity"), taken)).toBe(true);
    // A soil sensor, a number that isn't rain, and another domain.
    expect(isRainSensor(entity("sensor.mock_other_soil", "moisture"), taken)).toBe(false);
    expect(isRainSensor(entity("sensor.mock_plain"), taken)).toBe(false);
    expect(isRainSensor(entity("number.mock_rain", "precipitation"), taken)).toBe(false);
  });
  it("reaches only plants in the open that the sensor counts for", () => {
    expect(reachesPlant(source(), placed("outdoor"))).toBe(true);
    expect(reachesPlant(source(), placed("outdoor", "none"))).toBe(false);
    expect(reachesPlant(source(), placed("balcony"))).toBe(false);
    expect(reachesPlant(source(), placed("indoor"))).toBe(false);
    expect(reachesPlant(source({ plant_ids: ["p1"] }), placed("outdoor"))).toBe(false);
    expect(reachesPlant(source({ plant_mode: "only", plant_ids: ["p1"] }), placed("outdoor"))).toBe(true);
    expect(reachesPlant(undefined, placed("outdoor"))).toBe(false);
  });
});

describe("replies", () => {
  it("rejects malformed ones", () => {
    expect(validWaterSource(source())).toBe(true); expect(validWaterSource({ ...source(), plant_mode: "all" })).toBe(false); expect(validWaterSource({ ...source(), last_rain: { date: "soon", amount_mm: 1 } })).toBe(false);
    expect(validRainCheck({ error: null, reading: "counter", question: null, days: [{ date: "2026-06-10", amount_mm: 1, estimated: false }] })).toBe(true);
    expect(validRainCheck({ error: null, reading: "counter", question: null, days: [{ date: "2026-06-10", amount_mm: -1 }] })).toBe(false);
    expect(validWaterHistory(history({ rain: [day("2026-06-10")], unclear: [rise("u", "2026-06-10T10:00:00Z")] }))).toBe(true);
    expect(validWaterHistory(history({ unclear: [{ ...rise("u", "2026-06-10T10:00:00Z"), at: "later" }] }))).toBe(false);
    expect(validWaterHistory({ ...history({}), rain: null })).toBe(false);
  });
});

const run = (at: string, part: Partial<IrrigationRun> = {}): IrrigationRun => ({ id: `run-${at}`, start: at, end: at, minutes: 20, running: false, open_end: false, long_run: false, moisture_before: null, moisture_after: null, raised: false, still_dry: false, logged: false, notes: [], ...part });
const runs = (date: string, part: Partial<IrrigationDay> = {}): IrrigationDay => ({ date, source_id: "s1", name: "Drip line", runs: [run(`${date}T04:00:00Z`)], ...part });
const kinds = (items: ReturnType<typeof historyItems>) => items.map(item => item.type === "days" ? `days:${item.days.length}+${item.irrigation.length}` : `${item.type}:${item.id}`);

describe("irrigation in the care history", () => {
  it("shows today's runs one by one and older days in one line each", () => {
    const today = runs("2026-06-12", { runs: [run("2026-06-12T16:00:00Z"), run("2026-06-12T04:00:00Z")] });
    const before = runs("2026-06-11", { runs: [run("2026-06-11T16:00:00Z"), run("2026-06-11T04:00:00Z")] });
    expect(irrigationItems([today, before], "2026-06-12").map(item => [item.id, item.day.runs.length])).toEqual([["run-run-2026-06-12T16:00:00Z", 1], ["run-run-2026-06-12T04:00:00Z", 1], ["irrigation-s1-2026-06-11", 2]]);
  });
  it("folds days with nothing but water, rain included", () => {
    const irrigation = ["2026-06-11", "2026-06-10", "2026-06-09"].map(date => runs(date));
    const items = historyItems([], history({ irrigation, rain: [day("2026-06-10", 14)] }), "2026-06-12", "UTC");
    expect(kinds(items)).toEqual(["days:1+3"]);
    expect(foldedSum(ENGLISH, [day("2026-06-10", 14)], irrigation)).toBe("1 rainy day, 14\u00a0mm · Irrigation 3×");
    expect(foldedDays([day("2026-06-10", 14)], irrigation).map(item => item.id)).toEqual(["irrigation-s1-2026-06-11", "irrigation-s1-2026-06-10", "rain-2026-06-10", "irrigation-s1-2026-06-09"]);
  });
  it("doesn't fold a single day with rain and a run", () => {
    expect(kinds(historyItems([], history({ irrigation: [runs("2026-06-10")], rain: [day("2026-06-10")] }), "2026-06-12", "UTC"))).toEqual(["irrigation:irrigation-s1-2026-06-10", "rain:rain-2026-06-10"]);
  });
  it.each([{ long_run: true }, { still_dry: true }, { running: true }])("keeps a run in sight that needs a look: %o", part => {
    const irrigation = [runs("2026-06-11"), runs("2026-06-10", { runs: [run("2026-06-10T04:00:00Z", part)] }), runs("2026-06-09"), runs("2026-06-08")];
    expect(kinds(historyItems([], history({ irrigation }), "2026-06-12", "UTC"))).toEqual(["irrigation:irrigation-s1-2026-06-11", "irrigation:irrigation-s1-2026-06-10", "days:0+2"]);
  });
  it("puts an entry an automation logged on the line of its run", () => {
    const water = history({ irrigation: [runs("2026-06-11"), runs("2026-06-10")], logged_event_ids: ["auto"] });
    const events = [care("auto", "2026-06-11T04:25:00+00:00"), care("hand", "2026-06-09T08:00:00+00:00")];
    expect(kinds(historyItems(events, water, "2026-06-12", "UTC"))).toEqual(["days:0+2", "care:hand"]);
  });
  it("words runs and the soil after them", () => {
    expect(irrigationTitle(ENGLISH, 1, 20)).toBe("Irrigation, 20 min");
    expect(irrigationTitle(ENGLISH, 3, 60)).toBe("Irrigation 3×, 60 min");
    expect(irrigationTitle(ENGLISH, 1, 840)).toBe("Irrigation, 14 hr");
    expect(irrigationTitle(ENGLISH, 1, 0)).toBe("Irrigation");
    expect(runSoilText(ENGLISH, run("2026-06-10T04:00:00Z"))).toBeNull();
    expect(runSoilText(ENGLISH, run("2026-06-10T04:00:00Z", { moisture_before: 22, moisture_after: 48, raised: true }))).toBe("Soil 22 → 48%");
    expect(runSoilText(ENGLISH, run("2026-06-10T04:00:00Z", { moisture_before: 18, moisture_after: 18 }))).toBe("Soil 18% afterwards");
    expect(onSinceText(ENGLISH, "2026-06-10T04:00:00Z", Date.parse("2026-06-13T05:00:00Z"))).toBe("On for 3 days. Is this the switch for the automation?");
    expect(onSinceText(ENGLISH, "2026-06-10T04:00:00Z", Date.parse("2026-06-10T18:30:00Z"))).toBe("On for 14 hours. Is this the switch for the automation?");
  });
  it("offers valves for water, switches and running sensors", () => {
    const entity = (entity_id: string, device_class?: string): HAState => ({ entity_id, state: "off", attributes: device_class ? { device_class } : {} }) as unknown as HAState;
    const fits = (state: HAState) => isIrrigation(state, new Set(["switch.mock_taken"]));
    expect([entity("valve.mock_a", "water"), entity("valve.mock_a"), entity("switch.mock_a", "outlet"), entity("binary_sensor.mock_a", "running"), entity("binary_sensor.mock_a")].every(fits)).toBe(true);
    expect([entity("valve.mock_a", "gas"), entity("switch.mock_taken"), entity("binary_sensor.mock_a", "door"), entity("light.mock_a")].some(fits)).toBe(false);
  });
  it("checks what the backend sends", () => {
    const good = history({ irrigation: [runs("2026-06-10")] });
    expect(validWaterHistory(good)).toBe(true);
    expect(validWaterHistory({ ...good, irrigation: [runs("2026-06-10", { runs: [] })] })).toBe(false);
    expect(validWaterHistory({ ...good, irrigation: [runs("2026-06-10", { runs: [run("soon")] })] })).toBe(false);
    const irrigation = { on_since: null, long_run: false, last_run: { start: "2026-06-10T04:00:00Z", minutes: 20 } };
    expect(validWaterSource(source({ irrigation }))).toBe(true);
    expect(validWaterSource(source({ irrigation: { ...irrigation, on_since: "soon" } }))).toBe(false);
    const check = { error: null, on_since: null, long_run: false, runs: 0, last_run: null, logged_plant_ids: [] };
    expect(validIrrigationCheck(check)).toBe(true);
    expect(validIrrigationCheck({ ...check, logged_plant_ids: null })).toBe(false);
    expect(validPlantRise({ ...rise("u", "2026-06-08T20:00:00Z"), plant_id: "p", causes: ["irrigation"] })).toBe(true);
    expect(validPlantRise(rise("u", "2026-06-08T20:00:00Z"))).toBe(false);
    const water = { id: "irrigation-s1-2026-06-10", kind: "irrigation", date: "2026-06-10", at: "2026-06-10T04:00:00Z", amount_mm: null, estimated: false, name: "Drip line", runs: 2, long_run: false, minutes: 40, plant_ids: ["p"] };
    expect(validWaterDay(water)).toBe(true);
    expect(validWaterDay({ ...water, kind: "dew" })).toBe(false);
    expect(validWaterDay({ ...water, long_run: undefined })).toBe(false);
  });
});

describe("last watered", () => {
  const now = Date.parse("2026-06-12T12:00:00Z");
  it("is the later of a watering and a run, and says which", () => {
    const run = { at: "2026-06-12T09:00:00Z", name: "Drip line" };
    expect(lastWatering(undefined)).toEqual({ at: null, irrigation: false });
    expect(lastWatering({ last_watered_at: "2026-06-11T09:00:00Z" })).toEqual({ at: "2026-06-11T09:00:00Z", irrigation: false });
    expect(lastWatering({ last_watered_at: "2026-06-11T09:00:00Z", last_irrigation: run })).toEqual({ at: run.at, irrigation: true });
    expect(lastWatering({ last_watered_at: null, last_irrigation: run }).irrigation).toBe(true);
    expect(lastWatering({ last_watered_at: "2026-06-12T10:00:00Z", last_irrigation: run }).irrigation).toBe(false);
    expect(wateredText(ENGLISH, run.at, now, true)).toBe("Watered 3 hours ago (irrigation)");
    expect(wateredText(ENGLISH, run.at, now)).not.toContain("irrigation");
  });
});
