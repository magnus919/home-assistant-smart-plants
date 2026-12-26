// Presentation helpers for the plant page. The panel owns the plant's state,
// drafts and mutations; these functions only turn data into text and markup.
import { css, html, nothing, unsafeCSS } from "lit";
import type { TemplateResult } from "lit";
import type { Localizer, MessageKey } from "../localize.js";
import { problemReason } from "../overview-model.js";
import type { PlantOverview, RoleReading } from "../overview-model.js";
import { ROLE_META, formatRange, formatValue, readingLabel, relativeTime } from "../status.js";
import type { ReadingRole } from "../status.js";
import type { CareEvent, HAState } from "../types.js";
import { chartRowStyles, shownGroups } from "../components/sp-history-chart.js";
import { restsAfterRain } from "../watering-rest.js";
import { winterRangeText } from "../winter.js";
import { SHEET_MEDIA } from "../components/sp-care-sheet.js";
import { HISTORY_RANGES, RANGE_SPECS, chartBand, dryingEstimate, dryingText, historySummary, withLiveValue } from "../history-model.js";
import type { HistoryPoint, HistoryRange } from "../history-model.js";

export type DetailSection = "overview" | "sensors" | "care" | "settings";
export const DETAIL_SECTIONS: readonly DetailSection[] = ["overview", "sensors", "care", "settings"];
export const SECTION_LABELS: Record<DetailSection, MessageKey> = {
  overview: "detail.tab_overview",
  sensors: "detail.tab_sensors",
  care: "detail.tab_care",
  settings: "detail.tab_settings",
};

// Kinds a person can log or filter by. Care task completions use the "task"
// kind, which is only ever created by completing a task.
export const CARE_KINDS: readonly CareEvent["kind"][] = ["watering", "fertilizing", "pruning", "repotting", "pest_control", "note"];
export const CARE_ICONS: Record<CareEvent["kind"], string> = {
  watering: "mdi:water",
  fertilizing: "mdi:flask-outline",
  pruning: "mdi:content-cut",
  repotting: "mdi:shovel",
  pest_control: "mdi:spray-bottle",
  note: "mdi:note-text-outline",
  task: "mdi:clipboard-check-outline",
};
// Every kind in the order the chart legend lists them.
const CARE_KINDS_ALL: readonly CareEvent["kind"][] = [...CARE_KINDS, "task"];
// Marker colour of each kind on the History chart. Green is left to the
// target band.
export const CARE_COLORS: Record<CareEvent["kind"], string> = {
  watering: "var(--sp-info)",
  fertilizing: "var(--amber-color, #c99000)",
  pruning: "var(--teal-color, #009688)",
  repotting: "var(--brown-color, #795548)",
  pest_control: "var(--sp-error)",
  note: "var(--sp-text-secondary)",
  task: "var(--sp-care)",
};

// The sensor's name as Home Assistant shows it, never its entity ID.
export function friendlyName(l: Localizer, states: Record<string, HAState>, entityId: string): string {
  const state = states[entityId];
  const name = state?.attributes.friendly_name;
  if (typeof name === "string" && name.trim()) return name;
  if (!state) return l.t("sensor.missing");
  const objectId = entityId.split(".").slice(1).join(".").replaceAll("_", " ");
  return objectId ? objectId.charAt(0).toLocaleUpperCase() + objectId.slice(1) : entityId;
}

// When the sensor last reported, the same time staleness is measured from.
// Falls back to `last_updated` where the state object has no `last_reported`.
export function reportedAt(state: HAState): string {
  return typeof state.last_reported === "string" && Number.isFinite(Date.parse(state.last_reported)) ? state.last_reported : state.last_updated;
}

// A reading's name inside a sentence: "Change light sensors". German keeps
// the capital noun.
export function readingPhrase(l: Localizer, role: ReadingRole): string {
  const label = readingLabel(l, role);
  if (l.language !== "en" || /^.[A-Z₀-₉]/.test(label)) return label;
  return label.charAt(0).toLocaleLowerCase() + label.slice(1);
}

// Every role with a reading, soil moisture first.
export function readingsInOrder(overview: PlantOverview | undefined): [ReadingRole, RoleReading][] {
  if (!overview) return [];
  return (Object.keys(ROLE_META) as ReadingRole[]).filter(role => overview.roles[role]).map(role => [role, overview.roles[role]!]);
}

// Colour family of a reading: soil moisture follows the watering statuses,
// other roles use the problem colour when outside their target.
// `rest` says when the soil moisture check runs again after a watering; until
// then the reading has no verdict and is shown neutrally.
export function readingTone(role: ReadingRole, reading: RoleReading, rest: string | null = null): "water" | "wet" | "bad" | "off" | "ok" {
  if ((rest && role === "moisture") || reading.state === "stale" || reading.state === "unavailable") return "off";
  if (reading.state === "low") return role === "moisture" ? "water" : "bad";
  if (reading.state === "high") return role === "moisture" ? "wet" : "bad";
  if (role === "water_presence") return reading.water_state === "wet" ? "wet" : "off";
  return "ok";
}

export function readingStateText(l: Localizer, reading: RoleReading, now?: number): string {
  if (reading.water_state) return reading.state === "high" ? l.t(`problem_kind.unexpected_${reading.water_state}`) : "";
  switch (reading.state) {
    case "ok": return l.t("reading_state.ok");
    case "low": return l.t("reading_state.low");
    case "high": return l.t("reading_state.high");
    case "stale": return reading.last_reported ? l.t("reading_state.stale", { age: relativeTime(l, reading.last_reported, now) }) : l.t("reading_state.stale_no_age");
    case "unavailable": return l.t("reading_state.unavailable");
  }
}

function readingValue(l: Localizer, reading: RoleReading): string {
  if (reading.water_state) return l.t(`water.${reading.water_state}`);
  return reading.value === null ? "—" : formatValue(l, reading.value, reading.unit);
}

// The status sentence under the chip: every current issue, or a plain
// statement when there is nothing to report.
export function headerReason(l: Localizer, overview: PlantOverview, now?: number, rest: string | null = null): string {
  if (overview.status === "paused") return l.t("detail.reason_paused");
  if (overview.status === "healthy" || !overview.problems.length) return rest ? l.t(restsAfterRain(overview) ? "watering_rest.reason_rain" : "watering_rest.reason", { when: rest }) : l.t("detail.reason_healthy");
  return overview.problems.map(problem => problemReason(l, overview, problem, now)).join(" · ");
}

