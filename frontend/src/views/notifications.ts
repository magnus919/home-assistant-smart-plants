// The Notifications page and the dialog that sets up a new notification. The
// page lists the notification automations made here, which the panel finds and
// passes in. The dialog opens Home Assistant's automation editor prefilled with
// one preset; the user saves it there.
import { LitElement, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import type { Localizer } from "../localize.js";
import { plantDevice } from "../model.js";
import { DELAY_CHOICES, allPlantsEntityId, buildNotification, coverageText, delayText, notificationMarker, notifyTargets, openAutomationEditor, targetValue } from "../notifications.js";
import type { FoundNotification, NotificationKind, NotifyTarget } from "../notifications.js";
import { relativeTime } from "../status.js";
import { closeModal, modalClosed, noteModalFocus, openModal } from "../modal.js";
import { styles } from "../styles.js";
import { switchStyles, themeFallbacks } from "../components/shared-styles.js";
import { carePlanStyles } from "./care-plan.js";
import type { HADevice, HAEntity, HAState, HomeAssistantLike, PlantRecord } from "../types.js";

type NotifyHass = HomeAssistantLike & { services?: Record<string, Record<string, unknown>> };
interface Draft { kind: NotificationKind; time: string; delayMinutes: number; quiet: boolean; quietFrom: string; quietTo: string; allPlants: boolean; plantIds: ReadonlySet<string>; target: string; error: string }

export class SmartPlantsNotifications extends LitElement {
  static styles = [themeFallbacks, styles, carePlanStyles, css`
    .choice-text { display: flex; flex-direction: column; min-width: 0; }
    .care-dialog h3 { margin: 4px 0 0; font-size: 1rem; }
    .preset { display: flex; flex-direction: column; gap: 8px; }
    .preset-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 180px), 1fr)); gap: 12px; padding-inline-start: 34px; }
    .preset-fields .check { grid-column: 1 / -1; }
    .preset-fields .check input, .plant-choices .check input { flex: 0 0 24px; width: 24px; height: 24px; min-height: 24px; }
    .plant-choices { display: flex; flex-direction: column; gap: 4px; padding-inline-start: 34px; }
    .plant-choices .check, .choices .check { margin: 4px 0; }
    .hint { margin: 0; }
    @media (max-width: 600px) { .preset-fields, .plant-choices { padding-inline-start: 0; } .preset-fields { grid-template-columns: 1fr; } }
  `];
  @property({ attribute: false }) public hass?: NotifyHass;
  @property({ attribute: false }) public l!: Localizer;
  @property({ attribute: false }) public plants: PlantRecord[] = [];
  @property({ attribute: false }) public devices: HADevice[] = [];
  @property({ attribute: false }) public entities: HAEntity[] = [];
  @property({ attribute: false }) public states: Record<string, HAState> = {};
  // Opened from a plant page: the new notification starts with that plant chosen.
  @property({ attribute: false }) public plantId: string | null = null;
  @state() private _draft: Draft = { kind: "daily_report", time: "08:00", delayMinutes: 30, quiet: false, quietFrom: "22:00", quietTo: "07:00", allPlants: true, plantIds: new Set(), target: "", error: "" };
  // The notification automations the panel found, or null while it looks.
  @property({ attribute: false }) public found: FoundNotification[] | null = null;

  connectedCallback(): void {
    super.connectedCallback();
    if (this.plantId && !this.hasUpdated) this._draft = { ...this._draft, allPlants: false, plantIds: new Set([this.plantId]) };
  }
  protected firstUpdated(): void {
    const dialog = this.shadowRoot?.querySelector("dialog");
    openModal(dialog);
    this.shadowRoot?.querySelector<HTMLElement>("h2")?.focus();
  }
  // A select's value can only be set once its options exist, which is after
  // the select itself was rendered.
  protected updated(): void {
    const delay = this.shadowRoot?.querySelector<HTMLSelectElement>("#water-delay");
    if (delay) delay.value = String(this._draft.delayMinutes);
    const send = this.shadowRoot?.querySelector<HTMLSelectElement>("#send-to");
    const targets = this._targets();
    if (send) send.value = targetValue(targets.find(item => targetValue(item) === this._draft.target) ?? targets[0]!);
  }
  private _close(): void {
    closeModal(this.shadowRoot?.querySelector("dialog"));
    this.dispatchEvent(new CustomEvent("notifications-close"));
  }
  private _trapFocus(e: KeyboardEvent): void {
    if (e.key !== "Tab") return;
    const nodes = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("button:not([disabled]),a[href],input:not([disabled]),select:not([disabled])")];
    const first = nodes[0]; const last = nodes.at(-1); const active = this.shadowRoot?.activeElement;
    if (e.shiftKey && (active === first || active?.matches("#notifications-title"))) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first?.focus(); }
  }
  private _edit(changes: Partial<Draft>): void { this._draft = { ...this._draft, error: "", ...changes }; }
  private _targets(): NotifyTarget[] { return notifyTargets(this.states, this.hass?.services); }
  private _choosable(): { id: string; name: string; deviceId: string }[] {
    return this.plants.map(plant => ({ id: plant.id, name: plant.name, deviceId: plantDevice(plant, this.devices)?.id ?? "" }))
      .filter(plant => plant.deviceId).sort((a, b) => a.name.localeCompare(b.name));
  }
  private _deviceIds(): string[] | null {
    if (this._draft.allPlants) return null;
    return this._choosable().filter(plant => this._draft.plantIds.has(plant.id)).map(plant => plant.deviceId);
  }
  private _open(): void {
    const draft = this._draft; const deviceIds = this._deviceIds();
    if (deviceIds && !deviceIds.length) {
      this._edit({ error: this.l.t("notifications.error_no_plants") });
      void this.updateComplete.then(() => this.shadowRoot?.querySelector<HTMLElement>(".plant-choices input")?.focus());
      return;
    }
    const targets = this._targets();
    const target = targets.find(item => targetValue(item) === draft.target) ?? targets[0]!;
    const config = buildNotification({ kind: draft.kind, time: draft.time, delayMinutes: draft.delayMinutes, quiet: draft.kind === "needs_water" && draft.quiet ? { from: draft.quietFrom, to: draft.quietTo } : null, plantDeviceIds: deviceIds, allPlantsEntityId: allPlantsEntityId(this.entities), target }, this.l);
    const l = this.l;
    // The dialog is gone by the time the fallback runs; the panel stays.
    const host = (this.getRootNode() as ShadowRoot).host ?? this;
    const toast = (message: string) => host.dispatchEvent(new CustomEvent("hass-notification", { bubbles: true, composed: true, detail: { message, duration: 8000 } }));
    openAutomationEditor(this, config, () => toast(l.t("notifications.editor_fallback")));
    this._close();
  }
  protected render() {
    const l = this.l; const draft = this._draft;
    const targets = this._targets();
    const entities = targets.filter(t => t.kind === "entity"); const services = targets.filter(t => t.kind === "service");
    const selected = targets.find(item => targetValue(item) === draft.target) ?? targets[0]!;
    const plants = this._choosable();
    const deviceIds = this._deviceIds();
    const exists = (!deviceIds || deviceIds.length > 0) && (this.found ?? []).some(item => item.marker === notificationMarker(draft.kind, deviceIds) && this.states[item.entityId]);
    const option = (target: NotifyTarget, label: string) => html`<option value=${targetValue(target)} ?selected=${targetValue(target) === targetValue(selected)}>${label}</option>`;
    return html`<dialog class="care-dialog notifications-dialog" aria-labelledby="notifications-title" aria-describedby="notifications-intro" @cancel=${(e: Event) => { e.preventDefault(); this._close(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => this._close())} @keydown=${(e: KeyboardEvent) => this._trapFocus(e)}>
      <h2 id="notifications-title" tabindex="-1">${l.t("notifications.add_title")}</h2>
      <div class="dialog-body">
        <p class="muted hint" id="notifications-intro">${l.t("notifications.intro")}</p>
        <fieldset class="choices"><legend class="field-label">${l.t("notifications.kind")}</legend>
          <div class="preset">
            <label class="check"><input type="radio" name="notification-kind" value="daily_report" .checked=${draft.kind === "daily_report"} aria-describedby="daily-help" @change=${() => this._edit({ kind: "daily_report" })}>
              <span class="choice-text"><span>${l.t("notifications.daily")}</span><span class="small muted" id="daily-help">${l.t("notifications.daily_help")}</span></span></label>
            ${draft.kind === "daily_report" ? html`<div class="preset-fields"><label>${l.t("notifications.daily_time")}<input id="daily-time" type="time" required .value=${draft.time} @change=${(e: Event) => this._edit({ time: (e.target as HTMLInputElement).value || "08:00" })}></label></div>` : nothing}
          </div>
          <div class="preset">
            <label class="check"><input type="radio" name="notification-kind" value="needs_water" .checked=${draft.kind === "needs_water"} @change=${() => this._edit({ kind: "needs_water" })}>
              <span class="choice-text"><span>${l.t("notifications.water")}</span></span></label>
            ${draft.kind === "needs_water" ? html`<div class="preset-fields">
              <label>${l.t("notifications.water_delay")}<select id="water-delay" @change=${(e: Event) => this._edit({ delayMinutes: Number((e.target as HTMLSelectElement).value) })}>
                ${DELAY_CHOICES.map(minutes => html`<option value=${String(minutes)} ?selected=${draft.delayMinutes === minutes}>${delayText(l, minutes)}</option>`)}</select></label>
              <label class="check"><input type="checkbox" .checked=${draft.quiet} aria-describedby="quiet-help" @change=${(e: Event) => this._edit({ quiet: (e.target as HTMLInputElement).checked })}>
                <span class="choice-text"><span>${l.t("notifications.quiet")}</span><span class="small muted" id="quiet-help">${l.t("notifications.quiet_help")}</span></span></label>
              ${draft.quiet ? html`<label>${l.t("notifications.quiet_from")}<input id="quiet-from" type="time" required .value=${draft.quietFrom} @change=${(e: Event) => this._edit({ quietFrom: (e.target as HTMLInputElement).value || "22:00" })}></label>
                <label>${l.t("notifications.quiet_to")}<input id="quiet-to" type="time" required .value=${draft.quietTo} @change=${(e: Event) => this._edit({ quietTo: (e.target as HTMLInputElement).value || "07:00" })}></label>` : nothing}
            </div>` : nothing}
          </div>
        </fieldset>
        <fieldset class="choices"><legend class="field-label">${l.t("notifications.plants")}</legend>
          <label class="check"><input type="radio" name="notification-plants" value="all" .checked=${draft.allPlants} @change=${() => this._edit({ allPlants: true })}><span>${l.t("notifications.plants_all")}</span></label>
          <label class="check"><input type="radio" name="notification-plants" value="choose" .checked=${!draft.allPlants} ?disabled=${!plants.length} @change=${() => this._edit({ allPlants: false })}><span>${l.t("notifications.plants_choose")}</span></label>
          ${!draft.allPlants ? html`<div class="plant-choices">${plants.map(plant => html`<label class="check"><input type="checkbox" .checked=${draft.plantIds.has(plant.id)} aria-invalid=${draft.error ? "true" : "false"} aria-describedby=${draft.error ? "plants-error" : nothing}
              @change=${(e: Event) => { const next = new Set(draft.plantIds); if ((e.target as HTMLInputElement).checked) next.add(plant.id); else next.delete(plant.id); this._edit({ plantIds: next }); }}><span>${plant.name}</span></label>`)}
            ${draft.error ? html`<span class="error-text small" id="plants-error" role="alert">${draft.error}</span>` : nothing}</div>` : nothing}
        </fieldset>
        <label>${l.t("notifications.send_to")}<select id="send-to" @change=${(e: Event) => this._edit({ target: (e.target as HTMLSelectElement).value })}>
          ${entities.length ? html`<optgroup label=${l.t("notifications.group_entities")}>${entities.map(t => option(t, t.kind === "entity" ? t.label : ""))}</optgroup>` : nothing}
          ${services.length ? html`<optgroup label=${l.t("notifications.group_services")}>${services.map(t => option(t, t.kind === "service" ? t.label : ""))}</optgroup>` : nothing}
          ${option({ kind: "persistent" }, l.t("notifications.persistent"))}
        </select></label>
        ${exists ? html`<p class="hint" role="status">${l.t("notifications.exists")}</p>` : nothing}
        <p class="small muted hint">${l.t("notifications.yaml_help")}</p>
        <div class="actions dialog-actions"><span class="spacer"></span>
          <button type="button" @click=${() => this._close()}>${l.t("common.cancel")}</button>
          <button type="button" class="primary" @click=${() => this._open()}>${l.t("notifications.open_editor")}</button></div>
      </div></dialog>`;
  }
}
// The Notifications page: the notification automations made here, each with
// an on/off switch, its plants, when it last sent a message and Edit. "Add
// notification" asks the panel for the setup dialog.
export class SmartPlantsNotificationsPage extends LitElement {
  static styles = [themeFallbacks, styles, switchStyles, css`
    .notify-list { list-style: none; padding: 0; margin: 0; border: 1px solid var(--divider-color, #ddd); border-radius: 12px; }
    .notify-list li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 4px 12px; align-items: center; padding: 10px 14px; margin: 0; }
    .notify-list li + li { border-top: 1px solid var(--divider-color, #ddd); }
    .notify-list .row-text { display: flex; flex-direction: column; min-width: 0; }
    .existing { padding: 0; border: 0; margin: 0; background: none; }
    .notify-empty { display: flex; gap: 12px; align-items: flex-start; margin: 0; background: none; padding: 12px 14px; border: 1px solid var(--divider-color, #ddd); border-radius: 12px; }
    .notify-empty-icon { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%;
      background: color-mix(in srgb, var(--primary-color, #009ac7) 12%, transparent); color: var(--primary-color, #009ac7); }
    .notify-empty h2 { margin: 0; }
    .notify-empty p { margin: 2px 0 8px; }
    .notify-list a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 8px; }
    .notify-list .toggle-error { grid-column: 1 / -1; }
    .notify-page { display: flex; flex-direction: column; gap: 16px; max-width: 760px; }
    .existing h2 { margin: 0 0 8px; font-size: 1rem; font-weight: 500; }
    .notify-page .actions { margin: 0; }
  `];
  @property({ attribute: false }) public hass?: HomeAssistantLike;
  @property({ attribute: false }) public l!: Localizer;
  @property({ attribute: false }) public plants: PlantRecord[] = [];
  @property({ attribute: false }) public devices: HADevice[] = [];
  @property({ attribute: false }) public states: Record<string, HAState> = {};
  // The notification automations the panel found, or null while it looks.
  @property({ attribute: false }) public found: FoundNotification[] | null = null;
  @state() private _toggling: ReadonlySet<string> = new Set();
  // The last failed on/off switch and why, shown under its row.
  @state() private _toggleError: { entityId: string; message: string } | null = null;

