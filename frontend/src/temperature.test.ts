import { expect, it } from "vitest";
import { createLocalizer, ENGLISH } from "./localize.js";
import { parseTemperatureStressField } from "./model.js";
import { displayField, sourceField, temperatureLimits } from "./temperature.js";
import { formatValue, formatRange } from "./status.js";

const f = createLocalizer({ config: { unit_system: { temperature: "°F" } } });

it("separates localized temperature preferences and preserves other units", () => {
  expect(formatValue(f, 10, "°C")).toBe("50 °F");
  expect(formatValue(ENGLISH, 10, "°C")).toBe("10 °C");
  expect(formatValue(f, 50, "°F")).toBe("50 °F");
  expect(formatRange(f, "temperature", { min: -20, max: 60, target: null }, "°C")).toBe("-4–140 °F");
  expect(temperatureLimits(f, false)).toMatchObject({ gap: "0.9", stable: "1.8", min: "−40", max: "176" });
});

it("retains exact originals, inherited blanks and edited values", () => {
  expect(displayField(f, "10.31", "°C")).toBe("50.6");
  expect(sourceField(f, "50.60", "°C", "10.31")).toBe("10.31");
  expect(sourceField(f, "", "°C", "10.31")).toBe("");
  expect(sourceField(f, "59", "°C", "10.31")).toBe("15");
  expect(displayField(ENGLISH, "15", "°C")).toBe("15");
});

it("shows a whole Fahrenheit threshold again after it was stored in steps of 0.1 °C", () => {
  for (let entered = -40; entered <= 176; entered++) {
    const stored = parseTemperatureStressField(sourceField(f, String(entered), "°C"));
    expect(displayField(f, String(stored), "°C")).toBe(String(entered));
  }
  // Values between the whole ones keep their decimal.
  expect(displayField(f, "10.3", "°C")).toBe("50.5");
});

it("reads a decimal comma left in a draft", () => {
  expect(displayField(f, "10,3", "°C")).toBe("50.5");
  expect(displayField(ENGLISH, "10,3", "°C")).toBe("10,3");
});

it("uses localized decimal separators for differences and signed bounds", () => {
  for (const language of ["de", "it"]) {
    const locale = createLocalizer({ language, config: { unit_system: { temperature: "°F" } } });
    const message = locale.t("threshold_error.soil_temperature_stress", temperatureLimits(locale, true));
    for (const part of ["0,9 °F", "1,8 °F", "−4,0", "140,0 °F"]) expect(message).toContain(part);
    expect(message).not.toContain("°C");
  }
});
