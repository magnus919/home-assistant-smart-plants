// The care timeline page: the care entries of all plants, live and retired,
// newest first, drawn as on a plant's timeline. A plant chip and a filter
// (care kinds, only entries with photos, rain and irrigation) narrow it; entries load 50 at a time
// while scrolling. The page is read-only: each entry has a button to its
// plant, where it can be edited. The plant and the filters stay as chosen
// while the panel is open; at first all shows but waterings without a photo,
// rain and irrigation.
import { LitElement, css, html, nothing } from "lit";
import type { PropertyValues, TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";
import { api, ApiError } from "../api.js";
import { taskName } from "../care-plan.js";
import { isMessageKey } from "../localize.js";
import type { Localizer } from "../localize.js";
import { styles } from "../styles.js";
import { fadeIn } from "../components/motion.js";
import { skeletonStyles, themeFallbacks } from "../components/shared-styles.js";
import "../components/index.js";
import "../components/sp-care-sheet.js";
import { sheetLayout } from "../components/sp-care-sheet.js";
import "../components/sp-photo-viewer.js";
import type { ViewerCloseDetail, ViewerItem } from "../components/sp-photo-viewer.js";
import { CARE_COLORS, CARE_ICONS, plantStyles } from "./plant.js";
import { renderCareTimeline, timelineStyles } from "./care-timeline.js";
import { FILTER_AT_FIRST, activeFilters, ageLabel, ageText, mergeEntries, timelinePhotos, wateringsByPlant } from "../timeline-model.js";
import type { TimelineFilter } from "../timeline-model.js";
import { TimelineWidth, scrollerOf } from "../timeline-width.js";
import { photoQueue } from "../photo-queue.js";
import type { WaterDay, WaterKind } from "../water-model.js";
import type { ArchivedPlantSummary, CareEvent, CarePhotos, CareTask, CareTimelinePage, CareTimelineQuery, HomeAssistantLike, PhotoMeta, PlantRecord, TimelineEvent } from "../types.js";

// Entries per page.
export const TIMELINE_PAGE = 50;
// The next page is asked for this far before the end of the list.
const SENTINEL_MARGIN = "0px 0px 600px 0px";
// The page scrolls inside Home Assistant's own frame, where only a scroll
// margin counts; older browsers have just the root margin and load later.
const NEAR_END = { rootMargin: SENTINEL_MARGIN, scrollMargin: SENTINEL_MARGIN } as IntersectionObserverInit;
// Filter changes wait this long, so ticking several boxes asks once.
const FILTER_DEBOUNCE_MS = 150;
// Back on the browser tab after this long, the first page is read again.
const STALE_MS = 60_000;

type Kind = CareEvent["kind"];
const KINDS = Object.keys(CARE_ICONS) as Kind[];
const WATER_KINDS: readonly WaterKind[] = ["rain", "irrigation"];

// What the user picked, kept while the panel is open.
export const timelineChoice: { plantId: string | null; filter: TimelineFilter } = { plantId: null, filter: FILTER_AT_FIRST };
export function resetTimelineChoice(): void { timelineChoice.plantId = null; timelineChoice.filter = FILTER_AT_FIRST; }

interface TimelinePlant { id: string; name: string; retired: boolean; imageId: string | null; acquiredAt: string | null; tasks: CareTask[] }
export interface TimelineOpenDetail { plantId: string; eventId: string; retired: boolean }

const sameQuery = (a: CareTimelineQuery, b: CareTimelineQuery) =>
  a.plantId === b.plantId && (a.water ?? []).join() === (b.water ?? []).join() && a.care === b.care && !!a.withPhotos === !!b.withPhotos && (a.kinds ?? []).join() === (b.kinds ?? []).join() && (a.photoKinds ?? []).join() === (b.photoKinds ?? []).join();

export class SmartPlantsTimeline extends LitElement {
  static styles = [themeFallbacks, skeletonStyles, styles, plantStyles, timelineStyles, css`
    :host { display: block; }
    :host([hidden]) { display: none; }
    /* Wide enough for photos side by side, without rows that are too long to scan. */
    .tlpage.pd { gap: 20px; box-sizing: border-box; width: 100%; max-width: 1240px; margin-inline: auto; padding-bottom: 0; }
    .fbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 40px; margin: 0; }
    /* Pills like the overview's sort button. */
    .pd button.pick, .pd button.fbtn { position: relative; display: inline-flex; align-items: center; gap: 8px; width: auto; height: 40px; min-height: 40px; max-width: 100%; min-width: 0; padding: 0 10px 0 16px; border-radius: 20px; border: 1px solid var(--divider-color, #e0e0e0);
      background: var(--ha-card-background, var(--sp-card)); color: var(--sp-text); font-size: 14px; font-weight: 400; cursor: pointer; }
    .pd button.pick:hover, .pd button.fbtn:hover { border-color: color-mix(in srgb, var(--sp-primary) 55%, var(--divider-color, #e0e0e0)); }
    .pd button.fbtn { padding: 0 16px 0 12px; }
    /* Touch targets of 44 px around the pills and a plant's name. */
    .pd button.pick::after, .pd button.fbtn::after, .pd button.tl-plant::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 44px; transform: translateY(-50%); }
    .pd button.fbtn.on { padding-inline-end: 10px; }
    .pick .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .pick ha-icon { --mdc-icon-size: 20px; color: var(--sp-text-secondary); flex: none; }
    .pick .av { margin-inline-start: -8px; }
    .av { display: inline-flex; flex: none; }
    .av sp-plant-photo { --sp-avatar-size: 24px; --sp-avatar-radius: 50%; }
    ha-dropdown { min-width: 0; max-width: 100%; }
    ha-dropdown-item[checked] { color: var(--sp-primary); font-weight: 500; }
    ha-dropdown-item .av sp-plant-photo { --sp-avatar-size: 24px; }
    .menu-note { font-size: 12px; color: var(--sp-text-secondary); }
    .fwrap { position: relative; flex: none; }
    .fbtn ha-icon { color: var(--sp-text-secondary); }
    .pd button.fbtn:focus-visible, .pd button.pick:focus-visible { outline-offset: 2px; }
    .badge { min-width: 22px; height: 22px; padding: 0 6px; border-radius: 11px; background: color-mix(in srgb, var(--sp-primary) 14%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text));
      font-size: 12px; font-weight: 500; line-height: 22px; text-align: center; box-sizing: border-box; }
    .fpanel { position: absolute; inset-inline-end: 0; top: 48px; z-index: 3; width: 290px; max-width: calc(100vw - 32px); padding: 6px 0; border: 1px solid var(--divider-color, #e0e0e0); border-radius: 12px;
      background: var(--ha-card-background, var(--sp-card)); box-shadow: 0 8px 24px rgba(0, 0, 0, .18); }
    .fopts legend { padding: 8px 16px 4px; font-size: 13px; font-weight: 500; color: var(--sp-text-secondary); }
    .fopts hr { border: 0; border-top: 1px solid var(--divider-color, #e0e0e0); margin: 6px 0; }
    .pd label.fopt { display: flex; align-items: center; gap: 14px; min-height: 44px; margin: 0; padding: 0 16px; cursor: pointer; font-size: 14px; }
    .pd label.fopt.sub { padding-inline-start: 50px; }
    .fopt.sub:has(input:disabled) { opacity: .5; cursor: default; }
    .fopt:hover { background: color-mix(in srgb, var(--sp-text) 5%, transparent); }
    .pd .fopt input { width: 18px; height: 18px; min-height: 18px; margin: 0; padding: 0; flex: none; accent-color: var(--sp-primary); cursor: pointer; }
    .fopt ha-icon { --mdc-icon-size: 20px; color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
    .factions { display: flex; justify-content: flex-end; padding: 6px 12px 4px; }
    sp-care-sheet .fopts legend, sp-care-sheet .pd label.fopt { padding-inline: 0; }
    sp-care-sheet .pd label.fopt.sub { padding-inline-start: 34px; }
    .pd.sheet-foot { display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 8px; }
    /* The text of Reset lines up with the options above. */
    .sheet-foot .btn.text { margin-inline-start: -14px; }
    .sheet-foot .btn.filled { min-width: 120px; }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
    /* On the page itself the timeline sits on the page background. */
    .tlpage .tl { padding: 0; --sp-tl-page: var(--primary-background-color, #fafafa); }
    .fopt ha-icon { color: color-mix(in srgb, var(--kc, var(--sp-primary)) 80%, var(--sp-text)); }
    .tl-who { display: flex; align-items: center; gap: 6px; min-width: 0; max-width: 100%; }
    .pd button.tl-plant { position: relative; display: inline-flex; align-items: center; gap: 8px; min-height: 32px; min-width: 0; max-width: none; margin: 0 -8px; padding: 4px 8px; border: 0; border-radius: 16px; background: transparent;
      color: var(--sp-text); font-size: 15px; font-weight: 500; line-height: 20px; text-align: start; cursor: pointer; }
    .pd button.tl-plant:hover { background: color-mix(in srgb, var(--sp-text) 8%, transparent); }
    .pd button.tl-plant:focus-visible { outline-offset: -2px; }
    .tl-plant .nm { min-width: 0; overflow-wrap: break-word; }
    .tl-retired { flex: none; margin-inline-start: 4px; padding: 1px 8px; border-radius: 10px; font-size: 12px; color: var(--soft, var(--sp-text-secondary)); border: 1px solid color-mix(in srgb, var(--sp-text) 25%, transparent); }
    /* On a wide timeline a retired plant is only read out as such. */
    .tl.wide .tl-retired:not(.unnamed) { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
    .more { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding-block: 16px 32px; padding-inline-start: var(--tl-lead); }
    .more p { margin: 0; }
    .more button[aria-disabled="true"] { opacity: .55; cursor: default; }
    .tl-wait .sk-card { display: block; max-width: 420px; border-radius: var(--ha-card-border-radius, 12px); }
    .tl-end { position: relative; display: flex; align-items: center; min-height: 40px; margin: 0; padding-block: 24px 32px; padding-inline-start: var(--tl-lead); font-size: 14px; color: var(--sp-text-secondary); }
    .tl-end span { position: absolute; inset-inline-start: 0; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; background: color-mix(in srgb, var(--sp-success) 15%, var(--primary-background-color, #fafafa)); color: color-mix(in srgb, var(--sp-success) 55%, var(--sp-text)); }
    .tlpage .tl-month:last-child::before { -webkit-mask: none; mask: none; }
    /* The line runs on to the end mark, or to the button for older entries. */
    .tl-end::before, .more::before { content: ""; position: absolute; top: 0; inset-inline-start: 19px; width: 2px; height: 24px; background: var(--tl-line); }
    .more { position: relative; }
    .more::before { height: 100%; -webkit-mask: linear-gradient(#000, transparent); mask: linear-gradient(#000, transparent); }
    .busy { opacity: .6; transition: opacity .15s; }
    .sentinel { height: 1px; }
    @media (prefers-reduced-motion: reduce) { .busy { transition: none; } }
  `];

  @property({ attribute: false }) public hass?: HomeAssistantLike;
  @property({ attribute: false }) public l!: Localizer;
  // The live plants, their photo previews, and how many plants are retired
  // (a change reads the retired plants again).
  @property({ attribute: false }) public plants: PlantRecord[] = [];
  @property({ attribute: false }) public photoMeta: PhotoMeta = {};
  @property({ attribute: false }) public archivedCount = 0;
  // Goes up when the connection comes back: the first page is read again.
  @property({ attribute: false }) public refresh = 0;

  @state() private _events: TimelineEvent[] = [];
  // Days with rain or irrigation, once asked for.
  @state() private _water: WaterDay[] = [];
  @state() private _photos: CarePhotos = {};
  @state() private _cursor: string | null = null;
  // What the plant chosen has; null until its first page came.
  @state() private _facets: CareTimelinePage["facets"] = null;
  // The last facets known: the controls keep their place while another
  // plant's entries load.
  @state() private _lastFacets: CareTimelinePage["facets"] = null;
  @state() private _status: "loading" | "ready" | "error" = "loading";
  @state() private _error = "";
  // The first page is being read, also while older entries are still shown.
  // No further page is asked for meanwhile: it would belong to the old choice.
  @state() private _reading = false;
  // Reading the shown entries again failed.
  @state() private _outdated = false;
  @state() private _more: "idle" | "loading" | "error" = "idle";
  // A page failed: what waited for the end of its month shows until the next
  // page is there.
  @state() private _showWaiting = false;
  @state() private _viewerLoading = false;
  @state() private _retired: ArchivedPlantSummary[] | null = null;
  @state() private _retiredMeta: PhotoMeta = {};
  @state() private _avatars: Record<string, Blob> = {};
  @state() private _filterOpen = false;
  @state() private _viewer: { index: number } | null = null;
  // Bumped when a choice changes, so the page renders it.
  @state() private _choice = 0;
  private readonly _width = new TimelineWidth(this);
  private _loaded: CareTimelineQuery = {};
  // A re-read that waits for the photo viewer to close, or for the page to
  // show again.
  private _due = false;
  // Updates left out while the page was hidden.
  private _missed = false;
  private _allPlants: TimelinePlant[] = [];
  private _plantsById = new Map<string, TimelinePlant>();
  // The first read of the retired plants, whose names the entries need.
  private _retiredRead: Promise<void> | null = null;
  private _request = 0;
  private _retiredRequest = 0;
  private _debounce: number | undefined;
  private _observer: IntersectionObserver | undefined;
  private _hiddenAt: number | null = null;
  // The entry whose plant was opened, and how far down the screen it was.
  private _left: { eventId: string; top: number } | null = null;
  private _viewerReturn: HTMLElement | null = null;
  private _avatarRequests = new Map<string, AbortController>();

  private readonly _visibility = () => {
    if (document.visibilityState === "hidden") { this._hiddenAt = Date.now(); return; }
    const since = this._hiddenAt; this._hiddenAt = null;
    if (since !== null && Date.now() - since >= STALE_MS) this._reread();
  };
  private readonly _outside = (e: Event) => {
    if (!this._filterOpen || sheetLayout()) return;
    const wrap = this.renderRoot.querySelector(".fwrap");
    if (wrap && !e.composedPath().includes(wrap)) this._closeFilter(false);
  };

  connectedCallback(): void {
    super.connectedCallback();
    // Taken out and put back, for example by Home Assistant: a read that ran
    // was dropped, so the entries are read again.
    if (this.hasUpdated) { this._reading = false; this._more = "idle"; this._viewerLoading = false; this._reread(); }
    document.addEventListener("visibilitychange", this._visibility);
    document.addEventListener("pointerdown", this._outside, true);
  }
  disconnectedCallback(): void {
    super.disconnectedCallback();
    document.removeEventListener("visibilitychange", this._visibility);
    document.removeEventListener("pointerdown", this._outside, true);
    this._observer?.disconnect(); this._observer = undefined;
    window.clearTimeout(this._debounce); this._request++; this._retiredRequest++;
    for (const abort of this._avatarRequests.values()) abort.abort();
    this._avatarRequests.clear();
  }

  // Behind a plant opened from it the page doesn't render; `resume` catches up.
  protected shouldUpdate(): boolean {
    if (this.hasAttribute("hidden")) this._missed = true;
    return !this.hasAttribute("hidden");
  }
  protected willUpdate(changed: PropertyValues<this>): void {
    const first = changed.has("hass") && !changed.get("hass") && !!this.hass;
    if (this._missed || changed.has("plants") || changed.has("l") || (changed as Map<PropertyKey, unknown>).has("_retired")) this._listPlants();
    this._missed = false;
    if (first) { this._retiredRead = this._loadRetired(); void this._loadFirst(); }
    // A plant retired, restored or deleted elsewhere changes its entries too.
    else if ((changed.has("refresh") && changed.get("refresh") !== undefined) || (changed.has("archivedCount") && changed.get("archivedCount") !== undefined)) this._reread();
  }

  // Entries that replace the placeholders or an earlier choice fade in once;
  // further pages and entries read again don't.
  private _shownFor: CareTimelineQuery | null = null;
  private _fadeEntries(): void {
    if (this._status !== "ready" || this._shownFor === this._loaded) return;
    const same = this._shownFor && sameQuery(this._shownFor, this._loaded);
    this._shownFor = this._loaded;
    if (!same) this.renderRoot.querySelectorAll(".tl, sp-empty-state").forEach(element => fadeIn(element, 220));
  }

  protected updated(): void {
    this._fadeEntries();
    const sentinel = this.renderRoot.querySelector(".sentinel");
    if (!sentinel || typeof IntersectionObserver !== "function") { this._observer?.disconnect(); return; }
    if (!this._observer) this._observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) void this._loadMore(); }, NEAR_END);
    // Observing anew reports the sentinel at once, so a page that still
    // leaves it in view asks for the next one.
    this._observer.disconnect(); this._observer.observe(sentinel);
  }

  private _friendly(e: unknown): string {
    const key = e instanceof ApiError ? `api_error.${e.code}` : "";
    return this.l.t(isMessageKey(key) ? key : "api_error.unknown");
  }

  // The plants entries can belong to: live ones by name, then retired ones.
  // Listed once per change: every entry looks its plant up.
  private _listPlants(): void {
    const collator = new Intl.Collator(this.l.language, { sensitivity: "base" });
    const byName = (a: TimelinePlant, b: TimelinePlant) => collator.compare(a.name, b.name);
    const live = this.plants.map(p => ({ id: p.id, name: p.name, retired: false, imageId: p.image?.id ?? null, acquiredAt: p.acquired_at ?? null, tasks: p.care_tasks ?? [] })).sort(byName);
    const ids = new Set(live.map(p => p.id));
    const retired = (this._retired ?? []).filter(p => !ids.has(p.id))
      .map(p => ({ id: p.id, name: p.name, retired: true, imageId: p.image?.id ?? null, acquiredAt: p.acquired_at, tasks: [] })).sort(byName);
    this._allPlants = [...live, ...retired];
    this._plantsById = new Map(this._allPlants.map(p => [p.id, p]));
  }
  private _plant(id: string | null): TimelinePlant | undefined { return id ? this._plantsById.get(id) : undefined; }
  // An entry's kind, or the name of its care task as on the plant's page.
  private _title(event: CareEvent): string {
    const task = event.kind === "task" && event.task_id ? this._plant((event as TimelineEvent).plant_id)?.tasks.find(item => item.id === event.task_id) : undefined;
    return task ? taskName(this.l, task) : this.l.t(`care_kind.${event.kind}`);
  }

  // The filters as they apply to the plant chosen: with no kind switched off
  // all are asked for, and "Only entries with photos" needs a photo to exist.
  private _query(): CareTimelineQuery {
    const { hidden, plainWaterings, photos } = timelineChoice.filter;
    const withPhotos = photos && (this._facets?.hasPhotos ?? true);
    const water = withPhotos ? [] : WATER_KINDS.filter(kind => timelineChoice.filter.water.has(kind) && (this._facets?.water.includes(kind) ?? true));
    const none = hidden.size >= KINDS.length;
    return {
      plantId: timelineChoice.plantId, kinds: hidden.size && !none ? KINDS.filter(kind => !hidden.has(kind)) : [], withPhotos, water, ...none ? { care: false } : {},
      photoKinds: plainWaterings || withPhotos || hidden.has("watering") ? [] : ["watering"], limit: TIMELINE_PAGE,
    };
  }

  private async _loadRetired(): Promise<void> {
    const hass = this.hass; if (!hass) return;
    if (!this.archivedCount && this._retired === null) { this._retired = []; return; }
    const request = ++this._retiredRequest;
    try {
      const { plants, photoMeta } = await api.archiveList(hass);
      if (request !== this._retiredRequest) return;
      this._retired = plants; this._retiredMeta = photoMeta;
    } catch { if (request === this._retiredRequest && this._retired === null) this._retired = []; }
  }

  // Reads the entries again, as many as are shown, so the page keeps its
  // place. Not under the open viewer, whose photos would change.
  private _reread(): void {
    if (this._viewer || this.hasAttribute("hidden")) { this._due = true; return; }
    this._retiredRead = this._loadRetired(); void this._loadFirst(this._shown);
  }
  // How many entries are shown.
  private get _shown(): number { return this._events.length + this._water.length; }

  // Another page is about to show, for example after Back over several entries:
  // an open photo or filter must not stay behind, where the page no longer
  // renders and its dialog would keep blocking the panel.
  public leave(): void {
    if (!this._viewer && !this._filterOpen) return;
    this._viewer = null; this._viewerReturn = null; this._filterOpen = false;
    this.performUpdate();
  }

  // The page shows again after a plant opened from it: at the entry it was
  // opened from, as far down the screen as before, and with the entries read
  // again for changes made on the plant. Without an entry it only reads.
  public resume(eventId: string | null): void {
    const left = this._left; this._left = null;
    if (this._missed) { this.requestUpdate(); this.performUpdate(); }
    if (eventId) this._land(eventId, this._events.map(event => event.id), left?.eventId === eventId ? left.top : null);
    this._reread();
  }
  // The entry with focus, how far down the screen it is, and what has focus.
  private _place(): { eventId: string; top: number; part: string } | null {
    const active = this.shadowRoot?.activeElement as HTMLElement | null | undefined;
    const row = active?.closest<HTMLElement>(".tl-entry[data-event]");
    if (!active || !row) return null;
    const photo = active.dataset.photo;
    return { eventId: row.dataset.event!, top: row.getBoundingClientRect().top, part: photo ? `[data-photo="${CSS.escape(photo)}"]` : active === row ? "" : ".tl-plant" };
  }
  // Puts focus on an entry and the entry where it was on the screen. Is it no
  // longer listed, the next older one in `order` takes its place, then the
  // next newer one, and with no entry left the top of the page.
  private _land(eventId: string, order: string[], top: number | null, part = ".tl-plant"): void {
    const rows = new Map([...this.renderRoot.querySelectorAll<HTMLElement>(".tl .tl-entry[data-event]")].map(row => [row.dataset.event!, row]));
    const at = order.indexOf(eventId);
    const row = [eventId, ...order.slice(at + 1), ...order.slice(0, Math.max(at, 0)).reverse()].map(id => rows.get(id)).find(Boolean);
    if (!row) { this.renderRoot.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true }); this.scrollIntoView?.({ block: "start" }); return; }
    ((part ? row.querySelector<HTMLElement>(part) ?? row.querySelector<HTMLElement>(".tl-plant") : null) ?? row).focus({ preventScroll: true });
    if (top === null) { row.scrollIntoView?.({ block: "center" }); return; }
    const by = row.getBoundingClientRect().top - top;
    if (Math.abs(by) >= 1) scrollerOf(this).scrollBy({ top: by, behavior: "instant" });
  }

  // Reads the first page for the current choice, and with `keep` further
  // ones up to that many entries. When the facets that come back change what
  // the filters mean, it asks once more with them.
  private async _loadFirst(keep = 0): Promise<void> {
    const hass = this.hass; if (!hass) return;
    window.clearTimeout(this._debounce);
    // The open viewer keeps its photos: read once it is closed.
    if (this._viewer) { this._due = true; return; }
    this._due = false;
    const request = ++this._request;
    // Every kind is switched off: only what the plant has is still to ask for.
    const none = this._query().care === false && !this._query().water?.length;
    if (this._facets && none) {
      this._loaded = this._query(); this._events = []; this._water = []; this._cursor = null; this._more = "idle"; this._reading = false; this._status = "ready";
      return;
    }
    // Read again, the list goes on down to the entry that has focus.
    const focused = keep ? this._place()?.eventId : undefined;
    const until = focused ? this._events.find(event => event.id === focused) : undefined;
    const beyond = (events: TimelineEvent[]) => !!until && !events.some(event => event.id === until.id) && Date.parse(events.at(-1)?.occurred_at ?? "") > Date.parse(until.occurred_at);
    this._more = "idle"; this._viewerLoading = false; this._reading = true;
    if (!this._shown || this._status === "error") this._status = "loading";
    try {
      let query = this._query();
      let page = await api.careTimeline(hass, query);
      if (request !== this._request) return;
      if (page.facets) this._facets = page.facets;
      const fixed = this._query();
      if (!sameQuery(fixed, query)) {
        query = fixed; page = await api.careTimeline(hass, query);
        if (request !== this._request) return;
        if (page.facets) this._facets = page.facets;
      }
      let events = none ? [] : page.events; let water = none ? [] : page.water; let photos = page.carePhotos; let cursor = none ? null : page.nextCursor;
      while (cursor && (events.length + water.length < keep || beyond(events))) {
        const next = await api.careTimeline(hass, query, cursor);
        if (request !== this._request) return;
        events = mergeEntries(events, next.events); water = mergeEntries(water, next.water); photos = { ...photos, ...next.carePhotos }; cursor = next.nextCursor;
      }
      if (this._retiredRead) { await this._retiredRead; if (request !== this._request) return; }
      // The viewer was opened on the entries still shown.
      if (this._viewer) { this._due = true; return; }
      const place = keep ? this._place() : null; const order = this._events.map(event => event.id);
      this._loaded = query; this._events = events; this._water = water; this._photos = photos; this._cursor = cursor; this._lastFacets = this._facets;
      this._status = "ready"; this._error = ""; this._outdated = false; this._showWaiting = false;
      if (place) void this.updateComplete.then(() => { if (!this.hasAttribute("hidden")) this._land(place.eventId, order, place.top, place.part); });
    } catch (e) {
      if (request !== this._request) return;
      // The plant chosen is gone for good: show all plants instead.
      if (e instanceof ApiError && e.code === "not_found" && timelineChoice.plantId) { this._pickPlant(null, false); return; }
      this._error = this._friendly(e);
      // Entries read again keep showing as they were, with a note.
      if (keep) this._outdated = true;
      else if (this._viewer) this._due = true;
      else this._status = "error";
    } finally { if (request === this._request) this._reading = false; }
  }

  // The next page; with `focus` the first new entry takes focus. It does too
  // when the button had focus while the page loaded by itself, since reaching
  // the button by keyboard scrolls the end into view.
  private async _loadMore(focus = false): Promise<boolean> {
    const hass = this.hass; const cursor = this._cursor;
    if (!hass || !cursor || this._reading || this._more === "loading" || this._status !== "ready") return false;
    const request = this._request; this._more = "loading";
    try {
      const page = await api.careTimeline(hass, this._loaded, cursor);
      if (request !== this._request) return false;
      const known = new Set(this._events.map(event => event.id));
      this._events = mergeEntries(this._events, page.events); this._water = mergeEntries(this._water, page.water); this._photos = { ...this._photos, ...page.carePhotos };
      this._cursor = page.nextCursor; this._more = "idle"; this._showWaiting = false;
      if (focus || this.shadowRoot?.activeElement?.matches(".more button")) {
        const fresh = page.events.filter(event => !known.has(event.id)).map(event => event.id);
        void this.updateComplete.then(() => {
          const rows = [...this.renderRoot.querySelectorAll<HTMLElement>(".tl [data-event]")];
          const row = fresh.map(id => rows.find(item => item.dataset.event === id)).find(Boolean);
          (row ?? this.renderRoot.querySelector<HTMLElement>(".more button"))?.focus();
        });
      }
      return true;
    } catch {
      if (request === this._request) { this._more = "error"; this._showWaiting = true; }
      return false;
    }
  }

  private _changed(scope = false): void {
    this._choice++;
    if (scope) { this._facets = null; this._events = []; this._water = []; this._cursor = null; this._status = "loading"; this._viewer = null; void this._loadFirst(); return; }
    window.clearTimeout(this._debounce);
    this._debounce = window.setTimeout(() => void this._loadFirst(), FILTER_DEBOUNCE_MS);
  }
  private _pickPlant(plantId: string | null, keepFocus = true): void {
    if (plantId === timelineChoice.plantId) return;
    timelineChoice.plantId = plantId; this._changed(true);
    if (keepFocus) void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>("button.pick")?.focus());
  }
  private _filter(changes: Partial<TimelineFilter>): void { timelineChoice.filter = { ...timelineChoice.filter, ...changes }; this._changed(); }
  private _toggleKind(kind: Kind, on: boolean): void {
    const hidden = new Set(timelineChoice.filter.hidden); if (on) hidden.delete(kind); else hidden.add(kind);
    this._filter({ hidden });
  }
  private _toggleWater(kind: WaterKind, on: boolean): void {
    const water = new Set(timelineChoice.filter.water); if (on) water.add(kind); else water.delete(kind);
    this._filter({ water });
  }
  private _resetFilters(focusFilter = false): void {
    this._filter(FILTER_AT_FIRST);
    if (focusFilter) void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>(".fopts input")?.focus());
  }

  private _openFilter(): void {
    this._filterOpen = true;
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>(".fopts input")?.focus());
  }
  private _closeFilter(focus = true): void {
    if (!this._filterOpen) return;
    this._filterOpen = false;
    if (focus) void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>("button.fbtn")?.focus());
  }

  // Fetches a plant's photo, small, once its avatar comes near the screen.
  private _avatarWanted(plant: TimelinePlant): void {
    const hass = this.hass; const imageId = plant.imageId;
    if (!hass || !imageId) return;
    const key = `${plant.id}/${imageId}`;
    if (this._avatars[key] || this._avatarRequests.has(key)) return;
    const abort = new AbortController(); this._avatarRequests.set(key, abort);
    void photoQueue.run(() => api.fetchImage(hass, plant.id, imageId, abort.signal, "thumb"), abort.signal).then(blob => {
      if (abort.signal.aborted || !this.isConnected) return;
      this._avatars = { ...this._avatars, [key]: blob };
    }).catch(() => undefined).finally(() => { if (this._avatarRequests.get(key) === abort) this._avatarRequests.delete(key); });
  }
  private _avatar(plant: TimelinePlant | undefined): TemplateResult | typeof nothing {
    if (!plant) return nothing;
    const imageId = plant.imageId;
    const thumbhash = imageId ? (plant.retired ? this._retiredMeta : this.photoMeta)[imageId]?.thumbhash ?? null : null;
    return html`<span class="av" aria-hidden="true"><sp-plant-photo .l=${this.l} .name=${plant.name} .photoId=${imageId} .photo=${imageId ? this._avatars[`${plant.id}/${imageId}`] ?? null : null}
      .thumbhash=${thumbhash} @photo-wanted=${() => this._avatarWanted(plant)}></sp-plant-photo></span>`;
  }

  private _open(event: TimelineEvent): void {
    const row = [...this.renderRoot.querySelectorAll<HTMLElement>(".tl [data-event]")].find(item => item.dataset.event === event.id);
    this._left = row ? { eventId: event.id, top: row.getBoundingClientRect().top } : null;
    this.dispatchEvent(new CustomEvent<TimelineOpenDetail>("timeline-open-plant", { detail: { plantId: event.plant_id, eventId: event.id, retired: this._plant(event.plant_id)?.retired ?? event.retired } }));
  }

  // The photos of the loaded entries in viewer order.
  private _items(): ViewerItem[] {
    const l = this.l;
    return timelinePhotos(this._events).map(({ event, photoId }) => {
      const plant = this._plant((event as TimelineEvent).plant_id);
      return { event, photoId, kind: this._title(event), plantId: (event as TimelineEvent).plant_id, plantName: plant?.name ?? "",
        age: ageText(l, plant?.acquiredAt, event.local_date), ageLabel: ageLabel(l, plant?.acquiredAt, event.local_date), avatar: this._avatar(plant) };
    });
  }
  private _openViewer(event: CareEvent, photoId: string, trigger: HTMLElement): void {
    const index = this._items().findIndex(item => item.event.id === event.id && item.photoId === photoId);
    this._viewerReturn = trigger; this._viewer = { index: Math.max(0, index) };
  }
  // Next on the last photo: pages are read until one brings a photo.
  private async _viewerMore(): Promise<void> {
    if (this._viewerLoading) return;
    const start = this._items().length;
    this._viewerLoading = true;
    const viewer = this.renderRoot.querySelector("sp-photo-viewer");
    try { while (this._cursor && this._items().length === start && this._viewer) { if (!await this._loadMore()) break; } }
    finally {
      this._viewerLoading = false;
      await this.updateComplete;
      viewer?.moreEnded(this._more === "error" ? this.l.t("timeline.more_failed") : "");
    }
  }
  private _closeViewer(photoId: string | null | undefined): void {
    this._viewer = null; const target = this._viewerReturn; this._viewerReturn = null;
    if (this._due) this._reread();
    void this.updateComplete.then(() => {
      const shown = photoId ? this.renderRoot?.querySelector<HTMLElement>(`.tl [data-photo="${photoId}"]`) : null;
      (shown ?? (target?.isConnected ? target : null) ?? this.renderRoot.querySelector<HTMLElement>("button.pick"))?.focus();
    });
  }

  private _renderPlantChip(): TemplateResult {
    const l = this.l; const chosen = this._plant(timelineChoice.plantId);
    const name = chosen?.name ?? l.t("timeline.all_plants");
    const plants = this._allPlants;
    const item = (plant: TimelinePlant) => html`<ha-dropdown-item value=${`plant:${plant.id}`} ?checked=${timelineChoice.plantId === plant.id}>
      <span slot="icon">${timelineChoice.plantId === plant.id ? html`<ha-icon icon="mdi:check"></ha-icon>` : this._avatar(plant)}</span>${plant.name}${plant.retired ? html`<span slot="details" class="menu-note">${l.t("timeline.retired")}</span>` : nothing}</ha-dropdown-item>`;
    const live = plants.filter(p => !p.retired); const retired = plants.filter(p => p.retired);
    return html`<ha-dropdown @wa-select=${(e: CustomEvent<{ item: { value: string } }>) => { const value = e.detail.item.value; this._pickPlant(value === "all" ? null : value.startsWith("plant:") ? value.slice(6) : timelineChoice.plantId); }}>
      <button slot="trigger" type="button" class="pick" aria-haspopup="menu" aria-label=${l.t("timeline.plant", { name })}>${chosen ? this._avatar(chosen) : nothing}<span class="nm">${name}</span><ha-icon aria-hidden="true" icon="mdi:menu-down"></ha-icon></button>
      <ha-dropdown-item value="all" ?checked=${!timelineChoice.plantId}><ha-icon slot="icon" icon=${timelineChoice.plantId ? "mdi:flower-outline" : "mdi:check"}></ha-icon>${l.t("timeline.all_plants")}</ha-dropdown-item>
      ${live.map(item)}${retired.length ? html`<wa-divider role="separator"></wa-divider>${retired.map(item)}` : nothing}
    </ha-dropdown>`;
  }

  private _filterCount(): number {
    const facets = this._facets ?? this._lastFacets;
    const { filter } = timelineChoice;
    return activeFilters({ ...filter, photos: filter.photos && !!facets?.hasPhotos }, facets?.kinds ?? [], facets?.water ?? []);
  }

  private _renderFilterOptions(): TemplateResult {
    const l = this.l; const facets = this._facets ?? this._lastFacets;
    const kinds = KINDS.filter(kind => facets?.kinds.includes(kind));
    const { hidden, plainWaterings, photos, water } = timelineChoice.filter;
    const changed = (apply: (on: boolean) => void) => (e: Event) => apply((e.target as HTMLInputElement).checked);
    // They have no photos, so they say nothing with photos only.
    const wet = WATER_KINDS.filter(kind => facets?.water.includes(kind)).map(kind => html`<label class="fopt" style=${`--kc: ${kind === "rain" ? "var(--sp-info)" : CARE_COLORS.watering}`}><input type="checkbox" .checked=${water.has(kind)} ?disabled=${photos && !!facets?.hasPhotos}
      @change=${changed(on => this._toggleWater(kind, on))}><ha-icon aria-hidden="true" icon=${kind === "rain" ? "mdi:weather-rainy" : "mdi:sprinkler-variant"}></ha-icon>${l.t(kind === "rain" ? "rainfall.rain" : "irrigation.irrigation")}</label>`);
    // Part of "Watering": it says nothing without it, or with photos only.
    const plain = () => html`<label class="fopt sub"><input type="checkbox" .checked=${plainWaterings} ?disabled=${hidden.has("watering") || (photos && !!facets?.hasPhotos)}
      @change=${changed(on => this._filter({ plainWaterings: on }))}>${l.t("timeline.plain_waterings")}</label>`;
    return html`<div class="fopts">
      ${kinds.length || wet.length ? html`<fieldset><legend>${l.t("timeline.kinds")}</legend>${kinds.map(kind => html`<label class="fopt" style=${`--kc: ${CARE_COLORS[kind]}`}><input type="checkbox" .checked=${!hidden.has(kind)}
        @change=${changed(on => this._toggleKind(kind, on))}><ha-icon aria-hidden="true" .icon=${CARE_ICONS[kind]}></ha-icon>${l.t(`care_kind.${kind}`)}</label>${kind === "watering" ? plain() : nothing}`)}${wet}</fieldset>` : nothing}
      ${facets?.hasPhotos ? html`${kinds.length ? html`<hr>` : nothing}<label class="fopt"><input type="checkbox" .checked=${photos}
        @change=${changed(on => this._filter({ photos: on }))}><ha-icon aria-hidden="true" icon="mdi:image-multiple-outline"></ha-icon>${l.t("timeline.photos_only")}</label>` : nothing}
    </div>`;
  }

  private _renderFilter(): TemplateResult {
    const l = this.l; const count = this._filterCount(); const sheet = this._filterOpen && sheetLayout();
    const label = count ? l.tn(count, "timeline.filter_active_one", "timeline.filter_active_other") : l.t("timeline.filter");
    const reset = count ? html`<button type="button" class="btn text sm" @click=${() => this._resetFilters(true)}>${l.t("timeline.reset")}</button>` : nothing;
    return html`<div class="fwrap" @keydown=${(e: KeyboardEvent) => { if (e.key === "Escape" && this._filterOpen && !sheet) { e.stopPropagation(); this._closeFilter(); } }}
        @focusout=${(e: FocusEvent) => { const next = e.relatedTarget as Node | null; if (this._filterOpen && !sheet && next && !(e.currentTarget as HTMLElement).contains(next)) this._closeFilter(false); }}>
      <button type="button" class=${`fbtn${count ? " on" : ""}`} aria-haspopup="dialog" aria-expanded=${this._filterOpen ? "true" : "false"} aria-label=${label} 
        @click=${() => { if (this._filterOpen) this._closeFilter(); else this._openFilter(); }}><ha-icon aria-hidden="true" icon="mdi:filter-variant"></ha-icon><span aria-hidden="true">${l.t("timeline.filter")}</span>${count ? html` <span class="badge" aria-hidden="true">${count}</span>` : nothing}</button>
      ${this._filterOpen && !sheet ? html`<div class="fpanel" role="dialog" aria-label=${l.t("timeline.filter")}>${this._renderFilterOptions()}${count ? html`<div class="factions">${reset}</div>` : nothing}</div>` : nothing}
    </div>
    ${sheet ? html`<sp-care-sheet label=${l.t("timeline.filter")} .closeLabel=${l.t("care_photos.close")} @sheet-close-request=${() => this._closeFilter()}>
      <h2 slot="heading">${l.t("timeline.filter")}</h2>
      <div class="pd">${this._renderFilterOptions()}</div>
      <div slot="footer" class="pd sheet-foot"><span>${reset}</span><button type="button" class="btn filled" @click=${() => this._closeFilter()}>${l.t("timeline.done")}</button></div>
    </sp-care-sheet>` : nothing}`;
  }

  private _renderEmpty(): TemplateResult {
    const l = this.l; const facets = this._facets;
    if (!facets?.kinds.length && !timelineChoice.plantId) {
      return html`<sp-empty-state icon="mdi:timeline-clock-outline" .heading=${l.t("timeline.empty_title")}>${l.t("timeline.empty")}</sp-empty-state>`;
    }
    if (!facets?.kinds.length) {
      return html`<sp-empty-state compact icon="mdi:filter-off-outline" .heading=${l.t("timeline.no_match")}>
        <button slot="actions" type="button" class="btn outline" @click=${() => this._pickPlant(null)}>${l.t("timeline.all_plants")}</button></sp-empty-state>`;
    }
    const focusFilter = () => void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>("button.fbtn")?.focus());
    // Nothing but waterings without a photo, which don't show at first.
    if (facets.kinds.length === 1 && facets.kinds[0] === "watering" && !facets.hasPhotos) {
      return html`<sp-empty-state compact .icon=${CARE_ICONS.watering} .heading=${l.t("timeline.only_waterings")}>
        <button slot="actions" type="button" class="btn outline" @click=${() => { this._filter({ ...FILTER_AT_FIRST, plainWaterings: true }); focusFilter(); }}>${l.t("timeline.show_waterings")}</button></sp-empty-state>`;
    }
    return html`<sp-empty-state compact icon="mdi:filter-off-outline" .heading=${this._loaded.withPhotos ? l.t("timeline.no_photo_match") : l.t("timeline.no_match")}>
      <button slot="actions" type="button" class="btn outline" @click=${() => { this._resetFilters(); focusFilter(); }}>${l.t("timeline.reset_filters")}</button></sp-empty-state>`;
  }

  // "Aloe, Fern", or how many plants when a list would be long.
  private _plantList(ids: readonly string[]): string {
    const names = ids.map(id => this._plant(id)?.name).filter((name): name is string => !!name);
    return names.length > 3 ? this.l.tn(names.length, "rainfall.plants_one", "rainfall.plants_other") : names.join(", ");
  }
  private _renderEntries(): TemplateResult {
    const l = this.l; const chosen = this._plant(timelineChoice.plantId);
    const one = !!timelineChoice.plantId;
    const plantOf = (event: CareEvent) => (event as TimelineEvent).plant_id;
    // A plant deleted meanwhile, or a retired one whose name couldn't be read.
    const nameOf = (event: CareEvent) => this._plant(plantOf(event))?.name ?? l.t("timeline.retired");
    // Judged by the kinds asked for, not by the entries loaded so far.
    const asked = this._loaded.kinds ?? [];
    const fold = (this._lastFacets?.kinds ?? []).some(kind => kind !== "watering" && (!asked.length || asked.includes(kind)));
    const timeline = renderCareTimeline({
      l, hass: this.hass, plantId: chosen?.id ?? "", events: this._events, photos: this._photos, acquiredAt: one ? chosen?.acquiredAt : null,
      water: this._water, waterPlants: one ? undefined : day => this._plantList(day.plant_ids),
      title: event => this._title(event), level: 3, plantOf, columns: this._width.columns, more: !!this._cursor && !this._showWaiting, fold,
      onOpen: (event, photoId, trigger) => this._openViewer(event, photoId, trigger),
      ...one ? {} : {
        header: (event: CareEvent) => {
          const entry = event as TimelineEvent; const plant = this._plant(entry.plant_id); const name = plant?.name ?? "";
          if (!plant) return entry.retired ? html`<div class="tl-who"><span class="tl-retired unnamed">${l.t("timeline.retired")}</span></div>` : html``;
          return html`<div class="tl-who"><button type="button" class="tl-plant" aria-label=${l.t("timeline.open_plant", { name })} @click=${() => this._open(entry)}><span class="nm">${name}</span></button>
            ${plant.retired ? html`<span class="tl-retired">${l.t("timeline.retired")}</span>` : nothing}</div>`;
        },
        photoEntry: (event: CareEvent) => l.t("care_photos.entry_plant", { plant: nameOf(event), kind: this._title(event), date: l.date(event.local_date) }),
        waterings: (events: CareEvent[]) => wateringsByPlant(events, nameOf),
      },
    });
    const more = this._cursor ? html`<div class="tl-tail"><div class="more">
      ${this._more === "error" ? html`<p class="error" role="alert">${l.t("timeline.more_failed")}</p>` : nothing}
      <button type="button" class="btn outline" aria-disabled=${this._more === "loading" ? "true" : "false"} @click=${() => void this._loadMore(true)}>${this._more === "error" ? l.t("history.retry") : l.t("care_form.show_older")}</button>
      ${this._more !== "error" ? html`<div class="sentinel" aria-hidden="true"></div>` : nothing}</div></div>` : html`<div class="tl-tail"><p class="tl-end"><span aria-hidden="true"><ha-icon icon="mdi:sprout"></ha-icon></span>${l.t("timeline.end")}</p></div>`;
    return html`<div class=${this._reading ? "busy" : ""} aria-busy=${this._reading ? "true" : "false"}>${this._outdated ? html`<div class="load-error error" role="alert"><span>${l.t("timeline.load_failed", { error: this._error })}</span>
      <button type="button" class="btn text sm" @click=${() => this._reread()}>${l.t("history.retry")}</button></div>` : nothing}${timeline}</div>${more}`;
  }

  private _renderViewer(): TemplateResult | typeof nothing {
    const viewer = this._viewer; if (!viewer) return nothing;
    const items = this._items(); if (!items.length) return nothing;
    return html`<sp-photo-viewer .hass=${this.hass} .from=${this._viewerReturn} .l=${this.l} .items=${items} .photos=${this._photos} .index=${viewer.index} readOnly
      ?more=${!!this._cursor} ?loadingMore=${this._viewerLoading || this._more === "loading"}
      @viewer-more=${() => void this._viewerMore()} @viewer-close=${(e: CustomEvent<ViewerCloseDetail>) => this._closeViewer(e.detail?.photoId)}></sp-photo-viewer>`;
  }

  protected render() {
    const l = this.l;
    let body: TemplateResult;
    if (this._status === "error") body = html`<div class="load-error error" role="alert"><span>${l.t("timeline.load_failed", { error: this._error })}</span>
      <button type="button" class="btn text sm" @click=${() => void this._loadFirst()}>${l.t("history.retry")}</button></div>`;
    else if (this._status === "loading" && !this._shown) body = html`<p class="sr-only" role="status">${l.t("timeline.loading")}</p>
      <div class="tl tl-wait" aria-hidden="true"><div class="tl-month"><div class="tl-days">${[220, 40, 40, 300, 40].map(height => html`<div class="tl-day"><span class="tl-ic"></span><span class="sk sk-card" style=${`height: ${height}px`}></span></div>`)}</div></div></div>`;
    else if (!this._shown) body = this._renderEmpty();
    else body = this._renderEntries();
    // Without any care there is nothing to pick or filter.
    const facets = this._facets ?? this._lastFacets; const kinds = (facets?.kinds.length ?? 0) + (facets?.water.length ?? 0);
    const bar = kinds || timelineChoice.plantId ? html`<div class="fbar">${this._renderPlantChip()}${kinds ? this._renderFilter() : nothing}</div>` : nothing;
    return html`<div class="tlpage pd">${bar}<h2 class="sr-only" tabindex="-1">${l.t("timeline.entries")}</h2>${body}${this._renderViewer()}</div>`;
  }
}

if (!customElements.get("smart-plants-timeline")) customElements.define("smart-plants-timeline", SmartPlantsTimeline);
declare global {
  interface HTMLElementTagNameMap { "smart-plants-timeline": SmartPlantsTimeline }
  interface HTMLElementEventMap { "timeline-open-plant": CustomEvent<TimelineOpenDetail> }
}
