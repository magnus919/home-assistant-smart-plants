import { LitElement, css, html, nothing } from "lit";
import { property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import "../components/index.js";
import { fadeIn } from "../components/motion.js";
import { skeletonStyles, themeFallbacks } from "../components/shared-styles.js";
import { ENGLISH } from "../localize.js";
import type { Localizer, MessageKey } from "../localize.js";
import { OVERVIEW_FILTERS, OVERVIEW_SORTS, cardReason, chipText, groupByArea, matchesFilter, matchesSearch, lastWatering, secondaryReadings, sortItems, wateredText } from "../overview-model.js";
import type { OverviewFilter, OverviewItem, OverviewSort, PlantOverview } from "../overview-model.js";
import { speciesSearchNames } from "../model.js";
import type { PhotoMeta, PlantRecord } from "../types.js";
import { careLine, dueTasks, localDate } from "../care-plan.js";
import { activeSnooze, snoozeChipText } from "../snooze.js";
import { wateringRest } from "../watering-rest.js";

export const DOCUMENTATION_URL = "https://github.com/mikekuss/home-assistant-smart-plants/blob/main/docs/getting-started.md";

// `label` names the filter; `count` is the singular and plural text shown
// next to the number on the tile, so it reads "1 problem", "2 problems".
const TILES: Record<OverviewFilter, { label: MessageKey; count: [MessageKey, MessageKey]; icon: string; tone: string }> = {
  all: { label: "overview.tile_all", count: ["overview.tile_count_all_one", "overview.tile_count_all_other"], icon: "mdi:sprout", tone: "var(--sp-primary)" },
  water: { label: "overview.tile_water", count: ["overview.tile_count_water_one", "overview.tile_count_water_other"], icon: "mdi:water-alert", tone: "var(--sp-warning)" },
  problems: { label: "overview.tile_problems", count: ["overview.tile_count_problems_one", "overview.tile_count_problems_other"], icon: "mdi:alert-circle", tone: "var(--sp-error)" },
  sensors: { label: "overview.tile_sensors", count: ["overview.tile_count_sensors_one", "overview.tile_count_sensors_other"], icon: "mdi:clock-alert-outline", tone: "var(--sp-disabled)" },
  care: { label: "overview.tile_care", count: ["overview.tile_count_care_one", "overview.tile_count_care_other"], icon: "mdi:calendar-check-outline", tone: "var(--sp-care)" },
};
const SORT_LABELS: Record<OverviewSort, MessageKey> = { attention: "overview.sort_attention", name: "overview.sort_name", area: "overview.sort_area" };
const SORT_ICONS: Record<OverviewSort, string> = { attention: "mdi:alert-circle-outline", name: "mdi:sort-alphabetical-ascending", area: "mdi:texture-box" };

// A downloaded card photo and the image id it shows.
export interface Thumbnail { imageId: string; blob: Blob }

interface CardItem extends OverviewItem { plant: PlantRecord; overview: PlantOverview | undefined; species: string | null; careDue: boolean }

export interface OpenPlantDetail { plantId: string; section?: "sensors" }

// The plant overview: summary tiles that filter, search and sort, and one card
// per plant. It only renders; the panel owns data loading and mutations and
// listens for `open-plant`, `add-plant` and `log-watering`.
export class SmartPlantsOverview extends LitElement {
  static styles = [themeFallbacks, skeletonStyles, css`
    /* White text on the theme's primary colour needs a slightly darker fill to reach 4.5:1. */
    :host { display: block; container-type: inline-size; --sp-primary-strong: color-mix(in srgb, var(--sp-primary) 78%, #000); }
    :host([hidden]) { display: none; }
    .content { display: flex; flex-direction: column; gap: 16px; padding-bottom: 88px; }
    button { font: inherit; color: inherit; }
    :focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
    ha-icon { --mdc-icon-size: 20px; flex: none; }

    .summary { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .tile { display: flex; align-items: center; gap: 12px; padding: 12px 14px; text-align: start; cursor: pointer; min-width: 0;
      background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0)); border-radius: var(--ha-card-border-radius, 12px); }
    /* Hover tints the border, not the fill, so secondary text keeps its contrast. */
    .tile:hover { border-color: color-mix(in srgb, var(--sp-primary) 55%, var(--divider-color, #e0e0e0)); }
    .tile[aria-pressed="true"] { border-color: var(--sp-primary); box-shadow: inset 0 0 0 1px var(--sp-primary); }
    .tile .ico { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; flex: none;
      background: color-mix(in srgb, var(--tone) 16%, transparent); color: color-mix(in srgb, var(--tone) 55%, var(--sp-text)); }
    .tile .num { display: block; font-size: 22px; font-weight: 500; line-height: 1.1; font-variant-numeric: tabular-nums; }
    .tile .lbl { display: block; font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
    .tile.zero .num { color: var(--sp-text-secondary); }
    .summary.five { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .care { display: flex; align-items: center; gap: 6px; margin: 0 14px 10px; font-size: 13px; min-width: 0; color: color-mix(in srgb, var(--sp-care) 55%, var(--sp-text)); }
    .care.overdue { color: color-mix(in srgb, var(--sp-error) 60%, var(--sp-text)); }
    .care ha-icon { --mdc-icon-size: 17px; }
    .care > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

    .listbar { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
    .search { flex: 1 1 220px; display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: 20px; color: var(--sp-text-secondary);
      background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--divider-color, #e0e0e0); }
    .search:focus-within { border-color: var(--sp-primary); }
    .search input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: transparent; color: var(--sp-text); font: inherit; }
    .pill { display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 10px 0 14px; border-radius: 20px; cursor: pointer; font-size: 14px;
      background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--divider-color, #e0e0e0); }
    .icon-space { display: inline-block; width: 20px; }
    ha-dropdown-item[checked] { color: var(--sp-primary); font-weight: 500; }

    .countline { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 13px; color: var(--sp-text-secondary); }
    .countline p { margin: 0; }
    .text-button { border: 0; background: transparent; color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); font-weight: 500; cursor: pointer; padding: 6px 10px; border-radius: 16px; }
    .text-button:hover { background: color-mix(in srgb, var(--sp-primary) 10%, transparent); }

    .group-heading { display: flex; align-items: center; gap: 8px; margin: 4px 0 0; font-size: 14px; font-weight: 500; color: var(--sp-text-secondary); }
    .group-heading .n { font-weight: 400; }
    .grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: 12px; align-items: start; }

    .card { position: relative; display: flex; flex-direction: column; min-width: 0;
      background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0));
      border-radius: var(--ha-card-border-radius, 12px); box-shadow: var(--ha-card-box-shadow, none); }
    .card:hover { box-shadow: 0 2px 10px color-mix(in srgb, #000 10%, transparent); }
    .head { display: flex; gap: 12px; padding: 14px 14px 10px; align-items: flex-start; }
    .title { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
    .name { all: unset; font-size: 16px; font-weight: 500; line-height: 1.3; color: var(--sp-text); cursor: pointer; overflow-wrap: anywhere; }
    .name::after { content: ""; position: absolute; inset: 0; border-radius: var(--ha-card-border-radius, 12px); }
    .name:focus-visible { outline: none; }
    .name:focus-visible::after { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
    .sub { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 13px; color: var(--sp-text-secondary); }
    .sub ha-icon { --mdc-icon-size: 16px; }
    .status { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 0 14px 10px; }
    .chiprow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; max-width: 100%; }
    .reason { font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
    .readings { display: flex; flex-direction: column; gap: 10px; padding: 4px 14px 12px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .empty-box { position: relative; z-index: 1; display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 14px 12px; padding: 10px 12px;
      border: 1px dashed var(--divider-color, #e0e0e0); border-radius: 8px; font-size: 13px; color: var(--sp-text-secondary); }
    .foot { position: relative; z-index: 1; margin-top: auto; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 8px 6px 14px;
      border-top: 1px solid var(--divider-color, #e0e0e0); }
    .last { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--sp-text-secondary); min-width: 0; }
    .last ha-icon { --mdc-icon-size: 17px; }
    .tonal { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 14px; border: 0; border-radius: 16px; cursor: pointer; font-size: 13px; font-weight: 500; white-space: nowrap;
      background: color-mix(in srgb, var(--sp-primary) 14%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
    .tonal ha-icon { --mdc-icon-size: 17px; }
    .tonal:disabled { opacity: .5; cursor: default; }
    .filled { display: inline-flex; align-items: center; gap: 8px; height: 40px; padding: 0 20px; border: 0; border-radius: 20px; cursor: pointer; font-weight: 500;
      background: var(--sp-primary-strong); color: var(--text-primary-color, #fff); }
    .filled:disabled { opacity: .5; cursor: default; }
    a.text-button { text-decoration: none; display: inline-flex; align-items: center; }
    .no-results { background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--divider-color, #e0e0e0); border-radius: var(--ha-card-border-radius, 12px); }
    /* Placeholders sized like a tile, the count line and a card with one reading. */
    .tile.sk-tile { cursor: default; }
    .sk-ico { width: 40px; height: 40px; flex: none; }
    .sk-tile .txt { display: flex; flex-direction: column; gap: 6px; flex: 1; }
    .sk-num { width: 28px; height: 18px; }
    .sk-lbl { width: 70%; }
    .sk-count { width: 110px; height: 12px; margin: 3px 0; }
    .sk-avatar { width: 56px; height: 56px; border-radius: 12px; flex: none; }
    .sk-name { width: 55%; height: 16px; margin: 2px 0 4px; }
    .sk-sub { width: 38%; }
    .sk-chip { width: 96px; height: 28px; border-radius: 14px; }
    .sk-reason { width: 72%; }
    .sk-bar { height: 52px; border-radius: 8px; }
    .sk-last { width: 42%; }
    .sk-button { width: 96px; height: 32px; border-radius: 16px; flex: none; }

    .fab { position: fixed; right: max(16px, env(safe-area-inset-right, 0px)); bottom: calc(16px + env(safe-area-inset-bottom, 0px)); z-index: 3;
      display: inline-flex; align-items: center; gap: 10px; height: 56px; padding: 0 22px 0 18px; border: 0; border-radius: 28px; cursor: pointer; font-size: 15px; font-weight: 500;
      background: var(--sp-primary-strong); color: var(--text-primary-color, #fff); box-shadow: 0 3px 8px color-mix(in srgb, #000 25%, transparent); }
    .fab ha-icon { --mdc-icon-size: 24px; }
    .fab:disabled { opacity: .6; cursor: default; }

    /* Five tiles need more room than four: medium widths use three columns so labels such as
       "Sensor issues" (German "Sensorprobleme") never break inside a word. */
    @container (min-width: 601px) and (max-width: 900px) {
      .summary.five { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    /* Phones: the tiles become one row of compact filter chips, so the first plant
       stays near the top. The row scrolls sideways when the chips do not fit. */
    @container (max-width: 600px) {
      .summary, .summary.five { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; margin: 0 -16px; padding: 2px 16px; }
      .summary::-webkit-scrollbar { display: none; }
      .tile { flex: none; gap: 6px; height: 36px; padding: 0 12px 0 6px; border-radius: 18px; }
      .tile .ico, .sk-ico { width: 26px; height: 26px; }
      .sk-tile { width: 112px; }
      .sk-tile .txt { flex-direction: row; align-items: center; }
      .sk-num { width: 14px; height: 12px; }
      .tile .ico ha-icon { --mdc-icon-size: 16px; }
      .tile .txt { display: inline-flex; align-items: baseline; gap: 5px; white-space: nowrap; }
      .tile .num { display: inline; font-size: 14px; line-height: 1; }
      .tile .lbl { display: inline; overflow-wrap: normal; }
      .grid { grid-template-columns: 1fr; }
    }
  `];

  @property({ attribute: false }) public l: Localizer = ENGLISH;
  @property({ attribute: false }) public plants: PlantRecord[] = [];
  @property({ attribute: false }) public overview: Record<string, PlantOverview> = {};
  @property({ attribute: false }) public areaNames: Record<string, string | null> = {};
  // Card photos by plant, loaded once a card asks for its photo with
  // `photo-wanted`, and the ThumbHash previews shown until then.
  @property({ attribute: false }) public thumbnails: Record<string, Thumbnail> = {};
  @property({ attribute: false }) public photoMeta: PhotoMeta = {};
  @property({ attribute: false }) public watering: ReadonlySet<string> = new Set();
  @property({ type: Boolean }) public loading = false;
  // The first status read is still open: placeholders instead of cards.
  @property({ type: Boolean }) public pending = false;
  @property({ type: Boolean }) public blocked = false;
  @property({ attribute: false }) public now: number | undefined = undefined;
  // Home Assistant's time zone, for the day a snooze ends.
  @property({ attribute: false }) public timeZone: string | undefined = undefined;
  // While a plant is open the overview stays mounted to keep its filter, sort
  // and search, but renders nothing so its cards never duplicate the plant page.
  @property({ type: Boolean, reflect: true }) public override hidden = false;
  @state() private _filter: OverviewFilter = "all";
  @state() private _sort: OverviewSort = "attention";
  @state() private _query = "";

  private _emit(type: string, detail?: unknown): void {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }

  private _items(): CardItem[] {
    const now = this.now ?? Date.now();
    return this.plants.map(plant => {
      const species = plant.species?.snapshot.latin_name ?? plant.species?.snapshot.common_name ?? null;
      const areaName = this.areaNames[plant.id] ?? null;
      const overview = this.overview[plant.id];
      // The same end the snooze chip reads, so a snooze that has ended counts again.
      const snoozed = activeSnooze(overview ? overview.snoozed_until : plant.snoozed_until, now) !== null;
      return {
        id: plant.id, name: plant.name, areaName, status: overview?.status, snoozed, plant, overview, species, careDue: dueTasks(overview).length > 0,
        searchText: [plant.name, areaName, ...(plant.species ? speciesSearchNames(plant.species.snapshot) : []), plant.category, ...plant.tags].filter(Boolean).join(" "),
      };
    });
  }

  private _clear(): void { this._filter = "all"; this._query = ""; }

  protected render() {
    const l = this.l;
    if (this.hidden) return nothing;
    const skeleton = this._skeleton();
    if (!skeleton && !this.plants.length) return this._renderEmpty();
    // The search and sort bar stays the same element while the placeholders
    // are replaced, so typing into it during the first load keeps its focus.
    return html`<div class="content" aria-busy=${skeleton ? "true" : nothing}>
      ${skeleton ? this._renderSkeletonTop() : this._renderSummary()}
      <div class="listbar">
        <label class="search"><ha-icon aria-hidden="true" icon="mdi:magnify"></ha-icon>
          <input type="search" .value=${this._query} placeholder=${l.t("overview.search")} aria-label=${l.t("overview.search")} @input=${(e: Event) => { this._query = (e.target as HTMLInputElement).value; }}></label>
        <ha-dropdown @wa-select=${(e: CustomEvent<{ item: { value: string } }>) => { const value = e.detail.item.value; if ((OVERVIEW_SORTS as readonly string[]).includes(value)) this._sort = value as OverviewSort; }}>
          <button slot="trigger" class="pill" type="button" aria-label=${l.t("overview.sort_button", { sort: l.t(SORT_LABELS[this._sort]) })}><ha-icon aria-hidden="true" icon="mdi:sort"></ha-icon>${l.t(SORT_LABELS[this._sort])}<ha-icon aria-hidden="true" icon="mdi:menu-down"></ha-icon></button>
          ${OVERVIEW_SORTS.map(sort => html`<ha-dropdown-item value=${sort} ?checked=${this._sort === sort}>
            ${this._sort === sort ? html`<ha-icon slot="icon" icon="mdi:check"></ha-icon>` : html`<ha-icon slot="icon" .icon=${SORT_ICONS[sort]}></ha-icon>`}${l.t(SORT_LABELS[sort])}</ha-dropdown-item>`)}
        </ha-dropdown>
      </div>
      ${skeleton ? this._renderSkeletonList() : this._renderResults()}
    </div>
    <button type="button" class="fab" ?disabled=${this.blocked} @click=${() => this._emit("add-plant")}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${l.t("panel.add_plant")}</button>`;
  }

  private _skeleton(): boolean { return this.pending || (this.loading && !this.plants.length); }

  private _wasSkeleton = false;
  protected override updated(): void {
    const skeleton = !this.hidden && this._skeleton();
    // Content that replaces the placeholders fades in once; later renders
    // (the regular refresh, filtering, sorting) never animate.
    if (this._wasSkeleton && !skeleton && !this.hidden) this.renderRoot.querySelectorAll(".summary, .countline, .grid, .group-heading, .no-results").forEach(element => fadeIn(element));
    this._wasSkeleton = skeleton;
  }

  private _renderSummary() {
    const items = this._items();
    // The Care due tile appears only while some plant that is not snoozed has a task due.
    const filters = OVERVIEW_FILTERS.filter(filter => filter !== "care" || items.some(item => matchesFilter("care", item.status, item.careDue, item.snoozed)) || this._filter === "care");
    return html`<div class="summary ${filters.length === 5 ? "five" : ""}" role="group" aria-label=${this.l.t("overview.filter_label")}>${filters.map(filter => this._renderTile(filter, items.filter(item => matchesFilter(filter, item.status, item.careDue, item.snoozed)).length))}</div>`;
  }

  private _renderResults() {
    const l = this.l;
    const items = this._items();
    const shown = items.filter(item => matchesFilter(this._filter, item.status, item.careDue, item.snoozed) && matchesSearch(item, this._query));
    const filtered = this._filter !== "all";
    return html`<div class="countline"><p role="status">${l.tn(items.length, "list.count_filtered_one", "list.count_filtered_other", { shown: shown.length, total: items.length })}${filtered ? ` · ${l.t(TILES[this._filter].label)}` : ""}</p>
        ${filtered || this._query ? html`<button type="button" class="text-button" @click=${() => this._clear()}>${l.t("overview.clear_filter")}</button>` : nothing}</div>
      ${shown.length ? this._renderList(shown) : this._renderNoResults()}`;
  }

  private _renderSkeletonTop() {
    return html`<div class="summary" aria-hidden="true">${[0, 1, 2, 3].map(() => html`<div class="tile sk-tile"><span class="sk round sk-ico"></span><span class="txt"><span class="sk sk-num"></span><span class="sk line sk-lbl"></span></span></div>`)}</div>`;
  }

  // One placeholder card per plant once the list is known, three before.
  private _renderSkeletonList() {
    const count = this.plants.length || 3;
    return html`<div class="countline"><p class="sr-only" role="status">${this.l.t("list.loading")}</p><span class="sk sk-count" aria-hidden="true"></span></div>
      <ul class="grid" aria-hidden="true">${Array.from({ length: count }, () => html`<li><div class="card">
        <div class="head"><span class="sk sk-avatar"></span><span class="title"><span class="sk sk-name"></span><span class="sk line sk-sub"></span></span></div>
        <div class="status"><span class="sk sk-chip"></span><span class="sk line sk-reason"></span></div>
        <div class="readings"><span class="sk sk-bar"></span></div>
        <div class="foot"><span class="sk line sk-last"></span><span class="sk sk-button"></span></div>
      </div></li>`)}</ul>`;
  }

  private _renderTile(filter: OverviewFilter, count: number) {
    const tile = TILES[filter];
    return html`<button type="button" class="tile ${count === 0 ? "zero" : ""}" style="--tone:${tile.tone}" aria-pressed=${this._filter === filter ? "true" : "false"}
      @click=${() => { this._filter = this._filter === filter && filter !== "all" ? "all" : filter; }}>
      <span class="ico" aria-hidden="true"><ha-icon .icon=${tile.icon}></ha-icon></span>
      <span class="txt"><span class="num">${this.l.number(count)}</span><span class="lbl">${this.l.tn(count, ...tile.count)}</span></span></button>`;
  }

  private _renderList(items: CardItem[]) {
    // Keyed, so a card that moves in the order keeps its photo on screen.
    if (this._sort !== "area") return html`<ul class="grid">${repeat(sortItems(items, this._sort), item => item.id, item => html`<li>${this._renderCard(item)}</li>`)}</ul>`;
    return groupByArea(items).map(group => html`<h2 class="group-heading"><ha-icon aria-hidden="true" icon="mdi:texture-box"></ha-icon>${group.area ?? this.l.t("overview.no_area")} <span class="n">· ${this.l.number(group.items.length)}</span></h2>
      <ul class="grid">${repeat(group.items, item => item.id, item => html`<li>${this._renderCard(item)}</li>`)}</ul>`);
  }

  private _renderCard(item: CardItem) {
    const l = this.l; const o = item.overview; const plant = item.plant;
    const chip = o ? chipText(l, o) : null;
    const reason = o ? cardReason(l, o, this.now) : "";
    const moisture = o?.roles.moisture;
    const others = o ? secondaryReadings(o) : [];
    const rest = wateringRest(l, o, this.timeZone, this.now);
    const headingId = `plant-${plant.id}`;
    const now = this.now ?? Date.now();
    const snoozed = snoozeChipText(l, o ? o.snoozed_until : plant.snoozed_until, localDate(new Date(now).toISOString(), this.timeZone) ?? "", this.timeZone, now);
    return html`<article class="card" aria-labelledby=${headingId}>
      <div class="head">${this._renderPhoto(plant)}
        <div class="title"><div role="heading" aria-level=${this._sort === "area" ? "3" : "2"}><button type="button" class="name" id=${headingId} @click=${() => this._emit("open-plant", { plantId: plant.id } satisfies OpenPlantDetail)}>${plant.name}</button></div>
          <span class="sub">${item.areaName ? html`<ha-icon aria-hidden="true" icon="mdi:texture-box"></ha-icon>${item.areaName}` : nothing}${item.areaName && item.species ? " · " : ""}${item.species ? html`<i>${item.species}</i>` : nothing}</span></div></div>
      ${o && chip ? html`<div class="status"><div class="chiprow"><sp-status-chip .status=${o.status} .label=${chip.label} .more=${chip.more} .l=${l}></sp-status-chip>${snoozed ? html`<sp-snooze-chip .label=${snoozed}></sp-snooze-chip>` : nothing}${o.winter?.active ? html`<sp-winter-icon .label=${l.t("winter.icon_label")}></sp-winter-icon>` : nothing}</div>${reason ? html`<span class="reason">${reason}</span>` : nothing}</div>` : nothing}
      ${this._renderCare(o)}
      ${o && o.status === "no_sensors" && !others.length
        ? html`<div class="empty-box"><span>${l.t("card.no_sensors")}</span><button type="button" class="text-button" @click=${() => this._emit("open-plant", { plantId: plant.id, section: "sensors" } satisfies OpenPlantDetail)} aria-label=${l.t("card.assign_label", { name: plant.name })}>${l.t("card.assign")}</button></div>`
        : moisture || others.length ? html`<div class="readings">
          ${moisture ? html`<sp-moisture-bar .value=${moisture.value} .range=${moisture.range} .state=${moisture.state} .lastReported=${moisture.last_reported} .checkedFrom=${rest} .now=${this.now} .l=${l}></sp-moisture-bar>` : nothing}
          ${others.length ? html`<div class="chips">${others.map(([role, r]) => html`<sp-reading-chip .role=${role} .waterState=${r.water_state} .value=${r.value} .unit=${r.unit} .state=${r.state} .range=${r.range} .l=${l}></sp-reading-chip>`)}</div>` : nothing}
        </div>` : nothing}
      <div class="foot"><span class="last"><ha-icon aria-hidden="true" icon="mdi:history"></ha-icon>${wateredText(l, lastWatering(o).at, this.now, lastWatering(o).irrigation)}</span>
        <button type="button" class="tonal" ?disabled=${this.blocked || this.watering.has(plant.id)} aria-label=${l.t("overview.log_watering_label", { name: plant.name })} @click=${() => this._emit("log-watering", { plantId: plant.id })}><ha-icon aria-hidden="true" icon="mdi:water"></ha-icon>${l.t("card.log_watering")}</button></div>
    </article>`;
  }

  private _renderPhoto(plant: PlantRecord) {
    const imageId = plant.image?.id ?? null; const thumbnail = this.thumbnails[plant.id];
    return html`<sp-plant-photo .photoId=${imageId} .photo=${imageId && thumbnail?.imageId === imageId ? thumbnail.blob : null}
      .thumbhash=${imageId ? this.photoMeta[imageId]?.thumbhash ?? null : null} .name=${plant.name} .l=${this.l}></sp-plant-photo>`;
  }

  // One line naming the due care tasks: "Care: Prune, Fertilize +1".
  private _renderCare(o: PlantOverview | undefined) {
    const due = dueTasks(o);
    if (!due.length) return nothing;
    const l = this.l; const overdue = due.some(task => task.status === "overdue");
    return html`<p class="care ${overdue ? "overdue" : ""}"><ha-icon aria-hidden="true" icon=${overdue ? "mdi:alarm" : "mdi:calendar-check-outline"}></ha-icon>
      <span>${l.t("card.care_due", { tasks: careLine(l, due) })}${overdue ? html`<span class="sr-only"> (${l.t("card.care_overdue")})</span>` : nothing}</span></p>`;
  }

  private _renderEmpty() {
    const l = this.l;
    return html`<sp-empty-state icon="mdi:sprout" .heading=${l.t("overview.empty_heading")}>${l.t("overview.empty_body")}
      <button slot="actions" type="button" class="filled" ?disabled=${this.blocked} @click=${() => this._emit("add-plant")}><ha-icon aria-hidden="true" icon="mdi:plus"></ha-icon>${l.t("panel.add_plant")}</button>
      <a slot="actions" class="text-button" href=${DOCUMENTATION_URL} target="_blank" rel="noopener noreferrer">${l.t("overview.how_it_works")}</a></sp-empty-state>`;
  }

  private _renderNoResults() {
    const l = this.l;
    const body = this._query.trim() ? l.t("overview.no_match_query", { query: this._query.trim() }) : l.t("overview.no_match_filter", { filter: l.t(TILES[this._filter].label) });
    return html`<sp-empty-state class="no-results" compact icon="mdi:magnify-remove-outline" .heading=${l.t("overview.no_match_heading")}>${body}
      <button slot="actions" type="button" class="text-button" @click=${() => this._clear()}>${l.t("overview.show_all")}</button></sp-empty-state>`;
  }
}

if (!customElements.get("smart-plants-overview")) customElements.define("smart-plants-overview", SmartPlantsOverview);
declare global { interface HTMLElementTagNameMap { "smart-plants-overview": SmartPlantsOverview } }
