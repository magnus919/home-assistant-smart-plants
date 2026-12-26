// Synthetic public HA surface only. The sole application import is the packaged
// production ESM artifact, never Vite source or component implementations.
const copy = value => structuredClone(value);
const now = "2026-09-13T12:00:00Z";
const uuid = n => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const attribution = "OpenPlantBook (https://open.plantbook.io/)";
const snapshot = {
  provider: "openplantbook", provider_id: "aloe vera", provider_ref: "aloe vera",
  fetched_at: now, locale: "en", source_status: "provider", attribution,
  common_name: "Aloe vera", latin_name: "Aloe vera", category: "Succulent",
  confidence: null, care_text: { watering: "Allow soil to dry between watering." },
  field_sources: Object.fromEntries(["common_name", "latin_name", "category", "watering", "moisture_min", "moisture_max"].map(k => [k, attribution])),
  threshold_defaults: { moisture: { min: 20, max: 60 } },
};
const defaults = (provider = false) => Object.fromEntries(Object.entries({ min: 15, target: 35, max: 55 }).map(([k, value]) => {
  const imported = provider && snapshot.threshold_defaults.moisture[k];
  return [k, { value: imported || value, source: imported ? "provider" : "builtin", provider: imported ? "openplantbook" : null, provider_ref: imported ? "aloe vera" : null }];
}));
const moisture = () => ({ sources: [], primary_entity_id: null, aggregation: "primary", stale_after_seconds: 86400, threshold_defaults: defaults(), threshold_overrides: { min: null, target: null, max: null } });
// Stored plants mirror backend storage: only roles.moisture until another role
// is configured. Responses go through view(), mirroring PlantRecord.as_view(),
// which fills each unconfigured source role with its registered default. These
// defaults are a copy of tests/fixtures/plant_view_role_defaults.json (asserted
// against the backend in pytest and against this copy in panel.spec.ts).
const roleDefaults = {"water_presence":{"sources":[],"expected_state":null},"temperature":{"sources":[],"primary_entity_id":null,"aggregation":"average","stale_after_seconds":86400,"stress_threshold_overrides":{"cold_threshold_celsius":null,"cold_clear_celsius":null,"hot_threshold_celsius":null,"hot_clear_celsius":null},"species_defaults":{}},"humidity":{"sources":[],"primary_entity_id":null,"aggregation":"average","stale_after_seconds":86400,"stress_threshold_overrides":{"dry_threshold_percent":null,"dry_clear_percent":null,"damp_threshold_percent":null,"damp_clear_percent":null},"species_defaults":{}},"illuminance":{"sources":[],"primary_entity_id":null,"aggregation":"primary","stale_after_seconds":86400,"stress_threshold_overrides":{"target_lux":null,"clear_lux":null}},"battery":{"sources":[],"primary_entity_id":null,"aggregation":"min","stale_after_seconds":604800,"stress_threshold_overrides":{"threshold_percent":null,"clear_percent":null}},"conductivity":{"sources":[],"primary_entity_id":null,"aggregation":"primary","stale_after_seconds":86400,"stress_threshold_overrides":{"low_threshold_micro_siemens_per_cm":null,"low_clear_micro_siemens_per_cm":null,"high_threshold_micro_siemens_per_cm":null,"high_clear_micro_siemens_per_cm":null}},"soil_temperature":{"sources":[],"primary_entity_id":null,"aggregation":"primary","stale_after_seconds":86400,"stress_threshold_overrides":{"cold_threshold_celsius":null,"cold_clear_celsius":null,"hot_threshold_celsius":null,"hot_clear_celsius":null}},"co2":{"sources":[],"primary_entity_id":null,"aggregation":"average","stale_after_seconds":86400,"stress_threshold_overrides":{"threshold_ppm":null,"clear_ppm":null}}};
const roleConfig = (p, role) => copy(p.roles[role] ?? roleDefaults[role]);
const view = p => ({ ...copy(p), roles: { ...copy(roleDefaults), ...copy(p.roles) } });
const viewResult = result => {
  if (!result || typeof result !== "object") return result;
  if (result.plant) return { ...result, plant: view(result.plant) };
  // Overview entries are not plant records and keep their own shape.
  if (Array.isArray(result.plants) && !result.plants.some(p => "plant_id" in p)) return { ...result, plants: result.plants.map(view) };
  return result;
};
const plant = (n, name, changes = {}) => ({ id: uuid(n), revision: 1, name, created_at: now, lifecycle_state: "active", acquired_at: null, species: null, placement: null, tags: [], category: null, image: null, care_events: [], care_tasks: [], rest_period: null, roles: { moisture: moisture() }, ...changes });
const entity = (n, id) => ({ id: uuid(n), entity_id: id, device_id: null, unique_id: `synthetic-${n}`, platform: "mock" });
const sensor = (id, value, attributes) => ({ entity_id: id, state: value, attributes, last_updated: now });
const unavailable = { computed_percent: null, health_score: null, needs_water: null, too_wet: null, sensor_stale: false, computed_available: false, reasons: ["No valid primary moisture source."] };
const state = {
  plants: [], messages: [], requests: [], unexpected: [], timelineRequests: [], timelineFail: 0,
  areas: [{ area_id: "office", name: "Office" }, { area_id: "garden", name: "Garden" }],
  // Office sensors carry their own area, as Home Assistant's entity registry reports it.
  entities: [{ ...entity(101, "sensor.soil"), area_id: "office" }, entity(102, "sensor.backup"), entity(103, "sensor.metadata_free"), { ...entity(104, "sensor.living_temp"), area_id: "office" }, entity(105, "sensor.pot_battery")],
  devices: [],
  states: [sensor("sensor.soil", "12", { friendly_name: "Soil probe", unit_of_measurement: "%", device_class: "moisture" }), sensor("sensor.backup", "unavailable", { friendly_name: "Backup probe", unit_of_measurement: "%", device_class: "moisture" }), sensor("sensor.metadata_free", "42", { friendly_name: "Metadata-free probe" }), sensor("sensor.living_temp", "21.5", { friendly_name: "Living room temperature", unit_of_measurement: "°C", device_class: "temperature" }), sensor("sensor.pot_battery", "80", { friendly_name: "Pot battery", unit_of_measurement: "%", device_class: "battery" })],
  evaluations: {}, health: {}, statistics: {}, failures: {}, malformed: {}, providerAvailable: true,
  conflictNext: false, loseCreateResponse: false, imageFailure: null,
  blobsCreated: [], blobsRevoked: [], imageSerial: 0,
  // ThumbHash previews by image id, as the plant lists report them, and how
  // many photo downloads ran at once.
  photoMeta: {}, imageInFlight: 0, imageMaxInFlight: 0, imageDelay: 0,
  holdNext: {}, pending: {}, roleDefaults: copy(roleDefaults),
  // Retired plants, newest first, in the shape archive/get returns.
  archived: [],
  // Care photos: limits as panel/info reports them (null: an older backend
  // without photos) and what is known about each photo, by photo id.
  carePhotoLimits: null, carePhotos: {}, carePhotoSerial: 0,
  // The rain sensor and what rain did, by plant id.
  waterSources: [], waterHistory: {},
};
const archivedSummary = r => ({ id: r.id, revision: r.revision, name: r.name, created_at: r.created_at, acquired_at: r.acquired_at, archived_at: r.archived_at, species: r.species, category: r.category, image: r.image, area_name: r.area_name, event_count: r.events.length });
const lifecycleNote = (id, text, at) => ({ schema_version: 2, id, kind: "note", provenance: "manual", task_id: null, occurred_at: at, local_date: at.slice(0, 10), created_at: at, updated_at: at, payload: { text } });
// Deliberately allow an already-admitted response to arrive after disconnect or
// abort, exercising the production component's generation checks as well.
async function hold(key, response) {
  if (state.holdNext[key]) {
    delete state.holdNext[key];
    await new Promise(resolve => { state.pending[key] = resolve; });
  }
  return response;
}
state.release = key => { const resolve = state.pending[key]; delete state.pending[key]; resolve?.(); };
const listeners = new Map();
state.emit = event => { for (const callback of listeners.get(event) ?? []) callback({ event_type: event }); };
const listen = (event, cb) => { if (!listeners.has(event)) listeners.set(event, new Set()); listeners.get(event).add(cb); };
const find = id => state.plants.find(p => p.id === id);
const revise = (p, changes) => { Object.assign(p, copy(changes), { revision: p.revision + 1 }); return copy(p); };
const deviceFor = (p, area = null) => ({ id: `device-${p.id}`, area_id: area, identifiers: [["smart_plants", p.id]], name_by_user: null });
state.seed = () => {
  state.plants = [
    plant(1, "Office Aloe", { category: "Succulent", tags: ["sunny", "office"], species: { provider: "openplantbook", snapshot: copy(snapshot) }, placement: { mode: "indoor", exposure: "partial_sun", rain_exposure: "none", container: true } }),
    plant(2, "Garden Fern", { category: "Fern", tags: ["shade"], placement: { mode: "outdoor", exposure: "shade", rain_exposure: "full", container: false } }),
    plant(3, "Resting Cactus", { lifecycle_state: "disabled", category: "Succulent", tags: ["sunny"] }),
  ];
  state.plants[0].roles.moisture = { ...moisture(), sources: [{ entity_id: "sensor.soil", registry_id: uuid(101) }], primary_entity_id: "sensor.soil", threshold_defaults: defaults(true) };
  state.plants[1].roles.moisture.sources = [{ entity_id: "sensor.removed", registry_id: uuid(199) }];
  state.devices = state.plants.map((p, i) => deviceFor(p, i === 0 ? "office" : "garden"));
  state.evaluations[uuid(1)] = { computed_percent: 12, health_score: 30, needs_water: true, too_wet: false, sensor_stale: false, computed_available: true, reasons: ["Primary moisture is below the minimum."] };
  state.evaluations[uuid(2)] = { ...unavailable, sensor_stale: true, reasons: ["Assigned registered source is missing."] };
};
// Opt-in recorder history for the first plant: its own moisture sensor and a
// week of hourly statistics ending now, with a watering 150 hours ago followed
// by a steady drop to the current 40 %.
state.seedHistory = () => {
  const p = state.plants[0], entityId = "sensor.office_aloe_soil_moisture", hour = 3600000, end = Date.now();
  state.entities.push({ id: uuid(600), entity_id: entityId, device_id: `device-${p.id}`, unique_id: `smart_plants:${p.id}:moisture`, platform: "smart_plants" });
  state.states.push(sensor(entityId, "12", { friendly_name: "Office Aloe Soil moisture", unit_of_measurement: "%", device_class: "moisture" }));
  state.evaluations[p.id] = { computed_percent: 40, health_score: 90, needs_water: false, too_wet: false, sensor_stale: false, computed_available: true, reasons: [] };
  state.statistics[entityId] = period => period !== "hour" ? [] : Array.from({ length: 168 }, (_, i) => {
    const ago = 168 - i, mean = ago > 150 ? 24 - (168 - ago) * 0.2 : 58 - (150 - ago) * 0.12;
    return { start: end - ago * hour, end: end - (ago - 1) * hour, mean, min: mean - 0.6, max: mean + 0.6 };
  });
  const occurred = new Date(end - 150.5 * hour).toISOString().replace(/\.\d+Z$/, "+00:00");
  p.care_events.push({ schema_version: 2, id: uuid(950), kind: "watering", provenance: "manual", task_id: null, occurred_at: occurred, local_date: occurred.slice(0, 10), created_at: now, updated_at: now, payload: { note: null } });
};
// Register the seven non-moisture problem binaries against one dedicated
// diagnostics plant. Attribute keys mirror the backend diagnostics attributes
// so the panel resolves effective thresholds without a live evaluator. Opt-in
// for a11y-only specs; leaves existing tests undisturbed.
state.seedDiagnostics = () => {
  const diag = plant(50, "Diagnostics Plant", { category: "Test", placement: { mode: "indoor", exposure: "partial_sun", rain_exposure: "none", container: true } });
  if (params.has("fahrenheit")) {
    for (const role of ["temperature", "soil_temperature"]) {
      diag.roles[role] = { ...copy(roleDefaults[role]), stress_threshold_overrides: { cold_threshold_celsius: 10.3, cold_clear_celsius: 12, hot_clear_celsius: 32, hot_threshold_celsius: 35 } };
    }
  }
  state.plants.push(diag);
  state.devices.push(deviceFor(diag, "office"));
  state.evaluations[diag.id] = { ...unavailable, reasons: ["No moisture source is assigned for this plant."] };
  // Synthetic composite: temperature + humidity currently included; a couple
  // more configured-but-unavailable roles to exercise the split list.
  // Battery is not a composite contributor (device health); it is absent from
  // contributors/configured. illuminance is configured-but-unavailable here.
  state.health[diag.id] = { health_score: 78, available: true, confidence: 2 / 3, confidence_label: "medium", contributors: ["temperature", "humidity"], configured: ["temperature", "humidity", "illuminance"], reasons: [] };
  const binaries = [
    ["temperature_stress", "off", { cold_threshold_celsius: 10.0, cold_clear_celsius: 12.0, hot_clear_celsius: 32.0, hot_threshold_celsius: 35.0, reason: "Temperature within normal range." }],
    ["humidity_stress", "off", { dry_threshold_percent: 25.0, dry_clear_percent: 30.0, damp_clear_percent: 80.0, damp_threshold_percent: 85.0, reason: "Humidity within normal range." }],
    ["soil_temperature_stress", "off", { cold_threshold_celsius: 10.0, cold_clear_celsius: 12.0, hot_clear_celsius: 32.0, hot_threshold_celsius: 35.0, reason: "Soil temperature within normal range." }],
    ["co2_stress", "off", { threshold_ppm: 5000, clear_ppm: 4000, reason: "CO2 within normal range." }],
    ["low_light", "off", { target_lux: 500.0, clear_lux: 700.0, reason: "Daytime illuminance above target." }],
    ["low_battery", "off", { threshold_percent: 20, clear_percent: 25, reason: "Battery above low threshold." }],
    ["conductivity_stress", "off", { low_threshold_micro_siemens_per_cm: 350.0, low_clear_micro_siemens_per_cm: 500.0, high_clear_micro_siemens_per_cm: 1800.0, high_threshold_micro_siemens_per_cm: 2000.0, reason: "Conductivity within normal range." }],
  ];
  binaries.forEach(([role, value, attrs], i) => {
    const eid = `binary_sensor.diagnostics_${role}`;
    state.entities.push({ id: uuid(700 + i), entity_id: eid, device_id: `device-${diag.id}`, unique_id: `smart_plants:${diag.id}:${role}`, platform: "smart_plants" });
    state.states.push({ entity_id: eid, state: value, attributes: { friendly_name: `Diagnostics ${role}`, ...attrs }, last_updated: now });
  });
};
// Opt-in care plan for the first plant: a Fertilize task that was never done
// (due today), a pest check done three days ago and a yearly pruning task,
// plus the registry entries of their entities for the Automate sheet.
const taskId = n => `${String(n).padStart(32, "0")}`;
const today = () => new Date().toISOString().slice(0, 10);
state.seedCare = () => {
  const p = state.plants[0];
  const done = new Date(Date.now() - 3 * 86400000).toISOString().replace(/\.\d+Z$/, "Z");
  const task = (n, type, schedule, changes = {}) => ({ id: taskId(n), type, name: null, schedule, instructions: null, baseline_done_on: null, last_done_at: null, last_skipped_on: null, created_on: today(), ...changes });
  p.care_tasks = [
    task(1, "fertilize", { kind: "interval", every: 4, unit: "weeks", growing_season_only: true }),
    task(2, "pests", { kind: "interval", every: 2, unit: "weeks", growing_season_only: false }, { last_done_at: done }),
    task(3, "prune", { kind: "yearly", start_month: 3, end_month: 4 }),
  ];
  const registry = (n, entityId, uniqueId) => state.entities.push({ id: uuid(n), entity_id: entityId, device_id: `device-${p.id}`, unique_id: `smart_plants:${p.id}:${uniqueId}`, platform: "smart_plants" });
  registry(610, "binary_sensor.office_aloe_fertilize", `care_task:${taskId(1)}:due`);
  registry(611, "sensor.office_aloe_fertilize_next_due", `care_task:${taskId(1)}:next`);
  registry(612, "binary_sensor.office_aloe_care_due", "care_due");
};
// Opt-in reading setup for the first plant: a balcony temperature sensor on
// its temperature role (9 °C, or 3 °C with `cold`), an OpenPlantBook minimum
// of 5 °C and a Fahrenheit sensor to pick as another sensor. `winter` adds a
// Winter protection task due below 5 °C.
state.seedReading = (cold = false, winter = false) => {
  const p = state.plants[0];
  p.roles.temperature = { ...copy(roleDefaults.temperature), sources: [{ entity_id: "sensor.balcony_temp", registry_id: uuid(106) }] };
  state.entities.push(entity(106, "sensor.balcony_temp"), entity(107, "sensor.greenhouse_temp"));
  state.states.push(sensor("sensor.balcony_temp", cold ? "3" : "9", { friendly_name: "Balcony temperature", unit_of_measurement: "°C", device_class: "temperature" }),
    sensor("sensor.greenhouse_temp", "48.2", { friendly_name: "Greenhouse thermometer", unit_of_measurement: "°F", device_class: "temperature" }));
  const snap = p.species.snapshot;
  snap.min_temperature = 5; snap.field_sources = { ...snap.field_sources, min_temperature: attribution };
  if (!winter) return;
  p.care_tasks = [{ id: taskId(4), type: "winter_protection", name: null, schedule: { kind: "reading", source: { role: "temperature" }, condition: "below", value: 5, unit: "°C", for_minutes: 0, reset_value: null },
    instructions: null, baseline_done_on: null, last_done_at: null, last_skipped_on: null, created_on: today() }];
  const registry = (n, entityId, uniqueId) => state.entities.push({ id: uuid(n), entity_id: entityId, device_id: `device-${p.id}`, unique_id: `smart_plants:${p.id}:${uniqueId}`, platform: "smart_plants" });
  registry(613, "binary_sensor.office_aloe_winter_protection", `care_task:${taskId(4)}:due`);
  registry(612, "binary_sensor.office_aloe_care_due", "care_due");
};
// Opt-in forecast setup for the first plant: no temperature sensor, an
// OpenPlantBook minimum of 5 °C and a synthetic weather entity whose forecast
// low and high for the look-ahead are 1 °C and 9 °C. `frost` adds a Winter
// protection task on the forecast low; `short` makes the forecast end after
// 18 hours.
state.seedForecast = (frost = false, short = false) => {
  const p = state.plants[0];
  state.states.push({ entity_id: "weather.mock_home", state: "cloudy", attributes: { friendly_name: "Home", temperature: 8, temperature_unit: "°C", supported_features: 3 }, last_updated: now });
  state.forecast = { low: 1, high: 9, hours: short ? 18 : null };
  const snap = p.species.snapshot;
  snap.min_temperature = 5; snap.field_sources = { ...snap.field_sources, min_temperature: attribution };
  if (!frost) return;
  p.care_tasks = [{ id: taskId(4), type: "winter_protection", name: null, schedule: { kind: "reading", source: { forecast: { entity_id: "weather.mock_home", reading: "low", hours: 24 } }, condition: "below", value: 2, unit: "°C", for_minutes: 0, reset_value: 5 },
    instructions: null, baseline_done_on: null, last_done_at: null, last_skipped_on: null, created_on: today() }];
};
// The current value of a reading task's source: the role's first sensor, the
// sensor itself or the weather entity's forecast, as a number, else null.
function sourceValue(p, source) {
  if (source.forecast) return state.forecast && state.states.some(s => s.entity_id === source.forecast.entity_id) ? state.forecast[source.forecast.reading] : null;
  const entityId = source.role ? p.roles[source.role]?.sources?.[0]?.entity_id : source.entity_id;
  const raw = state.states.find(s => s.entity_id === entityId)?.state;
  if (source.role === "water_presence") return raw === "on" ? "wet" : raw === "off" ? "dry" : null;
  const value = raw === undefined || raw.trim() === "" ? NaN : Number(raw);
  return Number.isFinite(value) ? value : null;
}
// A stand-in for the reading engine: due while the reading is on the due side,
// waiting after Done until it is back past the value (no "only after" delay).
function readingStateOf(p, task, base) {
  const { condition, value, reset_value: reset, unit } = task.schedule;
  const reading = sourceValue(p, task.schedule.source);
  const forecast = task.schedule.source.forecast;
  const until = forecast && reading !== null ? new Date(Date.now() + (state.forecast.hours ?? forecast.hours) * 3600000).toISOString() : null;
  const extra = { next_due: null, days: null, reading, unit, due_since: null, due_at: null, forecast: forecast?.reading ?? null, forecast_until: until };
  if (reading === null) return { ...base, ...extra, status: "no_reading", is_due: false };
  const dueSide = typeof reading === "string" ? condition === `is_${reading}` : condition === "below" ? reading < value : reading > value;
  const safe = typeof reading === "string" ? !dueSide : condition === "below" ? reading > (reset ?? value) : reading < (reset ?? value);
  if (task.last_done_at && !safe) return { ...base, ...extra, status: "waiting", is_due: false };
  if (dueSide) return { ...base, ...extra, status: "due", is_due: true, due_since: now };
  return { ...base, ...extra, status: "watching", is_due: false };
}
// A small stand-in for the backend schedule engine, enough for the panel's
// chips: never done is due today, then every interval counts from the latest
// Done or Skip; yearly tasks open on the first day of their first month.
const UNIT_DAYS = { days: 1, weeks: 7, months: 30, years: 365 };
const dayDiff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
const restMonths = rest => { const months = []; for (let m = rest.start_month; ; m = m % 12 + 1) { months.push(m); if (m === rest.end_month || months.length === 12) return months; } };
function careStateOf(task, rest, p) {
  const base = { task_id: task.id, type: task.type, name: task.name, window_end: null, resume_on: null, reading: null, unit: null, due_since: null, due_at: null, forecast: null, forecast_until: null };
  if (task.schedule.kind === "reading") return readingStateOf(p, task, base);
  const now = today();
  if (rest && task.schedule.kind === "interval" && task.schedule.growing_season_only && restMonths(rest).includes(Number(now.slice(5, 7)))) {
    const resume = rest.end_month % 12 + 1; const year = Number(now.slice(0, 4)) + (resume > Number(now.slice(5, 7)) ? 0 : 1);
    const date = `${year}-${String(resume).padStart(2, "0")}-01`;
    return { ...base, status: "resting", is_due: false, next_due: date, days: null, resume_on: date };
  }
  if (task.schedule.kind === "yearly") {
    const year = Number(now.slice(0, 4)); const start = `${year}-${String(task.schedule.start_month).padStart(2, "0")}-01`;
    const next = start > now ? start : `${year + 1}${start.slice(4)}`;
    return { ...base, status: "scheduled", is_due: false, next_due: next, days: dayDiff(next, now) };
  }
  const anchors = [task.last_done_at?.slice(0, 10), task.last_skipped_on, task.baseline_done_on].filter(Boolean).sort();
  const anchor = anchors.at(-1);
  if (!anchor) return { ...base, status: "due", is_due: true, next_due: task.created_on, days: null };
  const next = new Date(Date.parse(anchor) + task.schedule.every * UNIT_DAYS[task.schedule.unit] * 86400000).toISOString().slice(0, 10);
  const days = dayDiff(next, now);
  if (days > 0) return { ...base, status: "scheduled", is_due: false, next_due: next, days };
  if (days === 0) return { ...base, status: "due", is_due: true, next_due: next, days: null };
  return { ...base, status: "overdue", is_due: true, next_due: next, days: -days };
}
// Mirrors the backend overview: one status per plant from the same evaluation
// the entities use, plus the moisture reading and the last watering.
// Winter values apply in dormant storage or during the rest period, as the backend decides.
function winterOf(p) {
  if (!p.winter_thresholds) return null;
  const reason = p.placement?.mode === "dormant_storage" ? "dormant_storage" : p.rest_period && restMonths(p.rest_period).includes(Number(today().slice(5, 7))) ? "rest_period" : null;
  return { active: reason !== null, reason, until: null, roles: Object.keys(p.winter_thresholds).sort() };
}
function overviewOf(p) {
  const tray = p.roles.water_presence?.sources[0]?.entity_id;
  const wet = state.states.find(s => s.entity_id === tray)?.state === "on";
  const winter = winterOf(p); const winterTemperature = winter?.active ? p.winter_thresholds.temperature : undefined;
  const e = p.lifecycle_state === "disabled" ? unavailable : state.evaluations[p.id] ?? unavailable;
  const sources = p.roles.moisture?.sources ?? [];
  // Soil moisture is optional: without it, a plant with other sensors is healthy here.
  // A battery sensor alone doesn't count as a plant sensor.
  const otherSources = Object.entries(p.roles ?? {}).some(([role, r]) => role !== "moisture" && role !== "battery" && r?.sources?.length);
  const status = p.lifecycle_state === "disabled" ? "paused" : !sources.length ? (otherSources ? "healthy" : "no_sensors") : e.needs_water ? "needs_water" : e.too_wet ? "too_wet" : e.sensor_stale || !e.computed_available ? "stale" : "healthy";
  const kind = { needs_water: "needs_water", too_wet: "too_wet", stale: e.sensor_stale ? "stale" : "unavailable", no_sensors: "no_sensors" }[status];
  const d = p.roles.moisture?.threshold_defaults ?? defaults(); const o = p.roles.moisture?.threshold_overrides ?? {};
  const bound = k => o[k] ?? d[k].value;
  const watered = [...(p.care_events ?? [])].filter(c => c.kind === "watering").sort((a, b) => b.occurred_at.localeCompare(a.occurred_at))[0];
  return {
    plant_id: p.id, revision: p.revision, lifecycle_state: p.lifecycle_state, status,
    problems: kind ? [{ role: "moisture", kind }] : [],
    roles: {
      ...tray ? { water_presence: { value: null, water_state: wet ? "wet" : "dry", unit: null, state: "ok",
        range: { min: null, target: null, max: null }, last_reported: now, sources: [tray] } } : {},
      ...sources.length ? { moisture: { value: e.computed_available ? e.computed_percent : null, unit: "%", state: e.needs_water ? "low" : e.too_wet ? "high" : e.sensor_stale ? "stale" : e.computed_available ? "ok" : "unavailable", range: { min: bound("min"), target: bound("target"), max: bound("max") }, clear: { min: bound("min") + 2, max: bound("max") - 2 }, last_reported: e.computed_available ? now : null, sources: sources.map(s => s.entity_id) } } : {},
      ...p.roles.temperature?.sources?.length ? { temperature: { value: sourceValue(p, { role: "temperature" }), unit: "°C", state: "ok",
        ...winterTemperature ? { range: { min: winterTemperature.cold_threshold_celsius, target: null, max: winterTemperature.hot_threshold_celsius }, clear: { min: winterTemperature.cold_clear_celsius, max: winterTemperature.hot_clear_celsius }, normal_range: { min: 10, target: null, max: 30 } }
          : { range: { min: 10, target: null, max: 30 }, clear: { min: 12, max: 28 } }, last_reported: now, sources: p.roles.temperature.sources.map(s => s.entity_id) } } : {},
    },
    last_watered_at: watered?.occurred_at ?? null,
    image: p.image ? { id: p.image.id } : null,
    care: (p.care_tasks ?? []).map(task => careStateOf(task, p.rest_period, p)).sort((a, b) => ({ overdue: 0, due: 1 }[a.status] ?? 2) - ({ overdue: 0, due: 1 }[b.status] ?? 2) || (a.next_due ?? "").localeCompare(b.next_due ?? "")),
    rest_period: p.rest_period ?? null,
    snoozed_until: p.snoozed_until ?? null,
    winter,
    resting: !!p.rest_period && restMonths(p.rest_period).includes(Number(today().slice(5, 7))),
  };
}
const params = new URLSearchParams(location.search);
// `?hold=type,type` holds the first reply of these message types until state.release(type).
for (const key of params.get("hold")?.split(",").filter(Boolean) ?? []) state.holdNext[key] = true;
if (params.has("seed") || params.has("diagnostics")) state.seed();
if (params.has("tray")) {
  const id = "binary_sensor.mock_tray";
  state.plants[0].roles.water_presence = { sources: [{ entity_id: id, registry_id: null }], expected_state: null };
  state.states.push(sensor(id, params.get("tray"), { friendly_name: "Bog tray", device_class: "moisture" }));
}
if (params.has("diagnostics")) state.seedDiagnostics();
if (params.has("history")) state.seedHistory();
// Opt-in OpenPlantBook care texts for the first plant, shown as suggestions
// while adding a care task. The pruning text is long enough to be clamped.
state.seedSuggestions = () => {
  const snap = state.plants[0].species.snapshot;
  snap.care_text = { ...snap.care_text,
    fertilization: "Feed every 3-4 weeks in spring and summer with a cactus fertilizer; none in winter.",
    pruning: "Remove dead or damaged leaves at the base with a clean knife. Take offsets off once they have a few leaves of their own and pot them separately, and cut spent flower stalks back to the rosette after flowering.",
    soil: "Free-draining cactus mix with added grit." };
  snap.field_sources = { ...snap.field_sources, fertilization: attribution, pruning: attribution, soil: attribution };
};
if (params.has("care")) state.seedCare();
if (params.has("reading")) state.seedReading(params.has("cold"), params.has("winter"));
if (params.has("forecast")) state.seedForecast(params.has("frost"), params.has("short"));
if (params.has("suggest")) state.seedSuggestions();
// Opt-in dormant storage for the first plant.
// Opt-in photos: Garden Fern and a shelf of further plants have one, each with
// a ThumbHash preview, and photo downloads take a moment, so that the plant list
// loads them as they come into view and a few at a time.
const PHOTO_THUMBHASH = "dPgNDYL4N6iId4iKdYl3eQd0iAro";
state.seedPhotos = () => {
  const shelf = Array.from({ length: 12 }, (_, i) => plant(20 + i, `Shelf Fern ${i + 1}`, { category: "Fern" }));
  state.plants.push(...shelf); state.devices.push(...shelf.map(p => deviceFor(p, "garden")));
  for (const p of [state.plants[1], ...shelf]) {
    const id = uuid(900 + state.plants.indexOf(p)).replaceAll("-", "");
    p.image = { id, content_type: "image/webp", width: 160, height: 120, created_at: now };
    state.photoMeta[id] = { thumbhash: PHOTO_THUMBHASH };
  }
  state.imageDelay = 150;
};
if (params.has("photos")) state.seedPhotos();
// Opt-in care photos: a repotting with two photos on the first plant, and the
// limits that let the panel offer more.
const careMeta = n => ({ w: 160, h: 120, thumbhash: PHOTO_THUMBHASH, added_at: now, v: `${n}`.padStart(16, "c") });
const carePhotoId = n => `${n}`.padStart(32, "f");
state.seedCarePhotos = () => {
  state.carePhotoLimits = { per_entry: 4, per_plant: 100, total: 2000 };
  const at = new Date(Date.now() - 2 * 86400000).toISOString().replace(/\.\d+Z$/, "Z");
  const photos = [carePhotoId(1), carePhotoId(2)];
  for (const [i, id] of photos.entries()) state.carePhotos[id] = careMeta(i + 1);
  state.plants[0].care_events = [...state.plants[0].care_events ?? [], { schema_version: 2, id: uuid(950), kind: "repotting", provenance: "manual", task_id: null, occurred_at: at, local_date: at.slice(0, 10), created_at: at, updated_at: at, payload: { container: "Clay pot", medium: null, note: "Moved to a larger pot" }, photos }];
};
if (params.has("carephotos")) state.seedCarePhotos();
// Opt-in care timeline on top of the care photos: a known acquisition date,
// an older note with one photo and a plain watering between them.
state.seedTimeline = () => {
  const p = state.plants[0];
  const day = n => new Date(Date.now() - n * 86400000).toISOString().replace(/\.\d+Z$/, "Z");
  p.acquired_at = day(400);
  state.carePhotos[carePhotoId(3)] = careMeta(3);
  const note = day(40); const watering = day(10);
  p.care_events.push(
    { schema_version: 2, id: uuid(951), kind: "watering", provenance: "manual", task_id: null, occurred_at: watering, local_date: watering.slice(0, 10), created_at: watering, updated_at: watering, payload: { note: null } },
    { schema_version: 2, id: uuid(952), kind: "note", provenance: "manual", task_id: null, occurred_at: note, local_date: note.slice(0, 10), created_at: note, updated_at: note, payload: { text: "A new leaf unfurls" }, photos: [carePhotoId(3)] });
};
if (params.has("timeline")) state.seedTimeline();
// Opt-in care timeline across plants, on top of the timeline seed: a pruning
// with a photo on the second plant, plain waterings of two plants on one day,
// and a retired plant whose repotting has a photo.
const careEvent = (id, kind, at, payload, photos) => ({ schema_version: 2, id, kind, provenance: "manual", task_id: null, occurred_at: at, local_date: at.slice(0, 10), created_at: at, updated_at: at, payload, ...photos ? { photos } : {} });
const daysAgo = n => new Date(Date.now() - n * 86400000).toISOString().replace(/\.\d+Z$/, "Z");
// Opt-in rain: a rain gauge to choose, the first plant in the open, and rain on
// it with one question about wet soil.
state.seedRain = () => {
  const p = state.plants[0];
  p.placement = { mode: "outdoor", exposure: null, rain_exposure: null, container: true };
  state.states.push(sensor("sensor.mock_rain", "2.3", { friendly_name: "Rain gauge", unit_of_measurement: "mm", device_class: "precipitation" }));
  p.care_events.push(careEvent(uuid(970), "watering", daysAgo(9), { note: null }));
  const rain = (n, amount, before, after) => ({ date: daysAgo(n).slice(0, 10), amount_mm: amount, estimated: false, late: n === 2, running: false, moisture_before: before, moisture_after: after, rise_id: after ? `rise-${n}` : null, record_ids: [`rain-${n}`] });
  state.waterHistory[p.id] = { rain: [rain(1, 2.3, 41, 44), rain(2, 12.4, 22, null), rain(3, 4.8, 24, 38)],
    unclear: [{ id: "rise-u", at: daysAgo(5), date: daysAgo(5).slice(0, 10), reason: "after_rain", moisture_before: 30, moisture_after: 52 }] };
};
if (params.has("rain")) state.seedRain();
// Opt-in irrigation: a drip line on the first plant and a pump that never
// stops, two free switches, and a question about wet soil.
state.seedIrrigation = () => {
  const p = state.plants[0]; const stamp = (n, hour) => `${daysAgo(n).slice(0, 10)}T${hour}:00:00Z`;
  const free = (id, name) => state.states.push(sensor(id, "off", { friendly_name: name }));
  free("switch.mock_herbs", "Herb bed valve"); free("switch.mock_auto", "Irrigation automation"); free("switch.mock_drip", "Balcony drip"); free("switch.mock_pump", "Kitchen pump");
  const line = (id, name, entity_id, irrigation, plant_ids) => ({ id: id.repeat(32), kind: "irrigation", name, reading: "running", entity_id, plant_mode: "only", plant_ids, has_data: true, no_data_since: null, missing: false, last_rain: null, irrigation });
  state.waterSources.push(line("b", "Drip line", "switch.mock_drip", { on_since: null, long_run: false, last_run: { start: stamp(1, "06"), minutes: 20 } }, [p.id]),
    line("c", "Kitchen pump", "switch.mock_pump", { on_since: daysAgo(3), long_run: true, last_run: null }, []));
  const run = (n, hour, part) => ({ id: `run-${n}-${hour}`, start: stamp(n, hour), end: `${daysAgo(n).slice(0, 10)}T${hour}:20:00Z`, minutes: 20, running: false, open_end: false, long_run: false, moisture_before: null, moisture_after: null, raised: false, still_dry: false, logged: false, notes: [], ...part });
  const day = (n, ...runs) => ({ date: daysAgo(n).slice(0, 10), source_id: "b".repeat(32), name: "Drip line", runs });
  const old = state.waterHistory[p.id] ?? { rain: [], unclear: [] };
  p.care_events.push(careEvent(uuid(971), "watering", daysAgo(12), { note: null }));
  state.waterHistory[p.id] = { ...old, causes: [...old.rain.length ? ["rain"] : [], "irrigation"], logged_event_ids: [],
    irrigation: [day(1, run(1, "18", { moisture_before: 20, moisture_after: 19, still_dry: true }), run(1, "06", {})), day(2, run(2, "06", { moisture_before: 22, moisture_after: 48, raised: true, logged: true, notes: ["With fertilizer"] })), day(3, run(3, "06", {}))],
    unclear: [{ id: "rise-i", at: daysAgo(6), date: daysAgo(6).slice(0, 10), reason: "after_irrigation", moisture_before: 28, moisture_after: 47 }] };
};
if (params.has("irrigation")) state.seedIrrigation();
const waterHistory = id => ({ rain: [], irrigation: [], unclear: [], logged_event_ids: [], causes: ["rain"], ...state.waterHistory[id] });
// The days with water of all plants, as the timeline shows them.
const waterDays = () => state.plants.flatMap(p => { const h = waterHistory(p.id); return [
  ...h.rain.map(d => ({ id: `rain-${d.date}`, kind: "rain", date: d.date, at: `${d.date}T00:00:00Z`, amount_mm: d.amount_mm, estimated: d.estimated, name: null, runs: 0, long_run: false, minutes: null, plant_ids: [p.id] })),
  ...h.irrigation.map(d => ({ id: `irrigation-${d.source_id}-${d.date}`, kind: "irrigation", date: d.date, at: d.runs.at(-1).start, amount_mm: null, estimated: false, name: d.name, runs: d.runs.length, long_run: d.runs.some(r => r.long_run), minutes: d.runs.reduce((sum, r) => sum + r.minutes, 0), plant_ids: [p.id] }))]; });
