// What the Rain and irrigation page and its dialogs share.
import { css } from "lit";

export const waterStyles = css`
  :host { display: block; }
  .water-page { max-width: 760px; padding-bottom: 0; }
  .pd .water-empty { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 16px; }
  .water-empty p { font-size: 14px; color: var(--sp-text-secondary); }
  .pd button.source { width: 100%; margin: 0; padding: 12px 16px; border: 0; border-radius: inherit; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
  .pd button.source:hover { background: color-mix(in srgb, var(--sp-text) 4%, transparent); }
  .pd button.source:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: -2px; }
  /* Its text ends where the arrows below it end. */
  .pd .card-h > .btn.text.add { margin-inline-end: -14px; }
  .source .end { color: var(--sp-text-secondary); }
  /* The rows of the other cards move closer to their icon at this width. */
  @container plant (max-width: 700px) { .pd .water-empty { column-gap: 10px; } }
  @container plant (max-width: 480px) {
    .pd .water-empty { grid-template-columns: 40px minmax(0, 1fr); }
    .water-empty .btn { grid-column: 2; justify-self: start; }
  }

  dialog.water-dialog { width: min(480px, calc(100vw - 32px)); }
  .water-dialog .dialog-body { gap: 16px; }
  .water-dialog p { margin: 0; }
  .water-dialog h3 { margin: 0 0 8px; font-size: 14px; font-weight: 500; line-height: 1.4; }
  .water-dialog fieldset .check { margin: 8px 0 0; }
  .reached { margin: 0; padding: 0; list-style: none; border: 1px solid var(--divider-color, #e0e0e0); border-radius: 12px; }
  .reached li { display: flex; align-items: center; justify-content: space-between; gap: 8px 12px; min-height: 52px; margin: 0; padding: 6px 12px 6px 14px; }
  .reached li + li { border-top: 1px solid var(--divider-color, #e0e0e0); }
  .reached label { flex: 1; min-width: 0; font-size: 15px; overflow-wrap: anywhere; }
  .reached li.asks { flex-wrap: wrap; }
  .reached .asks > span { flex: 1 1 120px; min-width: 0; }
  .reached .asks b { display: block; font-size: 15px; font-weight: 400; }
  .water-dialog .reached .seg { flex: none; border: 1px solid var(--divider-color, #bdbdbd); border-radius: 8px; overflow: hidden; }
  .water-dialog .reached .seg button { flex: none; min-height: 40px; padding: 4px 12px; border: 0; border-radius: 0; background: transparent; font-size: 13px; color: var(--sp-text-secondary); }
  .water-dialog .reached .seg button + button { border-inline-start: 1px solid var(--divider-color, #bdbdbd); }
  .water-dialog .reached .seg button:focus-visible { outline: 2px solid var(--sp-primary); outline-offset: -2px; }
  .water-dialog .water-note { display: flex; align-items: flex-start; gap: 8px; font-size: 14px; line-height: 20px; }
  .water-note ha-icon { --mdc-icon-size: 20px; flex: none; height: 20px; color: var(--sp-text-secondary); }
`;

// Tab stays inside an open dialog.
export function trapWaterFocus(e: KeyboardEvent, root: ShadowRoot | null): void {
  if (e.key !== "Tab") return;
  const nodes = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>("button:not([disabled]),input:not([disabled]),select:not([disabled]),ha-entity-picker")];
  const first = nodes[0]; const last = nodes.at(-1); const active = root?.activeElement;
  if (e.shiftKey && (active === first || active?.matches("dialog h2"))) { e.preventDefault(); last?.focus(); }
  else if (!e.shiftKey && active === last) { e.preventDefault(); first?.focus(); }
}