// Up to four readings under the header.
export function renderKeyReadings(l: Localizer, overview: PlantOverview | undefined, now?: number) {
  const readings = readingsInOrder(overview).slice(0, 4);
  if (!readings.length) return nothing;
  return html`<ul class="keyreads" aria-label=${l.t("detail.key_readings")}>${readings.map(([role, reading]) => {
    const tone = readingTone(role, reading);
    const range = formatRange(l, role, reading.range, reading.unit);
    const stale = reading.state === "stale" && reading.last_reported;
    const detail = stale ? l.t("moisture_bar.last_update", { age: relativeTime(l, reading.last_reported!, now) }) : range;
    const outside = tone === "water" || (tone === "wet" && role !== "water_presence") || tone === "bad";
    const winter = stale ? null : winterRangeText(l, role, reading);
    return html`<li class="kr"><span class="kr-label"><ha-icon aria-hidden="true" .icon=${ROLE_META[role].icon}></ha-icon>${readingLabel(l, role)}</span>
      <span class="kr-value tone-${tone}">${readingValue(l, reading)}${outside ? html`<span class="sr-only">, ${readingStateText(l, reading, now)}</span>` : nothing}</span>
      ${winter ? html`<span class="kr-range">${renderWinterRange(winter)}</span>` : detail ? html`<span class="kr-range">${detail}</span>` : nothing}</li>`;
  })}</ul>`;
}

// One row of the Readings list: role, the sensors behind it, its state, value and target.
export function renderReadingRow(l: Localizer, role: ReadingRole, reading: RoleReading, states: Record<string, HAState>, now?: number, rest: string | null = null) {
  const tone = readingTone(role, reading, rest);
  const names = reading.sources.map(id => friendlyName(l, states, id)).join(", ");
  const status = rest && role === "moisture" ? l.t("watering_rest.checked_from", { when: rest }) : readingStateText(l, reading, now);
  const range = formatRange(l, role, reading.range, reading.unit);
  const winter = winterRangeText(l, role, reading);
  return html`<li class="li"><span class="ic tone-${tone}" aria-hidden="true"><ha-icon .icon=${ROLE_META[role].icon}></ha-icon></span>
    <span class="li-main"><span class="li-title">${readingLabel(l, role)}</span>
      <span class="li-sub">${names}${names && status ? " · " : ""}<span class="state tone-${tone}">${status}</span></span></span>
    <span class="li-end"><span class="li-value ${reading.water_state ? `tone-${tone}` : ""}">${readingValue(l, reading)}</span>${winter ? html`<span class="li-sub">${renderWinterRange(winter)}</span>` : range ? html`<span class="li-sub">${range}</span>` : nothing}</span></li>`;
}

// A winter range in blue with a snowflake; the tooltip and the screen reader
// text name the normal range.
export function renderWinterRange(winter: { text: string; tooltip: string }) {
  return html`<span class="winter-range" title=${winter.tooltip}>${winter.text}<ha-icon aria-hidden="true" icon="mdi:snowflake"></ha-icon><span class="sr-only">. ${winter.tooltip}</span></span>`;
}

// Units of the plant's own sensors, for a plant that has no current reading.
const ROLE_UNITS: Record<ReadingRole, string> = { moisture: "%", temperature: "°C", humidity: "%", illuminance: "lx", conductivity: "µS/cm", soil_temperature: "°C", co2: "ppm", battery: "%", water_presence: "" };
const RANGE_LABELS: Record<HistoryRange, MessageKey> = { "24h": "history.range_24h", "7d": "history.range_7d", "30d": "history.range_30d", "1y": "history.range_1y" };

export type HistoryStatus = "loading" | "ready" | "unavailable" | "error";
// The chart of the previous range, kept dimmed while another range loads.
export interface HistoryStale { range: HistoryRange; points: readonly HistoryPoint[] }
export interface HistoryCard {
  // Roles that can be charted, and the one shown.
  roles: readonly ReadingRole[];
  role: ReadingRole;
  range: HistoryRange;
  status: HistoryStatus;
  points: readonly HistoryPoint[];
  stale?: HistoryStale | undefined;
  reading: RoleReading | undefined;
  // Logged care to mark on the chart.
  care: readonly { t: number; kind: CareEvent["kind"] }[];
  lastWatered: number | null;
  now: number;
  // Offered for a pinned point, to log care that was forgotten at that time:
  // a watering on the soil moisture chart, or care of any kind (null) on
  // every chart; omitted when care cannot be logged.
  onLogCare: ((kind: CareEvent["kind"] | null, t: number) => void) | null;
  onRole: (role: ReadingRole) => void;
  onRange: (range: HistoryRange) => void;
  onOpen: () => void;
  onRetry: () => void;
}

