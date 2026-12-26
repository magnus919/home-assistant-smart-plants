// The care timeline: care entries along a line, newest first, by month and by
// day. Each entry has its place on the line, marked with the circle of its
// care kind. A photo fills its card and lends it its colour; an entry without
// one stays small. The plant page shows it for the "With photos" filter, the
// retired plant page read-only, and the care timeline page the entries of all
// plants, each with a button to its plant.
import { css, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { Localizer } from "../localize.js";
import { entryText, thumbnailSize } from "../care-photos.js";
import type { CareEvent, CarePhotos, CarePhotoSize, HomeAssistantLike } from "../types.js";
import { detailsOf, ageLabel, ageText, dayLabel, groupTimeline, isPlainWatering, isRun, monthLabel, rangeLabel, timelineParts } from "../timeline-model.js";
import type { TimelineDay, TimelineParts, TimelineRow, TimelineRun } from "../timeline-model.js";
import { irrigationTitle, rainTitle } from "../water-model.js";
import type { WaterDay } from "../water-model.js";
import { photoTone } from "../photo-tone.js";
import { CARE_COLORS, CARE_ICONS } from "./plant.js";
import "../components/sp-care-photo.js";

// One line runs from the first month to the last entry. --tl-lead is the room
// left of the entries: the circles on the line.
export const timelineStyles = css`
  .tl, .tl-tail { container: timeline / inline-size; --tl-line: color-mix(in srgb, var(--sp-primary) 30%, var(--divider-color, #e0e0e0)); }
  .tl { padding: 8px 16px 24px; --sp-tl-page: var(--ha-card-background, var(--sp-card)); }
  .tl .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
  .tl > *, .tl-tail > * { --tl-lead: 52px; }
  .tl .tl-month { position: relative; margin: 0; padding: 0; padding-inline-start: var(--tl-lead); border: 0; border-radius: 0; background: none; }
  .tl-month::before { content: ""; position: absolute; top: 0; bottom: 0; inset-inline-start: 19px; width: 2px; background: var(--tl-line); }
  .tl-month:first-child::before { top: 22px; }
  /* With nothing after it the line runs out. */
  .tl-month:last-child::before { -webkit-mask: linear-gradient(#000 calc(100% - 64px), transparent); mask: linear-gradient(#000 calc(100% - 64px), transparent); }
  .tl-month-h { position: sticky; top: 0; z-index: 2; margin-block: 0 8px; margin-inline: calc(var(--tl-lead) * -1) 0; padding-block: 8px; padding-inline: var(--tl-lead) 0; background: var(--sp-tl-page); font-size: 22px; font-weight: 400; line-height: 28px; color: var(--sp-text); }
  .tl-month + .tl-month .tl-month-h { margin-top: 0; }
  /* The line passes the heading too, which hides it while it sticks. */
  .tl-month-h::before { content: ""; position: absolute; top: 0; bottom: 0; inset-inline-start: 19px; width: 2px; background: var(--tl-line); }
  .tl-month:first-child .tl-month-h::before { top: 22px; }
  .tl-month-h::after { content: ""; position: absolute; top: 16px; inset-inline-start: 14px; box-sizing: border-box; width: 12px; height: 12px; border: 3px solid var(--sp-primary); border-radius: 50%; background: var(--sp-tl-page); }
  /* Some languages write months in lower case; as a heading they start tall. */
  .tl-month-h > span { display: inline-block; }
  .tl-month-h > span::first-letter { text-transform: uppercase; }
  .tl-month-h .tl-year { font-size: 14px; color: var(--sp-text-secondary); }
  .tl-days, .tl-entries { list-style: none; margin: 0; padding: 0; }
  .tl-days { padding-bottom: 28px; }
  .tl-month:last-child .tl-days { padding-bottom: 0; }
  .tl-day { position: relative; min-width: 0; padding-bottom: 14px; }
  .tl-day:has(.photo) { padding-bottom: 24px; }
  .tl-day:last-child { padding-bottom: 0; }
  .tl-day-h { min-height: 20px; font-size: 13px; font-weight: 500; line-height: 20px; color: var(--sp-text-secondary); }
  .tl-day:has(.photo) .tl-day-h { color: var(--sp-text); }
  .tl-age { font-weight: 400; color: var(--sp-text-secondary); }
  .tl-entries { display: flex; flex-direction: column; gap: 6px; }
  .tl-entry, .tl-slim { position: relative; min-width: 0; }
  .tl-entry.photo:not(:first-child) { margin-top: 8px; }
  .tl-entry.photo:not(:last-child) { margin-bottom: 10px; }

  /* The circle of the care kind, on the line. */
  .tl-ic { position: absolute; top: 0; inset-inline-start: calc(var(--tl-lead) * -1); display: grid; place-items: center; width: 40px; height: 40px; }
  .tl-ic::before { content: ""; grid-area: 1 / 1; width: var(--dot, 36px); height: var(--dot, 36px); border-radius: 50%; background: color-mix(in srgb, var(--kc, var(--sp-primary)) var(--fill, 18%), var(--sp-tl-page)); box-shadow: 0 0 0 4px var(--sp-tl-page); }
  .tl-ic ha-icon { grid-area: 1 / 1; --mdc-icon-size: var(--glyph, 19px); color: color-mix(in srgb, var(--kc) 62%, var(--sp-text)); }
  .tl-day > .tl-entries > li:first-child > .tl-ic { top: -12px; }

  /* An entry with photos: the photos up to the card's edge, the text below on their colour. */
  .tl-entry.photo, .tl-entry.major { --dot: 40px; --glyph: 21px; --fill: 24%; }
  /* A note has no colour of its own: with a photo it takes the photo's. */
  .tl-entry.photo[data-kind="note"] { --kc: var(--tone, var(--sp-text-secondary)); --fill: 34%; }
  .tl-card { --surface: color-mix(in srgb, var(--tone, color-mix(in srgb, var(--sp-text-secondary) 40%, var(--ha-card-background, var(--sp-card)))) var(--tint, 28%), var(--ha-card-background, var(--sp-card))); --soft: color-mix(in srgb, var(--sp-text) 82%, var(--surface));
    overflow: hidden; border-radius: var(--ha-card-border-radius, 12px); background: var(--surface); }
  .tl-entry.photo { padding-top: 6px; }
  .tl-entry:focus { outline: none; }
  .tl-entry:focus-visible .tl-card, .tl-entry:focus-visible .tl-main { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  .tl-row .tl-main { border-radius: 10px; }
  .tl-entry.flash .tl-card, .tl-entry.flash .tl-main { animation: sp-tl-flash 2s ease-out; }
  @keyframes sp-tl-flash { 0%, 35% { box-shadow: 0 0 0 3px var(--sp-primary); } }
  /* One photo keeps close to its own shape; several share an area of 4 to 3. */
  .tl-photos { display: grid; gap: 3px; min-width: 0; aspect-ratio: 4 / 3; grid-template-rows: minmax(0, 1fr); }
  .tl-photos button { position: relative; display: block; width: 100%; height: 100%; min-width: 0; min-height: 0; padding: 0; border: 0; border-radius: 0; overflow: hidden; background: var(--surface); cursor: zoom-in; }
  .tl-photos.n1 { aspect-ratio: var(--lead, 1); }
  .tl-photos.n2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .tl-photos.n3 { grid-template: repeat(2, minmax(0, 1fr)) / minmax(0, 3fr) minmax(0, 2fr); }
  .tl-photos.n4 { grid-template: repeat(3, minmax(0, 1fr)) / minmax(0, 5fr) minmax(0, 2fr); }
  .tl-photos.n3 button:first-child, .tl-photos.n4 button:first-child { grid-row: 1 / -1; }
  .tl-photos button:focus-visible { outline: 3px solid var(--sp-primary); outline-offset: -3px; }
  /* A second ring inside the first, so it shows on a photo of any colour. */
  .tl-photos button:focus-visible::after { content: ""; position: absolute; inset: 0; box-shadow: inset 0 0 0 3px var(--sp-primary), inset 0 0 0 5px var(--ha-card-background, var(--sp-card)); }
  .tl-photos sp-care-photo { transition: transform .3s cubic-bezier(.2, 0, 0, 1); }
  @media (hover: hover) { .tl-photos button:hover sp-care-photo { transform: scale(1.025); } }
  .tl-photos.sprouting button.fresh { animation: sp-sprout-in .5s cubic-bezier(.2, .9, .3, 1.3) backwards; animation-delay: calc(var(--i, 0) * 110ms); }
  .tl-body { display: flex; flex-direction: column; gap: 4px; min-width: 0; padding: 10px 14px 14px; }

  /* What the entry is: its plant, its kind, and what was used. */
  .tl-line { display: flex; flex-wrap: wrap; align-items: center; column-gap: 10px; min-width: 0; min-height: 32px; }
  .tl-top { display: flex; align-items: flex-start; justify-content: space-between; margin-inline-end: -10px; }
  .tl-top .tl-line { flex: 1; }
  .tl-top .icon-btn { flex: none; margin-block: -4px; }
  .tl-title { min-width: 0; font-size: 15px; font-weight: 500; line-height: 20px; overflow-wrap: anywhere; }
  .tl-sub { margin: 0; font-size: 14px; line-height: 20px; color: var(--soft, var(--sp-text-secondary)); overflow-wrap: anywhere; }
  .tl-line time { font-size: 13px; color: var(--soft, var(--sp-text-secondary)); font-variant-numeric: tabular-nums; }
  .tl-note { margin: 0; max-width: 68ch; font-size: 14px; line-height: 1.45; white-space: pre-line; overflow-wrap: anywhere; }
  .tl-card .tl-note { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }

  /* Entries without photos: one line, and the note below it. */
  .tl-row { min-height: 40px; }
  .tl-row .tl-main { padding: 4px 0; }
  .tl-row .tl-line { min-height: 32px; }
  /* A new pot or a cut changes the plant: a little more weight than the rest. */
  .tl-entry.major .tl-main { width: fit-content; max-width: 100%; box-sizing: border-box; padding: 6px 16px 8px 14px; background: color-mix(in srgb, var(--kc) 9%, var(--ha-card-background, var(--sp-card))); border-radius: var(--ha-card-border-radius, 12px); }
  .tl-entry.major:not(:first-child) { margin-top: 4px; }
  .tl-slim { --dot: 28px; --glyph: 16px; --fill: 14%; }
  .tl-slim .tl-title { font-size: 14px; font-weight: 400; }
  .tl-slim .tl-sub { font-size: 13px; }

  /* Wider than a phone, each month reads the same way: its photos in an even
     grid, then everything else, date by date, on the line. */
  .tl.wide .tl-month, .tl-tail > * { max-width: 1240px; margin-inline: auto; }
  .tl.wide .tl-month { padding-bottom: 40px; }
  .tl.wide .tl-month:last-child { padding-bottom: 0; }
  .tl-grid, .tl-lines { list-style: none; margin: 0; padding: 0; }
  .tl-grid { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 24px 20px; }
  .tl-grid + .tl-lines { margin-top: 20px; }
  .tl.wide .tl-grid .tl-entry { padding: 0; margin: 0; }
  .tl-grid .tl-card { --tint: 16%; height: 100%; }
  .tl-grid .tl-photos { aspect-ratio: 4 / 3; }
  .tl-grid .tl-body { padding: 8px 16px 14px; gap: 0; }
  .tl-cap { display: flex; align-items: center; gap: 8px; min-width: 0; min-height: 36px; }
  .tl-cap .tl-who { flex: 1; }
  .tl-cap .tl-day-h { flex: none; color: var(--soft); font-weight: 400; }
  .tl-cap .tl-age { color: inherit; }
  .tl-cap.dated .tl-day-h { flex: 1; min-width: 0; font-size: 15px; font-weight: 500; color: var(--sp-text); }
  .tl-cap.dated .tl-age { font-size: 13px; font-weight: 400; color: var(--soft); }
  .tl-cap .icon-btn { flex: none; margin-block: -4px; margin-inline: -4px -10px; }
  .tl-grid .tl-text { margin: 0; font-size: 14px; line-height: 20px; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere; }
  .tl-text .what { color: var(--soft); }
  .tl-lines { display: flex; flex-direction: column; gap: 4px; }
  .tl.wide .tl-lines .tl-row { --dot: 32px; --glyph: 17px; --fill: 18%; display: grid; grid-template-columns: 128px minmax(0, 1fr); align-items: start; margin: 0; }
  .tl-lines .tl-day-h { display: flex; align-items: center; min-height: 40px; font-weight: 400; }
  .tl-lines .tl-row .tl-main { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 10px; width: auto; min-width: 0; margin: 0; padding: 4px 0; background: none; }
  .tl-lines .tl-note { line-height: 32px; }
  .tl-lines .tl-slim .tl-title { font-size: 15px; }
  .tl-loading { margin: 0; color: var(--sp-text-secondary); }
  @media (prefers-reduced-motion: reduce) {
    .tl-photos sp-care-photo { transition: none; }
    .tl-photos button:hover sp-care-photo { transform: none; }
    .tl-entry.flash .tl-card, .tl-entry.flash .tl-main, .tl-photos.sprouting button.fresh { animation: none; }
    .tl-entry.flash .tl-card, .tl-entry.flash .tl-main { box-shadow: 0 0 0 3px var(--sp-primary); }
  }
`;

export interface TimelineOptions {
  l: Localizer;
  hass: HomeAssistantLike | undefined;
  plantId: string;
  // The plant of an entry, when the entries are of several plants.
  plantOf?: ((event: CareEvent) => string) | undefined;
  // What stands before the entry's kind, such as a button to its plant.
  header?: ((event: CareEvent) => TemplateResult) | undefined;
  // How a photo button names its entry; by default "Repotting on 5 Dec".
  photoEntry?: ((event: CareEvent) => string) | undefined;
  // The text of a row of plain waterings; by default "Watered 3×";
  // with it the row names the kind itself.
  waterings?: ((events: CareEvent[]) => string) | undefined;
  // The entries to show, newest first.
  events: readonly CareEvent[];
  // Days with rain or irrigation between them, and which plants they reached.
  water?: readonly WaterDay[] | undefined;
  waterPlants?: ((day: WaterDay) => string) | undefined;
  photos: CarePhotos;
  // The plant's acquisition date, for its age on each day.
  acquiredAt: string | null | undefined;
  // How an entry is named ("Repotting", a care task's name).
  title: (event: CareEvent) => string;
  onOpen: (event: CareEvent, photoId: string, trigger: HTMLElement) => void;
  // The entry's options menu; none on a read-only timeline.
  menu?: ((event: CareEvent) => TemplateResult) | undefined;
  // How many photos stand side by side; none for one column of entries.
  columns?: number | undefined;
  // On a wide screen the headings are years, not months: for one plant,
  // whose few photos then stand together.
  years?: boolean | undefined;
  // Older entries follow that aren't loaded yet.
  more?: boolean | undefined;
  // Whether plain waterings share a row; by default once the entries are of
  // more than one kind.
  fold?: boolean | undefined;
  // The level of the month headings; days are one level below.
  level: number;
  // An entry just saved, highlighted for a moment.
  flash?: string | null | undefined;
  // The photos just added to an entry, which sprout in once.
  sprouting?: { eventId: string | null; photos: ReadonlySet<string> } | undefined;
}

function noteOf(event: CareEvent): string {
  const { note, text } = event.payload;
  return typeof note === "string" && note.trim() ? note : typeof text === "string" && text.trim() ? text : "";
}

// Width to height of an entry's only photo as a phone shows it: close to the
// photo's own, without extremes that would leave no room for the text.
function leadRatio(o: TimelineOptions, id: string): number {
  const meta = o.photos[id];
  return Math.min(1.5, Math.max(0.9, meta && meta.w > 0 && meta.h > 0 ? meta.w / meta.h : 1));
}
// The copy that is sharp where the photo stands: the large one where it is
// drawn clearly larger than the 640 px one, the small one only in the small
// places of a collage.
function photoVariant(o: TimelineOptions, index: number, count: number): CarePhotoSize {
  if (count > 1) return index === 0 || count === 2 ? "thumb2x" : thumbnailSize();
  if (typeof window === "undefined") return "thumb2x";
  return Math.min(window.innerWidth, o.columns ? 400 : 480) * window.devicePixelRatio > (o.columns ? 560 : 960) ? "large" : "thumb2x";
}

function photoGrid(o: TimelineOptions, event: CareEvent, ids: readonly string[]): TemplateResult {
  const fresh = o.sprouting?.eventId === event.id ? ids.filter(id => o.sprouting!.photos.has(id)) : [];
  const entry = o.photoEntry?.(event) ?? entryText(o.l, event, o.title(event));
  const plantId = o.plantOf?.(event) ?? o.plantId;
  return html`<div class=${`tl-photos n${ids.length}${fresh.length ? " sprouting" : ""}`} style=${ids.length === 1 ? `--lead: ${leadRatio(o, ids[0]!).toFixed(3)}` : ""}>${repeat(ids, id => id, (id, index) => {
    const meta = o.photos[id];
    return html`<button type="button" class=${fresh.includes(id) ? "fresh" : ""} style=${`--i: ${Math.max(0, fresh.indexOf(id))}`} data-photo=${id}
      aria-label=${o.l.t("care_photos.open", { index: index + 1, count: ids.length, entry })} @click=${(e: Event) => o.onOpen(event, id, e.currentTarget as HTMLElement)}>
      <sp-care-photo .hass=${o.hass} .plantId=${plantId} .eventId=${event.id} .photoId=${id} .version=${meta?.v ?? ""} .thumbhash=${meta?.thumbhash ?? null} .variant=${photoVariant(o, index, ids.length)}></sp-care-photo></button>`;
  })}</div>`;
}

// Care that changes the plant itself.
const MAJOR: ReadonlySet<CareEvent["kind"]> = new Set(["repotting", "pruning"]);
const station = (kind: CareEvent["kind"]): TemplateResult => html`<span class="tl-ic"><ha-icon aria-hidden="true" .icon=${CARE_ICONS[kind]}></ha-icon></span>`;
const kindStyle = (kind: CareEvent["kind"]): string => `--kc: ${CARE_COLORS[kind]}`;

function entryRow(o: TimelineOptions, event: CareEvent, withTime: boolean, when?: TemplateResult): TemplateResult {
  const l = o.l;
  const note = noteOf(event); const ids = event.photos ?? [];
  const details = [...event.provenance === "sensor" ? [l.t("care.from_sensor")] : [], ...detailsOf(l, event)];
  const time = withTime ? html`<time datetime=${event.occurred_at}>${l.recordedTime(event.occurred_at)}</time>` : nothing;
  const menu = o.menu?.(event);
  const classes = ["tl-entry", ids.length ? "photo" : "tl-row", !ids.length && MAJOR.has(event.kind) ? "major" : "", !ids.length && isPlainWatering(event) ? "tl-slim" : "", o.flash === event.id ? "flash" : ""].filter(Boolean).join(" ");
  const header = o.header?.(event);
  const text = note ? html`<p class="tl-note">${note}</p>` : nothing;
  // On a wide timeline a note says for itself what it is; its name is only read out.
  const plain = !!o.columns && !!header && event.kind === "note" && !!note;
  const sub = [...header && !plain ? [o.title(event)] : [], ...details].join(" · ");
  const words = html`<div class="tl-line">${header ?? html`<span class="tl-title">${o.title(event)}</span>`}${plain ? html`<span class="sr-only">${o.title(event)}</span>` : nothing}${sub ? html`<p class="tl-sub">${sub}</p>` : nothing}${time}</div>`;
  const line = menu ? html`<div class="tl-top">${words}${menu}</div>` : words;
  if (!ids.length) {
    return html`<li class=${classes} style=${kindStyle(event.kind)} data-event=${event.id} data-kind=${event.kind} tabindex="-1">${station(event.kind)}${when ?? nothing}<div class="tl-main">${line}${text}</div></li>`;
  }
  const tone = photoTone(o.photos[ids[0]!]?.thumbhash);
  return html`<li class=${classes} style=${`${event.kind === "note" ? "" : `${kindStyle(event.kind)}; `}${tone ? `--tone: ${tone}` : ""}`} data-event=${event.id} data-kind=${event.kind} tabindex="-1">${station(event.kind)}
    <div class="tl-card">${photoGrid(o, event, ids)}<div class="tl-body">${line}${text}</div></div></li>`;
}

// A run holds nothing but plain waterings.
const runEvents = (item: TimelineRun): CareEvent[] => item.run.flatMap(d => d.rows.flatMap(r => r.type === "waterings" ? r.events : []));
function wateringsRow(o: TimelineOptions, events: CareEvent[], when?: TemplateResult): TemplateResult {
  const text = o.waterings?.(events) ?? o.l.tn(events.length, "timeline.watered_one", "timeline.watered_other");
  return html`<li class="tl-slim tl-row" style=${kindStyle("watering")} data-kind="watering">${station("watering")}${when ?? nothing}<div class="tl-main"><div class="tl-line"><span class="tl-title">${text}</span>${o.waterings ? html`<p class="tl-sub">${o.l.t("care_kind.watering")}</p>` : nothing}</div></div></li>`;
}

function waterRow(o: TimelineOptions, day: WaterDay, when?: TemplateResult): TemplateResult {
  const rain = day.kind === "rain";
  const sub = [...day.name ? [day.name] : [], ...day.long_run ? [o.l.t("irrigation.long")] : [], ...o.waterPlants ? [o.waterPlants(day)] : []].filter(Boolean).join(" · ");
  return html`<li class="tl-slim tl-row" style=${`--kc: ${rain ? "var(--sp-info)" : CARE_COLORS.watering}`} data-kind=${day.kind}><span class="tl-ic"><ha-icon aria-hidden="true" icon=${rain ? "mdi:weather-rainy" : "mdi:sprinkler-variant"}></ha-icon></span>${when ?? nothing}
    <div class="tl-main"><div class="tl-line"><span class="tl-title">${rain ? rainTitle(o.l, day) : irrigationTitle(o.l, day.runs, day.minutes ?? 0)}</span>${sub ? html`<p class="tl-sub">${sub}</p>` : nothing}</div></div></li>`;
}

function row(o: TimelineOptions, item: TimelineRow, withTime: boolean): TemplateResult {
  if (item.type === "water") return waterRow(o, item.day);
  return item.type === "waterings" ? wateringsRow(o, item.events) : entryRow(o, item.event, withTime);
}

function heading(level: number, cls: string, content: unknown): TemplateResult {
  return html`<div class=${cls} role="heading" aria-level=${String(level)}>${content}</div>`;
}

function dateText(o: TimelineOptions, text: string, date: string | null): TemplateResult {
  const age = date ? ageText(o.l, o.acquiredAt, date) : "";
  // "1 y 3 m" reads badly aloud; screen readers get the full words.
  return html`<span class="tl-date">${text}${age ? html`<span class="tl-age" aria-hidden="true"><span class="sep">&nbsp;· </span>${age}</span><span class="sr-only">, ${ageLabel(o.l, o.acquiredAt, date!)}</span>` : nothing}</span>`;
}

// Under its month the day needs no weekday.
const shortDay = (l: Localizer, date: string): string => l.calendar(date, { day: "numeric", month: "short" });

function dayHeading(o: TimelineOptions, item: TimelineDay | TimelineRun): TemplateResult {
  const run = isRun(item); const date = run ? item.run.length === 1 ? item.run[0]!.date : null : item.date;
  return heading(o.level + 1, "tl-day-h", dateText(o, run && !date ? rangeLabel(o.l, item) : (o.columns ? shortDay : dayLabel)(o.l, date!), date));
}

function day(o: TimelineOptions, item: TimelineDay | TimelineRun): TemplateResult {
  const rows = isRun(item) ? wateringsRow(o, runEvents(item))
    : item.rows.map(r => row(o, r, item.rows.length > 1));
  return html`<li class="tl-day">${dayHeading(o, item)}<ul class="tl-entries">${rows}</ul></li>`;
}

// An entry in the grid: its photos, whose it is and when, and what was done.
// On the page of one plant the date takes the place of its name.
function gridCard(o: TimelineOptions, event: CareEvent): TemplateResult {
  const ids = event.photos!; const header = o.header?.(event); const note = noteOf(event);
  const tone = photoTone(o.photos[ids[0]!]?.thumbhash);
  // A note says for itself what it is.
  const what = [...!(event.kind === "note" && note) ? [o.title(event)] : [], ...event.provenance === "sensor" ? [o.l.t("care.from_sensor")] : [], ...detailsOf(o.l, event)].join(" · ");
  const when = heading(o.level + 1, "tl-day-h", dateText(o, shortDay(o.l, event.local_date), event.local_date));
  return html`<li class=${`tl-entry photo${o.flash === event.id ? " flash" : ""}`} style=${tone ? `--tone: ${tone}` : ""} data-event=${event.id} data-kind=${event.kind} tabindex="-1">
    <div class="tl-card">${photoGrid(o, event, ids)}<div class="tl-body"><div class=${`tl-cap${header ? "" : " dated"}`}>${header ?? nothing}${when}${o.menu?.(event) ?? nothing}</div>
      ${what || note ? html`<p class="tl-text">${what ? html`<span class="what">${what}${note ? " · " : ""}</span>` : nothing}${note}</p>` : nothing}</div></div></li>`;
}

// A month cut off by the end of what is loaded shows its photos, which grow
// at their end; the entries below them wait until the month is complete, so
// nothing on the screen moves when it goes on. With no photo so far either, the
// month says that it is loading.
function parts(o: TimelineOptions, month: TimelineParts, complete: boolean): TemplateResult {
  if (!complete && !month.photos.length) return html`<p class="tl-loading">${o.l.t("timeline.loading")}</p>`;
  const small = complete ? month.small : [];
  return html`${month.photos.length ? html`<ol class="tl-grid" style=${`--cols: ${o.columns}`}>${repeat(month.photos, event => event.id, event => gridCard(o, event))}</ol>` : nothing}
    ${small.length ? html`<ol class="tl-lines">${small.map(item => isRun(item)
      ? wateringsRow(o, runEvents(item), dayHeading(o, item))
      : item.rows.map(r => r.type === "water" ? waterRow(o, r.day, dayHeading(o, item)) : r.type === "waterings" ? wateringsRow(o, r.events, dayHeading(o, item)) : entryRow(o, r.event, false, dayHeading(o, item))))}</ol>` : nothing}`;
}

// "December 2026" with the year apart, so it can stand back.
function monthText(label: string, year: string): unknown {
  return label.endsWith(` ${year}`) ? html`<span>${label.slice(0, -year.length - 1)}</span> <span class="tl-year">${year}</span>` : html`<span>${label}</span>`;
}

export function renderCareTimeline(o: TimelineOptions): TemplateResult {
  const section = (label: string, month: string, content: TemplateResult) => html`<section class="tl-month" aria-label=${label}>${heading(o.level, "tl-month-h", monthText(label, month.slice(0, 4)))}
      ${content}</section>`;
  if (o.columns) {
    const months = timelineParts(o.events, o.years ? "year" : "month", o.fold, o.water); const complete = (index: number) => !o.more || index < months.length - 1;
    return html`<div class="tl wide">${months.map((month, index) => section(o.years ? month.period : monthLabel(o.l, month.period), month.period, parts(o, month, complete(index))))}</div>`;
  }
  const months = groupTimeline(o.events, o.fold, o.water);
  return html`<div class="tl">${months.map(month => section(monthLabel(o.l, month.month), month.month, html`<ol class="tl-days">${month.days.map(item => day(o, item))}</ol>`))}</div>`;
}
