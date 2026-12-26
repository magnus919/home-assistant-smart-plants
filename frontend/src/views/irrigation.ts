// The irrigations on the Rain and irrigation page: what turns the water on and
// which plants it reaches. The dialog says what an entity did lately, so a
// switch that only turns an automation on or off is noticed before it is saved.
import { LitElement, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import type { PropertyValues } from "lit";
import { api, ApiError } from "../api.js";
import { localDate } from "../care-plan.js";
import { switchStyles, themeFallbacks } from "../components/shared-styles.js";
import { isDefined } from "../ha-elements.js";
import { isMessageKey } from "../localize.js";
import type { Localizer } from "../localize.js";
import { closeModal, modalClosed, noteModalFocus, openModal } from "../modal.js";
import { ownEntityIds } from "../model.js";
import { styles } from "../styles.js";
import type { HAEntity, HAState, HomeAssistantLike, PlantRecord } from "../types.js";
import { dayWord, isIrrigation, minutesText, onSinceText, plantSensorIds } from "../water-model.js";
import type { IrrigationCheck, LastRun, WaterSource } from "../water-model.js";
import { localTime } from "../watering-rest.js";
import { carePlanStyles } from "./care-plan.js";
import { plantStyles } from "./plant.js";
import { trapWaterFocus, waterStyles } from "./water-styles.js";

const ERRORS = ["gas_valve", "already_used"] as const;

interface Draft {
  source: WaterSource | null;
  name: string;
  entityId: string;
  check: IrrigationCheck | null;
  checking: boolean;
  plants: ReadonlySet<string>;
  busy: boolean;
  error: string;
}

export class SmartPlantsIrrigation extends LitElement {
  static styles = [themeFallbacks, styles, plantStyles, carePlanStyles, switchStyles, waterStyles];
  @property({ attribute: false }) public hass?: HomeAssistantLike;
  @property({ attribute: false }) public l!: Localizer;
  @property({ attribute: false }) public plants: PlantRecord[] = [];
  @property({ attribute: false }) public entities: HAEntity[] = [];
  @property({ attribute: false }) public states: Record<string, HAState> = {};
  @property({ attribute: false }) public today = "";
  @property({ attribute: false }) public timeZone: string | undefined;
  @property({ attribute: false }) public sources: WaterSource[] = [];
  @state() private _draft: Draft | null = null;
  private _request = 0;

  protected updated(changed: PropertyValues): void {
    if (changed.has("_draft") && this._draft && !changed.get("_draft")) {
      openModal(this.shadowRoot?.querySelector("dialog"));
      this.shadowRoot?.querySelector<HTMLElement>("dialog h2")?.focus();
    }
  }
  disconnectedCallback(): void { super.disconnectedCallback(); this._request++; }

  private _open(source: WaterSource | null): void {
    const entityId = source && !source.missing ? source.entity_id : "";
    this._draft = { source, name: source?.name ?? "", entityId, check: null, checking: false, plants: new Set(source?.plant_ids), busy: false, error: "" };
    if (entityId) void this._read(entityId);
  }
  private _close(): void {
    const id = this._draft?.source?.id;
    this._request++;
    closeModal(this.shadowRoot?.querySelector("dialog"));
    this._draft = null;
    void this.updateComplete.then(() => (this.shadowRoot?.querySelector<HTMLElement>(id ? `[data-source="${id}"]` : ".add") ?? this.shadowRoot?.querySelector<HTMLElement>(".add"))?.focus());
  }
  private _edit(changes: Partial<Draft>): void { if (this._draft) this._draft = { ...this._draft, ...changes }; }
  private _friendly(e: unknown): string {
    const code = e instanceof ApiError ? e.code : ""; const key = `api_error.${code}`;
    return this.l.t(code === "unsuitable_sensor" ? "irrigation.error_unsuitable" : code === "already_used" ? "irrigation.error_already_used" : isMessageKey(key) ? key : "api_error.unknown");
  }
  private get _irrigations(): WaterSource[] {
    return this.sources.filter(source => source.kind === "irrigation").sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
  }
  private _candidates(source: WaterSource | null): HAState[] {
    const used = this._irrigations.filter(item => item.id !== source?.id).map(item => item.entity_id);
    const taken = new Set([...plantSensorIds(this.plants), ...ownEntityIds(this.entities), ...used]);
    return Object.values(this.states).filter(item => isIrrigation(item, taken)).sort((a, b) => this._label(a.entity_id).localeCompare(this._label(b.entity_id)));
  }
  private _label(entityId: string): string {
    const name = this.states[entityId]?.attributes.friendly_name;
    return typeof name === "string" && name ? name : entityId;
  }
  private async _read(entityId: string): Promise<void> {
    const hass = this.hass; if (!hass) return;
    const request = ++this._request;
    this._edit({ entityId, check: null, checking: true, error: "" });
    try {
      const check = await api.checkIrrigation(hass, entityId);
      if (request === this._request) this._edit({ check, checking: false });
    } catch (e) {
      if (request === this._request) this._edit({ checking: false, error: this._friendly(e) });
    }
  }
  private _pick(entityId: string): void {
    const draft = this._draft;
    if (!draft || draft.busy || entityId === draft.entityId) return;
    // The entity's own name is a good start, until the user writes another.
    const before = draft.entityId ? this._label(draft.entityId) : "";
    if (entityId && (!draft.name.trim() || draft.name === before)) this._edit({ name: this._label(entityId).slice(0, 60) });
    if (entityId) void this._read(entityId);
    else { this._request++; this._edit({ entityId: "", check: null, checking: false, error: "" }); }
  }
  private _ready(draft: Draft): boolean { return !!draft.name.trim() && !!draft.check && !draft.check.error; }
  private async _save(): Promise<void> {
    const hass = this.hass; const draft = this._draft;
    if (!hass || !draft || draft.busy || !this._ready(draft)) return;
    this._edit({ busy: true, error: "" });
    try {
      await api.setIrrigation(hass, { entity_id: draft.entityId, name: draft.name.trim(), plant_ids: [...draft.plants], ...(draft.source ? { source_id: draft.source.id } : {}) });
      this._done(this.l.t("irrigation.saved"));
    } catch (e) { this._edit({ busy: false, error: this._friendly(e) }); }
  }
  private async _remove(): Promise<void> {
    const hass = this.hass; const source = this._draft?.source;
    if (!hass || !source || this._draft?.busy || !window.confirm(this.l.t("irrigation.remove_confirm", { name: source.name ?? "" }))) return;
    this._edit({ busy: true, error: "" });
    try { await api.removeWaterSource(hass, source.id); this._done(this.l.t("irrigation.removed")); }
    catch (e) { this._edit({ busy: false, error: this._friendly(e) }); }
  }
  private _done(message: string): void {
    this._close();
    this.dispatchEvent(new CustomEvent("water-changed", { detail: { message } }));
  }

  // "today 06:00"
  private _when(at: string): string {
    return `${dayWord(this.l, localDate(at, this.timeZone) ?? "", this.today)} ${this.l.recordedTime(`T${localTime(Date.parse(at), this.timeZone)}`)}`;
  }
  private _lastRun(run: LastRun): string {
    const l = this.l; const when = this._when(run.start);
    return run.minutes === null ? l.t("irrigation.last_run", { when }) : l.t("irrigation.last_run_time", { when, time: minutesText(l, run.minutes) });
  }
  private _onSince(since: string): string { return onSinceText(this.l, since, Date.now()); }
  private _status(source: WaterSource): { warn: boolean; text: string } {
    const l = this.l; const now = source.irrigation;
    if (source.missing) return { warn: true, text: l.t("irrigation.missing") };
    if (!source.has_data) return { warn: true, text: source.no_data_since ? l.t("rainfall.no_data_since", { when: this._when(source.no_data_since) }) : l.t("rainfall.no_data") };
    if (now?.on_since && now.long_run) return { warn: true, text: this._onSince(now.on_since) };
    const count = this.plants.filter(plant => source.plant_ids.includes(plant.id)).length;
    const run = now?.on_since ? l.t("irrigation.running_since", { when: this._when(now.on_since) }) : now?.last_run ? this._lastRun(now.last_run) : l.t("irrigation.never");
    return { warn: false, text: `${run} · ${count ? l.tn(count, "rainfall.plants_one", "rainfall.plants_other") : l.t("irrigation.no_plants_chosen")}` };
  }
  protected render() {
    const l = this.l; const irrigations = this._irrigations;
    return html`<div class="pd water-page"><section class="sp-card" aria-labelledby="irrigation-heading"><div class="card-h"><h2 id="irrigation-heading">${l.t("irrigation.irrigation")}</h2>
      ${irrigations.length ? html`<button type="button" class="btn text sm add" aria-haspopup="dialog" @click=${() => this._open(null)}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${l.t("irrigation.add_another")}</button>` : nothing}</div>
      ${irrigations.length ? html`<ul class="list">${irrigations.map(source => { const status = this._status(source); return html`<li><button type="button" class="li source" data-source=${source.id} aria-haspopup="dialog" @click=${() => this._open(source)}>
          <span class=${status.warn ? "ic tone-water" : "ic tonal"} aria-hidden="true"><ha-icon .icon=${status.warn ? "mdi:alert-circle-outline" : "mdi:sprinkler-variant"}></ha-icon></span>
          <span class="li-main"><span class="li-title">${source.name}</span><span class="li-sub">${status.text}</span></span>
          <ha-icon class="end" aria-hidden="true" icon="mdi:chevron-right"></ha-icon></button></li>`; })}</ul>`
        : html`<div class="water-empty"><span class="ic tonal" aria-hidden="true"><ha-icon icon="mdi:sprinkler-variant"></ha-icon></span><p>${l.t("irrigation.empty")}</p>
          <button type="button" class="btn tonal add" aria-haspopup="dialog" @click=${() => this._open(null)}>${l.t("irrigation.add")}</button></div>`}
    </section></div>${this._draft ? this._renderDialog(this._draft) : nothing}`;
  }

  private _renderDialog(draft: Draft) {
    const l = this.l; const check = draft.check;
    const cancel = () => { if (!this._draft?.busy) this._close(); };
    return html`<dialog class="care-dialog water-dialog" aria-labelledby="irrigation-title" @cancel=${(e: Event) => { e.preventDefault(); cancel(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, cancel)} @keydown=${(e: KeyboardEvent) => trapWaterFocus(e, this.shadowRoot)}>
      <h2 id="irrigation-title" tabindex="-1">${l.t(draft.source ? "irrigation.irrigation" : "irrigation.add")}</h2>
      <div class="dialog-body">
        ${draft.source?.missing && !draft.entityId ? html`<p>${l.t("irrigation.missing")}.</p>` : nothing}
        ${this._renderPicker(draft)}
        ${draft.checking ? html`<p class="small muted" role="status">${l.t("rainfall.checking")}</p>` : check?.error ? html`<p class="error-text" role="alert">${this._errorText(check.error)}</p>` : check ? this._renderCheck(draft, check) : nothing}
        <label>${l.t("irrigation.name")}<input id="irrigation-name" type="text" maxlength="60" autocomplete="off" .value=${draft.name} ?disabled=${draft.busy} @input=${(e: Event) => this._edit({ name: (e.target as HTMLInputElement).value })}></label>
        ${this._renderPlants(draft)}
        ${draft.error ? html`<p class="error-text" role="alert">${draft.error}</p>` : nothing}
        <div class="actions dialog-actions">
          ${draft.source ? html`<button type="button" class="danger-text" ?disabled=${draft.busy} @click=${() => void this._remove()}>${l.t("rainfall.remove")}</button>` : nothing}<span class="spacer"></span>
          <button type="button" ?disabled=${draft.busy} @click=${cancel}>${l.t("common.cancel")}</button>
          <button type="button" class="primary" ?disabled=${draft.busy || !this._ready(draft)} @click=${() => void this._save()}>${l.t("rainfall.save")}</button></div>
      </div></dialog>`;
  }
  private _errorText(error: string): string {
    const known = ERRORS.find(item => item === error);
    return this.l.t(known ? `irrigation.error_${known}` : "irrigation.error_unsuitable");
  }
  // What the entity did lately. Nothing here keeps the user from saving.
  private _renderCheck(draft: Draft, check: IrrigationCheck) {
    const l = this.l;
    // Another irrigation can run at the same time, so once plants are chosen only
    // those count.
    const chosen = draft.source !== null || draft.plants.size > 0;
    const names = check.logged_plant_ids.filter(id => !chosen || draft.plants.has(id)).map(id => this.plants.find(plant => plant.id === id)?.name).filter((name): name is string => !!name);
    return html`${check.long_run && check.on_since ? html`<p class="water-note" role="status"><ha-icon aria-hidden="true" icon="mdi:alert-circle-outline"></ha-icon><span>${this._onSince(check.on_since)}</span></p>`
      : check.runs === null ? nothing
      : html`<p class="small muted" role="status">${!check.runs ? l.t("irrigation.no_runs") : [l.tn(check.runs, "irrigation.runs_one", "irrigation.runs_other"), ...check.last_run ? [this._lastRun(check.last_run)] : []].join(" · ")}</p>`}
      ${names.length ? html`<p class="water-note" role="status"><ha-icon aria-hidden="true" icon="mdi:information-outline"></ha-icon><span>${l.t("irrigation.logged_hint", { plants: new Intl.ListFormat(l.language).format(names) })}</span></p>` : nothing}`;
  }
  private _renderPicker(draft: Draft) {
    const l = this.l; const candidates = this._candidates(draft.source);
    if (isDefined("ha-entity-picker") && this.hass) {
      const ids = new Set(candidates.map(item => item.entity_id));
      return html`<ha-entity-picker .hass=${this.hass} .label=${l.t("irrigation.entity")} .placeholder=${l.t("irrigation.choose_entity")} .value=${draft.entityId} .includeDomains=${["valve", "switch", "binary_sensor"]}
        .entityFilter=${(item: HAState) => ids.has(item.entity_id)} .disabled=${draft.busy} @value-changed=${(e: CustomEvent<{ value?: string }>) => this._pick(e.detail.value ?? "")}></ha-entity-picker>`;
    }
    return html`<label>${l.t("irrigation.entity")}<select id="irrigation-entity" ?disabled=${draft.busy || !candidates.length} @change=${(e: Event) => this._pick((e.target as HTMLSelectElement).value)}>
      <option value="" ?selected=${!draft.entityId}>${l.t(candidates.length ? "irrigation.choose_entity" : "irrigation.no_entities")}</option>
      ${candidates.map(item => html`<option value=${item.entity_id} ?selected=${item.entity_id === draft.entityId}>${this._label(item.entity_id)}</option>`)}</select></label>`;
  }
  private _renderPlants(draft: Draft) {
    const l = this.l; const plants = [...this.plants].sort((a, b) => a.name.localeCompare(b.name));
    if (!plants.length) return nothing;
    return html`<div><h3>${l.t("irrigation.plants_heading")}</h3><ul class="reached">${plants.map(plant => html`<li><label for=${`irrigation-${plant.id}`}>${plant.name}</label><input id=${`irrigation-${plant.id}`} class="switch" type="checkbox" role="switch" ?disabled=${draft.busy} .checked=${draft.plants.has(plant.id)}
      @change=${(e: Event) => { const next = new Set(draft.plants); if ((e.target as HTMLInputElement).checked) next.add(plant.id); else next.delete(plant.id); this._edit({ plants: next }); }}></li>`)}</ul></div>`;
  }
}
if (!customElements.get("smart-plants-irrigation")) customElements.define("smart-plants-irrigation", SmartPlantsIrrigation);
declare global { interface HTMLElementTagNameMap { "smart-plants-irrigation": SmartPlantsIrrigation } }