// The History card: one reading over a chosen time range, with its target
// range, logged care and, for soil moisture, how fast it is dropping.
export function renderHistoryCard(l: Localizer, card: HistoryCard) {
  const { role, range, reading } = card;
  // While another range loads, the previous one stays drawn, dimmed.
  const stale = card.status === "loading" ? card.stale : undefined;
  const spec = RANGE_SPECS[stale ? stale.range : range];
  const unit = reading?.unit || ROLE_UNITS[role];
  const live = reading && reading.state !== "stale" && reading.state !== "unavailable" ? reading.value : null;
  const points = card.status === "ready" ? withLiveValue(card.points, live, card.now) : stale ? withLiveValue(stale.points, live, card.now) : [];
  const band = chartBand(role, reading?.range);
  const target = formatRange(l, role, reading?.range, unit);
  const estimate = role === "moisture" && points.length ? dryingEstimate(points, { periodMs: spec.periodMs, wateredAt: card.lastWatered, min: band.min }) : null;
  const drying = estimate ? dryingText(l, estimate, band.min) : null;
  // Watering shows only where it moves the reading; it would crowd the others.
  const kinds = CARE_KINDS_ALL.filter(kind => kind !== "watering" || role === "moisture" || role === "conductivity");
  const markerGroups = kinds.map(kind => ({ key: kind, label: l.t(`history.legend_${kind}`), color: CARE_COLORS[kind] }));
  const markers = card.care.map(event => ({ t: event.t, group: event.kind }));
  const actions = card.onLogCare ? [
    ...(role === "moisture" ? [{ key: "watering", label: l.t("history.log_watering_at") }] : []),
    { key: "care", label: l.t(role === "moisture" ? "history.log_other_care_at" : "history.log_care_at") },
  ] : [];
  const message = card.status === "loading" ? "" : card.status === "unavailable" ? l.t("history.unavailable") : card.status === "ready" && !points.length ? l.t("history.empty") : "";
  return html`<section class="sp-card history-card" aria-labelledby="history-heading"><div class="card-h"><h3 id="history-heading">${l.t("history.heading")}</h3>
      ${card.status !== "unavailable" ? html`<button type="button" class="btn text sm" @click=${card.onOpen}>${l.t("history.open_native")}</button>` : nothing}</div>
    <div class="card-b">
      <div class="history-bar">
        ${card.roles.length > 1 ? html`<div class="row" role="group" aria-label=${l.t("history.role_label")}>${card.roles.map(r => html`<button type="button" class="fchip" aria-pressed=${r === role ? "true" : "false"} @click=${() => card.onRole(r)}>${readingLabel(l, r)}</button>`)}</div>` : nothing}
        <span class="spacer"></span>
        <div class="seg" role="group" aria-label=${l.t("history.range_label")}>${HISTORY_RANGES.map(r => html`<button type="button" aria-pressed=${r === range ? "true" : "false"} @click=${() => card.onRange(r)}>${l.t(RANGE_LABELS[r])}</button>`)}</div>
      </div>
      ${card.status === "error" ? html`<div class="row"><span class="error-text" role="alert">${l.t("history.error")}</span><button type="button" class="btn text sm" @click=${card.onRetry}>${l.t("history.retry")}</button></div>`
        : message ? html`<p class="muted history-message" role="status">${message}</p>`
        : card.status === "loading" && !stale ? renderHistorySkeleton(l, card, role, markerGroups, markers, target, band.min)
        : html`<div class="history-plot ${stale ? "stale" : ""}" aria-busy=${stale ? "true" : "false"}>${stale ? html`<p class="sr-only" role="status">${l.t("history.loading")}</p>` : nothing}<sp-history-chart .points=${points} .start=${card.now - spec.spanMs} .end=${card.now} .periodMs=${spec.periodMs} .unit=${unit} .band=${band} .markers=${markers} .markerGroups=${markerGroups}
            .summary=${historySummary(l, readingLabel(l, role), range, points, unit)} .bandLabel=${target ? l.t("history.legend_target", { range: target }) : ""}
            .actions=${stale ? [] : actions} @point-action=${(e: CustomEvent<{ t: number; key: string }>) => card.onLogCare?.(e.detail.key === "watering" ? "watering" : null, e.detail.t)} .l=${l}></sp-history-chart></div>`}
      ${drying ? html`<p class="small history-rate"><strong>${drying.rate}</strong>${drying.forecast ? html` <span class="muted">${drying.forecast}</span>` : nothing}</p>` : nothing}
    </div></section>`;
}

// The chart's place while it loads. The rows below the plot hold the same
// text the chart will show, unseen under the placeholder, so the card wraps
// them alike in any font and does not move when the chart arrives. The
// spread is assumed to show, as it does for most sensors, and soil moisture
// reserves a drying rate sentence.
function renderHistorySkeleton(l: Localizer, card: HistoryCard, role: ReadingRole, groups: readonly { key: string; label: string; color: string }[], markers: readonly { t: number; group: string }[], target: string, min: number | null) {
  const spec = RANGE_SPECS[card.range];
  const legend = [...(target ? [{ label: l.t("history.legend_target", { range: target }), key: "key" }] : []), { label: l.t("history.legend_spread"), key: "key" },
    ...shownGroups(groups, markers, card.now - spec.spanMs, card.now).map(group => ({ label: group.label, key: "key marker" }))];
  const drying = role === "moisture" ? dryingText(l, { ratePerDay: 2.5, sinceWatering: card.lastWatered !== null, daysToMin: 7 }, min) : null;
  return html`<div class="history-skeleton" aria-busy="true"><p class="sr-only" role="status">${l.t("history.loading")}</p>
      <span class="sk sk-plot" aria-hidden="true"></span><div class="readout-row" aria-hidden="true"></div>
      <div class="legend sk-reserve" aria-hidden="true">${legend.map(item => html`<span><i class=${item.key}></i>${item.label}</span>`)}</div></div>
    ${drying ? html`<p class="small history-rate history-skeleton-rate sk-reserve" aria-hidden="true"><strong>${drying.rate}</strong>${drying.forecast ? html` <span class="muted">${drying.forecast}</span>` : nothing}</p>` : nothing}`;
}

// "7 d", "24 h", "30 min" or "90 s" for the not-updating window. Days only
// from two whole days, so the one-day default reads as "24 h".
export function formatDuration(l: Localizer, seconds: number): string {
  if (seconds >= 2 * 86400 && seconds % 86400 === 0) return l.t("duration.days", { count: seconds / 86400 });
  if (seconds >= 3600 && seconds % 3600 === 0) return l.t("duration.hours", { count: seconds / 3600 });
  if (seconds >= 60 && seconds % 60 === 0) return l.t("duration.minutes", { count: seconds / 60 });
  return l.t("duration.seconds", { count: seconds });
}

// Care payload details as short "Label: value" parts, without empty fields.
export function careDetails(l: Localizer, event: CareEvent, fieldLabel: (key: string) => string): string[] {
  return Object.entries(event.payload)
    .filter(([, value]) => value !== null && value !== "")
    .map(([key, value]) => `${fieldLabel(key)}: ${typeof value === "number" && key === "amount" ? l.number(value) : String(value)}`);
}

