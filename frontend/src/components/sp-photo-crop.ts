import { LitElement, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { ENGLISH } from "../localize.js";
import type { Localizer, MessageKey } from "../localize.js";
import { CARE_PHOTO_STORED_SIZE } from "../care-photos.js";
import type { WorkingCopy } from "../image.js";
import {
  CORNERS, CROP_ASPECTS, aspectRatio, cornerByKey, cropFor, fitView, frameOf, isWhole, keyStep, moved, outputSize, placement, resized,
  stateFor, toPhoto, turned, turnedSize, wholeState, withAspect, zoomed,
} from "../crop-geometry.js";
import type { Corner, CropAspect, CropState, PhotoCrop, Point, Rect, Size, View } from "../crop-geometry.js";
import { HistoryLayer } from "../history-layer.js";
import { reducedMotion } from "./motion.js";
import { srOnly } from "./shared-styles.js";

export interface CropApplyDetail { crop: PhotoCrop | null }

type Gesture =
  | { kind: "pan"; start: Point; rect: Rect }
  | { kind: "corner"; corner: Corner; rect: Rect }
  | { kind: "pinch"; distance: number; scale: number; frame: Rect; anchor: Point }
  // Two fingers became one: nothing moves until all are lifted.
  | { kind: "none" };

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const ZOOM_STEP = 1.12;
const SETTLE_MS = 220;
const ANNOUNCE_MS = 350;
// The frame keeps 40 px from the stage's sides, so the 44 px corner targets,
// which reach 22 px beyond it, end 18 px from the screen edge, clear of the
// back gesture of phones; 32 px above and below.
const PAD_X = 40;
const PAD_Y = 32;
const ASPECT_LABELS: Record<CropAspect, MessageKey> = { free: "photo_crop.aspect_free", "1:1": "photo_crop.aspect_square", "4:3": "photo_crop.aspect_landscape", "3:4": "photo_crop.aspect_portrait" };
const CORNER_LABELS: Record<Corner, MessageKey> = { nw: "photo_crop.corner_nw", ne: "photo_crop.corner_ne", sw: "photo_crop.corner_sw", se: "photo_crop.corner_se" };

// Crops a picked photo on a dark full-window dialog (a large window on a big
// screen). The frame stays where it is: pinching or the mouse wheel zooms the
// photo under it and dragging moves the photo; the corners resize the frame,
// which then centres again. The aspect chips (free, 1:1, 4:3, 3:4) choose the
// largest frame of that shape around the old centre; Rotate turns the photo a
// quarter. Keyboard: the arrow keys move the frame or a focused corner, plus
// and minus zoom, Escape and Back in the browser cancel, and Tab stays inside. Shows the working
// copy; the result is a crop as fractions of the turned photo, sent with
// `crop-apply` (null for the whole photo), or `crop-cancel`. The page removes
// the element and returns focus.
export class SpPhotoCrop extends LitElement {
  static styles = [srOnly, css`
    :host { display: contents; }
    dialog { --ed-bg: #0f110e; --ed-panel: #181b16; --ed-fg: #f2f4ef; --ed-muted: #aab2a3; --ed-chip: #262a22; --ed-line: rgba(255, 255, 255, .18);
      --ed-chip-on: #d8eefa; --ed-chip-on-fg: #0b3a52; --ed-accent: #4fb3e8; --ed-accent-fg: #04202e; --ed-shade: rgba(0, 0, 0, .58);
      position: fixed; inset: 0; box-sizing: border-box; width: 100%; height: 100%; max-width: 100%; max-height: 100%; margin: 0; padding: 0; border: 0;
      background: var(--ed-bg); color: var(--ed-fg); overflow: hidden; touch-action: none; overscroll-behavior: contain; font: inherit; }
    dialog[open] { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto; animation: sp-crop-in .22s ease-out; }
    dialog::backdrop { background: rgba(0, 0, 0, .62); }
    dialog *, dialog *::before, dialog *::after { box-sizing: border-box; }
    button { font: inherit; color: inherit; }
    button:focus-visible { outline: 3px solid var(--ed-accent); outline-offset: 2px; }
    ha-icon { --mdc-icon-size: 22px; }
    /* Head and foot keep a 16 px edge, beyond the safe area. */
    .head { display: flex; align-items: center; gap: 8px; min-height: 56px; padding: calc(6px + env(safe-area-inset-top, 0px)) calc(16px + env(safe-area-inset-right, 0px)) 6px calc(16px + env(safe-area-inset-left, 0px)); }
    h2 { margin: 0; flex: 1; min-width: 0; font-size: 18px; font-weight: 500; }
    .text { min-height: 44px; padding: 0 14px; border-radius: 22px; border: 0; background: transparent; font-weight: 500; cursor: pointer; }
    .text:hover { background: rgba(255, 255, 255, .08); }
    .stage { position: relative; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; min-height: 0;
      margin: 0 env(safe-area-inset-right, 0px) 0 env(safe-area-inset-left, 0px); }
    .stage.active, .stage.active .frame { cursor: grabbing; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
    .frame { position: absolute; padding: 0; border: 0; background: transparent; border-radius: 0; cursor: grab;
      box-shadow: 0 0 0 200vmax var(--ed-shade); outline: 1.5px solid rgba(255, 255, 255, .95); outline-offset: 0; }
    .frame:focus-visible { outline: 3px solid var(--ed-accent); outline-offset: 0; }
    .grid { position: absolute; inset: 0; opacity: 0; transition: opacity .2s ease; pointer-events: none;
      background:
        linear-gradient(to right, transparent calc(33.333% - .5px), rgba(255, 255, 255, .55) calc(33.333% - .5px), rgba(255, 255, 255, .55) calc(33.333% + .5px), transparent calc(33.333% + .5px), transparent calc(66.666% - .5px), rgba(255, 255, 255, .55) calc(66.666% - .5px), rgba(255, 255, 255, .55) calc(66.666% + .5px), transparent calc(66.666% + .5px)),
        linear-gradient(to bottom, transparent calc(33.333% - .5px), rgba(255, 255, 255, .55) calc(33.333% - .5px), rgba(255, 255, 255, .55) calc(33.333% + .5px), transparent calc(33.333% + .5px), transparent calc(66.666% - .5px), rgba(255, 255, 255, .55) calc(66.666% - .5px), rgba(255, 255, 255, .55) calc(66.666% + .5px), transparent calc(66.666% + .5px)); }
    .stage.active .grid, .frame:focus-visible .grid { opacity: 1; }
    .corner { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; padding: 0; border: 0; border-radius: 50%; background: transparent; z-index: 2; }
    .corner.nw, .corner.se { cursor: nwse-resize; }
    .corner.ne, .corner.sw { cursor: nesw-resize; }
    .corner i { position: absolute; width: 20px; height: 20px; border: 0 solid #fff; filter: drop-shadow(0 0 1px rgba(0, 0, 0, .6)); }
    .corner.nw i { left: 19px; top: 19px; border-width: 4px 0 0 4px; }
    .corner.ne i { right: 19px; top: 19px; border-width: 4px 4px 0 0; }
    .corner.sw i { left: 19px; bottom: 19px; border-width: 0 0 4px 4px; }
    .corner.se i { right: 19px; bottom: 19px; border-width: 0 4px 4px 0; }
    .corner:focus-visible { outline: 3px solid var(--ed-accent); outline-offset: -4px; }
    .foot { display: grid; gap: 10px; align-content: end; background: var(--ed-panel);
      padding: 10px calc(16px + env(safe-area-inset-right, 0px)) calc(10px + env(safe-area-inset-bottom, 0px)) calc(16px + env(safe-area-inset-left, 0px)); }
    .tools, .aspects { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px; }
    .chip { min-height: 44px; min-width: 52px; padding: 0 12px; border-radius: 22px; border: 1px solid var(--ed-line); background: var(--ed-chip); font-weight: 500; cursor: pointer; font-variant-numeric: tabular-nums; }
    .chip[aria-pressed="true"] { background: var(--ed-chip-on); color: var(--ed-chip-on-fg); border-color: transparent; }
    .icon { display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border-radius: 50%; border: 1px solid var(--ed-line); background: var(--ed-chip); cursor: pointer; }
    .sep { width: 1px; height: 28px; margin: 0 2px; background: var(--ed-line); }
    .hint { margin: 0; text-align: center; color: var(--ed-muted); font-size: 12.5px; }
    .actions { display: flex; align-items: center; gap: 12px; }
    .result { flex: 1; min-width: 0; display: grid; text-align: center; line-height: 1.35; color: var(--ed-muted); font-size: 12.5px; font-variant-numeric: tabular-nums; }
    .result span { white-space: nowrap; }
    .apply { min-height: 44px; padding: 0 20px; border-radius: 22px; border: 0; background: var(--ed-accent); color: var(--ed-accent-fg); font-weight: 700; cursor: pointer; }
    .apply:focus-visible { outline-color: #fff; outline-offset: 3px; }
    /* A phone held sideways: the photo on the left, the controls in a column on the right. */
    @media (orientation: landscape) and (max-height: 520px) {
      dialog[open] { grid-template-columns: minmax(0, 1fr) 248px; grid-template-rows: auto minmax(0, 1fr); }
      .stage { grid-column: 1; grid-row: 1 / span 2; margin-right: 0; }
      .head { grid-column: 2; grid-row: 1; min-height: 48px; background: var(--ed-panel); padding-left: 16px; }
      h2 { font-size: 16px; }
      .text { padding: 0 10px; }
      .foot { grid-column: 2; grid-row: 2; padding-left: 16px; }
      .sep, .hint { display: none; }
      .aspects { gap: 6px; flex-wrap: nowrap; }
      .chip { min-width: 44px; padding: 0 6px; }
      .actions { flex-wrap: wrap; justify-content: space-between; gap: 8px; }
      .result { flex-basis: 100%; order: -1; }
      .apply { padding: 0 14px; }
    }
    @media (min-width: 861px) and (min-height: 521px) {
      dialog { width: min(980px, calc(100% - 64px)); height: min(780px, calc(100% - 64px)); margin: auto; border-radius: 16px; }
    }
    @keyframes sp-crop-in { from { opacity: 0; transform: scale(.97); } }
    @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } .grid { transition: none; } }
  `];

  @property({ attribute: false }) public l: Localizer = ENGLISH;
  @property({ attribute: false }) public work: WorkingCopy | null = null;
  @property({ attribute: false }) public crop: PhotoCrop | null = null;
  // A touch screen: the hint speaks of fingers instead of the mouse.
  @property({ type: Boolean }) public touch = false;
  @state() private _state: CropState | null = null;
  @state() private _view: View = { scale: 1, x: 0, y: 0 };
  @state() private _active = false;
  @state() private _live = "";
  private _stage: Size = { width: 0, height: 0 };
  private readonly _pointers = new Map<number, Point>();
  private _gesture: Gesture | null = null;
  private _animation = 0;
  private _announceTimer: ReturnType<typeof setTimeout> | undefined;
  private _resize: ResizeObserver | undefined;
  // Set while the editor closes its own dialog. The browser may also close
  // it by itself (Escape pressed several times), which counts as Cancel.
  private _closing = false;
  protected readonly historyLayer = new HistoryLayer(this, () => this._close("crop-cancel"));

  // The working copy's size as decoded, and as turned now.
  private get _size(): Size { return { width: this.work?.width ?? 1, height: this.work?.height ?? 1 }; }
  private get _turned(): Size { return turnedSize(this._size, this._state?.rotation ?? 0); }
  private get _canvas(): HTMLCanvasElement | null { return this.renderRoot.querySelector("canvas"); }
  private get _stageElement(): HTMLElement | null { return this.renderRoot.querySelector(".stage"); }

  protected willUpdate(): void {
    if (!this._state && this.work) this._state = stateFor(this._size, this.crop);
  }

  protected firstUpdated(): void {
    const dialog = this.renderRoot.querySelector("dialog");
    if (dialog && !dialog.open) dialog.showModal?.();
    const stage = this._stageElement;
    if (stage && typeof ResizeObserver === "function") { this._resize = new ResizeObserver(() => this._layout()); this._resize.observe(stage); }
    // Safari's own pinch would zoom the page instead of the photo.
    dialog?.addEventListener("gesturestart", e => e.preventDefault());
    this._layout();
    this.renderRoot.querySelector<HTMLElement>(".frame")?.focus({ preventScroll: true });
  }

  protected updated(): void { this._draw(); }

  disconnectedCallback(): void {
    cancelAnimationFrame(this._animation); clearTimeout(this._announceTimer);
    this._resize?.disconnect(); this._resize = undefined;
    this._pointers.clear(); this._gesture = null;
    super.disconnectedCallback();
  }

  // The stage's size in CSS pixels; clientWidth ignores the dialog's opening
  // scale animation, which a bounding box would include.
  private _layout(): void {
    const stage = this._stageElement; const canvas = this._canvas;
    if (!stage || !canvas || !this._state) return;
    this._stage = { width: stage.clientWidth, height: stage.clientHeight };
    const ratio = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(this._stage.width * ratio)); canvas.height = Math.max(1, Math.round(this._stage.height * ratio));
    this._settle(false);
  }


  // Brings the view to rest with the frame large and centred; after a corner
  // drag or an aspect change it glides there, unless motion is reduced.
  private _settle(animate: boolean): void {
    cancelAnimationFrame(this._animation);
    const state = this._state; if (!state) return;
    const goal = fitView(state.rect, this._stage, PAD_X, PAD_Y);
    if (!animate || reducedMotion()) { this._view = goal; return; }
    const rect = state.rect; const from = frameOf(this._view, rect); const to = frameOf(goal, rect);
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / SETTLE_MS); const e = 1 - Math.pow(1 - t, 3);
      const x = from.x + (to.x - from.x) * e, y = from.y + (to.y - from.y) * e, width = from.width + (to.width - from.width) * e;
      const scale = width / rect.width;
      this._view = { scale, x: x - rect.x * scale, y: y - rect.y * scale };
      if (t < 1) this._animation = requestAnimationFrame(step);
    };
    this._animation = requestAnimationFrame(step);
  }

  private _draw(): void {
    const canvas = this._canvas; const work = this.work; const state = this._state;
    if (!canvas || !work || !state || !this._stage.width) return;
    const context = canvas.getContext("2d"); if (!context) return;
    const ratio = canvas.width / this._stage.width;
    context.setTransform(1, 0, 0, 1, 0, 0); context.clearRect(0, 0, canvas.width, canvas.height);
    const [a, b, c, d, e, f] = placement(this._size, state.rotation, this._view.scale, this._view.x, this._view.y);
    context.setTransform(a * ratio, b * ratio, c * ratio, d * ratio, e * ratio, f * ratio);
    context.imageSmoothingEnabled = true; context.imageSmoothingQuality = "high";
    context.drawImage(work.image, 0, 0);
    context.setTransform(1, 0, 0, 1, 0, 0);
  }

  private _set(rect: Rect, refit = true): void {
    if (!this._state) return;
    this._state = { ...this._state, rect };
    if (refit) this._view = fitView(rect, this._stage, PAD_X, PAD_Y);
  }

  // The crop to hand back, and the size of the photo it makes.
  private _result(): { crop: PhotoCrop | null; width: number; height: number; whole: boolean } {
    const state = this._state ?? wholeState(this._size);
    const crop = cropFor(state, this._size);
    const original = this.work?.original ?? this._size;
    // The size Home Assistant stores the photo at.
    const out = outputSize(crop, original, CARE_PHOTO_STORED_SIZE);
    return { crop, ...out, whole: isWhole(state, this._size) };
  }

  private _announce(): void {
    clearTimeout(this._announceTimer);
    this._announceTimer = setTimeout(() => {
      const state = this._state; if (!state) return;
      const { width, height } = this._result(); const turnedNow = this._turned;
      this._live = this.l.t("photo_crop.live", { width, height, left: this.l.percent(Math.round(state.rect.x / turnedNow.width * 100)), top: this.l.percent(Math.round(state.rect.y / turnedNow.height * 100)) });
    }, ANNOUNCE_MS);
  }

  private _point(e: PointerEvent | WheelEvent): Point {
    const box = this._stageElement?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    const k = box.width ? this._stage.width / box.width : 1;
    return { x: (e.clientX - box.left) * k, y: (e.clientY - box.top) * k };
  }

  private _pinchStart(): void {
    const state = this._state; if (!state) return;
    this._settle(false);
    const [a, b] = [...this._pointers.values()] as [Point, Point];
    const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    this._gesture = { kind: "pinch", distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, scale: this._view.scale, frame: frameOf(this._view, state.rect), anchor: toPhoto(this._view, middle) };
  }

  private _pointerDown(e: PointerEvent): void {
    const state = this._state;
    if (!state || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    try { this._stageElement?.setPointerCapture(e.pointerId); } catch { /* The pointer may already be gone. */ }
    const point = this._point(e);
    this._pointers.set(e.pointerId, point);
    if (this._pointers.size === 2) { this._pinchStart(); this._active = true; return; }
    if (this._pointers.size > 2) return;
    const corner = (e.target as Element | null)?.closest?.<HTMLElement>(".corner")?.dataset.corner as Corner | undefined;
    if (corner) { cancelAnimationFrame(this._animation); this._gesture = { kind: "corner", corner, rect: { ...state.rect } }; }
    else { this._settle(false); this._gesture = { kind: "pan", start: point, rect: { ...state.rect } }; }
    this._active = true;
  }

  private _pointerMove(e: PointerEvent): void {
    const gesture = this._gesture; const state = this._state;
    if (!this._pointers.has(e.pointerId) || !gesture || !state) return;
    const point = this._point(e);
    this._pointers.set(e.pointerId, point);
    const ratio = aspectRatio(state.aspect); const size = this._turned;
    if (gesture.kind === "pinch") {
      if (this._pointers.size < 2) return;
      const [a, b] = [...this._pointers.values()] as [Point, Point];
      const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      this._set(zoomed(gesture.frame, gesture.scale * Math.hypot(a.x - b.x, a.y - b.y) / gesture.distance, gesture.anchor, middle, size));
    } else if (gesture.kind === "corner") {
      this._set(resized(gesture.rect, gesture.corner, toPhoto(this._view, point), size, ratio), false);
    } else if (gesture.kind === "pan") {
      const k = this._view.scale;
      this._set(moved(gesture.rect, -(point.x - gesture.start.x) / k, -(point.y - gesture.start.y) / k, size));
    }
  }

  private _pointerEnd(e: PointerEvent): void {
    if (!this._pointers.delete(e.pointerId)) return;
    if (this._pointers.size === 0) {
      const was = this._gesture?.kind; this._gesture = null; this._active = false;
      if (was === "corner" || was === "none") this._settle(true);
      this._announce();
    } else if (this._gesture?.kind === "pinch") this._gesture = { kind: "none" };
  }

  // A mouse wheel, or a trackpad pinch (which arrives with Ctrl), zooms;
  // two-finger trackpad scrolling moves the photo.
  private _wheel(e: WheelEvent): void {
    const state = this._state; if (!state) return;
    e.preventDefault();
    const mouseWheel = e.deltaMode === 1 || (e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 50);
    if (e.ctrlKey || mouseWheel) this._zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), this._point(e));
    else { const k = this._view.scale; this._settle(false); this._set(moved(state.rect, e.deltaX / k, e.deltaY / k, this._turned)); }
    this._announce();
  }

  private _zoom(factor: number, at?: Point): void {
    this._settle(false);
    const state = this._state; if (!state) return;
    const frame = frameOf(this._view, state.rect);
    const point = at ?? { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 };
    this._set(zoomed(frame, this._view.scale * factor, toPhoto(this._view, point), point, this._turned));
  }

  private _keydown(e: KeyboardEvent): void {
    if (e.key === "Tab") { this._trapFocus(e); return; }
    const state = this._state; if (!state) return;
    const target = e.composedPath()[0] as HTMLElement | undefined;
    const arrow = ARROWS[e.key]; const step = keyStep(this._turned, e.shiftKey);
    if (target?.classList.contains("frame")) {
      if (arrow) { e.preventDefault(); this._set(moved(state.rect, arrow[0] * step, arrow[1] * step, this._turned)); }
      else if (e.key === "+" || e.key === "=") { e.preventDefault(); this._zoom(ZOOM_STEP); }
      else if (e.key === "-" || e.key === "_") { e.preventDefault(); this._zoom(1 / ZOOM_STEP); }
      else return;
      this._announce();
    } else if (target?.classList.contains("corner") && arrow) {
      e.preventDefault();
      this._set(cornerByKey(state.rect, target.dataset.corner as Corner, arrow[0] * step, arrow[1] * step, this._turned, aspectRatio(state.aspect)));
      this._announce();
    }
  }

  private _trapFocus(e: KeyboardEvent): void {
    const nodes = [...this.renderRoot.querySelectorAll<HTMLElement>("button:not([disabled])")];
    const first = nodes[0]; const last = nodes.at(-1); const active = (this.renderRoot as ShadowRoot).activeElement;
    if (e.shiftKey && (active === first || !active)) { e.preventDefault(); last?.focus(); }
    else if (!e.shiftKey && (active === last || !active)) { e.preventDefault(); first?.focus(); }
  }

  private _aspect(aspect: CropAspect): void {
    const state = this._state; if (!state) return;
    this._state = withAspect(state, aspect, this._size);
    this._settle(true); this._announce();
  }

  private _rotate(): void {
    const state = this._state; if (!state) return;
    this._state = turned(state, this._size);
    this._settle(false);
    clearTimeout(this._announceTimer);
    this._live = this.l.t("photo_crop.live_rotated", { degrees: this._state.rotation * 90 });
  }

  private _reset(): void {
    if (!this._state) return;
    this._state = wholeState(this._size);
    this._settle(true); this._announce();
  }

  private _close(name: "crop-apply" | "crop-cancel"): void {
    const detail: CropApplyDetail | undefined = name === "crop-apply" ? { crop: this._result().crop } : undefined;
    const dialog = this.renderRoot.querySelector("dialog");
    if (dialog?.open) { this._closing = true; dialog.close(); }
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  protected render() {
    const l = this.l; const state = this._state;
    const result = this._result();
    const frame = state ? frameOf(this._view, state.rect) : null;
    const corner = (name: Corner) => {
      if (!frame) return "";
      const x = name[1] === "e" ? frame.x + frame.width : frame.x, y = name[0] === "s" ? frame.y + frame.height : frame.y;
      return `left: ${x}px; top: ${y}px;`;
    };
    const size = l.t("photo_crop.size", { width: result.width, height: result.height });
    return html`<dialog aria-labelledby="crop-title" @cancel=${(e: Event) => { e.preventDefault(); this._close("crop-cancel"); }} @close=${() => { if (this._closing) this._closing = false; else if (this.isConnected) this._close("crop-cancel"); }} @keydown=${(e: KeyboardEvent) => this._keydown(e)}>
      <div class="head"><h2 id="crop-title">${l.t("photo_crop.title")}</h2><button type="button" class="text" @click=${() => this._reset()}>${l.t("photo_crop.reset")}</button></div>
      <div class=${this._active ? "stage active" : "stage"} @pointerdown=${(e: PointerEvent) => this._pointerDown(e)} @pointermove=${(e: PointerEvent) => this._pointerMove(e)}
        @pointerup=${(e: PointerEvent) => this._pointerEnd(e)} @pointercancel=${(e: PointerEvent) => this._pointerEnd(e)} @wheel=${{ handleEvent: (e: WheelEvent) => this._wheel(e), passive: false }}>
        <canvas aria-hidden="true"></canvas>
        ${frame ? html`<button type="button" class="frame" style=${`left: ${frame.x}px; top: ${frame.y}px; width: ${frame.width}px; height: ${frame.height}px;`}
          aria-label=${l.t("photo_crop.frame", { width: result.width, height: result.height })} aria-describedby="crop-keys"><span class="grid"></span></button>
        ${CORNERS.map(name => html`<button type="button" class="corner ${name}" data-corner=${name} style=${corner(name)} aria-label=${l.t(CORNER_LABELS[name])} aria-describedby="crop-corner-keys"><i></i></button>`)}` : nothing}
      </div>
      <div class="foot">
        <div class="tools">
          <div class="aspects" role="group" aria-label=${l.t("photo_crop.aspect")}>${CROP_ASPECTS.map(aspect => html`<button type="button" class="chip" aria-pressed=${state?.aspect === aspect ? "true" : "false"}
            aria-label=${l.t(ASPECT_LABELS[aspect])} @click=${() => this._aspect(aspect)}>${aspect === "free" ? l.t("photo_crop.free") : aspect}</button>`)}</div>
          <span class="sep" aria-hidden="true"></span>
          <button type="button" class="icon" aria-label=${l.t("photo_crop.rotate")} title=${l.t("photo_crop.rotate")} @click=${() => this._rotate()}><ha-icon aria-hidden="true" icon="mdi:rotate-right"></ha-icon></button>
        </div>
        <p class="hint">${l.t(this.touch ? "photo_crop.hint_touch" : "photo_crop.hint_mouse")}</p>
        <div class="actions"><button type="button" class="text" @click=${() => this._close("crop-cancel")}>${l.t("common.cancel")}</button>
          <span class="result"><span>${l.t(result.whole ? "photo_crop.result_whole" : "photo_crop.result")}</span><span>${size}</span></span>
          <button type="button" class="apply" @click=${() => this._close("crop-apply")}>${l.t("photo_crop.apply")}</button></div>
      </div>
      <p class="sr-only" id="crop-keys">${l.t("photo_crop.keys")}</p>
      <p class="sr-only" id="crop-corner-keys">${l.t("photo_crop.corner_keys")}</p>
      <p class="sr-only" aria-live="polite">${this._live}</p>
    </dialog>`;
  }
}

if (!customElements.get("sp-photo-crop")) customElements.define("sp-photo-crop", SpPhotoCrop);
declare global {
  interface HTMLElementTagNameMap { "sp-photo-crop": SpPhotoCrop }
  interface HTMLElementEventMap { "crop-apply": CustomEvent<CropApplyDetail>; "crop-cancel": CustomEvent<undefined> }
}
