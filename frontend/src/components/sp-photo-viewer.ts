import { LitElement, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { api } from "../api.js";
import { ENGLISH } from "../localize.js";
import type { Localizer } from "../localize.js";
import { entryText } from "../care-photos.js";
import { detailsOf } from "../timeline-model.js";
import type { CareEvent, CarePhotos, HomeAssistantLike } from "../types.js";
import { HistoryLayer } from "../history-layer.js";
import { closeModal, modalClosed, noteModalFocus, openModal } from "../modal.js";
import { reducedMotion } from "./motion.js";
import { themeFallbacks } from "./shared-styles.js";
import "./sp-care-photo.js";

export interface PhotoRemoveDetail { eventId: string; photoId: string }
export interface ViewerCloseDetail { photoId: string | null }

// One photo of a list the viewer pages through: the photos of a timeline,
// entries newest first, the photos of one entry in upload order.
export interface ViewerItem {
  event: CareEvent;
  photoId: string;
  // The entry's kind as the page names it.
  kind: string;
  // The plant's age on the entry's day ("1 y 3 m"), or "", and the same in
  // full words for screen readers.
  age?: string;
  ageLabel?: string;
  // With photos of several plants: the photo's plant, its name and avatar.
  plantId?: string;
  plantName?: string;
  avatar?: unknown;
}

// How long a message stays over the photo, as long as Home Assistant's own.
const MESSAGE_MS = 4000;
// How long the photo takes to open from its thumbnail.
const GROW_MS = 260;
// A swipe shorter than this is a tap.
const SWIPE_PX = 50;
// The note under the photo is cut here in the image's own description.
const ALT_NOTE_MAX = 120;

// The photos of one care entry, or with `items` the photos of several (a
// timeline), one at a time, on a dark full-window modal dialog. The title
// names the entry's kind and date, a live line says which photo of how many
// is shown, and the entry's note is the caption; with `items` a line with
// the plant and its age and a strip of all photos follow. Items of several
// plants name their plant in the title too. With `more`, Next on the last
// photo asks the page for more (`viewer-more`) and goes on once they came.
// Previous and next work by button, by the arrow keys and by swiping; Escape
// and Back in the browser close, and Tab stays inside. `notify` shows a short
// message over the photo: the page's own messages would be behind the dialog.
// Its menu downloads the photo and, unless `readOnly`, removes it after asking
// (`photo-remove`; the page does the removal and hands the entries back). The
// view removes the element on `viewer-close`, whose detail names the photo
// shown last.
export class SpPhotoViewer extends LitElement {
  static styles = [themeFallbacks, css`
    :host { display: contents; }
    dialog { position: fixed; inset: 0; width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0;
      background: #000; color: #fff; display: grid; grid-template-rows: auto minmax(0, 1fr) auto; overflow: hidden; }
    dialog:not([open]) { display: none; }
    dialog::backdrop { background: #000; }
    .bar { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 8px 8px 8px 4px; }
    .titles { min-width: 0; }
    h2 { margin: 0; font-size: 1rem; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .position { margin: 0; font-size: 13px; color: #d0d0d0; }
    button.round { display: inline-grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%;
      background: rgba(0, 0, 0, .55); color: #fff; cursor: pointer; flex: none; }
    button.round:hover:not(:disabled) { background: rgba(255, 255, 255, .18); }
    button.round:disabled { opacity: .35; cursor: default; }
    button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
    .stage { position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 8px; padding: 0 8px; min-height: 0; touch-action: pan-y; }
    .frame { height: 100%; min-height: 0; display: grid; place-items: center; container-type: size; }
    .frame:focus-visible { outline: 2px solid #fff; outline-offset: -2px; }
    .message { position: absolute; inset: auto 16px 12px; z-index: 2; display: flex; justify-content: center; pointer-events: none; }
    .message span { padding: 10px 16px; border-radius: 8px; background: #f0f0f0; color: #1a1a1a; font-size: 14px; line-height: 1.4; overflow-wrap: anywhere; }
    .caption { margin: 0; padding: 12px 16px 16px; font-size: 14px; line-height: 1.4; color: #f0f0f0; overflow-wrap: anywhere; max-height: 30dvh; overflow: auto; }
    ha-icon { --mdc-icon-size: 24px; }
    ha-dropdown-item ha-icon { --mdc-icon-size: 20px; }
    .meta { display: flex; align-items: center; gap: 8px; margin: 0; padding: 10px 16px 0; font-size: 13px; color: #d0d0d0; overflow-wrap: anywhere; }
    .meta sp-plant-photo { --sp-avatar-size: 24px; --sp-avatar-radius: 50%; }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
    .caption .details { display: block; color: #d0d0d0; }
    .meta + .caption { padding-top: 4px; }
    .strip { display: flex; gap: 6px; overflow-x: auto; padding: 8px 16px max(12px, env(safe-area-inset-bottom, 0px)); scrollbar-width: none; }
    .strip::-webkit-scrollbar { display: none; }
    .strip button { flex: none; width: 44px; height: 44px; padding: 0; border: 2px solid transparent; border-radius: 8px; overflow: hidden; background: #222; cursor: pointer; opacity: .6; }
    .strip button[aria-current="true"] { border-color: #9ed36a; opacity: 1; }
    .strip button:focus-visible { outline: 2px solid #fff; outline-offset: 1px; }
    .strip sp-care-photo { border-radius: 6px; }
    .foot { min-width: 0; }
    @media (max-width: 600px) { .stage { grid-template-columns: minmax(0, 1fr); padding: 0; } .stage .nav { position: absolute; top: 50%; transform: translateY(-50%); z-index: 1; } .stage .prev { left: 4px; } .stage .next { right: 4px; } }
  `];

  @property({ attribute: false }) public hass?: HomeAssistantLike;
  @property({ attribute: false }) public l: Localizer = ENGLISH;
  @property({ attribute: false }) public plantId = "";
  // Used for the download's file name.
  @property({ attribute: false }) public plantName = "";
  @property({ attribute: false }) public event: CareEvent | null = null;
  // The entry's kind as the page names it ("Repotting", a care task's name).
  @property({ attribute: false }) public kind = "";
  @property({ attribute: false }) public photos: CarePhotos = {};
  // The photos to page through; without, the photos of `event`.
  @property({ attribute: false }) public items: ViewerItem[] | null = null;
  @property({ type: Number }) public index = 0;
  @property({ type: Boolean }) public readOnly = false;
  @property({ type: Boolean }) public busy = false;
  // The thumbnail the viewer was opened with: the photo grows out of it.
  @property({ attribute: false }) public from: HTMLElement | null = null;
  // More photos follow after the last one; and they are being loaded.
  @property({ type: Boolean }) public more = false;
  @property({ type: Boolean }) public loadingMore = false;
  // Next was pressed on the last photo: the number of photos then.
  @state() private _waitingFrom: number | null = null;
  @state() private _error = "";
  @state() private _message = "";
  private _messageTimer: ReturnType<typeof setTimeout> | undefined;
  protected readonly historyLayer = new HistoryLayer(this, () => this.close());
  private _pointer: { id: number; x: number } | null = null;

  protected firstUpdated(): void {
    const dialog = this.renderRoot.querySelector("dialog");
    openModal(dialog);
    this.renderRoot.querySelector<HTMLElement>(".frame")?.focus();
    this._grow(dialog);
  }

  // Opens the photo from its place on the page, while the page darkens. Once
  // per opening, and not with reduced motion.
  private _grow(dialog: HTMLDialogElement | null): void {
    const photo = this.renderRoot.querySelector<HTMLElement>(".frame sp-care-photo");
    if (!dialog || !photo || !this.from?.isConnected || typeof photo.animate !== "function" || reducedMotion()) return;
    const start = this.from.getBoundingClientRect(); const end = photo.getBoundingClientRect();
    if (!start.width || !end.width) return;
    const scale = Math.max(start.width / end.width, start.height / end.height);
    const x = start.x + start.width / 2 - end.x - end.width / 2; const y = start.y + start.height / 2 - end.y - end.height / 2;
    const timing = { duration: GROW_MS, easing: "cubic-bezier(.2, 0, 0, 1)" };
    dialog.style.overflow = "visible";
    photo.animate([{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: "none" }], timing).onfinish = () => { dialog.style.overflow = ""; };
    dialog.animate([{ backgroundColor: "rgba(0, 0, 0, 0)" }, { backgroundColor: "#000" }], timing);
    dialog.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, pseudoElement: "::backdrop" });
    for (const part of this.renderRoot.querySelectorAll(".bar, .foot, .nav")) part.animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], timing);
  }

  protected willUpdate(): void {
    const count = this._list().length;
    // The photos asked for came: show the first of them.
    if (this._waitingFrom !== null && count > this._waitingFrom) { this.index = this._waitingFrom; this._waitingFrom = null; this._error = ""; }
    if (count && this.index > count - 1) this.index = count - 1;
  }

  disconnectedCallback(): void {
    clearTimeout(this._messageTimer); this._message = "";
    super.disconnectedCallback();
  }

  // Shows a message over the photo for a moment, or an error under it until
  // another photo is shown. Both are announced.
  notify(text: string, error = false): void {
    clearTimeout(this._messageTimer); this._message = "";
    if (error) { this._error = text; return; }
    this._messageTimer = setTimeout(() => { this._message = ""; }, MESSAGE_MS);
    // Emptied first, so the same message again is announced again.
    void this.updateComplete.then(() => { if (this.isConnected) this._message = text; });
  }

  // The strip position last scrolled into view: a page re-rendering with the
  // same photos leaves a strip the user scrolled alone.
  private _stripShown = "";

  protected updated(): void {
    if (!this.items) return;
    const list = this._list(); const index = Math.min(this.index, list.length - 1);
    const key = `${index}/${list.length}/${list[index]?.photoId ?? ""}`;
    if (key === this._stripShown) return;
    this._stripShown = key;
    this.renderRoot.querySelector<HTMLElement>('.strip [aria-current="true"]')?.scrollIntoView?.({ block: "nearest", inline: "center", behavior: "auto" });
  }

  private _list(): ViewerItem[] {
    if (this.items) return this.items;
    const event = this.event;
    return (event?.photos ?? []).map(photoId => ({ event: event!, photoId, kind: this.kind }));
  }

  close(): void {
    const list = this._list();
    closeModal(this.renderRoot.querySelector("dialog"));
    this.dispatchEvent(new CustomEvent<ViewerCloseDetail>("viewer-close", { detail: { photoId: list[Math.min(this.index, list.length - 1)]?.photoId ?? null }, bubbles: true, composed: true }));
  }

  // The page is done with `viewer-more`: without new photos, Next can ask
  // again, and `error` says what went wrong.
  async moreEnded(error = ""): Promise<void> {
    await this.updateComplete;
    if (this._waitingFrom === null) return;
    this._waitingFrom = null; this._error = error;
  }

  private _go(step: number): void {
    const count = this._list().length;
    if (step > 0 && this.index >= count - 1 && this.more) {
      if (this.loadingMore || this._waitingFrom !== null) return;
      this._waitingFrom = count; this._error = "";
      this.dispatchEvent(new CustomEvent("viewer-more", { bubbles: true, composed: true }));
      return;
    }
    this._show(this.index + step);
  }

  private _show(next: number, focus?: string): void {
    const count = this._list().length;
    if (next < 0 || next >= count) return;
    this.index = next; this._error = "";
    // A button that ends up disabled (first or last photo) would drop focus
    // out of the dialog; the photo takes it instead.
    // Focus in the strip follows the shown photo.
    const fromStrip = !!((this.renderRoot as ShadowRoot).activeElement as HTMLElement | null)?.closest?.(".strip");
    void this.updateComplete.then(() => {
      const target = focus ?? (fromStrip ? '.strip [aria-current="true"]' : "");
      if (target) { this.renderRoot.querySelector<HTMLElement>(target)?.focus(); return; }
      const active = (this.renderRoot as ShadowRoot).activeElement as HTMLButtonElement | null;
      if (active?.disabled) this.renderRoot.querySelector<HTMLElement>(".frame")?.focus();
    });
  }

  private _keydown(e: KeyboardEvent): void {
    if (e.key === "Tab") { this._trapFocus(e); return; }
    // Arrow keys inside the open menu move through its items.
    if ((e.composedPath()[0] as HTMLElement | undefined)?.closest?.("ha-dropdown-item")) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); this._go(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); this._go(1); }
    else if (e.key === "Home") { e.preventDefault(); this._show(0); }
    else if (e.key === "End") { e.preventDefault(); this._show(this._list().length - 1); }
  }

  private _trapFocus(e: KeyboardEvent): void {
    const nodes = [...this.renderRoot.querySelectorAll<HTMLElement>("button:not([disabled]):not([tabindex='-1']), .frame")];
    const first = nodes[0]; const last = nodes.at(-1); const active = (this.renderRoot as ShadowRoot).activeElement;
    if (e.shiftKey && active === first) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first?.focus(); }
  }

  private _pointerDown(e: PointerEvent): void {
    if (e.pointerType === "mouse") return;
    this._pointer = { id: e.pointerId, x: e.clientX };
  }

  private _pointerUp(e: PointerEvent): void {
    const start = this._pointer; this._pointer = null;
    if (!start || start.id !== e.pointerId) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) >= SWIPE_PX) this._go(dx < 0 ? 1 : -1);
  }

  private async _download(event: CareEvent, photoId: string, version: string, position: number, plantId = this.plantId, plantName = this.plantName): Promise<void> {
    const hass = this.hass; if (!hass) return;
    try {
      const blob = await api.fetchCarePhoto(hass, plantId, event.id, photoId, version, "large");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const base = `${plantName || "plant"} ${event.local_date} ${position}`.replace(/[^\p{L}\p{N}._-]+/gu, "-");
      link.href = url; link.download = `${base}.webp`; link.rel = "noopener";
      link.style.display = "none";
      this.renderRoot.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch { this.notify(this.l.t("care_photos.load_failed"), true); }
  }

  private _remove(item: ViewerItem): void {
    const { event, photoId } = item; if (this.readOnly || this.busy) return;
    if (!window.confirm(this.l.t("care_photos.remove_confirm", { kind: item.kind, date: this.l.date(event.local_date) }))) return;
    this._error = "";
    this.dispatchEvent(new CustomEvent<PhotoRemoveDetail>("photo-remove", { detail: { eventId: event.id, photoId }, bubbles: true, composed: true }));
  }

  protected render() {
    const l = this.l; const list = this._list();
    if (!list.length) return nothing;
    const index = Math.min(this.index, list.length - 1);
    const item = list[index]!; const { event, photoId } = item; const meta = this.photos[photoId];
    const count = list.length; const position = index + 1;
    // Within one entry the download is numbered by its own photos.
    const inEntry = (event.photos ?? []).indexOf(photoId) + 1 || position;
    const plantId = item.plantId ?? this.plantId; const plantName = item.plantName ?? this.plantName;
    const entry = item.plantName ? l.t("care_photos.entry_plant", { plant: item.plantName, kind: item.kind, date: l.date(event.local_date) }) : entryText(l, event, item.kind);
    const note = typeof event.payload.note === "string" ? event.payload.note : typeof event.payload.text === "string" ? event.payload.text : "";
    // A timeline's cards cut long details short: here they are in full.
    const details = this.items ? detailsOf(l, event).join(" · ") : "";
    const shortNote = note.length > ALT_NOTE_MAX ? `${note.slice(0, ALT_NOTE_MAX - 1)}…` : note;
    const alt = shortNote ? l.t("care_photos.alt_note", { index: position, count, entry, note: shortNote }) : l.t("care_photos.alt", { index: position, count, entry });
    return html`<dialog aria-labelledby="viewer-title" aria-describedby="viewer-position"
        @cancel=${(e: Event) => { e.preventDefault(); this.close(); }} @focusin=${noteModalFocus} @close=${(e: Event) => modalClosed(e, () => this.close())} @keydown=${(e: KeyboardEvent) => this._keydown(e)}>
      <div class="bar">
        <button type="button" class="round" aria-label=${l.t("care_photos.close")} @click=${() => this.close()}><ha-icon aria-hidden="true" icon="mdi:close"></ha-icon></button>
        <div class="titles"><h2 id="viewer-title">${item.plantName ? l.t("care_photos.viewer_title_plant", { plant: item.plantName, kind: item.kind, date: l.date(event.local_date) }) : l.t("care_photos.viewer_title", { kind: item.kind, date: l.date(event.local_date) })}</h2>
          <p class="position" id="viewer-position" aria-live="polite">${l.t("care_photos.position", { index: position, count })}</p></div>
        <ha-dropdown @wa-select=${(e: CustomEvent<{ item: { value: string } }>) => {
          if (e.detail.item.value === "download" && meta) void this._download(event, photoId, meta.v, inEntry, plantId, plantName);
          else if (e.detail.item.value === "remove") this._remove(item);
        }}>
          <button slot="trigger" type="button" class="round" aria-label=${l.t("care_photos.options")}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
          <ha-dropdown-item value="download" ?disabled=${!meta}>${l.t("care_photos.download")}<ha-icon slot="icon" icon="mdi:download"></ha-icon></ha-dropdown-item>
          ${this.readOnly ? nothing : html`<ha-dropdown-item value="remove" ?disabled=${this.busy}>${l.t("care_photos.remove")}<ha-icon slot="icon" icon="mdi:delete-outline"></ha-icon></ha-dropdown-item>`}
        </ha-dropdown>
      </div>
      <div class="stage" @pointerdown=${(e: PointerEvent) => this._pointerDown(e)} @pointerup=${(e: PointerEvent) => this._pointerUp(e)} @pointercancel=${() => { this._pointer = null; }}>
        <button type="button" class="round nav prev" aria-label=${l.t("care_photos.previous")} ?disabled=${index === 0} @click=${() => this._go(-1)}><ha-icon aria-hidden="true" icon="mdi:chevron-left"></ha-icon></button>
        <div class="frame" tabindex="0" role="img" aria-label=${alt}>${meta ? html`<sp-care-photo size="large" .variant=${"large"} eager .hass=${this.hass} .plantId=${plantId} .eventId=${event.id} .photoId=${photoId}
          .version=${meta.v} .thumbhash=${meta.thumbhash} style=${`aspect-ratio: ${meta.w} / ${meta.h}; width: min(100cqw, 100cqh * ${meta.w / meta.h}); height: auto;`}></sp-care-photo>` : nothing}</div>
        <button type="button" class="round nav next" aria-label=${l.t("care_photos.next")} ?disabled=${index === count - 1 && !this.more} aria-busy=${this._waitingFrom !== null ? "true" : "false"} @click=${() => this._go(1)}><ha-icon aria-hidden="true" icon="mdi:chevron-right"></ha-icon></button>
        <div class="message" role="status">${this._message ? html`<span>${this._message}</span>` : nothing}</div>
      </div>
      <div class="foot">
      ${this.items && plantName ? html`<p class="meta">${item.avatar ?? nothing}${item.age && item.ageLabel
        ? html`<span aria-hidden="true">${plantName} · ${item.age}</span><span class="sr-only">${plantName}, ${item.ageLabel}</span>` : item.age ? `${plantName} · ${item.age}` : plantName}</p>` : nothing}
      ${note || details || this._error ? html`<p class="caption">${this._error ? html`<span role="alert">${this._error}</span>` : html`${details ? html`<span class="details">${details}</span>` : nothing}${note}`}</p>` : nothing}
      ${this.items && count > 1 ? html`<div class="strip" role="group" aria-label=${l.t("care_photos.strip")}>${list.map((other, i) => {
        const otherMeta = this.photos[other.photoId];
        return html`<button type="button" data-index=${String(i)} aria-label=${l.t("care_photos.position", { index: i + 1, count })} aria-current=${i === index ? "true" : "false"}
          tabindex=${i === index ? "0" : "-1"} @click=${() => this._show(i, `.strip [data-index="${i}"]`)}><sp-care-photo .hass=${this.hass} .plantId=${other.plantId ?? this.plantId} .eventId=${other.event.id} .photoId=${other.photoId}
          .version=${otherMeta?.v ?? ""} .thumbhash=${otherMeta?.thumbhash ?? null} .variant=${"thumb"}></sp-care-photo></button>`;
      })}</div>` : nothing}
      </div>
    </dialog>`;
  }
}

if (!customElements.get("sp-photo-viewer")) customElements.define("sp-photo-viewer", SpPhotoViewer);
declare global {
  interface HTMLElementTagNameMap { "sp-photo-viewer": SpPhotoViewer }
  interface HTMLElementEventMap { "photo-remove": CustomEvent<PhotoRemoveDetail>; "viewer-more": CustomEvent<void> }
}
