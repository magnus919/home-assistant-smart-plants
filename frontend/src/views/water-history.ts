// Rain and irrigation in a plant's care history: a day with rain, a run or the
// runs of a day, several such days on one line, and wet soil nobody can
// explain, with the question what it was.
import { css, html, nothing } from "lit";
import type { TemplateResult } from "lit";
import { localDate } from "../care-plan.js";
import type { Localizer } from "../localize.js";
import { foldedDays, foldedSum, irrigationSum, irrigationTitle, rainTitle, runSoilText, soilText } from "../water-model.js";
import type { HistoryItem, IrrigationDay, IrrigationRun, RainDay, UnclearRise, WaterAnswer } from "../water-model.js";
import { localTime } from "../watering-rest.js";

export interface WaterRowOptions {
  l: Localizer;
  timeZone: string | undefined;
  busy: boolean;
  open: ReadonlySet<string>;
  onToggle: (id: string) => void;
  // The kinds of water that can reach the plant, offered as an answer.
  causes: readonly string[];
  onAnswer: (recordId: string, answer: WaterAnswer) => void;
  onHide: (recordIds: string[], kind: "rain" | "irrigation") => void;
}

const REASONS = ["after_rain", "light_rain", "no_data", "after_irrigation", "long_run", "no_irrigation_data"] as const;
const isReason = (reason: string): reason is typeof REASONS[number] => (REASONS as readonly string[]).includes(reason);