  private _add(button: HTMLElement): void {
    this.dispatchEvent(new CustomEvent("notifications-add", { detail: { trigger: button } }));
  }
  // Home Assistant's own client-side navigation for a plain click.
  private _link(event: MouseEvent): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState(null, "", (event.currentTarget as HTMLAnchorElement).getAttribute("href"));
    window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  }
  private async _toggle(entityId: string, input: HTMLInputElement): Promise<void> {
    const on = input.checked;
    const hass = this.hass; if (!hass || this._toggling.has(entityId)) return;
    this._toggling = new Set([...this._toggling, entityId]); this._toggleError = null;
    try { await hass.connection.sendMessagePromise({ type: "call_service", domain: "automation", service: on ? "turn_on" : "turn_off", target: { entity_id: entityId } }); }
    catch (e) {
      // The switch goes back to the automation's state; the row says why.
      input.checked = this.states[entityId]?.state === "on";
      const state = this.states[entityId]; const name = typeof state?.attributes.friendly_name === "string" && state.attributes.friendly_name ? state.attributes.friendly_name : entityId;
      const reason = e && typeof e === "object" && "message" in e && typeof e.message === "string" && e.message ? e.message : this.l.t("api_error.unknown");
      this._toggleError = { entityId, message: this.l.t(on ? "notifications.toggle_on_failed" : "notifications.toggle_off_failed", { name, error: reason }) };
    }
    finally { const next = new Set(this._toggling); next.delete(entityId); this._toggling = next; }
  }
  protected render() {
    const l = this.l;
    if (!this.found) return html`<p class="muted" role="status">${l.t("notifications.loading")}</p>`;
    const rows = this.found.map(item => ({ ...item, state: this.states[item.entityId] })).filter(item => item.state);
    if (!rows.length) return html`<div class="notify-page"><section class="notify-empty" aria-labelledby="notifications-empty">
      <span class="notify-empty-icon" aria-hidden="true"><ha-icon icon="mdi:bell-outline"></ha-icon></span>
      <div class="row-text"><h2 id="notifications-empty">${l.t("notifications.empty_heading")}</h2>
        <p class="small muted">${l.t("notifications.empty_body")}</p>
        <div><button type="button" class="primary" @click=${(e: Event) => this._add(e.currentTarget as HTMLElement)}>${l.t("notifications.empty_action")}</button></div></div>
    </section></div>`;
    return html`<div class="notify-page"><section class="existing" aria-labelledby="notifications-existing">
      <h2 id="notifications-existing">${l.t("notifications.existing")}</h2>
      <ul class="notify-list">${rows.map(({ entityId, state, deviceIds }) => {
        const name = typeof state!.attributes.friendly_name === "string" && state!.attributes.friendly_name ? state!.attributes.friendly_name : entityId;
        const last = state!.attributes.last_triggered; const id = state!.attributes.id;
        const sent = typeof last === "string" && last ? l.t("notifications.last_sent", { time: relativeTime(l, last) }) : l.t("notifications.never_sent");
        return html`<li>
          <input class="switch" type="checkbox" role="switch" aria-label=${name} aria-describedby=${`sent-${entityId}`} .checked=${state!.state === "on"} ?disabled=${this._toggling.has(entityId) || state!.state === "unavailable"}
            @change=${(e: Event) => void this._toggle(entityId, e.target as HTMLInputElement)}>
          <span class="row-text"><span>${name}</span><span class="small muted"><span class="covers">${coverageText(l, deviceIds, this.plants, this.devices)}</span> · <span id=${`sent-${entityId}`}>${sent}</span></span></span>
          ${typeof id === "string" && id ? html`<a href=${`/config/automation/edit/${encodeURIComponent(id)}`} @click=${(e: MouseEvent) => this._link(e)} aria-label=${l.t("notifications.edit_label", { name })}>${l.t("notifications.edit")}</a>` : html`<span></span>`}
          ${this._toggleError?.entityId === entityId ? html`<span class="error-text small toggle-error" role="alert">${this._toggleError.message}</span>` : nothing}
        </li>`;
      })}</ul></section>
      <div class="actions"><button type="button" class="primary" @click=${(e: Event) => this._add(e.currentTarget as HTMLElement)}>${l.t("notifications.add")}</button></div></div>`;
  }
}
if (!customElements.get("smart-plants-notifications-page")) customElements.define("smart-plants-notifications-page", SmartPlantsNotificationsPage);
if (!customElements.get("smart-plants-notifications")) customElements.define("smart-plants-notifications", SmartPlantsNotifications);
declare global { interface HTMLElementTagNameMap { "smart-plants-notifications": SmartPlantsNotifications; "smart-plants-notifications-page": SmartPlantsNotificationsPage } }