state.seedGlobalTimeline = () => {
  state.carePhotos[carePhotoId(4)] = careMeta(4); state.carePhotos[carePhotoId(5)] = careMeta(5);
  state.plants[1].care_events.push(careEvent(uuid(960), "pruning", daysAgo(5), { part: null, note: "Cut back the brown fronds" }, [carePhotoId(4)]));
  state.plants[0].care_events.push(careEvent(uuid(961), "watering", daysAgo(3), { note: null }), careEvent(uuid(962), "watering", new Date(Date.parse(daysAgo(3)) + 60000).toISOString().replace(/\.\d+Z$/, "Z"), { note: null }));
  state.plants[1].care_events.push(careEvent(uuid(963), "watering", new Date(Date.parse(daysAgo(3)) + 120000).toISOString().replace(/\.\d+Z$/, "Z"), { note: null }));
  const retiredAt = daysAgo(15);
  state.archived.push({ id: uuid(70), revision: 3, name: "Old Basil", created_at: daysAgo(700), acquired_at: daysAgo(600), archived_at: retiredAt, species: null, category: "Herb", image: null, area_name: "Kitchen",
    placement: null, tags: [], sources: {}, events: [lifecycleNote("retired-basil", "Retired", retiredAt), careEvent(uuid(964), "repotting", daysAgo(20), { container: null, medium: null, note: "Last repotting" }, [carePhotoId(5)])],
    summary: { watering_count: 0, last_watered_at: null, last_watered_local_date: null } });
};
if (params.has("globaltimeline")) state.seedGlobalTimeline();
// Opt-in long timeline: 60 notes with a photo each on the second plant, a
// day apart, for paging.
state.seedTimelinePages = () => {
  for (let i = 0; i < 60; i++) {
    const id = carePhotoId(100 + i); state.carePhotos[id] = careMeta(100 + i);
    state.plants[1].care_events.push(careEvent(uuid(1300 + i), "note", daysAgo(50 + i), { text: `Growth note ${i + 1}` }, [id]));
  }
};
if (params.has("timelinepages")) state.seedTimelinePages();
// Opt-in long care history for the first plant: 24 waterings a day apart
// and one older note, for "Show older".
state.seedManyCare = () => {
  const p = state.plants[0];
  for (let i = 0; i < 25; i++) {
    const at = new Date(Date.now() - (i + 1) * 86400000).toISOString().replace(/\.\d+Z$/, "Z");
    p.care_events.push({ schema_version: 2, id: uuid(1200 + i), kind: i === 24 ? "note" : "watering", provenance: "manual", task_id: null, occurred_at: at, local_date: at.slice(0, 10), created_at: at, updated_at: at, payload: i === 24 ? { text: "Oldest note" } : { note: null } });
  }
};
if (params.has("manycare")) state.seedManyCare();
if (params.has("dormant")) state.plants[0].placement = { mode: "dormant_storage", exposure: null, rain_exposure: null, container: true };
// Opt-in snoozed first plant; tests pin the clock so the end date reads the same.
if (params.has("snoozed")) state.plants[0].snoozed_until = "2026-10-30T23:59:59Z";
// Opt-in notification setup: one notify entity, one legacy notify service and
// two automations, one of them made by the Notifications dialog.
state.automationConfigs = {};
state.editorRequests = [];
if (params.has("notifications")) {
  state.states.push(
    { entity_id: "notify.mock_chat", state: "unknown", attributes: { friendly_name: "Mock chat" }, last_updated: now },
    { entity_id: "automation.mock_daily_report", state: "on", attributes: { friendly_name: "Smart Plants: daily plant report", id: "1761000000000", last_triggered: "2026-10-23T06:00:00+00:00" }, last_updated: now },
    { entity_id: "automation.mock_porch_light", state: "on", attributes: { friendly_name: "Porch light", id: "1761000000001" }, last_updated: now });
  state.automationConfigs = {
    "automation.mock_daily_report": { triggers: [{ trigger: "time", at: "08:00:00", id: "smart_plants_daily_report" }] },
    "automation.mock_porch_light": { triggers: [{ trigger: "sun", event: "sunset" }] },
  };
  // A needs-water notification for the first plant only, opted in separately.
  if (params.has("notifyplant")) {
    state.states.push({ entity_id: "automation.mock_office_water", state: "on", attributes: { friendly_name: "Office Aloe needs water", id: "1761000000002", last_triggered: null }, last_updated: now });
    state.automationConfigs["automation.mock_office_water"] = { triggers: [{ trigger: "smart_plants.needs_water", id: "smart_plants_needs_water_0a1b2c3d", target: { device_id: [state.devices[0].id] }, options: { behavior: "each" } }] };
  }
  // The integration's All plants entity, which notifications target for all plants.
  state.entities.push({ id: uuid(7990), entity_id: "binary_sensor.smart_plants_all_plants", device_id: null, unique_id: "smart_plants:all_plants", platform: "smart_plants" });
}
// Automation entity IDs Home Assistant's search finds, by item type and ID.
state.related = { device: {}, entity: {} };
// Opt-in automations for the first plant, as the Automations card lists them:
// seven found by its device (one off, one with a configuration error and one
// from YAML without an id) and two for all plants, one of which its device
// search finds too.
if (params.has("automations")) {
  const p = state.plants[0], hour = 3600000;
  const ran = hours => new Date(Date.now() - hours * hour).toISOString();
  const automation = (id, value, name, attributes) => ({ entity_id: `automation.mock_${id}`, state: value, attributes: { friendly_name: name, last_triggered: null, ...attributes }, last_updated: now });
  state.states.push(
    automation("water_reminder", "on", "Water reminder for Office Aloe", { id: "1761000000101", last_triggered: ran(2) }),
    automation("grow_light", "on", "Grow light on dark days", { id: "1761000000102", last_triggered: ran(26) }),
    automation("holiday_check", "off", "Holiday watering check", { id: "1761000000103", last_triggered: ran(12 * 24) }),
    automation("morning_summary", "on", "Morning plant summary", { id: "1761000000104", last_triggered: ran(1 / 3) }),
    automation("low_battery", "on", "Low battery in plant sensors", { id: "1761000000105" }),
    automation("mist", "unavailable", "Mist on dry air", { id: "1761000000106" }),
    automation("watering_helper", "on", "Old watering helper", { last_triggered: ran(3 * 24) }),
    automation("needs_water", "on", "Smart Plants: plant needs water", { id: "1761000000107", last_triggered: ran(25) }),
  );
  state.related.device[`device-${p.id}`] = ["water_reminder", "grow_light", "holiday_check", "morning_summary", "low_battery", "mist", "watering_helper"].map(id => `automation.mock_${id}`);
  state.related.entity["binary_sensor.smart_plants_all_plants"] = ["automation.mock_needs_water", "automation.mock_water_reminder"];
  // The all-plants one was made in the Notifications dialog.
  state.automationConfigs["automation.mock_needs_water"] = { triggers: [{ trigger: "smart_plants.needs_water", id: "smart_plants_needs_water", target: { entity_id: ["binary_sensor.smart_plants_all_plants"] } }] };
  if (!state.entities.some(e => e.unique_id === "smart_plants:all_plants")) state.entities.push({ id: uuid(7991), entity_id: "binary_sensor.smart_plants_all_plants", device_id: null, unique_id: "smart_plants:all_plants", platform: "smart_plants" });
}
// Home Assistant's root element opens its automation editor for this event.
window.addEventListener("hass-automation-editor", event => {
  state.editorRequests.push(copy(event.detail));
  history.pushState(null, "", "/config/automation/edit/new");
});
const drafts = new Map();
const previews = new Map();
function preview(message) {
  const token = `preview-${previews.size + 1}`;
  const result = { preview_token: token, provider: "openplantbook", operation: message.type.endsWith("refresh_preview") ? "refresh" : "select", snapshot: copy(snapshot), diff: { common_name: { before: find(message.plant_id)?.species?.snapshot.common_name ?? null, after: snapshot.common_name } }, ...(message.draft_id ? { draft_id: message.draft_id, revision: 0 } : {}) };
  previews.set(token, { ...result, plant_id: message.plant_id, revision: find(message.plant_id)?.revision });
  return result;
}
function reject(code) { throw { code, message: "PRIVATE_SENTINEL: upstream details must never render" }; }
const connection = {
  addEventListener: listen,
  removeEventListener(event, cb) { listeners.get(event)?.delete(cb); },
  async subscribeEvents(cb, event) { listen(event, cb); return () => listeners.get(event)?.delete(cb); },
  async sendMessagePromise(message) {
    state.messages.push(copy(message));
    if (state.failures[message.type]) reject(state.failures[message.type]);
    if (Object.hasOwn(state.malformed, message.type)) return copy(state.malformed[message.type]);
    // Any message type can be held, for loading states; some types are also
    // held inside respond() after their reply was computed.
    const result = await hold(message.type, await respond(message));
    // Retired plants are not plant records and keep their own shape.
    return message.type.startsWith("smart_plants/archive/") && message.type !== "smart_plants/archive/restore" ? result : viewResult(result);
  },
};
// Storage-shaped responses; sendMessagePromise applies the PlantView defaults.
async function respond(message) {
  const p = find(message.plant_id);
  if (p && message.expected_revision !== undefined) {
    if (state.conflictNext) { state.conflictNext = false; revise(p, { name: "Remote renamed plant", category: "Remote category" }); }
    if (message.expected_revision !== p.revision) reject("revision_conflict");
  }
  switch (message.type) {
    case "smart_plants/panel/info": return { ...state.carePhotoLimits ? { care_photo_limits: copy(state.carePhotoLimits) } : {}, api_version: 1, schema_version: 1, providers: [{ provider: "manual", available: true, search_supported: false }, { provider: "openplantbook", available: state.providerAvailable, search_supported: true }] };
    // Like the backend, the list leaves the care history to care/list.
    case "smart_plants/plants/list": return { plants: copy(state.plants).map(({ care_events: _history, ...p }) => p), archived_count: state.archived.length, photo_meta: copy(state.photoMeta),
      has_care_photos: [...state.plants.flatMap(v => v.care_events ?? []), ...state.archived.flatMap(r => r.events)].some(e => e.photos?.length) };
    case "smart_plants/plants/archive": {
      const at = new Date().toISOString(); const device = state.devices.find(d => d.identifiers[0][1] === p.id);
      const area = state.areas.find(a => a.area_id === device?.area_id)?.name ?? null;
      const record = { id: p.id, revision: p.revision + 1, name: p.name, created_at: p.created_at, acquired_at: p.acquired_at, archived_at: at, species: p.species, category: p.category, image: null, area_name: area,
        placement: p.placement, tags: p.tags, sources: {}, events: [lifecycleNote(`retired-${state.archived.length + 1}`, "Retired", at), ...copy(p.care_events)], summary: { watering_count: p.care_events.filter(e => e.kind === "watering").length, last_watered_at: null, last_watered_local_date: null } };
      state.plants = state.plants.filter(v => v.id !== p.id); state.devices = state.devices.filter(d => d.identifiers[0][1] !== p.id);
      state.archived.unshift(record); return { archived: archivedSummary(record) };
    }
    case "smart_plants/archive/list": return { plants: state.archived.map(archivedSummary), photo_meta: copy(state.photoMeta) };
    case "smart_plants/archive/get": { const r = state.archived.find(v => v.id === message.plant_id); if (!r) reject("not_found"); return { plant: { ...copy(r), event_count: r.events.length } }; }
    case "smart_plants/archive/restore_check": {
      const r = state.archived.find(v => v.id === message.plant_id); if (!r) reject("not_found");
      const taken = state.plants.some(v => v.name.toLowerCase() === r.name.toLowerCase());
      return { name_taken: taken, suggested_name: taken ? `${r.name} 2` : r.name, sources_in_use: [], sources_missing: [], area_missing: false, blocked: null };
    }
    case "smart_plants/archive/restore": {
      const r = state.archived.find(v => v.id === message.plant_id); if (!r) reject("not_found");
      if (message.expected_revision !== r.revision) reject("revision_conflict");
      const at = new Date().toISOString();
      const restored = { id: r.id, revision: r.revision + 1, name: message.name, created_at: r.created_at, lifecycle_state: "active", acquired_at: r.acquired_at, species: r.species, placement: r.placement, tags: r.tags, category: r.category, image: null,
        care_events: [...r.events.slice().reverse(), lifecycleNote(`restored-${r.revision}`, "Restored", at)], care_tasks: [], rest_period: null, roles: { moisture: moisture() } };
      state.archived = state.archived.filter(v => v.id !== r.id); state.plants.push(restored); state.devices.push(deviceFor(restored));
      return { plant: copy(restored) };
    }
    case "smart_plants/archive/delete": {
      const r = state.archived.find(v => v.id === message.plant_id); if (!r) reject("not_found");
      if (message.expected_revision !== r.revision) reject("revision_conflict");
      state.archived = state.archived.filter(v => v.id !== r.id); return {};
    }
    case "smart_plants/water/sources": return { sources: copy(state.waterSources) };
    case "smart_plants/water/history": return copy(waterHistory(message.plant_id));
    case "smart_plants/water/unclear": return { rises: state.plants.flatMap(v => { const h = waterHistory(v.id); return h.unclear.map(rise => ({ ...copy(rise), plant_id: v.id, causes: h.causes })); }) };
    case "smart_plants/water/check_irrigation": return { error: null, on_since: message.entity_id === "switch.mock_auto" ? daysAgo(3) : null, long_run: message.entity_id === "switch.mock_auto", runs: 7, last_run: { start: daysAgo(1), minutes: 15 }, logged_plant_ids: message.entity_id === "switch.mock_herbs" ? [state.plants[0].id] : [] };
    case "smart_plants/water/set_irrigation": { const source = { id: message.source_id ?? "d".repeat(32), kind: "irrigation", name: message.name, reading: "running", entity_id: message.entity_id, plant_mode: "only", plant_ids: message.plant_ids, has_data: true, no_data_since: null, missing: false, last_rain: null, irrigation: { on_since: null, long_run: false, last_run: null } }; state.waterSources = [...state.waterSources.filter(v => v.id !== source.id), source]; return { source: copy(source) }; }
    case "smart_plants/water/check_rain_sensor": return { error: null, reading: "counter", question: null, days: [6, 3, 2, 1].map((n, i) => ({ date: daysAgo(n).slice(0, 10), amount_mm: [0.6, 4.8, 12.4, 2.3][i], estimated: false })) };
    case "smart_plants/water/set_rain_sensor": state.waterSources = [...state.waterSources.filter(v => v.kind !== "rain"), { id: "a".repeat(32), kind: "rain", name: null, reading: "counter", entity_id: message.entity_id, plant_mode: "except", plant_ids: message.excluded_plant_ids, has_data: true, no_data_since: null, missing: false, last_rain: { date: daysAgo(1).slice(0, 10), amount_mm: 2.3 }, irrigation: null }]; return { source: copy(state.waterSources.at(-1)) };
    case "smart_plants/water/remove_source": state.waterSources = state.waterSources.filter(v => v.id !== message.source_id); return {};
    case "smart_plants/water/answer": { const h = state.waterHistory[message.plant_id]; h.unclear = h.unclear.filter(rise => rise.id !== message.record_id); return {}; }
    case "smart_plants/water/hide": return {};
    case "smart_plants/plants/overview": return { plants: state.plants.map(overviewOf) };
    case "config/area_registry/list": return copy(state.areas);
    case "config/entity_registry/list": return copy(state.entities);
    case "config/device_registry/list": return copy(state.devices);
    case "get_states": return copy(state.states);
    case "search/related": return { automation: copy(state.related[message.item_type]?.[message.item_id] ?? []) };
    case "automation/config": if (!state.automationConfigs[message.entity_id]) reject("not_found"); return { config: copy(state.automationConfigs[message.entity_id]) };
    case "call_service": {
      const target = state.states.find(s => s.entity_id === message.target?.entity_id);
      if (message.domain !== "automation" || !target) { state.unexpected.push(`call_service ${message.domain}.${message.service}`); throw new Error("Unexpected service call"); }
      target.state = message.service === "turn_on" ? "on" : "off";
      return { context: { id: "mock" } };
    }
    // Home Assistant's recorder: statistics rows per requested entity.
    case "recorder/statistics_during_period": return Object.fromEntries(message.statistic_ids.filter(id => state.statistics[id]).map(id => [id, state.statistics[id](message.period)]));
    case "smart_plants/moisture/evaluation": return { evaluation: copy(p?.lifecycle_state === "disabled" ? unavailable : state.evaluations[message.plant_id] ?? unavailable) };
    case "smart_plants/plants/health": {
      const composite = state.health[message.plant_id];
      if (composite) return { evaluation: copy(composite) };
      return { evaluation: { health_score: null, available: false, confidence: 0.0, confidence_label: "unknown", contributors: [], configured: [], reasons: ["no_contributors"] } };
    }
    case "smart_plants/care/list": {
      if (!p) reject("not_found");
      const events = copy(p.care_events).sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at) || a.id.localeCompare(b.id));
      const waterings = events.filter(e => e.kind === "watering");
      const care_photos = Object.fromEntries(events.flatMap(e => e.photos ?? []).filter(id => state.carePhotos[id]).map(id => [id, copy(state.carePhotos[id])]));
      return { revision: p.revision, events, summary: { watering_count: waterings.length, last_watered_at: waterings[0]?.occurred_at ?? null, last_watered_local_date: waterings[0]?.local_date ?? null }, care_photos };
    }
    // Pages of the care entries of live and retired plants, newest first,
    // with a keyset cursor like the backend's.
    case "smart_plants/care/timeline": {
      state.timelineRequests.push(copy(message));
      if (state.timelineFail > 0) { state.timelineFail--; reject("unknown_error"); }
      let scope = [...state.plants.map(v => ({ id: v.id, retired: false, events: v.care_events ?? [] })), ...state.archived.map(r => ({ id: r.id, retired: true, events: r.events }))];
      if (message.plant_id) { scope = scope.filter(v => v.id === message.plant_id); if (!scope.length) reject("not_found"); }
      const all = scope.flatMap(v => v.events.map(e => ({ ...copy(e), plant_id: v.id, retired: v.retired })))
        .sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at) || a.id.localeCompare(b.id));
      const facets = message.cursor ? null : { kinds: [...new Set(all.map(e => e.kind))], has_photos: all.some(e => e.photos?.length), water: [...new Set(waterDays().map(d => d.kind))] };
      let list = message.care === false ? [] : all.filter(e => (!message.kinds || message.kinds.includes(e.kind)) && (e.photos?.length || !(message.with_photos || message.photo_kinds?.includes(e.kind))));
      if (message.cursor) {
        const [at, id] = message.cursor.split("|"); const t = Date.parse(at);
        list = list.filter(e => Date.parse(e.occurred_at) < t || (Date.parse(e.occurred_at) === t && e.id > id));
      }
      const limit = message.limit ?? 50; const page = list.slice(0, limit); const last = page.at(-1);
      const care_photos = Object.fromEntries(page.flatMap(e => e.photos ?? []).filter(id => state.carePhotos[id]).map(id => [id, copy(state.carePhotos[id])]));
      return { events: page, care_photos, next_cursor: list.length > limit && last ? `${new Date(Date.parse(last.occurred_at)).toISOString()}|${last.id}` : null, facets, ...message.water ? { water: message.cursor ? [] : waterDays().filter(d => message.water.includes(d.kind)) } : {} };
    }
    case "smart_plants/care/add_watering":
    case "smart_plants/care/add": {
      if (!p || !message.occurred_at || Date.parse(message.occurred_at) > Date.now()) reject("invalid_format");
      const kind = message.type.endsWith("add_watering") ? "watering" : message.kind;
      const payload = message.type.endsWith("add_watering") ? { note: message.note } : message.payload;
      const event = { schema_version: 2, id: uuid(900 + p.care_events.length), kind, provenance: "manual", task_id: null, occurred_at: message.occurred_at, local_date: message.occurred_at.slice(0, 10), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), payload };
      p.care_events.push(event);
      const updated = revise(p, {});
      const waterings = p.care_events.filter(e => e.kind === "watering").sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at) || a.id.localeCompare(b.id));
      return { plant: updated, event: copy(event), summary: { watering_count: waterings.length, last_watered_at: waterings[0]?.occurred_at ?? null, last_watered_local_date: waterings[0]?.local_date ?? null } };
    }
    case "smart_plants/care/edit": {
      const index = p.care_events.findIndex(e => e.id === message.event_id);
      if (index < 0) reject("not_found");
      const original = p.care_events[index];
      p.care_events[index] = { ...original, kind: message.kind, occurred_at: message.occurred_at, local_date: message.occurred_at.slice(0, 10), updated_at: new Date().toISOString(), payload: copy(message.payload) };
      const updated = revise(p, {});
      const waterings = p.care_events.filter(e => e.kind === "watering").sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at) || a.id.localeCompare(b.id));
      return { plant: updated, event: copy(p.care_events[index]), summary: { watering_count: waterings.length, last_watered_at: waterings[0]?.occurred_at ?? null, last_watered_local_date: waterings[0]?.local_date ?? null } };
    }
    case "smart_plants/care/delete": {
      const index = p.care_events.findIndex(e => e.id === message.event_id);
      if (index < 0) reject("not_found");
      p.care_events.splice(index, 1);
      const updated = revise(p, {});
      const waterings = p.care_events.filter(e => e.kind === "watering").sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at) || a.id.localeCompare(b.id));
      return { plant: updated, summary: { watering_count: waterings.length, last_watered_at: waterings[0]?.occurred_at ?? null, last_watered_local_date: waterings[0]?.local_date ?? null } };
    }
    case "smart_plants/care_tasks/create": {
      const task = { id: taskId(100 + p.care_tasks.length), type: message.task_type, name: message.name, schedule: copy(message.schedule), instructions: message.instructions, baseline_done_on: message.baseline_done_on, last_done_at: null, last_skipped_on: null, created_on: today() };
      p.care_tasks.push(task);
      return { plant: revise(p, {}), task_id: task.id };
    }
    case "smart_plants/care_tasks/update": {
      const task = p.care_tasks.find(t => t.id === message.task_id); if (!task) reject("invalid_format");
      for (const key of ["name", "schedule", "instructions", "baseline_done_on"]) if (Object.hasOwn(message, key)) task[key] = copy(message[key]);
      return { plant: revise(p, {}) };
    }
    case "smart_plants/care_tasks/delete": p.care_tasks = p.care_tasks.filter(t => t.id !== message.task_id); return { plant: revise(p, {}) };
    case "smart_plants/care_tasks/complete": {
      const task = p.care_tasks.find(t => t.id === message.task_id); if (!task) reject("invalid_format");
      const kind = { fertilize: "fertilizing", prune: "pruning", repot: "repotting" }[task.type] ?? "task";
      const note = message.note ?? null;
      const occurred = message.occurred_at ?? new Date().toISOString().replace(/\.\d+Z$/, "+00:00");
      const payload = { fertilizing: { product: null, amount: null, unit: null, note }, pruning: { part: null, note }, repotting: { container: null, medium: null, note } }[kind] ?? { note };
      const event = { schema_version: 2, id: uuid(900 + p.care_events.length), kind, provenance: "manual", task_id: task.id, occurred_at: occurred, local_date: occurred.slice(0, 10), created_at: new Date().toISOString(), updated_at: new Date().toISOString(), payload };
      p.care_events.push(event);
      task.last_done_at = new Date(occurred).toISOString().replace(/\.\d+Z$/, "Z");
      return { plant: revise(p, {}), event_id: event.id };
    }
    case "smart_plants/plants/set_winter_thresholds": return { plant: revise(p, { winter_thresholds: message.winter_thresholds }) };
    case "smart_plants/plants/set_rest_period": {
      if (message.rest_period && restMonths(message.rest_period).length === 12) reject("invalid_format");
      return { plant: revise(p, { rest_period: message.rest_period }) };
    }
    case "smart_plants/care_tasks/skip": {
      const task = p.care_tasks.find(t => t.id === message.task_id); if (!task) reject("invalid_format");
      const previous = task.last_skipped_on; task.last_skipped_on = today();
      return { plant: revise(p, {}), previous_skipped_on: previous };
    }
    case "smart_plants/care_tasks/undo_skip": {
      const task = p.care_tasks.find(t => t.id === message.task_id); if (!task) reject("invalid_format");
      task.last_skipped_on = message.previous_skipped_on;
      return { plant: revise(p, {}) };
    }
    case "smart_plants/wizard/start": {
      const draft = { draft_id: uuid(500 + drafts.size), draft_token: "d".repeat(43), revision: 0, expires_in: 600 };
      drafts.set(draft.draft_id, { ...draft, plant: null }); return copy(draft);
    }
    case "smart_plants/species/search": return { results: [{ provider: "openplantbook", provider_ref: "aloe vera", common_name: "Aloe vera", latin_name: "Aloe vera", category: "Succulent", attribution }] };
    case "smart_plants/species/preview":
    case "smart_plants/species/refresh_preview":
    case "smart_plants/wizard/preview": return hold(message.type, preview(message));
    case "smart_plants/wizard/create": {
      const draft = drafts.get(message.draft_id);
      if (!draft || draft.draft_token !== message.draft_token || message.confirmed !== true || message.expected_revision !== 0) reject("invalid_format");
      if (draft.plant) return { plant: copy(find(draft.plant)) };
      const accepted = message.accepted_preview && previews.get(message.accepted_preview.preview_token);
      if (message.accepted_preview && (!accepted || accepted.draft_id !== draft.draft_id)) reject("invalid_format");
      const created = plant(1000 + drafts.size, message.name, Object.fromEntries(["acquired_at", "placement", "tags", "category"].filter(k => Object.hasOwn(message, k)).map(k => [k, copy(message[k])])));
      created.species = accepted ? { provider: accepted.provider, snapshot: copy(accepted.snapshot) } : copy(message.species ?? null);
      created.roles.moisture = { ...copy(message.moisture), threshold_defaults: defaults(!!accepted) };
      // Other roles are validated like the roles/* commands and stored with the plant.
      for (const [role, config] of Object.entries(message.roles ?? {})) {
        if (!Object.hasOwn(roleDefaults, role) || !Array.isArray(config.sources) || (config.primary_entity_id != null && !config.sources.some(s => s.entity_id === config.primary_entity_id))) reject("invalid_format");
        created.roles[role] = { ...copy(roleDefaults[role]), ...copy(config) };
      }
      state.plants.push(created); state.devices.push(deviceFor(created, message.area_id ?? null)); draft.plant = created.id;
      if (state.loseCreateResponse) { state.loseCreateResponse = false; reject("unknown_error"); }
      return hold(message.type, { plant: copy(created) });
    }
    case "smart_plants/plants/update": return { plant: revise(p, Object.fromEntries(["name", "acquired_at", "placement", "watering_detection", "category", "tags", "species"].filter(k => Object.hasOwn(message, k)).map(k => [k, message[k]]))) };
    case "smart_plants/plants/set_area": state.devices.find(d => d.identifiers[0][1] === p.id).area_id = message.area_id; return { plant: revise(p, {}) };
    case "smart_plants/moisture/configure": {
      if (message.moisture.sources.some(s => {
        if (!s.registry_id) return false;
        const entry = state.entities.find(e => e.id === s.registry_id);
        // An existing UUID must match its current entity ID. Only an EXACT
        // preexisting missing pair can be retained, never a changed/new pair
        // or a substitute registry entry that reused the old entity ID.
        return entry ? entry.entity_id !== s.entity_id : !p.roles.moisture.sources.some(old => old.registry_id === s.registry_id && old.entity_id === s.entity_id);
      })) reject("invalid_format");
      return { plant: revise(p, { roles: { ...p.roles, moisture: { ...copy(message.moisture), threshold_defaults: copy(p.roles.moisture.threshold_defaults) } } }) };
    }
    case "smart_plants/species/apply": {
      const accepted = previews.get(message.preview_token);
      if (!accepted || accepted.plant_id !== p.id || accepted.revision !== p.revision || accepted.operation !== message.operation || message.confirmed !== true) reject("invalid_format");
      return { plant: revise(p, { species: { provider: accepted.provider, snapshot: accepted.snapshot }, roles: { ...p.roles, moisture: { ...p.roles.moisture, threshold_defaults: defaults(true) } } }) };
    }
    case "smart_plants/roles/set_threshold_overrides":
      if (message.role === "water_presence") return { plant: revise(p, { roles: { ...p.roles, water_presence: { ...p.roles.water_presence, ...message.values } } }) };
      return { plant: revise(p, { roles: { ...p.roles, [message.role]: { ...p.roles[message.role], stress_threshold_overrides: message.values } } }) };
    case "smart_plants/roles/set_sources": {
      const role = roleConfig(p, message.role);
      const primary = message.sources.some(s => s.entity_id === role.primary_entity_id) ? role.primary_entity_id : null;
      return { plant: revise(p, { roles: { ...p.roles, [message.role]: { ...role, sources: copy(message.sources), primary_entity_id: primary } } }) };
    }
    case "smart_plants/roles/set_primary": {
      const role = roleConfig(p, message.role);
      if (message.primary_entity_id !== null && !role.sources.some(s => s.entity_id === message.primary_entity_id)) reject("invalid_format");
      return { plant: revise(p, { roles: { ...p.roles, [message.role]: { ...role, primary_entity_id: message.primary_entity_id } } }) };
    }
    case "smart_plants/roles/set_aggregation": {
      const role = roleConfig(p, message.role);
      return { plant: revise(p, { roles: { ...p.roles, [message.role]: { ...role, aggregation: message.aggregation } } }) };
    }
    case "smart_plants/roles/set_stale_after": {
      const role = roleConfig(p, message.role);
      return { plant: revise(p, { roles: { ...p.roles, [message.role]: { ...role, stale_after_seconds: message.stale_after_seconds } } }) };
    }
    case "smart_plants/plants/disable": return { plant: revise(p, { lifecycle_state: "disabled", snoozed_until: null }) };
    // Mirrors the backend: an aware end in the future, stored in UTC to the second.
    case "smart_plants/plants/snooze": {
      if (message.until !== null && (!/(?:Z|[+-]\d\d:\d\d)$/.test(message.until) || !(Date.parse(message.until) > Date.now()) || p.lifecycle_state !== "active")) reject("invalid_format");
      return { plant: revise(p, { snoozed_until: message.until === null ? null : new Date(message.until).toISOString().replace(/\.\d{3}Z$/, "Z") }) };
    }
    // Mirrors the backend: every active plant, a later end is kept, and only
    // changed plants are listed with their previous ends.
    case "smart_plants/plants/snooze_many": {
      if (message.until !== null && (!/(?:Z|[+-]\d\d:\d\d)$/.test(message.until) || !(Date.parse(message.until) > Date.now()))) reject("invalid_format");
      const until = message.until === null ? null : new Date(message.until).toISOString().replace(/\.\d{3}Z$/, "Z");
      const active = end => end && Date.parse(end) > Date.now() ? end : null;
      const plants = [], previous = {};
      for (const plant of state.plants.filter(v => v.lifecycle_state === "active")) {
        const current = active(plant.snoozed_until);
        if (until === null ? current === null : current !== null && Date.parse(current) >= Date.parse(until)) continue;
        previous[plant.id] = plant.snoozed_until ?? null;
        plants.push(revise(plant, { snoozed_until: until }));
      }
      return { plants, previous };
    }
    case "smart_plants/plants/restore_snoozes": {
      const plants = [];
      for (const [id, end] of Object.entries(message.snoozes)) {
        const plant = find(id);
        if (!plant) reject("not_found");
        if (plant.lifecycle_state !== "active") continue;
        plants.push(revise(plant, { snoozed_until: end && Date.parse(end) > Date.now() ? end : null }));
      }
      return { plants };
    }
    case "smart_plants/plants/reenable": return { plant: revise(p, { lifecycle_state: "active" }) };
    case "smart_plants/plants/delete": state.plants = state.plants.filter(v => v.id !== p.id); state.devices = state.devices.filter(d => d.identifiers[0][1] !== p.id); return {};
    default: state.unexpected.push(message.type); throw new Error(`Unexpected WS command: ${message.type}`);
  }
}
// Decodable WebP bytes generated locally, never fake text/PNG labelled as WebP.
const canvas = document.createElement("canvas"); canvas.width = 160; canvas.height = 120;
const ctx = canvas.getContext("2d"); ctx.fillStyle = "#eff5ed"; ctx.fillRect(0, 0, 160, 120); ctx.fillStyle = "#3b6b43"; ctx.beginPath(); ctx.ellipse(80, 50, 22, 40, .4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#925c38"; ctx.fillRect(60, 80, 40, 30);
const imageBlob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp"));
const createURL = URL.createObjectURL.bind(URL), revokeURL = URL.revokeObjectURL.bind(URL);
URL.createObjectURL = blob => { const url = createURL(blob); state.blobsCreated.push(url); return url; };
URL.revokeObjectURL = url => { state.blobsRevoked.push(url); revokeURL(url); };
// Care photos over HTTP: GET answers with the same small picture for every
// photo and size, DELETE takes the photo off its entry, and uploads come
// through XMLHttpRequest (below) for their progress.
// Uploads name each photo with the panel's photo key, as the server stores it.
const CARE_PHOTO_NOTE_PATH = /^\/api\/smart_plants\/plants\/([^/]+)\/care\/photos$/;
const CARE_PHOTO_PATH = /^\/api\/smart_plants\/plants\/([^/]+)\/care\/([^/]+)\/photos(?:\/([0-9a-f]{32}))?$/;
const carePhotoReply = (p, event) => Response.json({ plant: view(p), event: copy(event), care_photos: Object.fromEntries((event.photos ?? []).map(id => [id, copy(state.carePhotos[id])])) });
async function carePhotoRequest(url, init, match) {
  const headers = new Headers(init.headers), method = init.method ?? "GET";
  state.requests.push({ method, path: `${url.pathname}${url.search}`, authorization: headers.get("Authorization") });
  if (headers.get("Authorization") !== "Bearer playwright-token") return Response.json({ error: { code: "unauthorized" } }, { status: 401 });
  const p = find(decodeURIComponent(match[1])) ?? state.archived.find(r => r.id === decodeURIComponent(match[1]));
  const event = (p?.care_events ?? p?.events ?? []).find(e => e.id === decodeURIComponent(match[2]));
  if (!event || !match[3] || !(event.photos ?? []).includes(match[3])) return Response.json({ error: { code: "not_found" } }, { status: 404 });
  if (method === "GET") return new Response(imageBlob, { headers: { "Content-Type": "image/webp" } });
  if (method !== "DELETE") { state.unexpected.push(method); throw new Error("Unmocked care photo method"); }
  if (Number(url.searchParams.get("expected_revision")) !== p.revision) return Response.json({ error: { code: "revision_conflict" } }, { status: 409 });
  event.photos = event.photos.filter(id => id !== match[3]);
  if (!event.photos.length) delete event.photos;
  revise(p, {});
  return carePhotoReply(p, event);
}
class CarePhotoUpload {
  constructor() { this.upload = { onprogress: null }; this.onload = null; this.onerror = null; this.status = 0; this.responseText = ""; this.headers = {}; }
  open(method, url) { this.method = method; this.url = new URL(url, location.href); }
  setRequestHeader(name, value) { this.headers[name] = value; }
  abort() { this.aborted = true; }
  send(body) {
    const note = CARE_PHOTO_NOTE_PATH.exec(this.url.pathname);
    if (note && this.method === "POST" && body instanceof FormData) { this.sendNote(note, body); return; }
    const match = CARE_PHOTO_PATH.exec(this.url.pathname);
    state.requests.push({ method: this.method, path: `${this.url.pathname}${this.url.search}`, authorization: this.headers.Authorization ?? null, contentType: this.headers["Content-Type"] ?? null, bytes: body?.size ?? 0 });
    if (this.url.origin !== location.origin || !match || this.method !== "POST") { state.unexpected.push(this.url.href); queueMicrotask(() => this.onerror?.()); return; }
    const key = this.url.searchParams.get("photo_key");
    const answer = async () => {
      const p = find(decodeURIComponent(match[1]));
      const event = p?.care_events?.find(e => e.id === decodeURIComponent(match[2]));
      let status = 200, reply;
      if (this.headers.Authorization !== "Bearer playwright-token") { status = 401; reply = { error: { code: "unauthorized" } }; }
      else if (!event) { status = 404; reply = { error: { code: "not_found" } }; }
      // A photo key already on the entry: the upload was stored before.
      else if (key && (event.photos ?? []).includes(key)) reply = await carePhotoReply(p, event).json();
      else if (Number(this.url.searchParams.get("expected_revision")) !== p.revision) { status = 409; reply = { error: { code: "revision_conflict" } }; }
      else {
        const id = key ?? carePhotoId(100 + ++state.carePhotoSerial);
        state.carePhotos[id] = careMeta(100 + state.carePhotoSerial);
        event.photos = [...event.photos ?? [], id];
        revise(p, {});
        reply = await carePhotoReply(p, event).json();
      }
      const total = body?.size || 1;
      this.upload.onprogress?.({ lengthComputable: true, loaded: Math.round(total / 2), total });
      // `holdNext.care_photo_upload` keeps the upload at half way until released.
      await hold("care_photo_upload");
      await new Promise(resolve => setTimeout(resolve, 20));
      this.upload.onprogress?.({ lengthComputable: true, loaded: total, total });
      if (this.aborted) return;
      this.status = status; this.responseText = JSON.stringify(reply); this.onload?.();
    };
    void answer();
  }
}
// A note created with its first photo, from the panel's form.
CarePhotoUpload.prototype.sendNote = function (match, form) {
  const photo = form.get("photo");
  const key = this.url.searchParams.get("photo_key");
  state.requests.push({ method: "POST", path: this.url.pathname, authorization: this.headers.Authorization ?? null, contentType: this.headers["Content-Type"] ?? null, bytes: photo?.size ?? 0, fields: { expected_revision: form.get("expected_revision"), occurred_at: form.get("occurred_at"), text: form.get("text") } });
  const answer = async () => {
    const p = find(decodeURIComponent(match[1]));
    let status = 201, reply;
    if (this.headers.Authorization !== "Bearer playwright-token") { status = 401; reply = { error: { code: "unauthorized" } }; }
    else if (!p) { status = 404; reply = { error: { code: "not_found" } }; }
    else if (key && (p.care_events ?? []).some(e => e.kind === "note" && (e.photos ?? []).includes(key))) { status = 200; reply = await carePhotoReply(p, p.care_events.find(e => (e.photos ?? []).includes(key))).json(); }
    else if (Number(form.get("expected_revision")) !== p.revision) { status = 409; reply = { error: { code: "revision_conflict" } }; }
    else {
      const id = key ?? carePhotoId(100 + ++state.carePhotoSerial);
      state.carePhotos[id] = careMeta(100 + state.carePhotoSerial);
      const at = String(form.get("occurred_at"));
      const event = { schema_version: 2, id: uuid(960 + state.carePhotoSerial), kind: "note", provenance: "manual", task_id: null, occurred_at: at, local_date: at.slice(0, 10), created_at: now, updated_at: now, payload: { text: String(form.get("text") ?? "").trim() || null }, photos: [id] };
      p.care_events = [...p.care_events ?? [], event];
      revise(p, {});
      reply = await carePhotoReply(p, event).json();
    }
    this.upload.onprogress?.({ lengthComputable: true, loaded: photo?.size ?? 1, total: photo?.size ?? 1 });
    await new Promise(resolve => setTimeout(resolve, 20));
    if (this.aborted) return;
    this.status = status; this.responseText = JSON.stringify(reply); this.onload?.();
  };
  void answer();
};
window.XMLHttpRequest = CarePhotoUpload;
window.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url, location.href);
  const carePhoto = url.origin === location.origin ? CARE_PHOTO_PATH.exec(url.pathname) : null;
  if (carePhoto) return carePhotoRequest(url, init, carePhoto);
  if (url.origin !== location.origin || !/^\/api\/smart_plants\/plants\/[^/]+\/image$/.test(url.pathname)) { state.unexpected.push(url.href); throw new Error("Unmocked HTTP blocked"); }
  const headers = new Headers(init.headers), method = init.method ?? "GET";
  state.requests.push({ method, path: `${url.pathname}${url.search}`, authorization: headers.get("Authorization"), contentType: headers.get("Content-Type"), bytes: init.body?.size ?? 0 });
  if (headers.get("Authorization") !== "Bearer playwright-token") return Response.json({ error: { code: "unauthorized" } }, { status: 401 });
  const p = find(decodeURIComponent(url.pathname.split("/")[4]));
  if (state.imageFailure) return Response.json({ error: { code: state.imageFailure, message: "PRIVATE_SENTINEL" } }, { status: 400 });
  if (method === "GET") {
    // The path may name a smaller copy (`&size=thumb` or `thumb2x`); the stub
    // answers with the same small picture for every size.
    state.imageInFlight++; state.imageMaxInFlight = Math.max(state.imageMaxInFlight, state.imageInFlight);
    try {
      if (state.imageDelay) await new Promise(resolve => setTimeout(resolve, state.imageDelay));
      if (init.signal?.aborted) throw new DOMException("The request was cancelled.", "AbortError");
      return await hold("image/GET", new Response(imageBlob, { headers: { "Content-Type": "image/webp" } }));
    } finally { state.imageInFlight--; }
  }
  if (Number(url.searchParams.get("expected_revision")) !== p.revision) return Response.json({ error: { code: "revision_conflict" } }, { status: 409 });
  if (method === "POST") revise(p, { image: { id: uuid(800 + ++state.imageSerial), content_type: "image/webp", width: 160, height: 120, created_at: now } });
  else if (method === "DELETE") revise(p, { image: null });
  else { state.unexpected.push(method); throw new Error("Unmocked image method"); }
  return hold(`image/${method}`, Response.json({ plant: view(p) }));
};
window.__smartPlantsHarness = state;
// HA supplies these components in production. The fixture keeps their public
// slots, menu selection event, and toolbar sizing for isolated artifact tests.
if (!customElements.get("ha-top-app-bar-fixed")) {
  customElements.define("ha-top-app-bar-fixed", class extends HTMLElement {
    constructor() {
      super(); this.attachShadow({ mode: "open" }).innerHTML = `<style>:host{display:block;position:relative;height:100vh;overflow:hidden}.top-app-bar{position:absolute;top:0;left:0;right:0;z-index:4;box-sizing:border-box;width:100%;height:var(--header-height,56px);display:flex;align-items:center;justify-content:space-between;padding:0 12px;background:var(--app-header-background-color,#fff);color:var(--app-header-text-color,#212121);border-bottom:1px solid var(--divider-color,#ddd)}.title{display:flex;align-items:center;min-width:0;flex:1}.title h1{font-size:20px;font-weight:400;line-height:56px;margin:0;padding-inline-start:24px}.actions{display:flex;align-items:center;gap:8px}.content{position:absolute;top:var(--header-height,56px);left:0;right:0;bottom:0;overflow:auto}</style><header class="top-app-bar"><div class="title"><slot name="navigationIcon"></slot><slot name="title"></slot></div><div class="actions"><slot name="actionItems"></slot></div></header><div class="content"><slot></slot></div>`;
  }
  });
}
if (!customElements.get("ha-dropdown")) {
  customElements.define("ha-dropdown", class extends HTMLElement {
    constructor() {
      super(); this.attachShadow({ mode: "open" }).innerHTML = `<style>:host{position:relative}.menu[hidden]{display:none}.menu{position:absolute;right:0;top:48px;z-index:5;min-width:180px;width:max-content;background:white;box-shadow:0 2px 8px #0003;border-radius:8px}</style><slot name="trigger"></slot><div class="menu" role="menu" hidden><slot></slot></div>`;
      this.shadowRoot.addEventListener("keydown", (event) => { if (event.key === "Escape") this.closeMenu(); });
      // Like HA's dropdown, any element in the trigger slot opens the menu.
      this.shadowRoot.querySelector("slot[name=trigger]").addEventListener("click", () => this.toggleMenu());
    }
    toggleMenu() { const menu = this.shadowRoot.querySelector(".menu"); menu.hidden = !menu.hidden; }
    openMenu() { this.shadowRoot.querySelector(".menu").hidden = false; }
    closeMenu() { this.shadowRoot.querySelector(".menu").hidden = true; }
  });
}
if (!customElements.get("ha-icon-button")) {
  customElements.define("ha-icon-button", class extends HTMLElement {
    set label(value) { this._label = value; this.render(); }
    get label() { return this._label; }
    set path(value) { this._path = value; this.render(); }
    // Like Home Assistant's element, focusing it focuses its button.
    focus(options) { this.shadowRoot?.querySelector("button")?.focus(options); }
    connectedCallback() { this.render(); }
    constructor() { super(); this.attachShadow({ mode: "open" }); }
    render() {
      if (!this.shadowRoot) return;
      this.shadowRoot.innerHTML = `<button type="button" aria-label="${this._label ?? "Menu"}" style="width:44px;height:44px;border:0;border-radius:50%;background:transparent;cursor:pointer"><svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">${this._path ? `<path d="${this._path}" fill="currentColor"/>` : `<circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/>`}</svg></button><style>button:focus-visible{outline:3px solid #03a9f4;outline-offset:2px}</style>`;
    }
  });
}
if (!customElements.get("ha-dropdown-item")) {
  customElements.define("ha-dropdown-item", class extends HTMLElement {
    static get observedAttributes() { return ["disabled"]; }
    set disabled(value) { this.toggleAttribute("disabled", Boolean(value)); this.render(); }
    get disabled() { return this.hasAttribute("disabled"); }
    set value(value) { this.setAttribute("value", value); }
    get value() { return this.getAttribute("value"); }
    connectedCallback() { this.render(); }
    attributeChangedCallback() { this.render(); }
    constructor() { super(); this.attachShadow({ mode: "open" }); }
    render() {
      if (!this.shadowRoot) return;
      this.shadowRoot.innerHTML = `<button role="menuitem" type="button" ${this.disabled ? "disabled" : ""} style="display:flex;align-items:center;gap:12px;width:100%;padding:12px 16px;border:0;background:transparent;text-align:left"><slot name="icon"></slot><slot></slot><span style="margin-inline-start:auto"><slot name="details"></slot></span></button>`;
      this.shadowRoot.querySelector("button").addEventListener("click", () => {
        this.dispatchEvent(new CustomEvent("wa-select", { bubbles: true, composed: true, detail: { item: this } }));
        this.closest("ha-dropdown")?.closeMenu();
      });
    }
  });
}
if (!customElements.get("ha-svg-icon")) customElements.define("ha-svg-icon", class extends HTMLElement {});
// HA resolves `mdi:*` names from its own icon set; the fixture keeps the
// `icon` value and the icon's box so layout and accessibility checks match.
if (!customElements.get("ha-icon")) {
  customElements.define("ha-icon", class extends HTMLElement {
    set icon(value) { this.setAttribute("icon", value ?? ""); }
    get icon() { return this.getAttribute("icon"); }
    connectedCallback() { this.style.display = "inline-block"; this.style.width = this.style.height = "var(--mdc-icon-size, 24px)"; }
  });
}
const esc = value => String(value ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fieldStyle = `<style>:host{display:block}.field{display:grid;gap:2px;padding:7px 12px 6px;border-radius:4px 4px 0 0;background:#f5f5f5;border-bottom:1px solid #8a8a8a;font-size:12px;color:#5f5f5f}select,input{font:inherit;font-size:16px;border:0;background:transparent;color:#212121;min-height:28px}</style>`;
// Pickers behave like Home Assistant's: a labelled field that reports the
// chosen ID with `value-changed`. They read the fixture's registries directly.
if (!customElements.get("ha-area-picker")) {
  customElements.define("ha-area-picker", class extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: "open" }); }
    set label(value) { this._label = value; this.render(); }
    set value(value) { this._value = value ?? ""; this.render(); }
    set disabled(value) { this._disabled = Boolean(value); this.render(); }
    connectedCallback() { this.render(); }
    render() {
      if (!this.isConnected) return;
      this.shadowRoot.innerHTML = `${fieldStyle}<div class="field"><label for="f">${esc(this._label)}</label><select id="f" ${this._disabled ? "disabled" : ""}><option value="">No area</option>${state.areas.map(a => `<option value="${esc(a.area_id)}" ${a.area_id === this._value ? "selected" : ""}>${esc(a.name)}</option>`).join("")}</select></div>`;
      this.shadowRoot.querySelector("select").addEventListener("change", event => this.dispatchEvent(new CustomEvent("value-changed", { detail: { value: event.target.value || undefined } })));
    }
  });
}
if (!customElements.get("ha-entity-picker")) {
  customElements.define("ha-entity-picker", class extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: "open" }); }
    set label(value) { this._label = value; this.render(); }
    set placeholder(value) { this._placeholder = value; this.render(); }
    set entityFilter(value) { this._filter = value; this.render(); }
    set excludeEntities(value) { this._exclude = value ?? []; this.render(); }
    set includeDomains(value) { this._domains = value; this.render(); }
    connectedCallback() { this.render(); }
    render() {
      if (!this.isConnected) return;
      const options = state.states.filter(s => (!this._domains || this._domains.includes(s.entity_id.split(".")[0])) && !(this._exclude ?? []).includes(s.entity_id) && (!this._filter || this._filter(s)));
      this.shadowRoot.innerHTML = `${fieldStyle}<div class="field"><label for="f">${esc(this._label)}</label><select id="f"><option value="">${esc(this._placeholder)}</option>${options.map(s => `<option value="${esc(s.entity_id)}">${esc(s.attributes.friendly_name ?? s.entity_id)}</option>`).join("")}</select></div>`;
      this.shadowRoot.querySelector("select").addEventListener("change", event => this.dispatchEvent(new CustomEvent("value-changed", { detail: { value: event.target.value } })));
    }
  });
}
// Only the date selector is used; Home Assistant loads its date input on demand.
if (!customElements.get("ha-selector")) {
  customElements.define("ha-selector", class extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: "open" }); }
    set label(value) { this._label = value; this.render(); }
    set value(value) { this._value = value ?? ""; this.render(); }
    connectedCallback() { this.render(); }
    render() {
      if (!this.isConnected) return;
      this.shadowRoot.innerHTML = `${fieldStyle}<div class="field"><label for="f">${esc(this._label)}</label><input id="f" type="date" value="${esc(this._value)}"></div>`;
      this.shadowRoot.querySelector("input").addEventListener("change", event => this.dispatchEvent(new CustomEvent("value-changed", { detail: { value: event.target.value || null } })));
    }
  });
}
// Tabs as Home Assistant renders them: the group owns the tab list, each tab
// carries role="tab" and the group reports the chosen panel with `wa-tab-show`.
if (!customElements.get("ha-tab-group")) {
  customElements.define("ha-tab-group", class extends HTMLElement {
    constructor() {
      super(); this.attachShadow({ mode: "open" }).innerHTML = `<style>:host{display:block}.nav{display:flex;gap:4px;border-bottom:2px solid var(--divider-color,#e0e0e0);overflow-x:auto}</style><div class="nav" role="tablist"><slot name="nav"></slot></div><slot></slot>`;
      this.addEventListener("click", event => { const tab = event.target.closest?.("ha-tab-group-tab"); if (tab) this.show(tab); });
      this.addEventListener("keydown", event => {
        const tabs = [...this.querySelectorAll("ha-tab-group-tab")]; const index = tabs.indexOf(event.target.closest?.("ha-tab-group-tab"));
        if (index < 0) return;
        const next = event.key === "ArrowRight" ? (index + 1) % tabs.length : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : -1;
        if (next < 0) return;
        event.preventDefault(); tabs[next].focus(); this.show(tabs[next]);
      });
    }
    show(tab) { this.dispatchEvent(new CustomEvent("wa-tab-show", { bubbles: true, composed: true, detail: { name: tab.panel } })); }
  });
}
if (!customElements.get("ha-tab-group-tab")) {
  customElements.define("ha-tab-group-tab", class extends HTMLElement {
    set active(value) { this._active = Boolean(value); this.sync(); }
    get active() { return Boolean(this._active); }
    set panel(value) { this._panel = value; }
    get panel() { return this._panel ?? this.getAttribute("panel"); }
    connectedCallback() { this.setAttribute("role", "tab"); this.sync(); }
    sync() {
      this.setAttribute("aria-selected", this.active ? "true" : "false"); this.tabIndex = this.active ? 0 : -1;
      Object.assign(this.style, { display: "inline-flex", alignItems: "center", padding: "0 16px", minHeight: "48px", cursor: "pointer", fontWeight: "500", color: this.active ? "color-mix(in srgb, var(--primary-color, #009ac7) 70%, var(--primary-text-color, #212121))" : "var(--secondary-text-color, #5f5f5f)", borderBottom: this.active ? "2px solid var(--primary-color, #009ac7)" : "2px solid transparent", marginBottom: "-2px" });
    }
  });
}
// Behaves like Home Assistant's panel (src/components/ha-expansion-panel.ts):
// the container is 0 high, and `height: auto` while expanded. Opening announces
// the change, waits one frame for dynamic content, measures it, fixes that
// height and animates to it; transitionend releases the fixed height. The
// content is only shown while expanded. `window.__holdExpanderHeight` ignores
// transitionend, as when a browser misses it.
if (!customElements.get("ha-expansion-panel")) {
  customElements.define("ha-expansion-panel", class extends HTMLElement {
    constructor() {
      super(); this.attachShadow({ mode: "open" }).innerHTML = `<style>:host{display:block;border:1px solid var(--divider-color,#e0e0e0);border-radius:12px}#summary{display:flex;align-items:center;gap:14px;padding:12px 16px;min-height:48px;cursor:pointer}.text{display:flex;flex-direction:column;flex:1}.secondary{font-size:13px;color:var(--secondary-text-color,#6f6f6f)}.container{padding:0 16px 16px;box-sizing:border-box;overflow:hidden;height:0;transition:height 60ms linear}.container.expanded{height:auto}slot.off{display:none}</style><div id="summary" role="button" tabindex="0" aria-expanded="false" aria-controls="sect1"><slot name="leading-icon"></slot><div class="text"><span class="header"></span><span class="secondary"></span></div></div><div class="container" id="sect1" role="region" aria-labelledby="summary"><slot class="off"></slot></div>`;
      const summary = this.shadowRoot.querySelector("#summary");
      summary.addEventListener("click", () => void this.toggle());
      summary.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); void this.toggle(); } });
      this.container = this.shadowRoot.querySelector(".container");
      this.container.addEventListener("transitionend", () => {
        if (window.__holdExpanderHeight) return;
        this.container.style.removeProperty("height");
        this.container.style.overflow = this.expanded ? "initial" : "hidden";
        this.showContent = this.expanded; this.render();
      });
    }
    set header(value) { this._header = value; this.render(); }
    set secondary(value) { this._secondary = value; this.render(); }
    set expanded(value) {
      const next = Boolean(value);
      if (next === Boolean(this._expanded)) return;
      this._expanded = next; this.showContent = next;
      setTimeout(() => { if (this.expanded === next) this.container.style.overflow = next ? "initial" : "hidden"; }, 300);
      this.render();
    }
    get expanded() { return Boolean(this._expanded); }
    async toggle() {
      const next = !this.expanded;
      this.dispatchEvent(new CustomEvent("expanded-will-change", { detail: { expanded: next } }));
      this.container.style.overflow = "hidden";
      if (next) { this.showContent = true; this.render(); await new Promise(resolve => requestAnimationFrame(() => resolve())); }
      this.container.style.height = `${this.container.scrollHeight}px`;
      if (!next) setTimeout(() => { this.container.style.height = "0px"; }, 0);
      this.expanded = next;
      this.dispatchEvent(new CustomEvent("expanded-changed", { detail: { expanded: this.expanded } }));
    }
    render() {
      this.shadowRoot.querySelector(".header").textContent = this._header ?? "";
      this.shadowRoot.querySelector(".secondary").textContent = this._secondary ?? "";
      this.shadowRoot.querySelector("#summary").setAttribute("aria-expanded", String(this.expanded));
      this.container.classList.toggle("expanded", this.expanded);
      this.shadowRoot.querySelector(".container > slot").classList.toggle("off", !this.showContent);
    }
  });
}
if (!customElements.get("ha-alert")) {
  customElements.define("ha-alert", class extends HTMLElement {
    constructor() { super(); this.attachShadow({ mode: "open" }).innerHTML = `<style>:host{display:block}.alert{display:flex;gap:12px;padding:12px 14px;border-radius:8px;background:#fdf1dc;color:#212121}.title{font-weight:500}</style><div class="alert" role="alert"><div><div class="title"></div><slot></slot></div></div>`; }
    set title(value) { this.shadowRoot.querySelector(".title").textContent = value ?? ""; }
  });
}
await import("/custom_components/smart_plants/frontend/smart-plants-panel.js");
const panel = document.createElement("smart-plants-panel");
// `?lang=de` renders the panel as a Home Assistant user with that profile language.
const language = params.get("lang") ?? "en";
document.documentElement.lang = language;
// `?tz=UTC` sets Home Assistant's time zone; without it the panel uses the browser's.
const timeZone = params.get("tz");
panel.hass = { auth: { accessToken: "playwright-token" }, connection, language, ...(params.has("notifications") ? { services: { notify: { send_message: {}, notify: {}, mobile_app_mock_phone: {} } } } : {}), locale: { language, number_format: "language", time_format: "language", date_format: "language" }, user: { is_admin: true, name: "Synthetic browser admin" }, config: { time_zone: timeZone, unit_system: { temperature: params.has("fahrenheit") ? "°F" : "°C" } } };
panel.panel = { title: "Smart Plants", url_path: "smart-plants" };
// Home Assistant hands the panel the part of the address after its URL as
// `route` whenever the address changes under the panel.
const syncRoute = () => { panel.route = { prefix: "/smart-plants", path: location.pathname.startsWith("/smart-plants/") ? location.pathname.slice("/smart-plants".length) : "" }; };
window.addEventListener("location-changed", syncRoute);
window.addEventListener("popstate", syncRoute);
// Home Assistant marks a panel narrow below 870 pixels and hides its sidebar there.
const narrow = window.matchMedia("(max-width: 870px)");
panel.narrow = narrow.matches;
narrow.addEventListener("change", event => { panel.narrow = event.matches; });
window.addEventListener("hass-toggle-menu", () => { window.__smartPlantsSidebarToggles = (window.__smartPlantsSidebarToggles ?? 0) + 1; });
document.body.append(panel);
