import type { Localizer } from "./localize.js";

export type TemperatureUnit = "°C" | "°F";

export function displayUnit(l: Localizer, unit: string): string {
  return unit === "°C" ? l.temperatureUnit : unit;
}

export function displayNumber(l: Localizer, value: number, unit: string): number {
  if (unit !== "°C" || l.temperatureUnit !== "°F") return value;
  const exact = value * 9 / 5 + 32;
  const whole = Math.round(exact);
  // Thresholds are stored in steps of 0.1 °C, so 51 °F is kept as 10.6 °C.
  // Show the whole number that value stands for, not 51.1.
  return Math.round((whole - 32) * 50 / 9) / 10 === value ? whole : Math.round(exact * 10) / 10;
}

// Keep editor drafts in the source unit. Rendering never writes a rounded
// value back, even when another field changes or HA switches unit systems.
export function displayField(l: Localizer, text: string, unit: string): string {
  // A care task's draft can hold a decimal comma.
  const value = Number(text.replace(",", "."));
  if (unit !== "°C" || l.temperatureUnit !== "°F" || !text.trim() || !Number.isFinite(value)) return text;
  return String(displayNumber(l, value, unit));
}

export function sourceField(l: Localizer, text: string, unit: string, original?: string): string {
  if (unit !== "°C" || l.temperatureUnit !== "°F" || !text.trim()) return text;
  const value = Number(text);
  if (!Number.isFinite(value)) return text;
  if (original && Number(displayField(l, original, unit)) === value) return original;
  // Leave the final rounding and bounds checks to the Celsius validators.
  return String(Number(((value - 32) * 5 / 9).toFixed(10)));
}

export function temperatureLimits(l: Localizer, soil: boolean) {
  const unit = l.temperatureUnit;
  const low = displayNumber(l, soil ? -20 : -40, "°C");
  const high = displayNumber(l, soil ? 60 : 80, "°C");
  // Differences scale without an offset.
  const scale = unit === "°F" ? 1.8 : 1;
  const decimal = (n: number) => l.number(n, { minimumFractionDigits: 1 }).replace("-", "−");
  return { unit, low: decimal(low), high: decimal(high), gap: decimal(0.5 * scale), stable: decimal(scale),
    min: l.number(low).replace("-", "−"), max: l.number(high) };
}