// Expandable section: Home Assistant's expansion panel when it is available,
// a native disclosure otherwise.
export function expander(options: { key: string; icon: string; header: string; secondary: string; open: boolean; rendered: boolean; native: boolean; toggle: (open: boolean) => void; willOpen: () => void; content: () => TemplateResult | typeof nothing }) {
  const { key, icon, header, secondary, open, rendered, native, toggle, willOpen, content } = options;
  if (native) {
    // Home Assistant's panel measures its content one frame after
    // expanded-will-change and animates the height to that value. So the
    // content is rendered on that announcement, through `rendered`, and kept;
    // `expanded` is left to the panel until expanded-changed, because setting
    // it first applies `height: auto` before the measurement and the height
    // can't animate. Measured empty, the panel keeps that height when the
    // transition end is missed (seen on iOS) and the content spills over the
    // next card. The wizard's expander works the same way.
    return html`<ha-expansion-panel class="expander" data-section=${key} outlined .header=${header} .secondary=${secondary} .expanded=${open}
      @expanded-will-change=${(e: CustomEvent<{ expanded: boolean }>) => { if (e.target === e.currentTarget && e.detail.expanded) willOpen(); }}
      @expanded-changed=${(e: CustomEvent<{ expanded: boolean }>) => { if (e.target === e.currentTarget) toggle(e.detail.expanded); }}>
      <ha-icon slot="leading-icon" aria-hidden="true" .icon=${icon}></ha-icon>
      ${open || rendered ? html`<div class="expander-body">${content()}</div>` : nothing}</ha-expansion-panel>`;
  }
  return html`<details class="expander" data-section=${key} ?open=${open} @toggle=${(e: Event) => { const now = (e.currentTarget as HTMLDetailsElement).open; if (now !== open) toggle(now); }}>
    <summary><ha-icon aria-hidden="true" .icon=${icon}></ha-icon><span class="summary-text"><span class="summary-title">${header}</span><span class="summary-sub">${secondary}</span></span></summary>
    <div class="expander-body">${content()}</div></details>`;
}

