// How many photos fit side by side on the care timeline of a page: none on a
// phone, where it is one column. The page renders again when that changes, as
// when a tablet is turned, and stays at the entry it showed, with its focus.
import type { ReactiveController, ReactiveControllerHost } from "lit";

type Host = ReactiveControllerHost & HTMLElement & { renderRoot: HTMLElement | DocumentFragment };

export const columnsFor = (width: number): number => width >= 960 ? 3 : width >= 560 ? 2 : 0;

// What scrolls an element: a container around it, in the panel or in Home
// Assistant, or the document.
export function scrollerOf(element: Element): Element {
  for (let at: Element | null = element; at;) {
    const root = at.getRootNode();
    at = at.assignedSlot ?? at.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
    if (at && at !== document.body && at.scrollHeight > at.clientHeight && /auto|scroll/.test(getComputedStyle(at).overflowY)) return at;
  }
  return document.scrollingElement ?? document.documentElement;
}

const entriesOf = (root: Element): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(".tl-entry[data-event]")];
// Where the heading that sticks above an entry ends.
const headingEnd = (entry: Element): number => entry.closest(".tl-month")?.querySelector(".tl-month-h")?.getBoundingClientRect().bottom ?? 0;

export class TimelineWidth implements ReactiveController {
  columns = 0;
  private _observer: ResizeObserver | undefined;
  private _seen: Element | null = null;
  // The entries on the screen and how far down each was, noted whenever
  // scrolling pauses: once the width has changed, the old layout no longer
  // tells. Empty at the top of the page, which stays at the top.
  private _places = new Map<string, number>();
  // The width they were noted at.
  private _width = 0;
  private _measured = false;
  private _scroller: EventTarget | null = null;
  private _timer: number | undefined;
  private _restore: (() => void) | null = null;

  constructor(private readonly _host: Host) { _host.addController(this); }

  hostUpdated(): void {
    const restore = this._restore; this._restore = null;
    this._watch();
    restore?.();
    if (this._seen) this._scrolled();
  }
  private _watch(): void {
    const element = this._host.renderRoot?.querySelector?.(".tl") ?? null;
    if (element === this._seen) return;
    this._observer?.disconnect(); this._seen = element;
    if (!element) return;
    // Measured at once, before anything is on the screen.
    this._measure();
    if (typeof ResizeObserver !== "function") return;
    this._observer ??= new ResizeObserver(() => this._measure());
    this._observer.observe(element);
  }
  hostDisconnected(): void {
    this._listen(null); window.clearTimeout(this._timer);
    this._observer?.disconnect(); this._seen = null; this._places.clear(); this._restore = null;
  }

  // Scrolling is only told to the element that scrolls, in the panel or around
  // it.
  private _listen(target: EventTarget | null): void {
    if (target === this._scroller) return;
    this._scroller?.removeEventListener("scroll", this._scrolled);
    this._scroller = target;
    target?.addEventListener("scroll", this._scrolled, { passive: true });
  }
  private readonly _scrolled = (): void => {
    if (!this._seen) return;
    window.clearTimeout(this._timer);
    // Hidden, as behind a plant opened from it, the page keeps its places.
    this._timer = window.setTimeout(() => { if (this._seen?.clientWidth) this._places = this._findPlaces(); }, 100);
  };
  private _findPlaces(): Map<string, number> {
    const places = new Map<string, number>();
    const root = this._seen; if (!root?.clientWidth) return places;
    this._width = root.clientWidth;
    const scroller = scrollerOf(root);
    this._listen(scroller === document.scrollingElement ? document : scroller);
    if (scroller.scrollTop <= 0) return places;
    for (const entry of entriesOf(root)) {
      const { top, bottom } = entry.getBoundingClientRect();
      if (top >= window.innerHeight) break;
      if (bottom > headingEnd(entry) + 40) places.set(entry.dataset.event!, top);
    }
    return places;
  }

  // What brings the page back to where it was, once it has rendered again.
  private _remember(root: Element, refocus = true): () => void {
    const order = entriesOf(root).map(entry => entry.dataset.event!);
    const active = (this._host.renderRoot as ShadowRoot).activeElement as HTMLElement | null;
    const focused = active?.closest<HTMLElement>(".tl-entry[data-event]") ?? null;
    const id = focused?.dataset.event; const photo = active?.dataset.photo;
    const part = active === focused ? "" : active?.matches(".tl-plant") ? ".tl-plant" : ".icon-btn";
    // The entry with focus keeps its place, or else the first one in view.
    const places = this._places; const anchor = id && places.has(id) ? id : [...places.keys()][0];
    return () => {
      const now = this._seen; if (!now) return;
      const rows = new Map(entriesOf(now).map(entry => [entry.dataset.event!, entry]));
      if (id && refocus) {
        const row = rows.get(id);
        const target = (photo ? row?.querySelector<HTMLElement>(`[data-photo="${photo}"]`) : part ? row?.querySelector<HTMLElement>(part) : null) ?? row;
        target?.focus({ preventScroll: true });
        // A menu's button takes focus once the menu around it has rendered.
        const root = this._host.renderRoot as ShadowRoot;
        if (target && root.activeElement !== target) requestAnimationFrame(() => { if (!root.activeElement) target.focus({ preventScroll: true }); });
      }
      if (!anchor) return;
      // An entry held back for now gives its place to the one before it.
      const target = order.slice(0, order.indexOf(anchor) + 1).reverse().map(item => rows.get(item)).find(Boolean);
      if (!target) return;
      const scroller = scrollerOf(now);
      const move = (by: number) => { if (Math.abs(by) >= 1) scroller.scrollBy({ top: by, behavior: "instant" }); };
      move(target.getBoundingClientRect().top - places.get(anchor)!);
      // Not with its start behind the heading.
      const hidden = headingEnd(target) + 8 - target.getBoundingClientRect().top;
      if (hidden > 0) move(-hidden);
    };
  }

  private _measure(): void {
    const element = this._seen as HTMLElement | null; if (!element?.clientWidth) return;
    const style = getComputedStyle(element);
    const width = element.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
    const columns = columnsFor(width); const shown = this._measured && !!element.querySelector(".tl-entry");
    if (columns === this.columns) {
      // The same layout in another width: every photo has another height. More
      // than a scrollbar that came or went.
      if (shown && this._width && Math.abs(element.clientWidth - this._width) > 24) { this._width = element.clientWidth; this._remember(element, false)(); }
      return;
    }
    if (shown) { this._width = element.clientWidth; this._restore = this._remember(element); }
    this._measured = true; this.columns = columns;
    this._host.requestUpdate();
  }
}
