import { css } from "lit";

// Fallbacks match Home Assistant's default theme so components stay readable
// outside Home Assistant (tests, harness) and when a theme omits a variable.
export const themeFallbacks = css`
  :host {
    --sp-success: var(--success-color, #4caf50);
    --sp-warning: var(--warning-color, #ff9800);
    --sp-info: var(--info-color, #039be5);
    --sp-error: var(--error-color, #db4437);
    --sp-disabled: var(--disabled-text-color, #bdbdbd);
    --sp-text: var(--primary-text-color, #212121);
    --sp-text-secondary: var(--secondary-text-color, #727272);
    --sp-primary: var(--primary-color, #009ac7);
    --sp-card: var(--card-background-color, #fff);
    /* Care reminders have their own colour, apart from the watering palette. */
    --sp-care: var(--purple-color, #8f5bd1);
  }

  /* Home Assistant's icon lays its SVG out inline, so the line box makes the
     element a few pixels taller than the icon and the glyph sits low. As a
     flex container it is exactly the size of the icon. */
  ha-icon { display: inline-flex; }
`;

export const srOnly = css`
  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
`;

// Status colour variable for a theme colour name used by STATUS_META.
export function statusColorVar(themeVariable: string): string {
  switch (themeVariable) {
    case "--success-color": return "var(--sp-success)";
    case "--warning-color": return "var(--sp-warning)";
    case "--info-color": return "var(--sp-info)";
    case "--error-color": return "var(--sp-error)";
    default: return "var(--sp-disabled)";
  }
}

// Loading placeholders in the shape of the content they stand for, so the
// layout does not move when the data arrives. They pulse gently; with reduced
// motion they stay still.
export const skeletonStyles = css`
  .sk { display: block; background: color-mix(in srgb, var(--primary-text-color, #212121) 8%, transparent); border-radius: 6px;
    animation: sp-pulse 1.4s ease-in-out infinite alternate; }
  .sk.line { height: 12px; }
  .sk.round { border-radius: 50%; }
  @keyframes sp-pulse { from { opacity: 1; } to { opacity: .55; } }
  @media (prefers-reduced-motion: reduce) { .sk { animation: none; } }
`;

export const switchStyles = css`
  /* A native checkbox drawn like Home Assistant's own switch: a track with a
     thumb that slides to the end when on. It uses the same theme colours, so
     it follows light and dark themes. The input stays native so its label,
     description, Space key and focus ring work as for any checkbox. */
  input.switch {
    --track: var(--ha-switch-background-color, var(--ha-color-fill-disabled-quiet-resting, var(--secondary-background-color, #f3f3f3)));
    --edge: var(--ha-switch-border-color, var(--ha-color-border-neutral-normal, #989898));
    --thumb: var(--ha-switch-thumb-background-color, var(--ha-color-on-neutral-normal, #5e5e5e));
    appearance: none; -webkit-appearance: none; box-sizing: border-box; flex: none;
    width: 48px; height: 24px; min-height: 24px; margin: 0; border: 1px solid var(--edge); border-radius: 12px; cursor: pointer;
    background: radial-gradient(circle closest-side, var(--thumb) 8.5px, transparent 9px) no-repeat 0 50% / 22px 22px, var(--track);
    transition: background-position 150ms ease, background-color 150ms ease, border-color 150ms ease;
  }
  input.switch:checked {
    --track: var(--ha-switch-checked-background-color, var(--ha-color-fill-primary-normal-resting, #dff3fc));
    --edge: var(--ha-switch-checked-border-color, var(--ha-color-border-primary-loud, var(--primary-color, #009ac7)));
    --thumb: var(--ha-switch-checked-thumb-background-color, var(--ha-color-on-primary-normal, var(--primary-color, #009ac7)));
    background-position: 100% 50%, 0 0;
  }
  input.switch:dir(rtl) { background-position: 100% 50%, 0 0; }
  input.switch:checked:dir(rtl) { background-position: 0 50%, 0 0; }
  input.switch:disabled { opacity: var(--ha-switch-disabled-opacity, 0.3); cursor: not-allowed; }
  @media (prefers-reduced-motion: reduce) { input.switch { transition: none; } }
  @media (forced-colors: active) {
    input.switch { forced-color-adjust: none; --track: Canvas; --edge: CanvasText; --thumb: CanvasText; }
    input.switch:checked { --edge: Highlight; --thumb: Highlight; }
    input.switch:disabled { --edge: GrayText; --thumb: GrayText; opacity: 1; }
  }
`;