export const plantStyles = css`
  .pd { container: plant / inline-size; display: flex; flex-direction: column; gap: 16px; padding-bottom: 32px; --sp-primary-strong: color-mix(in srgb, var(--sp-primary) 78%, #000); }
  .pd .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
  .pd ha-icon { --mdc-icon-size: 20px; flex: none; }
  .pd h2, .pd h3 { margin: 0; line-height: 1.25; }
  .pd p { margin: 0; }
  .pd ul { list-style: none; margin: 0; padding: 0; }
  .pd li { margin: 0; }
  .pd dl { margin: 0; }

  .sp-card { background: var(--ha-card-background, var(--sp-card)); border: 1px solid var(--ha-card-border-color, var(--divider-color, #e0e0e0)); border-radius: var(--ha-card-border-radius, 12px); min-width: 0; }
  .pd section.sp-card, .pd div.sp-card { padding: 0; margin: 0; }
  .pd .spacer { flex: 1; }
  .pd .error-text { color: var(--sp-error); }
  .pd code { font-size: 12.5px; overflow-wrap: anywhere; }
  /* On narrow cards the actions move below the heading instead of squeezing
     it; long words in other languages break at hyphens, not mid-letter. */
  .card-h { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 8px; padding: 12px 16px 4px; min-height: 52px; }
  .card-h h2, .card-h h3 { font-size: 16px; font-weight: 500; flex: 1 1 auto; overflow-wrap: break-word; hyphens: auto; }
  .card-b { padding: 8px 16px 16px; display: flex; flex-direction: column; gap: 12px; }
  .muted, .pd small { color: var(--sp-text-secondary); }
  .small { font-size: 13px; }

  .pd button.btn, .pd a.btn, .pd label.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; height: auto; padding: 6px 18px; border-radius: 20px; border: 0; font: inherit; font-size: 14px; font-weight: 500; cursor: pointer; text-decoration: none; white-space: nowrap; background: transparent; color: inherit; max-width: 100%; margin: 0; }
  .pd .btn ha-icon { --mdc-icon-size: 18px; }
  .pd .btn.filled { background: var(--sp-primary-strong); color: var(--text-primary-color, #fff); }
  .pd .btn.outline { border: 1px solid var(--divider-color, #bdbdbd); color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); }
  .pd .btn.tonal { background: color-mix(in srgb, var(--sp-primary) 14%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  .pd .btn.text { color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); padding: 6px 12px; }
  .pd .btn.danger { border: 1px solid color-mix(in srgb, var(--sp-error) 60%, transparent); color: color-mix(in srgb, var(--sp-error) 60%, var(--sp-text)); }
  .pd .btn.sm { min-height: 36px; padding: 4px 14px; font-size: 13px; }
  .pd .btn:hover:not(:disabled) { box-shadow: inset 0 0 0 100px color-mix(in srgb, currentColor 8%, transparent); }
  .pd .btn.filled:hover:not(:disabled) { box-shadow: none; background: color-mix(in srgb, var(--sp-primary) 70%, #000); }
  .pd .btn:disabled { opacity: .55; cursor: default; background: transparent; }
  .pd .btn.filled:disabled { background: var(--sp-primary-strong); }
  .pd label.btn:focus-within { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  .pd .file-input { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; min-height: 0; padding: 0; border: 0; }
  .pd button.icon-btn { display: inline-grid; place-items: center; width: 40px; height: 40px; min-height: 40px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: var(--sp-text-secondary); cursor: pointer; flex: none; }
  .pd button.icon-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--sp-text) 8%, transparent); }

  /* Header */
  .hero { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 20px; align-items: start; padding: 20px; }
  .hero-name { font-size: 26px; font-weight: 400; line-height: 1.2; overflow-wrap: anywhere; hyphens: auto; }
  .hero-meta { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 4px; color: var(--sp-text-secondary); font-size: 13.5px; }
  .hero-meta span { display: inline-flex; align-items: center; gap: 4px; }
  .hero-meta ha-icon { --mdc-icon-size: 17px; }
  .hero-status { margin-top: 12px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; }
  .reason { font-size: 13.5px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
  .reason .btn.text.sm { min-height: 0; padding: 0 4px; vertical-align: baseline; }
  .winter-range { display: inline-flex; align-items: center; gap: 4px; color: color-mix(in srgb, var(--sp-info) 62%, #000); }
  .winter-range ha-icon { --mdc-icon-size: 15px; }
  .winter-chip { display: inline-flex; align-items: center; gap: 5px; min-height: 26px; max-width: 100%; padding: 2px 10px 2px 7px; border: 0; border-radius: 13px; font: inherit; font-size: 13px; font-weight: 500; line-height: 1.3; cursor: pointer;
    background: color-mix(in srgb, var(--sp-info) 14%, transparent); color: color-mix(in srgb, var(--sp-info) 62%, #000); text-align: start; }
  .winter-chip ha-icon { --mdc-icon-size: 17px; flex: none; }
  .winter-chip .caret { --mdc-icon-size: 16px; }
  .winter-chip:focus-visible { outline: 2px solid var(--sp-info); outline-offset: 2px; }
  .winter-box { margin-top: 10px; padding: 12px 14px; border-radius: 10px; background: color-mix(in srgb, var(--sp-info) 10%, transparent); font-size: 13.5px; }
  .winter-box p { margin: 0 0 6px; }
  .winter-box ul { margin: 0 0 6px; padding-inline-start: 20px; }
  .winter-box li { margin: 2px 0; }
  .winter-card .card-h h3 { display: flex; align-items: center; gap: 8px; }
  .winter-card .card-h ha-icon { color: color-mix(in srgb, var(--sp-info) 62%, #000); }
  .winter-badge { padding: 2px 10px; border-radius: 12px; font-size: 12.5px; font-weight: 500; background: color-mix(in srgb, var(--sp-info) 14%, transparent); color: color-mix(in srgb, var(--sp-info) 62%, #000); }
  .winter-lines { list-style: none; margin: 6px 0 0; padding: 0; font-size: 14px; }
  .winter-lines li { margin: 4px 0; }
  .winter-lines li.same { color: var(--sp-text-secondary); }
  .winter-never { margin: 8px 0; padding: 10px 12px; border-radius: 8px; background: color-mix(in srgb, var(--sp-warning) 14%, transparent); font-size: 13.5px; }
  .winter-never p { margin: 0 0 4px; }
  .winter-entry { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; padding-top: 12px; border-top: 1px dashed var(--divider-color, #e0e0e0); font-size: 13.5px; color: var(--sp-text-secondary); }
  .winter-entry > ha-icon { color: color-mix(in srgb, var(--sp-info) 62%, #000); --mdc-icon-size: 20px; }
  .winter-entry span { flex: 1 1 16em; }
  .winter-dialog .winter-when { margin: 8px 0 4px; padding: 10px 12px; border-radius: 8px; background: color-mix(in srgb, var(--sp-text) 5%, transparent); }
  .winter-dialog .winter-when.never { background: color-mix(in srgb, var(--sp-warning) 14%, transparent); }
  .winter-group { margin: 0; padding: 12px 0; border: 0; border-top: 1px solid var(--divider-color, #e0e0e0); min-width: 0; }
  .winter-group legend { display: flex; align-items: center; gap: 6px; padding: 0; font-weight: 500; }
  .winter-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(9em, 1fr)); gap: 10px; margin-top: 8px; }
  .winter-field label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
  .winter-field input { box-sizing: border-box; width: 100%; }
  .winter-field input.changed { outline: 2px solid var(--sp-info); outline-offset: -1px; }
  .winter-field input.warn { outline: 2px solid var(--sp-warning); outline-offset: -1px; }
  .winter-field small { display: block; margin-top: 2px; font-size: 12px; color: var(--sp-text-secondary); }
  .winter-field small.warn { color: color-mix(in srgb, var(--sp-warning) 70%, var(--sp-text)); }
  .winter-suggestion { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 10px; padding: 8px 10px; border-radius: 8px; background: color-mix(in srgb, var(--sp-info) 10%, transparent); font-size: 13px; }
  .winter-suggestion > ha-icon { color: color-mix(in srgb, var(--sp-info) 62%, #000); --mdc-icon-size: 18px; }
  .winter-suggestion span { flex: 1 1 14em; }
  .hero-status .snooze { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px; max-width: 100%; }
  .pd .hero-status .snooze .btn.sm { min-height: 32px; padding: 2px 10px; }

  /* Snooze dialog */
  .snooze-dialog .snooze-choices { display: flex; flex-direction: column; gap: 4px; }
  .snooze-dialog .snooze-choices legend { margin-bottom: 4px; }
  .snooze-dialog .check { padding: 6px 0; cursor: pointer; }
  .snooze-dialog .check input { margin: 0; flex: none; }
  .snooze-dialog .choice-text { display: flex; flex-direction: column; min-width: 0; }
  .snooze-dialog input[type="date"] { max-width: 240px; }
  .hero-actions { display: flex; gap: 8px; align-items: flex-start; }
  .hero-buttons { display: flex; flex-direction: column; gap: 8px; align-items: stretch; max-width: 240px; }
  /* Labels in any language fit: buttons wrap onto more rows first, and a
     label longer than a whole row wraps inside its button. */
  .pd .hero-buttons .btn { min-width: 0; white-space: normal; overflow-wrap: anywhere; text-align: center; }
  .plant-menu { flex: none; }
  .keyreads { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); border-top: 1px solid var(--divider-color, #e0e0e0); }
  .kr { display: flex; flex-direction: column; padding: 12px 20px; border-inline-end: 1px solid var(--divider-color, #e0e0e0); min-width: 0; }
  .kr:last-child { border-inline-end: 0; }
  .kr-label { display: flex; align-items: center; gap: 5px; font-size: 12.5px; color: var(--sp-text-secondary); }
  .kr-label ha-icon { --mdc-icon-size: 16px; }
  .kr-value { font-size: 20px; font-weight: 500; font-variant-numeric: tabular-nums; }
  .kr-range { font-size: 12px; color: var(--sp-text-secondary); }

  .tone-water { color: color-mix(in srgb, var(--sp-warning) 50%, var(--sp-text)); }
  .tone-wet { color: color-mix(in srgb, var(--sp-info) 50%, var(--sp-text)); }
  .tone-bad { color: color-mix(in srgb, var(--sp-error) 55%, var(--sp-text)); }
  .tone-ok.state { color: color-mix(in srgb, var(--sp-success) 55%, var(--sp-text)); }
  .tone-off.state { color: var(--sp-text-secondary); }

  /* Tabs */
  ha-tab-group { display: block; --ha-tab-track-color: var(--divider-color, #e0e0e0); }
  .tablist { display: flex; gap: 4px; border-bottom: 1px solid var(--divider-color, #e0e0e0); overflow-x: auto; scrollbar-width: none; }
  .tablist button[role="tab"] { border: 0; border-bottom: 2px solid transparent; border-radius: 0; background: transparent; min-height: 48px; padding: 0 16px; font: inherit; font-weight: 500; color: var(--sp-text-secondary); cursor: pointer; white-space: nowrap; }
  .tablist button[role="tab"][aria-selected="true"] { color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); border-bottom-color: var(--sp-primary); }
  .tabpanel { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .tabpanel:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 4px; }

  /* Lists */
  .cols { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 16px; align-items: start; }
  .stack { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .list { display: flex; flex-direction: column; }
  .li { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 16px; min-height: 60px; }
  .li + .li { border-top: 1px solid var(--divider-color, #e0e0e0); }
  .ic { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; background: color-mix(in srgb, var(--sp-text) 7%, transparent); color: var(--sp-text-secondary); }
  .ic.tone-water { background: color-mix(in srgb, var(--sp-warning) 18%, transparent); }
  .ic.tone-wet { background: color-mix(in srgb, var(--sp-info) 16%, transparent); }
  .ic.tone-bad { background: color-mix(in srgb, var(--sp-error) 15%, transparent); }
  .ic.tone-ok { background: color-mix(in srgb, var(--sp-success) 15%, transparent); color: color-mix(in srgb, var(--sp-success) 55%, var(--sp-text)); }
  .ic.tonal { background: color-mix(in srgb, var(--sp-primary) 12%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  .li-main { display: flex; flex-direction: column; min-width: 0; }
  .li-title { font-size: 15px; overflow-wrap: anywhere; }
  .li-sub { font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
  .li-end { display: flex; flex-direction: column; align-items: flex-end; text-align: end; font-variant-numeric: tabular-nums; }
  .li-end .li-sub { font-size: 12px; }
  .li-value { font-size: 16px; font-weight: 500; white-space: nowrap; }
  .li-actions { display: flex; align-items: center; gap: 4px; }
  .empty-box { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 12px; border: 1px dashed var(--divider-color, #e0e0e0); border-radius: 8px; font-size: 13px; color: var(--sp-text-secondary); }
  .kv { display: grid; grid-template-columns: minmax(90px, 130px) minmax(0, 1fr); gap: 10px 12px; font-size: 14px; }
  .kv dt { color: var(--sp-text-secondary); }
  .kv dd { margin: 0; overflow-wrap: anywhere; }
  .kv .btn.text { padding: 0; min-height: 0; }
  dl.sensors, dl.other-targets { display: grid; grid-template-columns: minmax(110px, 180px) minmax(0, 1fr); gap: 12px 16px; align-items: baseline; }
  dl.sensors dt, dl.other-targets dt { color: var(--sp-text-secondary); }
  dl.sensors dd, dl.other-targets dd { margin: 0; }
  dl.sensors .editor, dl.other-targets .threshold-editor { margin-top: 8px; }
  .tag { display: inline-flex; align-items: center; min-height: 24px; padding: 0 10px; margin: 0 4px 4px 0; border-radius: 12px; background: color-mix(in srgb, var(--sp-text) 7%, transparent); font-size: 12.5px; }
  .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }

  /* Automations card: rows link to Home Assistant's editor */
  .rel > li + li { border-top: 1px solid var(--divider-color, #e0e0e0); }
  .rel .li { min-height: 56px; padding-block: 8px; }
  .rel a.li { color: inherit; text-decoration: none; }
  /* Light enough that the secondary text keeps a 4.5:1 contrast. */
  .rel a.li:hover { background: color-mix(in srgb, var(--sp-text) 3%, transparent); }
  .rel a.li:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: -2px; }
  .rel-end { display: flex; align-items: center; gap: 2px; color: var(--sp-text-secondary); }
  .rel-more { padding: 2px 2px 6px; }
  .rel-kind { color: var(--sp-text); }

  /* ⋮ menu: items stay on one line, the number of notifications is plain grey
     text, and dividers separate groups. wa-divider draws itself where Home
     Assistant defines it. */
  .panel-appbar ha-dropdown-item { white-space: nowrap; }
  .menu-count { color: var(--secondary-text-color, #727272); font-size: 14px; font-variant-numeric: tabular-nums; }
  wa-divider:not(:defined) { display: block; height: 1px; margin: 4px 0; background: var(--divider-color, #e0e0e0); }
  .pd .rel-group { margin: 0; padding: 14px 16px 4px; border-top: 1px solid var(--divider-color, #e0e0e0); font-size: 13px; font-weight: 500; line-height: 1.25; color: var(--sp-text-secondary); }
  .rel-foot { border-top: 1px solid var(--divider-color, #e0e0e0); padding-top: 12px; }

  /* Expanders */
  .expander { display: block; border-radius: var(--ha-card-border-radius, 12px); background: var(--ha-card-background, var(--sp-card)); --expansion-panel-summary-padding: 4px 16px; --expansion-panel-content-padding: 0 16px 16px; }
  details.expander { border: 1px solid var(--divider-color, #e0e0e0); }
  details.expander > summary { display: flex; align-items: center; gap: 14px; padding: 12px 16px; cursor: pointer; min-height: 56px; }
  details.expander > summary::marker { content: ""; }
  .summary-text { display: flex; flex-direction: column; min-width: 0; }
  .summary-title { font-weight: 500; }
  .summary-sub { font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
  details.expander > .expander-body { padding: 0 16px 16px; }
  .expander-body { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
  .expander-body section { border: 0; padding: 0; margin: 0; background: transparent; border-radius: 0; }
  .expander-body section + section { border-top: 1px solid var(--divider-color, #e0e0e0); padding-top: 16px; }
  .expander-body h3 { font-size: 15px; font-weight: 500; margin: 0 0 8px; }

  /* Settings */
  .setrow { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 16px; align-items: center; padding: 14px 16px; }
  .setrow + .setrow { border-top: 1px solid var(--divider-color, #e0e0e0); }
  .setrow-h { font-size: 15px; }
  .setrow-d { font-size: 13px; color: var(--sp-text-secondary); overflow-wrap: anywhere; hyphens: auto; }
  /* A text button's label ends where a select or switch does; its padding hangs out. */
  .pd .setrow > .btn.text, .setrow > .row { margin-inline-end: -14px; max-width: calc(100% + 14px); }
  .setrow > select { width: auto; max-width: 210px; }
  .setrow > label.setrow-h, .setrow label.setrow-h { display: block; margin: 0; }
  .pd .setrow .linkbtn { display: block; margin: 0; padding: 4px 0; min-height: 24px; border: 0; background: none; color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); font: inherit; font-size: 13px; font-weight: 500; text-align: start; cursor: pointer; }
  .setrow-editor { grid-column: 1 / -1; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
  .setrow-editor label { margin: 4px 0; }
  /* After the button rules, which reset margins: header actions stay at the end when they wrap. */
  .pd .card-h > :not(h2, h3) { margin-inline-start: auto; }
  .pd .targets-actions > .btn.text { margin-inline-start: -14px; }
  .setrow-editor .actions, .card-b .actions { margin-top: 4px; }
  .thr { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .thr label { margin: 0; }
  .thr .error-text, .threshold-editor .error-text { color: color-mix(in srgb, var(--sp-error) 75%, var(--sp-text)); }
  /* Clear of the focus ring, which reaches 6 px out of the field. */
  .thr .error-text { display: block; margin-top: 7px; }
  .thr input[aria-invalid="true"], .threshold-editor input[aria-invalid="true"] { border-color: var(--sp-error); }
  .field-suffix { display: flex; align-items: center; gap: 6px; }
  .field-suffix input { flex: 1; min-width: 0; }

  /* Care */
  .care-filters { display: flex; flex-direction: column; gap: 8px; padding: 4px 16px 8px; }
  .care-filters p { margin: 0; }
  .pd button.fchip { min-height: 32px; height: auto; padding: 4px 12px; border-radius: 8px; border: 1px solid var(--divider-color, #bdbdbd); background: var(--ha-card-background, var(--sp-card)); font-size: 13px; color: var(--sp-text); cursor: pointer; }
  .pd button.fchip[aria-pressed="true"] { background: color-mix(in srgb, var(--sp-primary) 14%, transparent); border-color: transparent; color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); font-weight: 500; }
  /* The status line, with the Plan chip at its end while there is no plan.
     They share one line: the text is cut short before the chip wraps. */
  .care-status { display: flex; align-items: center; gap: 8px; min-height: 28px; }
  .care-status p { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pd button.plan-chip { position: relative; flex: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 6px; min-height: 28px; height: auto; margin: 0 0 0 auto; padding: 0 12px 0 8px; border: 1px solid var(--divider-color, #bdbdbd); border-radius: 14px;
    background: transparent; color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
  .pd button.plan-chip ha-icon { --mdc-icon-size: 16px; }
  .pd button.plan-chip:hover { background: color-mix(in srgb, var(--sp-primary) 8%, transparent); }
  /* Touch targets of 44 px around the small chip. */
  .pd button.plan-chip::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 44px; transform: translateY(-50%); }
  .care-plan.flash { animation: sp-card-flash 1.4s ease-out; }
  @keyframes sp-card-flash { 0%, 40% { box-shadow: 0 0 0 3px color-mix(in srgb, var(--sp-primary) 55%, transparent); } 100% { box-shadow: 0 0 0 3px transparent; } }
  .care-plan h3:focus { outline: none; }
  /* The entry just saved: highlighted for a moment; with reduced motion only a
     bar at its start, which keeps the text's contrast. */
  .care-history .li:focus { outline: none; }
  .care-history .li:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: -2px; }
  .care-history .li.flash { animation: sp-row-flash 2s ease-out; }
  @keyframes sp-row-flash { 0%, 35% { background: color-mix(in srgb, var(--sp-primary) 16%, transparent); box-shadow: inset 4px 0 0 var(--sp-primary); } 100% { background: transparent; box-shadow: inset 4px 0 0 transparent; } }
  .care-more { display: flex; justify-content: center; padding: 4px 16px 8px; border-top: 1px solid var(--divider-color, #e0e0e0); }
  /* Small buttons keep their look and get a 44 px tall target. */
  .care-more .btn.sm, #care-form .care-stale .btn.sm, #care-form .photo-alert .btn.sm { position: relative; }
  .care-more .btn.sm::after, #care-form .care-stale .btn.sm::after, #care-form .photo-alert .btn.sm::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 44px; transform: translateY(-50%); }
  @media (prefers-reduced-motion: reduce) {
    .care-plan.flash { animation: none; box-shadow: 0 0 0 3px color-mix(in srgb, var(--sp-primary) 40%, transparent); }
    .care-history .li.flash { animation: none; box-shadow: inset 4px 0 0 var(--sp-primary); }
  }

  /* The care form overlay. Fields take the whole width with 16 px between
     them; labels sit above their field. */
  #care-form-heading { flex: 1 1 auto; min-width: 0; margin: 0; font-size: 22px; font-weight: 400; line-height: 1.3; overflow-wrap: break-word; hyphens: auto; }
  #care-form-heading:focus { outline: none; }
  #care-form fieldset { display: flex; flex-direction: column; gap: 16px; min-width: 0; margin: 0; padding: 0; border: 0; }
  #care-form label, #care-form .field-label { display: flex; flex-direction: column; gap: 6px; margin: 0; font-size: 13px; font-weight: 500; color: var(--sp-text-secondary); }
  #care-form label.add-tile { flex-direction: column; gap: 4px; color: color-mix(in srgb, var(--sp-primary) 70%, var(--sp-text)); }
  #care-form input:not([type=file]), #care-form select { width: 100%; min-height: 48px; margin: 0; padding: 10px 12px; font-size: 16px; font-weight: 400; color: var(--sp-text);
    background: var(--input-fill-color, color-mix(in srgb, var(--sp-text) 5%, var(--sp-card))); border: 1px solid var(--divider-color, #e0e0e0); border-bottom-color: var(--sp-text-secondary); border-radius: 8px 8px 4px 4px; }
  #care-form input:not([type=file]):focus, #care-form select:focus { outline: 2px solid var(--sp-primary); outline-offset: -1px; }
  #care-form .care-kind { margin: 0; }
  #care-form .care-saved { display: flex; align-items: center; gap: 8px; margin: 0; }
  #care-form .care-saved ha-icon { color: color-mix(in srgb, var(--sp-success) 75%, var(--sp-text)); }
  #care-form .care-foot { display: flex; flex-direction: column; gap: 12px; }
  #care-form .care-foot p { margin: 0; }
  #care-form .care-error { color: color-mix(in srgb, var(--sp-error) 80%, var(--sp-text)); font-size: 13px; }
  #care-form .care-stale { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; font-size: 13px; color: var(--sp-text-secondary); }
  #care-form .care-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 8px; margin: 0; }
  #care-form .care-actions button { flex: 0 0 auto; }
  #care-form .btn.save[aria-disabled="true"] { opacity: .7; cursor: default; }
  /* A question over the form, such as "Discard?". */
  #care-form .care-ask-layer { position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; justify-content: flex-end; background: rgba(0, 0, 0, .25); }
  #care-form .care-ask { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 16px 24px 20px; border-top: 1px solid var(--divider-color, #e0e0e0);
    background: var(--ha-dialog-surface-background, var(--mdc-theme-surface, var(--sp-card))); box-shadow: 0 -8px 24px rgba(0, 0, 0, .2); }
  #care-form .care-ask p { flex: 1 1 auto; margin: 0; font-size: 16px; font-weight: 500; }
  #care-form .btn.filled.danger { border: 0; background: color-mix(in srgb, var(--sp-error) 80%, #000); color: #fff; }
  @media ${unsafeCSS(SHEET_MEDIA)} {
    #care-form-heading { font-size: 18px; font-weight: 500; }
    #care-form .care-actions .cancel { display: none; }
    #care-form .care-actions .save { flex: 1 1 auto; min-height: 48px; }
    #care-form .care-ask { padding: 16px calc(16px + env(safe-area-inset-right, 0px)) calc(16px + env(safe-area-inset-bottom, 0px)) calc(16px + env(safe-area-inset-left, 0px)); }
    #care-form .care-ask .btn { min-height: 44px; }
  }

  /* History */
  .history-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .history-bar .spacer { flex: 1; }
  .pd .seg { display: inline-flex; border: 1px solid var(--divider-color, #bdbdbd); border-radius: 8px; overflow: hidden; }
  .pd .seg button { min-height: 32px; height: auto; margin: 0; padding: 4px 12px; border: 0; border-radius: 0; background: transparent; font: inherit; font-size: 13px; color: var(--sp-text-secondary); cursor: pointer; white-space: nowrap; }
  .pd .seg button + button { border-inline-start: 1px solid var(--divider-color, #bdbdbd); }
  .pd .seg button[aria-pressed="true"] { background: color-mix(in srgb, var(--sp-primary) 14%, transparent); color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); font-weight: 500; }
  .pd .placement-card .seg button { min-height: 40px; }
  .pd .seg button:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: -2px; }
  .history-message { min-height: 120px; display: grid; place-items: center; text-align: center; }
  /* The placeholder takes the chart's height: the plot, its readout row and the legend. */
  ${chartRowStyles(".history-skeleton")}
  .history-skeleton .sk-plot { height: 200px; border-radius: 4px; }
  /* Text that only holds its place: unseen, with a pulsing bar over each line. */
  .sk-reserve { position: relative; }
  .sk-reserve > * { visibility: hidden; }
  .sk-reserve::after { content: ""; position: absolute; inset: 3px 25% 3px 0; border-radius: 6px;
    background: color-mix(in srgb, var(--primary-text-color, #212121) 8%, transparent);
    background: repeating-linear-gradient(to bottom, color-mix(in srgb, var(--primary-text-color, #212121) 8%, transparent) 0 calc(1lh - 8px), transparent calc(1lh - 8px) 1lh);
    animation: sp-pulse 1.4s ease-in-out infinite alternate; }
  @media (prefers-reduced-motion: reduce) { .sk-reserve::after { animation: none; } }
  .care-skeleton .sk-ic { width: 40px; height: 40px; }
  .care-skeleton .li-main { gap: 6px; }
  .care-skeleton .sk-title { width: 45%; height: 14px; }
  .care-skeleton .sk-meta { width: 30%; }
  .history-plot { transition: opacity 150ms ease-out; }
  .history-plot.stale { opacity: .5; pointer-events: none; }
  @media (prefers-reduced-motion: reduce) { .history-plot { transition: none; } }
  .history-rate strong { font-weight: 500; }

  ha-alert { display: block; }
  .alert-fallback { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border-radius: 8px; background: color-mix(in srgb, var(--sp-warning) 14%, transparent); }
  .alert-title { font-weight: 500; }

  @container plant (max-width: 700px) {
    .hero { grid-template-columns: auto minmax(0, 1fr); gap: 14px; padding: 14px; }
    .hero-name { font-size: 21px; }
    .hero-actions { grid-column: 1 / -1; }
    .hero-buttons { flex: 1; flex-direction: row; flex-wrap: wrap; min-width: 0; max-width: none; }
    .hero-buttons .btn { flex: 1 1 auto; }
    .keyreads { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .kr { padding: 10px 14px; }
    .kr:nth-child(2n) { border-inline-end: 0; }
    .kr:nth-child(n+3) { border-top: 1px solid var(--divider-color, #e0e0e0); }
    .cols { grid-template-columns: minmax(0, 1fr); }
    .setrow { grid-template-columns: minmax(0, 1fr); }
    .setrow > .btn, .setrow > .row { justify-self: start; }
    /* Below its text, a text button's label lines up with it; the padding hangs out. */
    .pd .setrow > .btn.text, .setrow > .row { margin-inline: -14px 0; }
    .setrow:has(> .switch) { grid-template-columns: minmax(0, 1fr) auto; }
    .setrow > select { width: 100%; max-width: none; }
    .pd .placement-card .seg button { flex: 1; }
    .thr { grid-template-columns: minmax(0, 1fr); }
    .li { padding: 10px 12px; gap: 10px; }
    .pd .rel-group { padding-inline: 12px; }
    .kv { grid-template-columns: minmax(0, 1fr); gap: 2px 0; }
    .kv dd { margin-bottom: 8px; }
    dl.sensors, dl.other-targets { grid-template-columns: minmax(0, 1fr); gap: 2px 0; }
    dl.sensors dd, dl.other-targets dd { margin-bottom: 10px; }
  }
`;
