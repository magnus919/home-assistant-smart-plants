import { LitElement, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import { ENGLISH } from "../localize.js";
import type { Localizer } from "../localize.js";
import { HistoryLayer } from "../history-layer.js";
import { reducedMotion } from "./motion.js";
import { srOnly } from "./shared-styles.js";

// One photo in the review: what to show, whether it is cropped, and its
// number: its place among the photos picked, or in the form.
export interface ReviewItem { key: number; url: string; cropped: boolean; number: number }
export interface ReviewCropDetail { key: number; trigger: HTMLElement }

// How long scrolling must rest before a swipe that stopped between two
// photos is finished to the nearer one.
const SNAP_MS = 160;

// Photos just picked on a touch screen, full-window on black, before they
// join the care form, as phone messengers show them: Close at the top left,
// Crop at the top right, and Add at the bottom (`mode` "new"). Opened again
// from a photo in the form, the button says Done and Close keeps the photo
// (`mode` "edit"). Several photos are swiped through, with a strip of small
// previews and the arrow keys. Escape and Back in the browser
// close, for new photos after a question, and Tab stays inside.
// Events: `review-crop` for the photo shown, `review-done` and
// `review-close`; the page removes the element and returns focus.
export class SpPhotoReview extends LitElement {
  static styles = [srOnly, css`
    :host { display: contents; }
    dialog { --rv-fg: #f2f4ef; --rv-panel: #181b16; --rv-accent: #4fb3e8; --rv-accent-fg: #04202e; --rv-leaf: #8cc663;
      position: fixed; inset: 0; box-sizing: border-box; width: 100%; height: 100%; max-width: 100%; max-height: 100%; margin: 0; padding: 0; border: 0;
      background: #000; color: var(--rv-fg); overflow: hidden; overscroll-behavior: contain; touch-action: none; font: inherit; }
    dialog[open] { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; animation: sp-review-in .2s ease-out; }
    dialog::backdrop { background: #000; }
    dialog *, dialog *::before, dialog *::after { box-sizing: border-box; }
    button { font: inherit; color: inherit; }
    button:focus-visible { outline: 3px solid var(--rv-accent); outline-offset: 1px; }
    ha-icon { --mdc-icon-size: 24px; }
    .head { position: absolute; top: 0; left: 0; right: 0; z-index: 3; display: flex; align-items: center; gap: 8px; pointer-events: none;
      padding: calc(6px + env(safe-area-inset-top, 0px)) calc(16px + env(safe-area-inset-right, 0px)) 18px calc(16px + env(safe-area-inset-left, 0px)); }
    .head > * { pointer-events: auto; }
    .round { display: grid; place-items: center; flex: 0 0 44px; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: rgba(0, 0, 0, .38); color: #fff; cursor: pointer; transition: background-color .15s ease; }
    .round:hover:not(:disabled) { background: rgba(255, 255, 255, .16); }
    .round:disabled { opacity: .35; cursor: default; }
    .round.on { background: var(--rv-leaf); color: #10200a; }
    .round[aria-busy="true"] { opacity: .6; }
    .counter { flex: 1; min-width: 0; text-align: center; font-weight: 500; font-variant-numeric: tabular-nums; color: #fff; text-shadow: 0 1px 2px rgba(0, 0, 0, .6); }
    .track { grid-row: 1; display: flex; overflow-x: auto; overflow-y: hidden; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; touch-action: pan-x; }
    .track::-webkit-scrollbar { display: none; }
    .track:focus-visible { outline: 3px solid var(--rv-accent); outline-offset: -3px; }
    .slide { flex: 0 0 100%; width: 100%; height: 100%; scroll-snap-align: center; scroll-snap-stop: always;
      padding: calc(56px + env(safe-area-inset-top, 0px)) env(safe-area-inset-right, 0px) 8px env(safe-area-inset-left, 0px); }
    .slide img { display: block; width: 100%; height: 100%; object-fit: contain; user-select: none; -webkit-user-drag: none; }
    .nav { position: absolute; top: calc(50% - 56px); z-index: 2; display: none; }
    .nav.prev { left: calc(16px + env(safe-area-inset-left, 0px)); }
    .nav.next { right: calc(16px + env(safe-area-inset-right, 0px)); }
    @media (hover: hover) { dialog.multi .nav { display: grid; } }
    .error { position: absolute; z-index: 3; left: 50%; transform: translateX(-50%); top: calc(60px + env(safe-area-inset-top, 0px)); width: min(92%, 420px); margin: 0;
      padding: 10px 12px; border-radius: 8px; background: #3a2a12; color: #ffe2b8; font-size: 13px; }
    .foot { display: flex; align-items: center; gap: 12px; background: var(--rv-panel);
      padding: 10px calc(16px + env(safe-area-inset-right, 0px)) calc(10px + env(safe-area-inset-bottom, 0px)) calc(16px + env(safe-area-inset-left, 0px)); }
    .thumbs { list-style: none; margin: 0 0 0 -3px; padding: 3px; display: flex; gap: 6px; flex: 1 1 auto; min-width: 0; overflow-x: auto; scrollbar-width: none; }
    .thumbs::-webkit-scrollbar { display: none; }
    .thumbs li { margin: 0; }
    .thumbs button { display: block; width: 48px; height: 48px; padding: 0; border: 0; border-radius: 8px; overflow: hidden; background: #222; cursor: pointer; opacity: .55; transition: opacity .15s ease; }
    .thumbs button[aria-current="true"] { opacity: 1; box-shadow: 0 0 0 2px var(--rv-accent); }
    .thumbs img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .done { margin-left: auto; flex: 0 0 auto; min-height: 44px; padding: 0 20px; border-radius: 22px; border: 0; background: var(--rv-accent); color: var(--rv-accent-fg); font-weight: 700; cursor: pointer; }
    .done:focus-visible { outline-color: #fff; outline-offset: 3px; }
    @media (orientation: landscape) and (max-height: 520px) {
      .slide { padding-top: calc(48px + env(safe-area-inset-top, 0px)); }
      .foot { padding-top: 6px; padding-bottom: calc(6px + env(safe-area-inset-bottom, 0px)); }
    }
    @keyframes sp-review-in { from { opacity: 0; transform: scale(.97); } }
    @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } .round, .thumbs button { transition: none; } }
  `];

  @property({ attribute: false }) public l: Localizer = ENGLISH;
  @property({ attribute: false }) public items: readonly ReviewItem[] = [];
  @property() public mode: "new" | "edit" = "new";
  // Why a photo left the review, shown over the photos.
  @property() public error = "";
  // The photo whose crop waits for its working copy.
  @property({ attribute: false }) public waiting: number | null = null;
  // Said by the live line, for example after a crop.
  @property() public announcement = "";
  @state() private _index = 0;
  @state() private _live = "";
  // The photo a button or key scrolls to; scroll events on the way there
  // don't change the photo shown.
  private _target = -1;
  private _touching = false;
  private _snapTimer: ReturnType<typeof setTimeout> | undefined;
  private _resize: ResizeObserver | undefined;
  // Set while the review closes its own dialog. The browser may also close
  // it by itself (Escape pressed several times), which counts as closing.
  private _closing = false;
  protected readonly historyLayer = new HistoryLayer(this, () => this._leave());

  private get _track(): HTMLElement | null { return this.renderRoot.querySelector(".track"); }

  protected willUpdate(changed: Map<string, unknown>): void {
    if (this._index > this.items.length - 1) this._index = Math.max(0, this.items.length - 1);
    if (changed.has("announcement") && this.announcement) this._live = this.announcement;
  }

  protected firstUpdated(): void {
    const dialog = this.renderRoot.querySelector("dialog");
    if (dialog && !dialog.open) dialog.showModal?.();
    dialog?.addEventListener("gesturestart", e => e.preventDefault());
    const track = this._track;
    if (track && typeof ResizeObserver === "function") {
      this._resize = new ResizeObserver(() => { this._target = -1; track.scrollLeft = this._index * track.clientWidth; });
      this._resize.observe(track);
    }
    this.renderRoot.querySelector<HTMLElement>(".crop")?.focus({ preventScroll: true });
  }

  protected updated(changed: Map<string, unknown>): void {
    // A photo that left the review: the track keeps showing the current one.
    if (changed.has("items")) { const track = this._track; if (track) { this._target = -1; track.scrollLeft = this._index * track.clientWidth; } }
  }

  disconnectedCallback(): void {
    clearTimeout(this._snapTimer); this._resize?.disconnect(); this._resize = undefined;
    super.disconnectedCallback();
  }

  // The photo shown now.
  get index(): number { return this._index; }

  private _setIndex(index: number): void {
    if (index === this._index) return;
    this._index = index;
    this._live = this.l.t("care_photos.position", { index: index + 1, count: this.items.length });
  }

  private _go(index: number): void {
    const next = Math.min(Math.max(index, 0), this.items.length - 1);
    if (next < 0) return;
    this._target = next;
    const track = this._track;
    track?.scrollTo?.({ left: next * track.clientWidth, behavior: reducedMotion() ? "auto" : "smooth" });
    this._setIndex(next);
  }

  private _scroll(): void {
    const track = this._track; if (!track) return;
    const width = Math.max(1, track.clientWidth);
    if (this._target >= 0) { if (Math.abs(track.scrollLeft - this._target * width) < 2) this._target = -1; else return; }
    this._setIndex(Math.min(Math.max(Math.round(track.scrollLeft / width), 0), this.items.length - 1));
    clearTimeout(this._snapTimer); this._snapTimer = setTimeout(() => this._snapBack(), SNAP_MS);
  }

  // Scroll snapping does the swiping; a swipe that stopped between two
  // photos is finished to the nearer one.
  private _snapBack(): void {
    const track = this._track; if (!track || this._touching) return;
    const width = Math.max(1, track.clientWidth);
    const index = Math.min(Math.max(Math.round(track.scrollLeft / width), 0), this.items.length - 1);
    if (Math.abs(track.scrollLeft - index * width) > 1) this._go(index);
  }

  private _keydown(e: KeyboardEvent): void {
    if (e.key === "Tab") { this._trapFocus(e); return; }
    if (e.key === "ArrowLeft") { e.preventDefault(); this._go(this._index - 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); this._go(this._index + 1); }
  }

  private _trapFocus(e: KeyboardEvent): void {
    const nodes = [...this.renderRoot.querySelectorAll<HTMLElement>("button:not([disabled]), .track")]
      .filter(node => !(node.closest(".nav") && getComputedStyle(node).display === "none"));
    const first = nodes[0]; const last = nodes.at(-1); const active = (this.renderRoot as ShadowRoot).activeElement;
    if (e.shiftKey && (active === first || !active)) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && (active === last || !active)) { e.preventDefault(); first?.focus(); }
  }

  // Closing drops new photos. The close button says so; Back, which on a phone
  // is easily set off by a swipe between photos, asks. Chrome on Android gives
  // the back gesture to the dialog as if Escape was pressed, so Escape asks too.
  private _leave(): void {
    if (this.mode === "new" && !window.confirm(this.l.t("care_form.discard_photos_q"))) return;
    this._emit("review-close");
  }

  // The browser closed the dialog without asking (the cancel event before it
  // can't be refused): open it again first.
  private _closed(): void {
    if (this._closing) { this._closing = false; return; }
    if (!this.isConnected) return;
    this.renderRoot.querySelector("dialog")?.showModal?.();
    this._leave();
  }

  private _emit(name: "review-close" | "review-done"): void {
    const dialog = this.renderRoot.querySelector("dialog");
    if (dialog?.open) { this._closing = true; dialog.close(); }
    this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true }));
  }

  private _crop(e: Event): void {
    const item = this.items[this._index]; if (!item) return;
    this.dispatchEvent(new CustomEvent<ReviewCropDetail>("review-crop", { detail: { key: item.key, trigger: e.currentTarget as HTMLElement }, bubbles: true, composed: true }));
  }

  protected render() {
    const l = this.l; const items = this.items; const count = items.length;
    const index = Math.min(this._index, Math.max(0, count - 1)); const current = items[index];
    const number = current?.number ?? index + 1;
    const cropLabel = current?.cropped ? l.t("care_photos.crop_again", { index: number }) : l.t("care_photos.crop_item", { index: number });
    const closeLabel = this.mode === "new" ? l.tn(count, "photo_review.discard_one", "photo_review.discard_other") : l.t("photo_review.close");
    // A photo opened from the form is named as the form names it.
    const alt = (item: ReviewItem, i: number) => this.mode === "edit"
      ? l.t(item.cropped ? "care_photos.item_picked_cropped" : "care_photos.item_picked", { index: item.number })
      : l.t(item.cropped ? "photo_review.alt_cropped" : "care_photos.position", { index: i + 1, count });
    return html`<dialog class=${count > 1 ? "multi" : ""} aria-label=${l.t("photo_review.title")}
        @cancel=${(e: Event) => { e.preventDefault(); if (e.cancelable) this._leave(); }} @close=${() => this._closed()} @keydown=${(e: KeyboardEvent) => this._keydown(e)}>
      <div class="head">
        <button type="button" class="round close" aria-label=${closeLabel} title=${closeLabel} @click=${() => this._emit("review-close")}><ha-icon aria-hidden="true" icon="mdi:close"></ha-icon></button>
        <span class="counter" aria-hidden="true">${count > 1 ? l.t("photo_review.counter", { index: index + 1, count }) : ""}</span>
        <button type="button" class=${current?.cropped ? "round crop on" : "round crop"} aria-label=${cropLabel} title=${cropLabel} aria-busy=${this.waiting !== null && this.waiting === current?.key ? "true" : "false"}
          @click=${(e: Event) => this._crop(e)}><ha-icon aria-hidden="true" icon="mdi:crop"></ha-icon></button>
      </div>
      ${this.error ? html`<p class="error" role="alert">${this.error}</p>` : nothing}
      <div class="track" tabindex="0" role="group" aria-label=${l.t("photo_review.photos")} @scroll=${() => this._scroll()}
        @touchstart=${{ handleEvent: () => { this._touching = true; }, passive: true }}
        @touchend=${() => { this._touching = false; clearTimeout(this._snapTimer); this._snapTimer = setTimeout(() => this._snapBack(), SNAP_MS); }}
        @touchcancel=${() => { this._touching = false; }}>
        ${repeat(items, item => item.key, (item, i) => html`<div class="slide" aria-hidden=${i === index ? "false" : "true"}><img draggable="false" src=${item.url} alt=${alt(item, i)}></div>`)}
      </div>
      ${count > 1 ? html`<button type="button" class="round nav prev" aria-label=${l.t("care_photos.previous")} ?disabled=${index === 0} @click=${() => this._go(index - 1)}><ha-icon aria-hidden="true" icon="mdi:chevron-left"></ha-icon></button>
        <button type="button" class="round nav next" aria-label=${l.t("care_photos.next")} ?disabled=${index === count - 1} @click=${() => this._go(index + 1)}><ha-icon aria-hidden="true" icon="mdi:chevron-right"></ha-icon></button>` : nothing}
      <div class="foot">
        ${count > 1 ? html`<ul class="thumbs">${repeat(items, item => item.key, (item, i) => html`<li><button type="button" aria-label=${l.t("photo_review.show", { index: i + 1, count })} aria-current=${i === index ? "true" : "false"}
          @click=${() => this._go(i)}><img alt="" src=${item.url}></button></li>`)}</ul>` : nothing}
        <button type="button" class="done" @click=${() => this._emit("review-done")}>${l.t(this.mode === "new" ? "photo_review.add" : "photo_review.done")}</button>
      </div>
      <p class="sr-only" aria-live="polite">${this._live}</p>
    </dialog>`;
  }
}

if (!customElements.get("sp-photo-review")) customElements.define("sp-photo-review", SpPhotoReview);
declare global {
  interface HTMLElementTagNameMap { "sp-photo-review": SpPhotoReview }
  interface HTMLElementEventMap { "review-crop": CustomEvent<ReviewCropDetail>; "review-close": CustomEvent<undefined>; "review-done": CustomEvent<undefined> }
}