const MEDIUM = { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" } as const;
// "24. Dez. 2026", as the care entries around it show their day.
const dayText = (l: Localizer, date: string): string => new Intl.DateTimeFormat(l.language, MEDIUM).format(Date.parse(date));

function dayRow(options: WaterRowOptions, day: RainDay, id: string | null): TemplateResult {
  const { l, busy } = options;
  const soil = soilText(l, day.moisture_before, day.moisture_after);
  const parts = [...soil ? [soil] : [], ...day.late ? [l.t("rainfall.late")] : []];
  return html`<li class=${id ? "li" : "li water-part"} data-item=${id ?? nothing} tabindex=${id ? "-1" : nothing}>
    <span class="ic tonal" aria-hidden="true"><ha-icon icon="mdi:weather-rainy"></ha-icon></span>
    <span class="li-main"><span class="li-title">${rainTitle(l, day)}</span><span class="li-sub"><time datetime=${day.date}>${dayText(l, day.date)}</time>${parts.map(part => ` · ${part}`)}</span></span>
    <ha-dropdown @wa-select=${(e: CustomEvent<{ item: { value: string } }>) => {
      if (e.detail.item.value === "watering" && day.rise_id) options.onAnswer(day.rise_id, "watering");
      else if (e.detail.item.value === "hide") options.onHide(day.record_ids, "rain");
    }}>
      <button slot="trigger" type="button" class="icon-btn" ?disabled=${busy} aria-label=${l.t("rainfall.day_menu", { date: dayText(l, day.date) })}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
      ${day.rise_id ? html`<ha-dropdown-item value="watering" ?disabled=${busy}>${l.t("rainfall.was_watering")}<ha-icon slot="icon" icon="mdi:water"></ha-icon></ha-dropdown-item>` : nothing}
      <ha-dropdown-item value="hide" ?disabled=${busy}>${l.t("rainfall.hide")}<ha-icon slot="icon" icon="mdi:delete-outline"></ha-icon></ha-dropdown-item>
    </ha-dropdown></li>`;
}

const timeText = (options: Pick<WaterRowOptions, "l" | "timeZone">, at: string): string => options.l.recordedTime(`T${localTime(Date.parse(at), options.timeZone)}`);

// "Note: With fertilizer", as on the care entries around it.
const noteText = (l: Localizer, note: string): string => `${l.t("care_field.note")}: ${note}`;

function runRow(options: WaterRowOptions, day: IrrigationDay, run: IrrigationRun, id: string | null): TemplateResult {
  const { l, busy } = options;
  const when = `${dayText(l, day.date)}, ${timeText(options, run.start)}`;
  const soil = runSoilText(l, run);
  const parts = [
    ...day.name ? [day.name] : [], ...run.running ? [l.t("irrigation.running")] : [], ...run.long_run ? [l.t("irrigation.long")] : [], ...run.open_end ? [l.t("irrigation.open_end")] : [],
    ...soil ? [soil] : [], ...run.logged ? [l.t("irrigation.logged")] : [],
  ];
  return html`<li class=${id ? "li" : "li water-part"} data-item=${id ?? nothing} tabindex=${id ? "-1" : nothing}>
    <span class=${run.long_run ? "ic tone-water" : "ic tonal"} aria-hidden="true"><ha-icon icon="mdi:sprinkler-variant"></ha-icon></span>
    <span class="li-main"><span class="li-title">${irrigationTitle(l, 1, run.minutes ?? 0)}</span><span class="li-sub"><time datetime=${run.start}>${when}</time>${parts.map(part => ` · ${part}`)}${run.notes.map(note => html` · <span class="prose">${noteText(l, note)}</span>`)}</span></span>
    <ha-dropdown @wa-select=${(e: CustomEvent<{ item: { value: string } }>) => {
      if (e.detail.item.value === "watering") options.onAnswer(run.id, "watering");
      else if (e.detail.item.value === "hide") options.onHide([run.id], "irrigation");
    }}>
      <button slot="trigger" type="button" class="icon-btn" ?disabled=${busy} aria-label=${l.t("irrigation.run_menu", { when })}><ha-icon aria-hidden="true" icon="mdi:dots-vertical"></ha-icon></button>
      ${run.raised ? html`<ha-dropdown-item value="watering" ?disabled=${busy}>${l.t("rainfall.was_watering")}<ha-icon slot="icon" icon="mdi:water"></ha-icon></ha-dropdown-item>` : nothing}
      <ha-dropdown-item value="hide" ?disabled=${busy}>${l.t("irrigation.hide")}<ha-icon slot="icon" icon="mdi:delete-outline"></ha-icon></ha-dropdown-item>
    </ha-dropdown></li>`;
}

// A line that opens into the ones it sums up.
function foldRow(options: WaterRowOptions, id: string, row: { icon: string; title: string; sub: string; part: boolean }, content: () => unknown): TemplateResult {
  const open = options.open.has(id);
  return html`<li class=${row.part ? "li water-part water-fold" : "li water-fold"} data-item=${row.part ? nothing : id} tabindex=${row.part ? nothing : "-1"}>
    <span class="ic tonal" aria-hidden="true"><ha-icon .icon=${row.icon}></ha-icon></span>
    <span class="li-main"><span class="li-title">${row.title}</span><span class="li-sub">${row.sub}</span></span>
    <button type="button" class="icon-btn" aria-expanded=${open ? "true" : "false"} aria-label=${`${row.title}, ${row.sub}`} @click=${() => options.onToggle(id)}><ha-icon aria-hidden="true" .icon=${open ? "mdi:chevron-up" : "mdi:chevron-down"}></ha-icon></button></li>
    ${open ? content() : nothing}`;
}

function irrigationRow(options: WaterRowOptions, id: string, day: IrrigationDay, part: boolean): TemplateResult {
  const { l } = options;
  if (day.runs.length === 1) return runRow(options, day, day.runs[0]!, part ? null : id);
  // The soil after several runs is that after the last one.
  const soil = runSoilText(l, day.runs[0]!);
  const sub = [dayText(l, day.date), ...day.name ? [day.name] : [], ...day.runs.some(run => run.long_run) ? [l.t("irrigation.long")] : [], ...soil ? [soil] : [], ...day.runs.flatMap(run => run.notes).map(note => noteText(l, note))].join(" · ");
  return foldRow(options, id, { icon: "mdi:sprinkler-variant", title: irrigationSum(l, [day]), sub, part }, () => day.runs.map(run => runRow(options, day, run, null)));
}

function daysRow(options: WaterRowOptions, item: Extract<HistoryItem, { type: "days" }>): TemplateResult {
  const { l } = options; const parts = foldedDays(item.days, item.irrigation);
  const range = new Intl.DateTimeFormat(l.language, MEDIUM).formatRange(Date.parse(parts.at(-1)!.day.date), Date.parse(parts[0]!.day.date));
  return foldRow(options, item.id, { icon: item.days.length ? "mdi:weather-rainy" : "mdi:sprinkler-variant", title: foldedSum(l, item.days, item.irrigation), sub: range, part: false },
    () => parts.map(entry => entry.type === "rain" ? dayRow(options, entry.day, null) : irrigationRow(options, entry.id, entry.day, true)));
}

export interface UnclearRowOptions extends Pick<WaterRowOptions, "l" | "timeZone" | "busy" | "causes" | "onAnswer"> { plantName?: string }
export function unclearRow(options: UnclearRowOptions, id: string, rise: UnclearRise): TemplateResult {
  const { l, busy } = options;
  const at = `${dayText(l, localDate(rise.at, options.timeZone) ?? rise.date)}, ${l.recordedTime(`T${localTime(Date.parse(rise.at), options.timeZone)}`)}`;
  const soil = soilText(l, rise.moisture_before, rise.moisture_after);
  const parts = [...soil ? [soil] : [], ...isReason(rise.reason) ? [l.t(`rainfall.reason_${rise.reason}`)] : []];
  // On the list of all plants the plant is the title.
  const name = options.plantName;
  return html`<li class="li water-unclear" data-item=${id} tabindex="-1">
    <span class="ic tone-water" aria-hidden="true"><ha-icon icon="mdi:help-circle-outline"></ha-icon></span>
    <span class="li-main"><span class="li-title">${name ?? l.t("rainfall.unclear")}</span><span class="li-sub"><time datetime=${rise.at}>${at}</time>${parts.map(part => ` · ${part}`)}</span></span>
    <span class="answers" role="group" aria-label=${name ? `${name}: ${l.t("rainfall.what_was_it")}` : l.t("rainfall.what_was_it")}>${answersFor(rise.reason, options.causes).map(answer => html`<button type="button" class="btn tonal sm" ?disabled=${busy} @click=${() => options.onAnswer(rise.id, answer)}>${l.t(`rainfall.answer_${answer}`)}</button>`)}</span></li>`;
}

// What it can have been: rain or irrigation only where they can reach the plant.
export function answersFor(reason: string, causes: readonly string[]): WaterAnswer[] {
  const rain = causes.includes("rain") || ["after_rain", "light_rain", "no_data"].includes(reason);
  const irrigation = causes.includes("irrigation") || ["after_irrigation", "long_run", "no_irrigation_data"].includes(reason);
  return ["watering", ...rain ? ["rain" as const] : [], ...irrigation ? ["irrigation" as const] : [], "other"];
}

export function renderWaterRow(options: WaterRowOptions, item: Exclude<HistoryItem, { type: "care" }>): TemplateResult {
  switch (item.type) {
    case "rain": return dayRow(options, item.day, item.id);
    case "irrigation": return irrigationRow(options, item.id, item.day, false);
    case "days": return daysRow(options, item);
    case "unclear": return unclearRow(options, item.id, item.rise);
  }
}

// For the care history of a plant and the list of unclear rises.
export const waterHistoryStyles = css`
  .li.water-fold { position: relative; }
  /* The whole line opens the days. */
  .li.water-fold .icon-btn::after { content: ""; position: absolute; inset: 0; }
  .li.water-part { border-top: 0; }
  .li.water-part .ic { background: none; }
  .pd .li.water-unclear { grid-template-columns: 40px minmax(0, 1fr); }
  .water-unclear .answers { grid-column: 2; display: flex; flex-wrap: wrap; gap: 8px; }
  .pd .water-unclear .answers .btn.sm { position: relative; padding-inline: 12px; }
  .water-unclear .answers .btn.sm::after { content: ""; position: absolute; left: 0; right: 0; top: 50%; height: 44px; transform: translateY(-50%); }
`;
