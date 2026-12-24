import { LitElement, css, html, unsafeCSS } from "lit";
import { property } from "lit/decorators.js";
import { HistoryLayer } from "../history-layer.js";
import { reducedMotion } from "./motion.js";

// Where the care form opens as a bottom sheet instead of a dialog: phones,
// and touch screens up to a small tablet.
export const SHEET_MEDIA = "(max-width: 600px), (hover: none) and (max-width: 900px)";

export function sheetLayout(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(SHEET_MEDIA).matches;
}

export type SheetCloseVia = "escape" | "backdrop" | "button" | "swipe" | "back";
export interface SheetCloseDetail { via: SheetCloseVia }

// How far a swipe down must go, or how fast, to close the sheet.
const SWIPE_CLOSE_PX = 100;
const FLICK_PX = 40;
const FLICK_SPEED = 0.6;

const FOCUSABLE = "button, input:not([type=hidden]), select, textarea, a[href], [tabindex]:not([tabindex='-1'])";

// A modal frame for a form: a bottom sheet on phones, a dialog on wider
// screens. The heading slot and the close button stay at the top, only the
// default slot scrolls, and the footer slot stays at the bottom, above the
// on-screen keyboard. The `overlay` slot covers the frame, for a question
// such as "Discard?".
// Escape, a tap on the backdrop, the close button, a swipe down on the
// sheet's top and Back in the browser ask to close with
// `sheet-close-request`; the page decides.
// While `locked`, the close button is disabled and a swipe springs back.
// The browser may close the dialog by itself, for example after Escape was
// pressed several times in a row; it is opened again at once and asks to
// close like Escape does, so the page still decides. The cancel event before
// it can't be refused and is left out: the page would be asked twice.
export class SpCareSheet extends LitElement {
  static styles = css`
    :host { display: contents; }
    dialog { position: fixed; box-sizing: border-box; display: none; flex-direction: column; margin: auto; padding: 0; border: 0; overflow: hidden;
      inset: 0; width: min(560px, calc(100vw - 32px)); max-width: none; height: fit-content; max-height: min(85vh, 760px);
      border-radius: var(--ha-dialog-border-radius, 24px); color: var(--primary-text-color, #212121);
      background: var(--ha-dialog-surface-background, var(--mdc-theme-surface, var(--card-background-color, #fff)));
      box-shadow: 0 12px 40px rgba(0, 0, 0, .35); font: inherit; }
    dialog[open] { display: flex; animation: sp-sheet-pop .18s ease-out; }
    dialog::backdrop { background: var(--mdc-dialog-scrim-color, rgba(0, 0, 0, .45)); }
    :host([dropping]) dialog { outline: 2px dashed var(--sp-primary, #009ac7); outline-offset: -6px; }
    dialog *, dialog *::before, dialog *::after { box-sizing: border-box; }
    .top { flex: 0 0 auto; }
    .grip { display: none; }
    .head { display: flex; align-items: center; gap: 8px; padding: 16px 12px 8px 24px; }
    ::slotted([slot="heading"]) { flex: 1 1 auto; min-width: 0; margin: 0; font-size: 22px; font-weight: 400; line-height: 1.3; overflow-wrap: break-word; hyphens: auto; }
    .close { display: grid; place-items: center; flex: 0 0 48px; width: 48px; height: 48px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; }
    .close:hover:not(:disabled) { background: color-mix(in srgb, currentColor 8%, transparent); }
    .close:disabled { opacity: .38; cursor: default; }
    .close:focus-visible { outline: 2px solid var(--sp-primary, #009ac7); outline-offset: -2px; }
    .close ha-icon { --mdc-icon-size: 24px; }
    .body { flex: 1 1 auto; min-height: 0; overflow: auto; overscroll-behavior: contain; display: flex; flex-direction: column; gap: 16px; padding: 8px 24px 16px; }
    .foot { flex: 0 0 auto; padding: 12px 24px 20px; border-top: 1px solid var(--divider-color, #e0e0e0); }
    .settle { transition: translate .18s ease-out; }
    @keyframes sp-sheet-pop { from { opacity: 0; transform: translateY(8px); } }
    @keyframes sp-sheet-up { from { transform: translateY(100%); } }
    @media ${unsafeCSS(SHEET_MEDIA)} {
      dialog { inset: auto 0 var(--sp-kb, 0px) 0; width: 100%; max-height: calc(var(--sp-vvh, 100dvh) * .9); margin: 0; border-radius: 16px 16px 0 0; }
      dialog[open] { animation: sp-sheet-up .22s ease-out; }
      .top { touch-action: none; cursor: grab; }
      .grip { display: block; width: 32px; height: 4px; margin: 10px auto 0; border-radius: 2px; background: var(--secondary-text-color, #727272); opacity: .5; }
      .head { padding: 4px calc(4px + env(safe-area-inset-right, 0px)) 4px calc(16px + env(safe-area-inset-left, 0px)); }
      ::slotted([slot="heading"]) { font-size: 18px; font-weight: 500; }
      .body { padding: 8px calc(16px + env(safe-area-inset-right, 0px)) 16px calc(16px + env(safe-area-inset-left, 0px)); }
      .foot { padding: 12px calc(16px + env(safe-area-inset-right, 0px)) calc(12px + env(safe-area-inset-bottom, 0px)) calc(16px + env(safe-area-inset-left, 0px)); }
    }
    @media (prefers-reduced-motion: reduce) { dialog[open] { animation: none; } .settle { transition: none; } }
  `;

