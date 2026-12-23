import { displayNumber } from "./temperature.js";
import { html, nothing } from "lit";
import { builtin, detectsWaterings, keys, ownEntityIds, placements, resolveSource, rolePhrase, roleSourceWarning, singleSourcePrimary, sourceWarning, speciesCommonName, speciesRangesNotApplied } from "./model.js";
import type { RoleSourceSpec } from "./model.js";
import { isMessageKey } from "./localize.js";
import type { Localizer } from "./localize.js";
import type { HAArea, HAEntity, HAState, MoistureInput, PlantPlacement, PlantRecord, RoleSourceInput, SpeciesPreview, SpeciesSnapshot } from "./types.js";
import { charCount, inputMaxLength, sliceChars } from "./text.js";

export const value = (event: Event): string => (event.target as HTMLInputElement).value;
export function textField(label: string, current: string, change: (v: string) => void, type = "text", max = 200) {
  return html`<label>${label}<input type=${type} maxlength=${inputMaxLength(max)} .value=${current} @input=${(e: Event) => change(value(e))}></label>`;
}
export function selectField(l: Localizer, label: string, current: string, options: { value: string; label: string }[], change: (v: string) => void) {
  const visible = current && !options.some(o => o.value === current) ? [...options, { value: current, label: l.t("editor.current_value", { value: current }) }] : options;
  return html`<label>${label}<select .value=${current} @change=${(e: Event) => change(value(e))}>${visible.map(o => html`<option value=${o.value} ?selected=${o.value === current}>${o.label}</option>`)}</select></label>`;
}
// Display labels for stored enumeration values. Unknown future values are shown verbatim.
export function placementLabel(l: Localizer, mode: string): string { const key = `placement.${mode}`; return isMessageKey(key) ? l.t(key) : mode.replaceAll("_", " "); }
export function exposureLabel(l: Localizer, exposure: string): string { const key = `exposure.${exposure}`; return isMessageKey(key) ? l.t(key) : exposure; }
export function rainExposureLabel(l: Localizer, exposure: string): string { const key = `rain_exposure.${exposure}`; return isMessageKey(key) ? l.t(key) : exposure; }
export function aggregationLabel(l: Localizer, aggregation: string): string { const key = `aggregation.${aggregation}`; return isMessageKey(key) ? l.t(key) : aggregation; }
export function thresholdKeyLabel(l: Localizer, key: typeof keys[number]): string { return l.t(`moisture_threshold.${key}`); }
export function areaEditor(l: Localizer, area: string, areas: HAArea[], change: (v: string) => void) {
  return selectField(l, l.t("area.label"), area, [{ value: "", label: l.t("area.none") }, ...(area && !areas.some(a => a.area_id === area) ? [{ value: area, label: l.t("area.missing_option", { area }) }] : []), ...areas.map(a => ({ value: a.area_id, label: a.name }))], change);
}
export function placementEditor(l: Localizer, p: PlantPlacement | null, change: (v: PlantPlacement | null) => void) {
  const patch = (part: Partial<PlantPlacement>) => change({ mode: "indoor", exposure: null, rain_exposure: null, container: null, ...p, ...part });
  const unspecified = l.t("common.not_specified");
  return html`${selectField(l, l.t("placement.label"), p?.mode ?? "", [{ value: "", label: unspecified }, ...placements.map(v => ({ value: v, label: placementLabel(l, v) }))], v => v ? patch({ mode: v }) : change(null))}
    ${p ? html`${selectField(l, l.t("exposure.label"), p.exposure ?? "", ["", "full_sun", "partial_sun", "shade"].map(v => ({ value: v, label: v ? exposureLabel(l, v) : unspecified })), v => patch({ exposure: v || null }))}
    ${selectField(l, l.t("rain_exposure.label"), p.rain_exposure ?? "", ["", "none", "partial", "full"].map(v => ({ value: v, label: v ? rainExposureLabel(l, v) : unspecified })), v => patch({ rain_exposure: v || null }))}
    ${selectField(l, l.t("container.label"), p.container === null ? "" : String(p.container), [{ value: "", label: unspecified }, { value: "true", label: l.t("container.in_container") }, { value: "false", label: l.t("container.in_ground") }], v => patch({ container: v === "" ? null : v === "true" }))}` : nothing}`;
}
// Whether this plant logs waterings from its soil moisture sensor: follow the
// placement (shown with what that means right now), always on or always off.
export function wateringDetectionEditor(l: Localizer, choice: boolean | null, placement: PlantPlacement | null, change: (v: boolean | null) => void) {
  const current = choice === null ? "" : choice ? "on" : "off";
  const follow = detectsWaterings(null, placement) ? l.t("watering_detection.follow_on") : l.t("watering_detection.follow_off");
  return html`${selectField(l, l.t("watering_detection.label"), current, [{ value: "", label: follow }, { value: "on", label: l.t("watering_detection.on") }, { value: "off", label: l.t("watering_detection.off") }], v => change(v === "" ? null : v === "on"))}`;
}
function candidateLabel(l: Localizer, id: string, states: Record<string, HAState>): string {
  const state = states[id]; const unit = state?.attributes.unit_of_measurement;
  const value = state ? (typeof unit === "string" && unit ? `${state.state} ${unit}` : state.state) : l.t("sources.unavailable_lower");
  return l.t("sources.candidate", { name: typeof state?.attributes.friendly_name === "string" ? state.attributes.friendly_name : id, state: value });
}
// "Kitchen Soil Probe · sensor.kitchen_soil", like the sensor picker, or the
// entity ID alone when Home Assistant has no name for it.
function sourceOptionLabel(id: string, states: Record<string, HAState>): string {
  const name = states[id]?.attributes.friendly_name;
  return typeof name === "string" && name.trim() ? `${name} · ${id}` : id;
}
// Sensors from the registry and the state machine that `fits` accepts, except
// Smart Plants' own sensors, which are never offered as a source.
function sourceCandidates(entities: HAEntity[], states: Record<string, HAState>, fits: (id: string) => boolean): string[] {
  const own = ownEntityIds(entities);
  return [...new Set([...entities.map(e => e.entity_id), ...Object.keys(states)])].filter(id => id.startsWith("sensor.") && !own.has(id) && fits(id)).sort();
}
// Which part of a sensor editor to show: everything, only the assigned sensor
// list with its pickers, or only how several sensors combine (main sensor,
// combination and the not-updating window).
export type SourcesPart = "all" | "pick" | "combine";
// Shared assigned-source list, primary/aggregation/staleness controls for moisture and generic roles.
function sourcesControls<T extends MoistureInput | RoleSourceInput>(l: Localizer, c: T, entities: HAEntity[], states: Record<string, HAState>, all: boolean, setAll: (v: boolean) => void, patch: (part: Partial<T>) => void, addLabel: string, placeholder: string, candidates: string[], warning: (s: T["sources"][number]) => string, part: SourcesPart = "all") {
  // A sensor left alone in the list becomes the main sensor, so the first
  // sensor added to an empty reading is its main sensor.
  const setSources = (sources: T["sources"], primary: string | null) => patch({ sources, primary_entity_id: singleSourcePrimary(sources, primary) } as Partial<T>);
  const add = (id: string) => setSources([...c.sources, { entity_id: id, registry_id: entities.find(e => e.entity_id === id)?.id ?? null }], c.primary_entity_id);
  const primary = selectField(l, l.t("sources.primary"), c.primary_entity_id ?? "", [{ value: "", label: l.t("sources.primary_none") }, ...c.sources.map(s => ({ value: s.entity_id, label: sourceOptionLabel(resolveSource(s, entities)?.entity_id ?? s.entity_id, states) }))], v => patch({ primary_entity_id: v || null } as Partial<T>));
  const combine = html`
    ${primary}
    ${selectField(l, l.t("sources.aggregation"), c.aggregation, ["primary", "average", "min", "max"].map(v => ({ value: v, label: aggregationLabel(l, v) })), v => patch({ aggregation: v } as Partial<T>))}
    ${textField(l.t("sources.stale_after"), String(c.stale_after_seconds), v => patch({ stale_after_seconds: Number(v) } as Partial<T>), "number")}`;
  if (part === "combine") return combine;
  return html`
    <label class="check"><input type="checkbox" .checked=${all} @change=${(e: Event) => setAll((e.target as HTMLInputElement).checked)}>${l.t("sources.show_all")}</label>
    ${selectField(l, addLabel, "", [{ value: "", label: l.t("sources.choose") }, ...candidates.map(id => ({ value: id, label: candidateLabel(l, id, states) }))], id => {
      if (id && !c.sources.some(s => s.entity_id === id)) add(id);
    })}
    <label>${l.t("sources.assign_unavailable")}<input placeholder=${placeholder} @input=${(e: Event) => (e.target as HTMLInputElement).setCustomValidity("")} @keydown=${(e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      e.preventDefault(); const input = e.target as HTMLInputElement; const id = input.value.trim();
      // Say why one of Smart Plants' own sensors is not added instead of ignoring it.
      if (ownEntityIds(entities).has(id)) { input.setCustomValidity(l.t("sources.own_sensor_refused")); input.reportValidity(); return; }
      if (/^sensor\.[a-z0-9_]+$/.test(id) && !c.sources.some(s => s.entity_id === id)) { add(id); input.value = ""; }
    }}></label><small>${l.t("sources.press_enter")}</small>
    <ul>${c.sources.map(s => {
      const entry = resolveSource(s, entities); const current = s.registry_id && !entry ? undefined : states[entry?.entity_id ?? s.entity_id];
      return html`<li><strong>${entry?.entity_id ?? s.entity_id}</strong><p>${current?.state ?? l.t("sources.unavailable")} ${current?.attributes.unit_of_measurement ?? ""}${s.entity_id === c.primary_entity_id ? l.t("sources.primary_suffix") : ""}</p><small>${warning(s)}</small>${entry ? html`<a href="/config/entities/entity/${encodeURIComponent(entry.id)}">${l.t("sources.native_settings")}</a>` : nothing}<button type="button" @click=${() => setSources(c.sources.filter(v => v !== s), c.primary_entity_id === s.entity_id ? null : c.primary_entity_id)}>${l.t("sources.remove", { entity_id: s.entity_id })}</button></li>`;
    })}</ul>
    ${c.sources.some(s => s.registry_id && !resolveSource(s, entities)) ? html`<a href="/config/repairs">${l.t("sources.open_repairs")}</a>` : nothing}
    ${part === "all" ? combine : c.aggregation === "primary" && c.sources.length > 1 ? primary : nothing}`;
}
export function moistureEditor(l: Localizer, m: MoistureInput, defaults: typeof builtin, entities: HAEntity[], states: Record<string, HAState>, all: boolean, setAll: (v: boolean) => void, change: (m: MoistureInput) => void, section: "sources" | "thresholds" | "all" | "pick" | "combine" = "all") {
  const patch = (part: Partial<MoistureInput>) => change({ ...m, ...part });
  const candidates = sourceCandidates(entities, states, id => all || states[id]?.attributes.device_class === "moisture");
  const sourcesPart: SourcesPart = section === "pick" || section === "combine" ? section : "all";
  return html`${section !== "thresholds" ? sourcesControls(l, m, entities, states, all, setAll, patch, l.t("moisture.add_sensor"), "sensor.soil_moisture", candidates, s => sourceWarning(s, entities, states, l), sourcesPart) : nothing}
    ${section === "thresholds" || section === "all" ? html`<p>${l.t("moisture.overrides_intro")}</p><div class="grid">${keys.map(k => html`<div>${textField(l.t("moisture.override_label", { key: thresholdKeyLabel(l, k) }), m.threshold_overrides[k] === null ? "" : String(m.threshold_overrides[k]), v => patch({ threshold_overrides: { ...m.threshold_overrides, [k]: v.trim() === "" ? null : Number(v) } }), "number")}<small>${l.t("moisture.default_effective", { default: l.percent(defaults[k]), effective: l.percent(m.threshold_overrides[k] ?? defaults[k]) })}</small><button type="button" @click=${() => patch({ threshold_overrides: { ...m.threshold_overrides, [k]: null } })}>${l.t("moisture.inherit_key", { key: thresholdKeyLabel(l, k) })}</button></div>`)}</div>` : nothing}`;
}
// Generic per-role source editor for the Sensors section. Mirrors the source
// portion of moistureEditor but filters candidates and warns using the role's
// own device_class / accepted units (spec). Threshold editing is separate.
export function roleSourcesEditor(l: Localizer, spec: RoleSourceSpec, c: RoleSourceInput, entities: HAEntity[], states: Record<string, HAState>, all: boolean, setAll: (v: boolean) => void, change: (c: RoleSourceInput) => void, part: SourcesPart = "all") {
  if (spec.role === "water_presence") {
    const own = ownEntityIds(entities);
    const options = Object.keys(states).filter(id => id.startsWith("binary_sensor.") && !own.has(id) && states[id]?.attributes.device_class === "moisture")
      .sort().map(id => ({ value: id, label: sourceOptionLabel(id, states) }));
    return selectField(l, l.t("reading.water_presence"), c.sources[0]?.entity_id ?? "", [{ value: "", label: "—" }, ...options], id => {
      const source = { entity_id: id, registry_id: entities.find(e => e.entity_id === id)?.id ?? null };
      change({ ...c, sources: id ? [source] : [], primary_entity_id: id || null });
    });
  }
  const patch = (part: Partial<RoleSourceInput>) => change({ ...c, ...part });
  const candidates = sourceCandidates(entities, states, id => all || (states[id]?.attributes.device_class === spec.deviceClass && typeof states[id]?.attributes.unit_of_measurement === "string" && spec.acceptedUnits.includes(states[id]?.attributes.unit_of_measurement as string)));
  const role = rolePhrase(spec.role, l);
  return sourcesControls(l, c, entities, states, all, setAll, patch, l.t("sources.add_role_sensor", { role }), `sensor.${spec.role}`, candidates, s => roleSourceWarning(s, entities, states, spec, l), part);
}
// Shows the species name, the imported moisture targets and the care notes up
// front. Provider metadata, per-field sources and the change list are kept in
// a collapsed section because they matter only when checking where data came from.
// With `plant` (null before the plant exists) it also says which ranges the
// plant can't take.
export function snapshotView(l: Localizer, snapshot: SpeciesSnapshot, preview?: SpeciesPreview, plant?: PlantRecord | null) {
  const notSupplied = l.t("common.not_supplied");
  const fields: [string, string | null][] = [
    [l.t("snapshot.provider"), snapshot.provider], [l.t("snapshot.reference"), snapshot.provider_ref], [l.t("snapshot.attribution"), snapshot.attribution],
    [l.t("snapshot.fetched"), l.dateTime(snapshot.fetched_at)], [l.t("snapshot.locale"), snapshot.locale], [l.t("snapshot.status"), snapshot.source_status === "manual" || snapshot.source_status === "provider" ? l.t(`snapshot.status_${snapshot.source_status}`) : snapshot.source_status],
    [l.t("snapshot.confidence"), snapshot.confidence === null ? notSupplied : l.number(snapshot.confidence)], [l.t("snapshot.category"), snapshot.category ?? notSupplied],
  ];
  const moisture = snapshot.threshold_defaults.moisture;
  // Ranges that become the temperature and air humidity problem thresholds.
  const bound = (value: number | null | undefined) => value === null || value === undefined ? "—" : l.number(value);
  const temperature = (v?: number | null) => bound(v === undefined || v === null ? v : displayNumber(l, v, "°C"));
  const humidity = snapshot.threshold_defaults.humidity;
  // Only a provider species supplies them; a manual one only describes the plant.
  const provider = snapshot.source_status === "provider";
  const ranges = provider ? [
    ...(typeof snapshot.min_temperature === "number" || typeof snapshot.max_temperature === "number" ? [l.t("snapshot.temperature_range", { unit: l.temperatureUnit, min: temperature(snapshot.min_temperature), max: temperature(snapshot.max_temperature) })] : []),
    ...(humidity?.min !== undefined || humidity?.max !== undefined ? [l.t("snapshot.humidity_range", { min: bound(humidity?.min), max: bound(humidity?.max) })] : []),
  ] : [];
  const notApplied = plant === undefined ? [] : speciesRangesNotApplied(snapshot, plant);
  const care = Object.entries(snapshot.care_text);
  const shortValue = (key: string, value: unknown): string => {
    if (typeof value === "number" && ["min_temperature", "max_temperature", "survival_min_temperature"].includes(key)) {
      return `${temperature(value)} ${l.temperatureUnit}`;
    }
    const text = value === null || value === undefined ? "—" : typeof value === "string" ? value : JSON.stringify(value);
    return charCount(text) > 80 ? `${sliceChars(text, 79)}…` : text;
  };
  const commonName = speciesCommonName(snapshot, l.language);
  return html`<article><h3>${commonName ?? snapshot.latin_name ?? l.t("snapshot.species")}</h3>${snapshot.latin_name && snapshot.latin_name !== commonName ? html`<p><i>${snapshot.latin_name}</i></p>` : nothing}
    <p class="snapshot-targets">${l.t("snapshot.imported_defaults")}: ${keys.map(k => `${thresholdKeyLabel(l, k)} ${moisture?.[k] === undefined ? "—" : l.percent(moisture[k])}`).join(" · ")}</p>
    ${keys.some(k => moisture?.[k] === undefined) ? html`<p class="small muted">${l.t("snapshot.default_not_supplied")}</p>` : nothing}
    ${ranges.length ? html`<p class="snapshot-ranges">${l.t("snapshot.imported_ranges")}: ${ranges.join(" · ")}</p>` : nothing}
    ${notApplied.map(role => html`<p class="small muted snapshot-not-applied">${l.t(role === "temperature" ? "snapshot.temperature_range_not_applied" : "snapshot.humidity_range_not_applied")}</p>`)}
    ${care.length ? html`<details><summary>${l.t("snapshot.care_notes")}</summary>${care.map(([k, v]) => html`<h4>${k}</h4><p class="prose">${v}</p>`)}</details>` : nothing}
    <details><summary>${l.t("snapshot.source_details")}</summary>
      <dl>${fields.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>
      <h4>${l.t("snapshot.field_attribution")}</h4>${Object.entries(snapshot.field_sources).map(([k, v]) => html`<p>${k}: ${v}</p>`)}
      ${preview ? html`<h4>${l.t("snapshot.proposed_changes")}</h4>${Object.entries(preview.diff).map(([k, v]) => html`<p>${k}: ${shortValue(k, v.before)} → ${shortValue(k, v.after)}</p>`)}` : nothing}
    </details>
    ${preview ? html`<p class="small muted">${l.t("snapshot.preview_read_only")}</p>` : nothing}</article>`;
}
