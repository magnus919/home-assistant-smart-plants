// The care timeline: care entries along a rail, by month and by day, with
// larger photos than the care history's list. The plant page shows it for
// the "With photos" filter, the retired plant page read-only.
import { css, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { repeat } from "lit/directives/repeat.js";
import type { Localizer } from "../localize.js";
import { isMessageKey } from "../localize.js";
import { entryText, thumbnailSize } from "../care-photos.js";
import type { CareEvent, CarePhotos, HomeAssistantLike } from "../types.js";
import { ageText, dayLabel, groupTimeline, isRun, monthLabel, rangeLabel } from "../timeline-model.js";
import type { TimelineDay, TimelineRow, TimelineRun } from "../timeline-model.js";
import { CARE_ICONS, careDetails } from "./plant.js";
import "../components/sp-care-photo.js";

// The rail runs at 19 px with the day content 52 px in; 15 px and 44 px on
// a phone.
export const timelineStyles = css`
  .tl { padding: 0 16px 16px; --sp-tl-muted: color-mix(in srgb, var(--sp-text-secondary) 75%, var(--sp-text)); --sp-leaf: color-mix(in srgb, var(--sp-success) 75%, var(--sp-text)); --sp-leaf-wash: color-mix(in srgb, var(--sp-success) 14%, transparent); }
  /* Months are sections for their names, not cards. */
  .tl section.tl-month { margin: 0; padding: 0; border: 0; border-radius: 0; background: none; }
  .tl-month-h { position: sticky; top: var(--sp-timeline-sticky, 0px); z-index: 1; margin: 0; padding: 12px 0 8px; background: var(--ha-card-background, var(--sp-card));
    font-size: 13px; font-weight: 500; letter-spacing: .06em; text-transform: uppercase; color: var(--sp-text-secondary); }
  .tl-days, .tl-entries { list-style: none; margin: 0; padding: 0; }
  .tl-days { position: relative; }
  .tl-days::before { content: ""; position: absolute; left: 19px; top: 0; bottom: 0; width: 2px; border-radius: 1px; background: color-mix(in srgb, var(--sp-leaf) 45%, var(--divider-color, #e0e0e0)); }
  .tl-month:last-child .tl-days::before { bottom: 24px; }
  .tl-day { position: relative; padding: 0 0 14px 52px; }
  .tl-day-h { display: flex; align-items: center; min-height: 28px; margin: 0 0 6px; font-size: 13px; font-weight: 500; }
  .tl-day-h::before { content: ""; position: absolute; left: 15px; top: 9px; box-sizing: border-box; width: 10px; height: 10px; border-radius: 50%;
    background: var(--ha-card-background, var(--sp-card)); border: 3px solid var(--sp-leaf); }
  .tl-date { display: inline-flex; align-items: center; flex-wrap: wrap; padding: 2px 10px; border-radius: 12px; background: var(--sp-leaf-wash); color: color-mix(in srgb, var(--sp-success) 55%, var(--sp-text)); }
  .tl-age { font-weight: 400; }
  .tl-entries { display: grid; gap: 8px; }
  .tl-entry { position: relative; padding: 12px 14px; border-radius: 12px; background: color-mix(in srgb, var(--sp-text) 5%, transparent); min-width: 0; }
  .tl-entry.menu { padding-inline-end: 4px; }
  .tl-entry:focus { outline: none; }
  .tl-entry:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  .tl-entry.flash { animation: sp-tl-flash 2s ease-out; }
  @keyframes sp-tl-flash { 0%, 35% { background: color-mix(in srgb, var(--sp-primary) 16%, transparent); box-shadow: inset 4px 0 0 var(--sp-primary); } }
  .tl-eh { display: flex; align-items: center; gap: 8px; min-height: 24px; }
  .tl-entry.menu .tl-eh { margin-block: -8px; min-height: 40px; }
  .tl-eh ha-icon { --mdc-icon-size: 18px; flex: none; color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  .tl-title { flex: 1 1 auto; min-width: 0; font-weight: 500; overflow-wrap: anywhere; }
  .tl-eh time { flex: none; font-size: 13px; color: var(--sp-tl-muted); font-variant-numeric: tabular-nums; }
  .tl-sub { margin: 2px 0 0; font-size: 13px; color: var(--sp-tl-muted); overflow-wrap: anywhere; }
  .tl-note { margin: 6px 0 0; white-space: pre-line; overflow-wrap: anywhere; }
  .tl-entry.menu .tl-sub, .tl-entry.menu .tl-note, .tl-entry.menu .tl-photos { margin-inline-end: 10px; }
  .tl-slim { display: flex; align-items: center; gap: 8px; min-height: 32px; padding: 2px 4px; font-size: 13px; color: var(--sp-text-secondary); }
  .tl-slim ha-icon { --mdc-icon-size: 18px; flex: none; color: color-mix(in srgb, var(--sp-primary) 60%, var(--sp-text)); }
  .tl-photos { display: grid; gap: 6px; margin-top: 10px; grid-template-columns: repeat(var(--n, 2), minmax(0, 120px)); }
  .tl-photos.n1 { grid-template-columns: minmax(0, 180px); }
  .tl-photos button { position: relative; display: block; width: 100%; aspect-ratio: 1; padding: 0; border: 0; border-radius: 10px; overflow: hidden; background: var(--sp-leaf-wash); cursor: zoom-in; min-width: 0; }
  .tl-photos button:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: 2px; }
  .tl-photos sp-care-photo { border-radius: inherit; transition: transform .25s ease; }
  @media (hover: hover) { .tl-photos button:hover sp-care-photo { transform: scale(1.03); } }
  .tl-photos.sprouting button.fresh { animation: sp-sprout-in .5s cubic-bezier(.2, .9, .3, 1.3) backwards; animation-delay: calc(var(--i, 0) * 110ms); }
  /* The card's heading and chips keep 16 px on a phone too; the timeline
     lines up with them. */
  @media (max-width: 600px) {
    .tl-days::before { left: 15px; }
    .tl-day { padding-left: 44px; }
    .tl-day-h::before { left: 11px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .tl-photos sp-care-photo { transition: none; }
    .tl-photos button:hover sp-care-photo { transform: none; }
    .tl-entry.flash, .tl-photos.sprouting button.fresh { animation: none; }
    .tl-entry.flash { box-shadow: inset 4px 0 0 var(--sp-primary); }
  }
`;

export interface TimelineOptions {
  l: Localizer;
  hass: HomeAssistantLike | undefined;
  plantId: string;
  // The entries to show, newest first.
  events: readonly CareEvent[];
  photos: CarePhotos;
  // The plant's acquisition date, for its age on each day.
  acquiredAt: string | null | undefined;
  // How an entry is named ("Repotting", a care task's name).
  title: (event: CareEvent) => string;
  onOpen: (event: CareEvent, photoId: string, trigger: HTMLElement) => void;
  // The entry's options menu; none on a read-only timeline.
  menu?: ((event: CareEvent) => TemplateResult) | undefined;
  // The level of the month headings; days are one level below.
  level: number;
  // An entry just saved, highlighted for a moment.
  flash?: string | null | undefined;
  // The photos just added to an entry, which sprout in once.
  sprouting?: { eventId: string | null; photos: ReadonlySet<string> } | undefined;
}

const fieldLabel = (l: Localizer) => (key: string) => { const k = `care_field.${key}`; return isMessageKey(k) ? l.t(k) : key; };

function noteOf(event: CareEvent): string {
  const { note, text } = event.payload;
  return typeof note === "string" && note.trim() ? note : typeof text === "string" && text.trim() ? text : "";
}

function photoGrid(o: TimelineOptions, event: CareEvent): TemplateResult | typeof nothing {
  const ids = event.photos ?? [];
  if (!ids.length) return nothing;
  const fresh = o.sprouting?.eventId === event.id ? ids.filter(id => o.sprouting!.photos.has(id)) : [];
  const entry = entryText(o.l, event, o.title(event));
  const variant = thumbnailSize();
  return html`<div class=${`tl-photos n${Math.min(ids.length, 4)}${fresh.length ? " sprouting" : ""}`} style=${`--n: ${ids.length}`}>${repeat(ids, id => id, (id, index) => {
    const meta = o.photos[id];
    return html`<button type="button" class=${fresh.includes(id) ? "fresh" : ""} style=${`--i: ${Math.max(0, fresh.indexOf(id))}`} data-photo=${id}
      aria-label=${o.l.t("care_photos.open", { index: index + 1, count: ids.length, entry })} @click=${(e: Event) => o.onOpen(event, id, e.currentTarget as HTMLElement)}>
      <sp-care-photo .hass=${o.hass} .plantId=${o.plantId} .eventId=${event.id} .photoId=${id} .version=${meta?.v ?? ""} .thumbhash=${meta?.thumbhash ?? null} .variant=${variant}></sp-care-photo></button>`;
  })}</div>`;
}

function entryRow(o: TimelineOptions, event: CareEvent, withTime: boolean): TemplateResult {
  const l = o.l;
  const note = noteOf(event);
  const details = [...event.provenance === "sensor" ? [l.t("care.from_sensor")] : [],
    ...careDetails(l, { ...event, payload: { ...event.payload, note: null, text: null } }, fieldLabel(l))];
  const time = withTime ? html`<time datetime=${event.occurred_at}>${l.recordedTime(event.occurred_at)}</time>` : nothing;
  const menu = o.menu?.(event);
  const classes = ["tl-entry", menu ? "menu" : "", o.flash === event.id ? "flash" : ""].filter(Boolean).join(" ");
  return html`<li class=${classes} data-event=${event.id} tabindex="-1">
    <div class="tl-eh"><ha-icon aria-hidden="true" .icon=${CARE_ICONS[event.kind]}></ha-icon><span class="tl-title">${o.title(event)}</span>${time}${menu ?? nothing}</div>
    ${details.length ? html`<p class="tl-sub">${details.join(" · ")}</p>` : nothing}
    ${note ? html`<p class="tl-note">${note}</p>` : nothing}
    ${photoGrid(o, event)}</li>`;
}

function wateringsRow(l: Localizer, count: number): TemplateResult {
  return html`<li class="tl-slim"><ha-icon aria-hidden="true" .icon=${CARE_ICONS.watering}></ha-icon><span>${l.tn(count, "timeline.watered_one", "timeline.watered_other")}</span></li>`;
}

function row(o: TimelineOptions, item: TimelineRow, withTime: boolean): TemplateResult {
  return item.type === "waterings" ? wateringsRow(o.l, item.events.length) : entryRow(o, item.event, withTime);
}

function heading(level: number, cls: string, content: unknown): TemplateResult {
  return html`<div class=${cls} role="heading" aria-level=${String(level)}>${content}</div>`;
}

function dateChip(o: TimelineOptions, text: string, date: string | null): TemplateResult {
  const age = date ? ageText(o.l, o.acquiredAt, date) : "";
  return html`<span class="tl-date">${text}${age ? html`<span class="tl-age">&nbsp;· ${age}</span>` : nothing}</span>`;
}

function day(o: TimelineOptions, item: TimelineDay | TimelineRun): TemplateResult {
  if (isRun(item)) {
    const count = item.run.reduce((n, d) => n + d.rows.reduce((m, r) => m + (r.type === "waterings" ? r.events.length : 1), 0), 0);
    return html`<li class="tl-day">${heading(o.level + 1, "tl-day-h", dateChip(o, rangeLabel(o.l, item), item.run.length === 1 ? item.run[0]!.date : null))}
      <ul class="tl-entries">${wateringsRow(o.l, count)}</ul></li>`;
  }
  const withTime = item.rows.length > 1;
  return html`<li class="tl-day">${heading(o.level + 1, "tl-day-h", dateChip(o, dayLabel(o.l, item.date), item.date))}
    <ul class="tl-entries">${item.rows.map(r => row(o, r, withTime))}</ul></li>`;
}

export function renderCareTimeline(o: TimelineOptions): TemplateResult {
  const months = groupTimeline(o.events);
  return html`<div class="tl">${months.map(month => {
    const label = monthLabel(o.l, month.month);
    return html`<section class="tl-month" aria-label=${label}>${heading(o.level, "tl-month-h", label)}
      <ol class="tl-days">${month.days.map(item => day(o, item))}</ol></section>`;
  })}</div>`;
}