  // The dialog's accessible name: the heading's text.
  @property() public label = "";
  @property({ attribute: false }) public closeLabel = "Close";
  @property({ type: Boolean, reflect: true }) public locked = false;
  @property({ type: Boolean, reflect: true }) public dropping = false;

  protected readonly historyLayer = new HistoryLayer(this, () => this._request("back"));
  private _drag: { id: number; y: number; dy: number; t: number } | null = null;
  // Whether the press began on the backdrop: a text selection dragged out of
  // a field ends there too, and must not close the form.
  private _pressOnBackdrop = false;
  // The element last focused inside the frame, for when the dialog is
  // opened again.
  private _lastFocus: HTMLElement | null = null;
  private readonly _fit = () => {
    const vv = window.visualViewport; if (!vv) return;
    this.style.setProperty("--sp-vvh", `${vv.height}px`);
    this.style.setProperty("--sp-kb", `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
  };

  get dialog(): HTMLDialogElement | null { return this.renderRoot?.querySelector("dialog") ?? null; }

  connectedCallback(): void {
    super.connectedCallback();
    window.visualViewport?.addEventListener("resize", this._fit);
    window.visualViewport?.addEventListener("scroll", this._fit);
    this._fit();
    if (this.hasUpdated) void this.updateComplete.then(() => this._show());
  }

  disconnectedCallback(): void {
    window.visualViewport?.removeEventListener("resize", this._fit);
    window.visualViewport?.removeEventListener("scroll", this._fit);
    super.disconnectedCallback();
  }

  protected updated(): void { this._show(); }

  // The dialog is open for as long as the element is on the page.
  private _show(): void {
    const dialog = this.dialog;
    if (!dialog || dialog.open || !this.isConnected) return;
    if (typeof dialog.showModal !== "function") { dialog.setAttribute("open", ""); return; }
    try { dialog.showModal(); } catch { dialog.setAttribute("open", ""); }
  }

  // The browser closed the dialog without asking: open it again, give focus
  // back and ask to close as Escape would.
  private _closed(): void {
    if (!this.isConnected) return;
    this._show();
    const last = this._lastFocus;
    if (last?.isConnected && !last.matches(":disabled")) last.focus({ preventScroll: true });
    this._request("escape");
  }

  focusClose(): void { this.renderRoot.querySelector<HTMLElement>(".close")?.focus(); }

  private _request(via: SheetCloseVia): void {
    this.dispatchEvent(new CustomEvent<SheetCloseDetail>("sheet-close-request", { detail: { via }, bubbles: true, composed: true }));
  }

  // The elements Tab reaches, in order, across the slots. While something
  // covers the frame (the overlay slot), only its elements.
  private _focusables(): HTMLElement[] {
    const out: HTMLElement[] = [];
    const walk = (node: Element) => {
      if (node instanceof HTMLSlotElement) { for (const el of node.assignedElements({ flatten: true })) walk(el); return; }
      // Fields of a disabled fieldset are disabled too.
      if (node instanceof HTMLElement && node.matches(FOCUSABLE) && !node.matches(":disabled") && !node.closest("fieldset[disabled]") && node.getClientRects().length) out.push(node);
      for (const child of node.children) walk(child);
    };
    const overlay = this.renderRoot.querySelector<HTMLSlotElement>("slot[name=overlay]");
    if (overlay?.assignedElements().length) walk(overlay);
    else { const dialog = this.dialog; if (dialog) walk(dialog); }
    return out;
  }

  private _keydown(e: KeyboardEvent): void {
    if (e.key !== "Tab") return;
    const nodes = this._focusables(); if (!nodes.length) return;
    const active = e.composedPath()[0] as HTMLElement | undefined;
    const index = active ? nodes.indexOf(active) : -1;
    if (e.shiftKey && index <= 0) { e.preventDefault(); nodes.at(-1)!.focus(); }
    else if (!e.shiftKey && (index === -1 || index === nodes.length - 1)) { e.preventDefault(); nodes[0]!.focus(); }
  }

  private _down(e: PointerEvent): void {
    if (!sheetLayout() || e.button > 0 || (e.target as Element | null)?.closest?.("button")) return;
    this._drag = { id: e.pointerId, y: e.clientY, dy: 0, t: performance.now() };
    this.dialog?.classList.remove("settle");
    try { (e.currentTarget as Element).setPointerCapture(e.pointerId); } catch { /* not every pointer can be captured */ }
  }

  private _move(e: PointerEvent): void {
    const drag = this._drag; if (!drag || e.pointerId !== drag.id) return;
    drag.dy = Math.max(0, e.clientY - drag.y);
    // A locked sheet follows the finger only a little, then springs back.
    const dy = this.locked ? Math.min(drag.dy * .2, 24) : drag.dy;
    const dialog = this.dialog; if (dialog) dialog.style.translate = `0 ${dy}px`;
  }

  private _up(e: PointerEvent, cancel: boolean): void {
    const drag = this._drag; if (!drag || e.pointerId !== drag.id) return;
    this._drag = null;
    const fast = drag.dy > FLICK_PX && drag.dy / Math.max(1, performance.now() - drag.t) > FLICK_SPEED;
    const close = !cancel && !this.locked && (drag.dy > SWIPE_CLOSE_PX || fast);
    const dialog = this.dialog;
    if (dialog) { if (!reducedMotion()) dialog.classList.add("settle"); dialog.style.translate = ""; }
    if (close) this._request("swipe");
  }

  protected render() {
    return html`<dialog aria-label=${this.label} @cancel=${(e: Event) => { e.preventDefault(); if (e.cancelable) this._request("escape"); }} @close=${() => this._closed()}
        @pointerdown=${(e: PointerEvent) => { this._pressOnBackdrop = e.target === e.currentTarget; }}
        @click=${(e: MouseEvent) => { const backdrop = this._pressOnBackdrop && e.target === e.currentTarget; this._pressOnBackdrop = false; if (backdrop) this._request("backdrop"); }}
        @focusin=${(e: FocusEvent) => { this._lastFocus = e.composedPath()[0] as HTMLElement; }} @keydown=${(e: KeyboardEvent) => this._keydown(e)}>
      <div class="top" @pointerdown=${(e: PointerEvent) => this._down(e)} @pointermove=${(e: PointerEvent) => this._move(e)}
        @pointerup=${(e: PointerEvent) => this._up(e, false)} @pointercancel=${(e: PointerEvent) => this._up(e, true)}>
        <span class="grip" aria-hidden="true"></span>
        <div class="head"><slot name="heading"></slot>
          <button type="button" class="close" aria-label=${this.closeLabel} title=${this.closeLabel} ?disabled=${this.locked} @click=${() => this._request("button")}><ha-icon aria-hidden="true" icon="mdi:close"></ha-icon></button></div>
      </div>
      <div class="body"><slot></slot></div>
      <div class="foot"><slot name="footer"></slot></div>
      <slot name="overlay"></slot>
    </dialog>`;
  }
}

if (!customElements.get("sp-care-sheet")) customElements.define("sp-care-sheet", SpCareSheet);
declare global {
  interface HTMLElementTagNameMap { "sp-care-sheet": SpCareSheet }
  interface HTMLElementEventMap { "sheet-close-request": CustomEvent<SheetCloseDetail> }
}
