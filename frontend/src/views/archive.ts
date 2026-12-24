// The archive of retired plants: a quiet list, a plain page per plant with its
// photo, dates and care log, and the Restore and Delete for good dialogs. A
// retired plant has no device or entities, so everything here comes from the
// archive commands. The panel shows this page only once a plant was retired.
import { LitElement, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { closeModal, modalClosed, noteModalFocus, openModal } from "../modal.js";
import type { PropertyValues } from "lit";
import { api, ApiError } from "../api.js";
import { isMessageKey } from "../localize.js";
import type { Localizer } from "../localize.js";
import { speciesCommonName } from "../model.js";
import { isReadingRole, readingLabel } from "../status.js";
import { styles } from "../styles.js";
import { themeFallbacks } from "../components/shared-styles.js";
import "../components/index.js";
import { CARE_ICONS, careDetails, plantStyles } from "./plant.js";
import { carePhotoStyles, renderThumbGrid } from "./care-photos.js";
import { photoCount } from "../care-photos.js";
import "../components/sp-photo-viewer.js";
import type { ViewerItem } from "../components/sp-photo-viewer.js";
import { renderCareTimeline, timelineStyles } from "./care-timeline.js";
import { TimelineWidth } from "../timeline-width.js";
import { ageLabel, ageText, timelinePhotos } from "../timeline-model.js";
import type { ArchivedPlantSummary, ArchivedPlantView, CareEvent, HomeAssistantLike, PhotoMeta, PhotoSize, PlantRecord, RestoreCheck } from "../types.js";
import { photoQueue } from "../photo-queue.js";
import { inputMaxLength, withinChars } from "../text.js";

// Whole months from `start` to `end`, for "Monitored for 2 years, 3 months".
export function monthsBetween(start: string, end: string): number {
  const a = new Date(start); const b = new Date(end);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) || b < a) return 0;
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
  if (b.getUTCDate() < a.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

// Whole days from `start` to `end`, for a plant monitored less than a month.
export function daysBetween(start: string, end: string): number {
  const a = new Date(start).getTime(); const b = new Date(end).getTime();
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return 0;
  return Math.floor((b - a) / 86_400_000);
}

// Years and months; under a month, days (or "less than a day") when given.
export function durationText(l: Localizer, months: number, days?: number): string {
  if (months === 0 && days !== undefined) return days ? l.tn(days, "archive.days_one", "archive.days_other") : l.t("archive.less_than_day");
  const years = Math.floor(months / 12); const rest = months % 12;
  const y = years ? l.tn(years, "archive.years_one", "archive.years_other") : "";
  const m = rest || !years ? l.tn(rest, "archive.months_one", "archive.months_other") : "";
  return y && m ? l.t("archive.duration_both", { years: y, months: m }) : y || m;
}

// The date part of a timestamp in the viewer's locale; acquired dates may be
// stored as a plain date.
function dayText(l: Localizer, value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? l.date(value) : l.date(new Date(value).toISOString().slice(0, 10));
}

function monthYear(l: Localizer, value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(l.language, { month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

export function speciesText(l: Localizer, plant: ArchivedPlantSummary): string {
  const snapshot = plant.species?.snapshot;
  if (!snapshot) return "";
  const common = speciesCommonName(snapshot, l.language);
  return [snapshot.latin_name, common].filter(Boolean).join(" · ");
}

export class SmartPlantsArchive extends LitElement {
  static styles = [themeFallbacks, styles, plantStyles, carePhotoStyles, timelineStyles, css`
    :host { display: block; }
    .archive { display: flex; flex-direction: column; gap: 16px; max-width: 760px; }
    .archive-list { list-style: none; margin: 0; padding: 0; }
    .archive-list li { margin: 0; }
    .archive-row { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 12px; align-items: center; width: 100%; min-height: 60px; padding: 10px 16px; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; border-radius: 0; }
    .archive-list li + li .archive-row { border-top: 1px solid var(--divider-color, #e0e0e0); }
    .archive-row:hover { background: color-mix(in srgb, currentColor 5%, transparent); }
    .archive-row:focus-visible { outline: 2px solid var(--sp-primary, var(--primary-color)); outline-offset: -2px; }
    .row-text { display: flex; flex-direction: column; min-width: 0; }
    .row-text span { overflow: hidden; text-overflow: ellipsis; }
    .hero { display: flex; gap: 16px; align-items: center; padding: 16px; flex-wrap: wrap; }
    .hero h2 { margin: 0; font-size: 1.25rem; font-weight: 500; }
    .hero .row-text { gap: 2px; }
    .facts { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 6px 16px; margin: 0; padding: 0 16px 16px; }
    .facts dt { color: var(--secondary-text-color); }
    .facts dd { margin: 0; }
    .card-h { padding: 12px 16px 0; }
    .card-h h3 { margin: 0; font-size: 1rem; font-weight: 500; }
    .footer { display: flex; gap: 8px; flex-wrap: wrap; justify-content: space-between; }
    .sensor-list { margin: 4px 0 0; padding-inline-start: 20px; }
    dialog label.check { display: flex; gap: 8px; align-items: flex-start; }
    dialog .field { display: flex; flex-direction: column; gap: 4px; }
    dialog input[type=text] { min-height: 40px; }
  `];
  @property({ attribute: false }) public hass?: HomeAssistantLike;
  @property({ attribute: false }) public l!: Localizer;
  // The retired plant to show, or null for the list.
  @property({ attribute: false }) public plantId: string | null = null;
  // How many plants are retired. When it changes (a plant was retired,
  // restored or deleted, maybe in another browser), the list is read again.
  @property({ attribute: false }) public archivedCount = 0;
  private readonly _timelineWidth = new TimelineWidth(this);
  @state() private _list: ArchivedPlantSummary[] | null = null;
  @state() private _detail: ArchivedPlantView | null = null;
  @state() private _error = "";
  // Downloaded photos by plant, photo and size; ThumbHash previews by image id.
  @state() private _photos: Record<string, Blob> = {};
  @state() private _photoMeta: PhotoMeta = {};
  @state() private _dialog: "restore" | "delete" | null = null;
  @state() private _check: RestoreCheck | null = null;
  @state() private _name = "";
  @state() private _shareSensors = false;
  @state() private _busy = false;
  @state() private _dialogError = "";
  // "With photos" shows the care log as a timeline.
  @state() private _careFilter: "all" | "photos" = "all";
  // The entry whose photos the read-only viewer shows, or with `timeline`
  // the photos of the whole timeline; and where focus returns.
  @state() private _viewer: { eventId: string; index: number; timeline?: boolean } | null = null;
  private _viewerReturn: HTMLElement | null = null;
  private _request = 0;
  private _photoRequests = new Map<string, AbortController>();

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this._cancelPhotos();
    this._photos = {}; this._request++;
  }
  protected willUpdate(changed: PropertyValues<this>): void {
    // The photos of the page left behind are no longer wanted.
    if (changed.has("plantId")) { this._cancelPhotos(); this._viewer = null; this._viewerReturn = null; this._careFilter = "all"; }
    if (changed.has("plantId") || (changed.has("hass") && !changed.get("hass") && this.hass)) void this._load();
    else if (changed.has("archivedCount") && changed.get("archivedCount") !== undefined && !this.plantId) void this._load();
  }
  protected updated(changed: PropertyValues): void {
    if (changed.has("_dialog") && this._dialog) {
      const dialog = this.shadowRoot?.querySelector("dialog");
      openModal(dialog);
      this.shadowRoot?.querySelector<HTMLElement>("dialog h2")?.focus();
    }
  }
  private _friendly(e: unknown): string {
    const key = e instanceof ApiError ? `api_error.${e.code}` : "";
    return this.l.t(isMessageKey(key) ? key : "api_error.unknown");
  }
  private async _load(): Promise<void> {
    const hass = this.hass; if (!hass) return;
    const request = ++this._request; const plantId = this.plantId;
    this._error = "";
    try {
      if (plantId) {
        this._detail = null;
        const detail = await api.archiveGet(hass, plantId);
        if (request !== this._request) return;
        this._detail = detail;
      } else {
        const { plants, photoMeta } = await api.archiveList(hass);
        if (request !== this._request) return;
        this._list = plants; this._photoMeta = { ...this._photoMeta, ...photoMeta };
      }
    } catch (e) {
      if (request !== this._request) return;
      if (plantId && e instanceof ApiError && e.code === "not_found") { this._open(null, true); return; }
      this._error = this._friendly(e);
    }
  }
  private _cancelPhotos(): void {
    for (const abort of this._photoRequests.values()) abort.abort();
    this._photoRequests.clear();
  }
  // Fetches a photo once its tile comes near the screen: a small copy for the
  // list, a larger one for the plant's page.
  private _photo(plant: ArchivedPlantSummary, size: PhotoSize): void {
    const hass = this.hass; const image = plant.image;
    if (!hass || !image) return;
    const key = `${plant.id}/${image.id}/${size}`;
    if (this._photos[key] || this._photoRequests.has(key)) return;
    const abort = new AbortController(); this._photoRequests.set(key, abort);
    void photoQueue.run(() => api.fetchImage(hass, plant.id, image.id, abort.signal, size), abort.signal).then(blob => {
      if (abort.signal.aborted || !this.isConnected) return;
      this._photos = { ...this._photos, [key]: blob };
    }).catch(() => undefined).finally(() => { if (this._photoRequests.get(key) === abort) this._photoRequests.delete(key); });
  }
  private _renderPhoto(plant: ArchivedPlantSummary, size: PhotoSize) {
    const image = plant.image;
    return html`<sp-plant-photo size=${size === "thumb" ? "small" : "large"} .l=${this.l} .name=${plant.name} .photoId=${image?.id ?? null}
      .photo=${image ? this._photos[`${plant.id}/${image.id}/${size}`] ?? null : null} .thumbhash=${image ? this._photoMeta[image.id]?.thumbhash ?? null : null}
      @photo-wanted=${() => this._photo(plant, size)}></sp-plant-photo>`;
  }
  private _open(plantId: string | null, replace = false): void {
    this.dispatchEvent(new CustomEvent("archive-open", { detail: { plantId, replace } }));
  }
  private async _openRestore(): Promise<void> {
    const hass = this.hass; const detail = this._detail; if (!hass || !detail || this._busy) return;
    this._busy = true; this._dialogError = "";
    try {
      const check = await api.restoreCheck(hass, detail.id);
      this._check = check; this._name = check.suggested_name; this._shareSensors = false; this._dialog = "restore";
    } catch (e) { this._error = this._friendly(e); }
    finally { this._busy = false; }
  }
  private _close(): void {
    closeModal(this.shadowRoot?.querySelector("dialog"));
    this._dialog = null; this._dialogError = ""; this._check = null;
    void this.updateComplete.then(() => this.shadowRoot?.querySelector<HTMLElement>(".footer button")?.focus());
  }
  private async _restore(): Promise<void> {
    const hass = this.hass; const detail = this._detail; const check = this._check; if (!hass || !detail || !check || this._busy) return;
    const name = this._name.trim();
    if (!name) { this._dialogError = this.l.t("archive.restore_name_required"); return; }
    if (!withinChars(name, 200)) { this._dialogError = this.l.t("archive.restore_name_length"); return; }
    this._busy = true; this._dialogError = "";
    try {
      const plant: PlantRecord = await api.restore(hass, detail.id, detail.revision, name, this._shareSensors, check);
      closeModal(this.shadowRoot?.querySelector("dialog")); this._dialog = null;
      this.dispatchEvent(new CustomEvent("archive-restored", { detail: { plant } }));
    } catch (e) {
      if (e instanceof ApiError && e.code === "conflict") await this._recheck(check);
      else this._dialogError = this._friendly(e);
    }
    finally { this._busy = false; }
  }
  // Another plant took the name or a sensor after the dialog opened: the
  // dialog shows the new check and the user decides again.
  private async _recheck(before: RestoreCheck): Promise<void> {
    const hass = this.hass; const detail = this._detail; if (!hass || !detail) return;
    try {
      const check = await api.restoreCheck(hass, detail.id);
      if (this._dialog !== "restore" || this._detail !== detail) return;
      // When the sensors are as before, the chosen name was refused because
      // another plant has it, so offer the free name instead.
      const ids = (c: RestoreCheck) => c.sources_in_use.map(item => item.entity_id).sort().join(",");
      if (check.name_taken && (!before.name_taken || ids(check) === ids(before))) this._name = check.suggested_name;
      this._shareSensors = false; this._check = check;
      this._dialogError = this.l.t("archive.restore_changed");
    } catch (e) { this._dialogError = this._friendly(e); }
  }
  private async _delete(): Promise<void> {
    const hass = this.hass; const detail = this._detail; if (!hass || !detail || this._busy) return;
    this._busy = true; this._dialogError = "";
    try {
      await api.deleteArchived(hass, detail.id, detail.revision);
      closeModal(this.shadowRoot?.querySelector("dialog")); this._dialog = null;
      this.dispatchEvent(new CustomEvent("archive-deleted", { detail: { plantId: detail.id, name: detail.name } }));
    } catch (e) { this._dialogError = this._friendly(e); }
    finally { this._busy = false; }
  }
  private _trapFocus(e: KeyboardEvent): void {
    if (e.key !== "Tab") return;
    const nodes = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled])")];
    const first = nodes[0]; const last = nodes.at(-1); const active = this.shadowRoot?.activeElement;
    if (e.shiftKey && (active === first || active?.matches("h2"))) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first?.focus(); }
  }
  private _roleText(role: string): string { return isReadingRole(role) ? readingLabel(this.l, role) : role; }

  private _renderList() {
    const l = this.l; const list = this._list;
    if (!list) return html`<p class="muted" role="status">${l.t("archive.loading")}</p>`;
    if (!list.length) return html`<div class="archive"><p>${l.t("archive.empty")}</p><div><button type="button" @click=${() => this.dispatchEvent(new CustomEvent("archive-close"))}>${l.t("panel.back_to_overview")}</button></div></div>`;
    return html`<div class="archive">
      <section class="sp-card" aria-label=${l.t("archive.title")}><ul class="archive-list">${repeat(list, plant => plant.id, plant => {
        const species = speciesText(l, plant);
        const dates = l.t("archive.date_range", { start: monthYear(l, plant.acquired_at ?? plant.created_at), end: monthYear(l, plant.archived_at) });
        return html`<li><button type="button" class="archive-row" @click=${() => this._open(plant.id)}>
          ${this._renderPhoto(plant, "thumb")}
          <span class="row-text"><span>${plant.name}</span>${species ? html`<span class="small muted">${species}</span>` : nothing}</span>
          <span class="small muted">${dates}</span></button></li>`;
      })}</ul></section></div>`;
  }
  private _renderDetail() {
    const l = this.l; const plant = this._detail;
    if (!plant) return html`<p class="muted" role="status">${l.t("archive.loading")}</p>`;
    const species = speciesText(l, plant);
    const start = plant.acquired_at ?? plant.created_at;
    const fieldLabel = (key: string) => { const k = `care_field.${key}`; return isMessageKey(k) ? l.t(k) : key; };
    // How often each kind of care was logged, only for kinds that occur.
    const photos = plant.events.reduce((n, event) => n + photoCount(event), 0);
    const tally = [...(Object.keys(CARE_ICONS) as (keyof typeof CARE_ICONS)[]).map(kind => [kind, plant.events.filter(event => event.kind === kind).length] as const)
      .filter(([, n]) => n > 0).map(([kind, n]) => l.t("archive.care_count", { kind: l.t(`care_kind.${kind}`), count: n })),
      ...photos ? [l.t("care_photos.archive_count", { count: photos })] : []].join(" · ");
    // Only a log with photos offers the timeline.
    const timeline = !!photos && this._careFilter === "photos";
    const thumbs = (event: CareEvent) => renderThumbGrid({ l, hass: this.hass, plantId: plant.id, event, photos: plant.care_photos ?? {}, kind: l.t(`care_kind.${event.kind}`),
      onOpen: (item, index, trigger) => { this._viewerReturn = trigger; this._viewer = { eventId: item.id, index }; } });
    return html`<div class="archive pd">
      <section class="sp-card"><div class="hero">
        ${this._renderPhoto(plant, "thumb2x")}
        <div class="row-text"><h2>${plant.name}</h2>${species ? html`<span class="muted">${species}</span>` : nothing}${plant.area_name ? html`<span class="small muted">${plant.area_name}</span>` : nothing}</div></div>
        <dl class="facts">
          ${plant.acquired_at ? html`<dt>${l.t("archive.fact_acquired")}</dt><dd>${dayText(l, plant.acquired_at)}</dd>` : nothing}
          <dt>${l.t("archive.fact_added")}</dt><dd>${dayText(l, plant.created_at)}</dd>
          <dt>${l.t("archive.fact_retired")}</dt><dd>${dayText(l, plant.archived_at)}</dd>
          <dt>${l.t("archive.fact_monitored")}</dt><dd>${durationText(l, monthsBetween(start, plant.archived_at), daysBetween(start, plant.archived_at))}</dd>
        </dl></section>
      <section class="sp-card" aria-labelledby="archive-care"><div class="card-h"><h3 id="archive-care">${l.t("archive.care_heading")}</h3></div>
        ${photos ? html`<div class="care-filters"><div class="row" role="group" aria-label=${l.t("care.filter_label")}>${(["all", "photos"] as const).map(filter => html`<button type="button" class="fchip"
          aria-pressed=${timeline === (filter === "photos") ? "true" : "false"} @click=${() => { this._careFilter = filter; }}>${filter === "all" ? l.t("care.filter_all") : l.t("care_photos.filter")}</button>`)}</div>
          <p class="small muted">${tally}</p></div>`
        : tally ? html`<p class="small muted card-b">${tally}</p>` : nothing}
        ${timeline ? renderCareTimeline({ l, columns: this._timelineWidth.columns, years: true, hass: this.hass, plantId: plant.id, events: plant.events.filter(event => photoCount(event) > 0), photos: plant.care_photos ?? {}, acquiredAt: plant.acquired_at,
          title: event => l.t(`care_kind.${event.kind}`), level: 4, onOpen: (event, photoId, trigger) => this._openTimeline(plant, event, photoId, trigger) })
        : plant.events.length ? html`<ul class="list" aria-label=${l.t("care.events_label")}>${plant.events.map(event => {
          const extra = careDetails(l, event, fieldLabel);
          return html`<li class="li"><span class="ic tonal" aria-hidden="true"><ha-icon .icon=${CARE_ICONS[event.kind]}></ha-icon></span>
            <span class="li-main"><span class="li-title">${l.t(`care_kind.${event.kind}`)}</span><span class="li-sub"><time datetime=${event.occurred_at}>${l.recordedDateTime(event.occurred_at)}</time>${extra.map(part => html` · <span class="prose">${part}</span>`)}</span>${thumbs(event)}</span><span></span></li>`;
        })}</ul>` : html`<p class="card-b muted">${l.t("care.empty")}</p>`}</section>
      <div class="footer">
        <button type="button" class="btn filled" ?disabled=${this._busy} @click=${() => void this._openRestore()}><ha-icon aria-hidden="true" icon="mdi:restore"></ha-icon>${l.t("archive.restore")}</button>
        <button type="button" class="btn danger" ?disabled=${this._busy} @click=${() => { this._dialogError = ""; this._dialog = "delete"; }}><ha-icon aria-hidden="true" icon="mdi:delete-outline"></ha-icon>${l.t("archive.delete")}</button>
      </div>
      ${this._dialog === "restore" ? this._renderRestoreDialog(plant) : this._dialog === "delete" ? this._renderDeleteDialog(plant) : nothing}
      ${this._renderViewer(plant)}
    </div>`;
  }
  // The photos of the timeline in viewer order.
  private _timelineItems(plant: ArchivedPlantView): ViewerItem[] {
    return timelinePhotos(plant.events).map(({ event, photoId }) => ({ event, photoId, kind: this.l.t(`care_kind.${event.kind}`), age: ageText(this.l, plant.acquired_at, event.local_date), ageLabel: ageLabel(this.l, plant.acquired_at, event.local_date) }));
  }
  private _openTimeline(plant: ArchivedPlantView, event: CareEvent, photoId: string, trigger: HTMLElement): void {
    const index = this._timelineItems(plant).findIndex(item => item.event.id === event.id && item.photoId === photoId);
    this._viewerReturn = trigger; this._viewer = { eventId: event.id, index: Math.max(0, index), timeline: true };
  }
  // A retired plant's photos can be looked at and downloaded, not removed.
  // Closing the timeline's viewer returns focus to the photo shown last.
  private _renderViewer(plant: ArchivedPlantView) {
    const viewer = this._viewer; if (!viewer) return nothing;
    const items = viewer.timeline ? this._timelineItems(plant) : null;
    const event = viewer.timeline ? undefined : plant.events.find(item => item.id === viewer.eventId);
    if (items ? !items.length : !event) return nothing;
    return html`<sp-photo-viewer .hass=${this.hass} .from=${this._viewerReturn} .l=${this.l} .plantId=${plant.id} .plantName=${plant.name} .event=${event ?? null} .items=${items} .kind=${event ? this.l.t(`care_kind.${event.kind}`) : ""}
      .photos=${plant.care_photos ?? {}} .index=${viewer.index} readOnly @viewer-close=${(e: CustomEvent<{ photoId: string | null }>) => {
        this._viewer = null; const target = this._viewerReturn; this._viewerReturn = null;
        const photoId = items ? e.detail?.photoId : null;
        void this.updateComplete.then(() => {
          const shown = photoId ? this.renderRoot?.querySelector<HTMLElement>(`.tl [data-photo="${photoId}"]`) : null;
          (shown ?? (target?.isConnected ? target : null))?.focus();
        });
      }}></sp-photo-viewer>`;
  }
  private _renderRestoreDialog(plant: ArchivedPlantView) {
    const l = this.l; const check = this._check; if (!check) return nothing;
    const blocked = check.blocked === "limit" ? l.t("archive.restore_blocked_limit") : check.blocked === "busy" ? l.t("archive.restore_blocked_busy") : "";
    return html`<dialog aria-labelledby="restore-title" @cancel=${(e: Event) => { e.preventDefault(); this._close(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => this._close())} @keydown=${(e: KeyboardEvent) => this._trapFocus(e)}>
      <h2 id="restore-title" tabindex="-1">${l.t("archive.restore_title", { name: plant.name })}</h2>
      <p>${l.t("archive.restore_body")}</p>
      ${blocked ? html`<p class="error" role="alert">${blocked}</p>` : html`
        ${check.name_taken ? html`<div class="field"><label for="restore-name">${l.t("archive.restore_name")}</label>
          <input id="restore-name" type="text" maxlength=${inputMaxLength(200)} .value=${this._name} aria-describedby="restore-name-help" @input=${(e: Event) => { this._name = (e.target as HTMLInputElement).value; }}>
          <span class="small muted" id="restore-name-help">${l.t("archive.restore_name_taken", { name: plant.name })}</span></div>` : nothing}
        ${check.sources_in_use.length ? html`<div><p class="small">${l.t("archive.restore_in_use")}</p>
          <ul class="sensor-list small">${check.sources_in_use.map(item => html`<li>${this._roleText(item.role)} · ${item.entity_id} → ${item.plants.join(", ")}</li>`)}</ul>
          <label class="check"><input type="checkbox" .checked=${this._shareSensors} @change=${(e: Event) => { this._shareSensors = (e.target as HTMLInputElement).checked; }}><span>${l.t("archive.restore_share")}</span></label></div>` : nothing}
        ${check.sources_missing.length ? html`<div><p class="small">${l.t("archive.restore_missing")}</p>
          <ul class="sensor-list small">${check.sources_missing.map(item => html`<li>${this._roleText(item.role)} · ${item.entity_id}</li>`)}</ul></div>` : nothing}
        ${check.area_missing ? html`<p class="small">${l.t("archive.restore_area_missing", { area: plant.area_name ?? "" })}</p>` : nothing}`}
      ${this._dialogError ? html`<p class="error" role="alert">${this._dialogError}</p>` : nothing}
      <div class="actions"><button type="button" @click=${() => this._close()}>${l.t("common.cancel")}</button>
        <button type="button" class="primary" ?disabled=${this._busy || !!blocked} @click=${() => void this._restore()}>${check.sources_in_use.length && !this._shareSensors ? l.t("archive.restore_without") : l.t("archive.restore_confirm")}</button></div></dialog>`;
  }
  private _renderDeleteDialog(plant: ArchivedPlantView) {
    const l = this.l;
    return html`<dialog aria-labelledby="delete-title" @cancel=${(e: Event) => { e.preventDefault(); this._close(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => this._close())} @keydown=${(e: KeyboardEvent) => this._trapFocus(e)}>
      <h2 id="delete-title" tabindex="-1">${l.t("archive.delete_title", { name: plant.name })}</h2>
      <p>${l.t("archive.delete_body")}</p>
      ${this._dialogError ? html`<p class="error" role="alert">${this._dialogError}</p>` : nothing}
      <div class="actions"><button type="button" @click=${() => this._close()}>${l.t("common.cancel")}</button>
        <button type="button" class="primary" ?disabled=${this._busy} @click=${() => void this._delete()}>${l.t("archive.delete_confirm")}</button></div></dialog>`;
  }
  protected render() {
    return html`${this._error ? html`<p class="error" role="alert">${this._error}</p>` : nothing}${this.plantId ? this._renderDetail() : this._renderList()}`;
  }
}
if (!customElements.get("smart-plants-archive")) customElements.define("smart-plants-archive", SmartPlantsArchive);
declare global { interface HTMLElementTagNameMap { "smart-plants-archive": SmartPlantsArchive } }
