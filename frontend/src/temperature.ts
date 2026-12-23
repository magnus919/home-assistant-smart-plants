import type { Localizer } from "./localize.js";

export type TemperatureUnit = "°C" | "°F";

export function displayUnit(l: Localizer, unit: string): string {
  return unit === "°C" ? l.temperatureUnit : unit;
}

export function displayNumber(l: Localizer, value: number, unit: string): number {
  return unit === "°C" && l.temperatureUnit === "°F" ? Math.round((value * 9 / 5 + 32) * 10) / 10 : value;
}

// Keep editor drafts in the source unit. Rendering never writes a rounded
// value back, even when another field changes or HA switches unit systems.
export function displayField(l: Localizer, text: string, unit: string): string {
  if (unit !== "°C" || l.temperatureUnit !== "°F" || !text.trim() || !Number.isFinite(Number(text))) return text;
  return String(displayNumber(l, Number(text), unit));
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
