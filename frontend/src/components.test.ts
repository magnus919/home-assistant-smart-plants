import { afterEach, describe, expect, it } from "vitest";
import "./components/index.js";
import { createLocalizer } from "./localize.js";
import type { LitElement } from "lit";

const de = createLocalizer({ language: "de" });

type ComponentTag = "sp-status-chip" | "sp-moisture-bar" | "sp-reading-chip" | "sp-plant-avatar" | "sp-empty-state" | "sp-history-chart";
async function mount<K extends ComponentTag>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}): Promise<HTMLElementTagNameMap[K]> {
  const element = document.createElement(tag);
  Object.assign(element, props);
  document.body.append(element);
  await element.updateComplete;
  return element;
}
const text = (element: LitElement) => element.shadowRoot!.textContent!.replace(/\s+/g, " ").trim();
const icon = (element: LitElement) => element.shadowRoot!.querySelector("ha-icon") as (HTMLElement & { icon?: string }) | null;

afterEach(() => { document.body.replaceChildren(); });

describe("sp-status-chip", () => {
  it("shows icon and text for the status", async () => {
    const chip = await mount("sp-status-chip", { status: "needs_water" });
    expect(text(chip)).toBe("Needs water");
    expect(icon(chip)?.icon).toBe("mdi:water-alert");
    expect(icon(chip)?.getAttribute("aria-hidden")).toBe("true");
    expect(chip.getAttribute("status")).toBe("needs_water");
    expect(chip.style.getPropertyValue("--sp-status")).toBe("var(--sp-warning)");
  });
  it("names a specific problem and counts further issues for screen readers", async () => {
    const chip = await mount("sp-status-chip", { status: "problem", label: "Too little light", more: 1 });
    expect(chip.shadowRoot!.querySelector(".label")!.textContent).toBe("Too little light");
    expect(chip.shadowRoot!.querySelector("[aria-hidden='true']:not(ha-icon)")!.textContent).toBe("+1");
    expect(chip.shadowRoot!.querySelector(".sr-only")!.textContent).toBe("and 1 more");
  });
  it("mutes the grey statuses and localizes labels", async () => {
    const chip = await mount("sp-status-chip", { status: "stale", l: de });
    expect(text(chip)).toBe("Keine aktuellen Daten");
    expect(chip.hasAttribute("muted")).toBe(true);
    chip.status = "healthy"; await chip.updateComplete;
    expect(chip.hasAttribute("muted")).toBe(false);
    expect(text(chip)).toBe("Gesund");
  });
});

describe("sp-moisture-bar", () => {
  it("draws the target band, target tick and value with a sentence label", async () => {
    const bar = await mount("sp-moisture-bar", { value: 34, range: { min: 60, target: 70, max: 85 }, state: "low" });
    const track = bar.shadowRoot!.querySelector(".track")!;
    expect(track.getAttribute("role")).toBe("img");
    expect(track.getAttribute("aria-label")).toBe("Soil moisture 34%, target range 60–85%");
    expect((bar.shadowRoot!.querySelector(".band") as HTMLElement).style.left).toBe("60%");
    expect((bar.shadowRoot!.querySelector(".band") as HTMLElement).style.width).toBe("25%");
    expect((bar.shadowRoot!.querySelector(".tick") as HTMLElement).style.left).toBe("70%");
    expect(bar.shadowRoot!.querySelector(".dot")!.classList.contains("low")).toBe(true);
    expect(text(bar)).toContain("Target 60–85%");
    expect(text(bar)).toContain("Dry");
  });
  it("greys out a stale reading and shows its age", async () => {
    const bar = await mount("sp-moisture-bar", { value: 31, range: { min: 15, target: 25, max: 60 }, state: "stale", lastReported: "2026-09-28T03:00:00Z", now: Date.parse("2026-09-28T12:00:00Z") });
    expect(bar.hasAttribute("dimmed")).toBe(true);
    expect(text(bar)).toContain("Last update 9 hours ago");
  });
  it("handles a missing value and a missing range", async () => {
    const bar = await mount("sp-moisture-bar", { value: null, range: null, state: "unavailable" });
    expect(bar.shadowRoot!.querySelector(".track")!.getAttribute("aria-label")).toBe("Soil moisture has no current value");
    expect(bar.shadowRoot!.querySelector(".dot")).toBeNull();
    expect(bar.shadowRoot!.querySelector(".band")).toBeNull();
  });
  it("keeps the dot inside the track at the extremes", async () => {
    const bar = await mount("sp-moisture-bar", { value: 100, range: { min: 30, target: 45, max: 60 } });
    expect((bar.shadowRoot!.querySelector(".dot") as HTMLElement).style.left).toBe("98%");
  });
  it("localizes the label", async () => {
    const bar = await mount("sp-moisture-bar", { value: 34, range: { min: 60, target: 70, max: 85 }, l: de });
    expect(bar.shadowRoot!.querySelector(".track")!.getAttribute("aria-label")).toBe("Bodenfeuchte 34 %, Zielbereich 60–85 %");
  });
});

describe("sp-reading-chip", () => {
  it("shows the value with the role icon and names the role for screen readers", async () => {
    const chip = await mount("sp-reading-chip", { role: "temperature", value: 22.4, unit: "°C", range: { min: 18, max: 28 } });
    expect(text(chip)).toBe("Temperature 22.4 °C");
    expect(icon(chip)?.icon).toBe("mdi:thermometer");
    expect(chip.shadowRoot!.querySelector(".chip")!.getAttribute("title")).toBe("Temperature: 18–28 °C");
  });
  it("marks an out-of-range reading", async () => {
    const chip = await mount("sp-reading-chip", { role: "illuminance", value: 120, unit: "lx", state: "low", range: { min: 500, max: null } });
    expect(chip.getAttribute("state")).toBe("low");
    expect(text(chip)).toContain("outside the target At least 500 lx");
  });
  it("marks a stale reading and a missing value", async () => {
    const chip = await mount("sp-reading-chip", { role: "battery", value: null, unit: "%", state: "stale" });
    expect(text(chip)).toContain("No value");
    expect(text(chip)).toContain("not updating");
  });
});

describe("sp-plant-avatar", () => {
  it("shows the photo with a descriptive alt text", async () => {
    const avatar = await mount("sp-plant-avatar", { src: "blob:photo", name: "Basil" });
    const img = avatar.shadowRoot!.querySelector("img")!;
    expect(img.getAttribute("src")).toBe("blob:photo");
    expect(img.getAttribute("alt")).toBe("Photo of Basil");
  });
  it("reports a photo that cannot be displayed", async () => {
    const avatar = await mount("sp-plant-avatar", { src: "blob:broken", name: "Basil" });
    let fired = 0; document.body.addEventListener("photo-error", () => fired++);
    avatar.shadowRoot!.querySelector("img")!.dispatchEvent(new Event("error"));
    expect(fired).toBe(1);
  });
  it("falls back to a decorative plant icon", async () => {
    const avatar = await mount("sp-plant-avatar", { name: "Aloe", size: "large" });
    expect(avatar.shadowRoot!.querySelector("img")).toBeNull();
    expect(icon(avatar)?.getAttribute("icon")).toBe("mdi:sprout");
    expect(icon(avatar)?.getAttribute("aria-hidden")).toBe("true");
    expect(avatar.getAttribute("size")).toBe("large");
  });
});

describe("sp-empty-state", () => {
  it("renders heading, text and actions", async () => {
    const empty = await mount("sp-empty-state", { heading: "No plants yet" });
    empty.innerHTML = `Add a plant.<button slot="actions">Add plant</button>`;
    await empty.updateComplete;
    expect(empty.shadowRoot!.querySelector("h2")!.textContent).toBe("No plants yet");
    const slots = [...empty.shadowRoot!.querySelectorAll("slot")];
    expect(slots.map(slot => slot.name)).toEqual(["", "actions"]);
    expect(empty.shadowRoot!.querySelector(".art")!.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("sp-history-chart", () => {
  const HOUR = 3_600_000;
  const end = Date.parse("2026-09-28T12:00:00Z");
  const at = (hoursAgo: number, mean: number, spread = 1) => ({ t: end - hoursAgo * HOUR, mean, min: mean - spread, max: mean + spread });
  const points = [at(30, 50), at(29, 49), at(28, 48), at(10, 66), at(9, 65), at(8, 64)];
  const props = { points, start: end - 48 * HOUR, end, periodMs: HOUR, unit: "%", band: { min: 30, max: 70, target: 45 }, markers: [{ t: end - 11 * HOUR, group: "watering" }, { t: end - 100 * HOUR, group: "watering" }, { t: end - 20 * HOUR, group: "pest_control" }, { t: end - 5 * HOUR, group: "unknown" }],
    markerGroups: [{ key: "watering", label: "Watering logged", color: "blue" }, { key: "pest_control", label: "Pest control logged", color: "red" }, { key: "pruning", label: "Pruning logged", color: "teal" }],
    summary: "Soil moisture, last 7 days", bandLabel: "Target: 30–70%" };

  it("draws the line with gaps, the target band and markers inside the time range", async () => {
    const chart = await mount("sp-history-chart", props);
    const root = chart.shadowRoot!;
    expect(root.querySelector("svg")!.getAttribute("role")).toBe("img");
    expect(root.querySelector("svg")!.getAttribute("aria-label")).toBe("Soil moisture, last 7 days");
    expect(root.querySelectorAll("path.line")).toHaveLength(2);
    expect(root.querySelectorAll("path.spread")).toHaveLength(2);
    expect(root.querySelectorAll("rect.band")).toHaveLength(1);
    expect(root.querySelectorAll("line.limit")).toHaveLength(3);
    // Only markers inside the range and of a listed group, each in its group's colour.
    const markers = [...root.querySelectorAll<SVGLineElement>("line.marker")];
    expect(markers.map(marker => marker.style.stroke)).toEqual(["blue", "red"]);
    expect([...root.querySelectorAll("svg g title")].map(title => title.textContent)).toEqual([expect.stringMatching(/^Watering logged: /), expect.stringMatching(/^Pest control logged: /)]);
    expect(text(chart)).toContain("Target: 30–70%");
    expect(text(chart)).toContain("Watering logged");
    expect(text(chart)).toContain("Pest control logged");
    expect(text(chart)).not.toContain("Pruning logged");
    expect(text(chart)).toContain("Lowest to highest value");
  });
  it("reads out a point from the keyboard slider and clears it on blur", async () => {
    const chart = await mount("sp-history-chart", props);
    const slider = chart.shadowRoot!.querySelector<HTMLInputElement>("input[type=range]")!;
    expect(slider.getAttribute("aria-label")).toBe("Point in time");
    expect(slider.max).toBe("5");
    expect(slider.getAttribute("aria-valuetext")).toMatch(/: 64% \(63–65%\)$/);
    slider.value = "0"; slider.dispatchEvent(new Event("input")); await chart.updateComplete;
    expect(slider.getAttribute("aria-valuetext")).toMatch(/: 50% \(49–51%\)$/);
    expect(chart.shadowRoot!.querySelector(".readout")!.textContent).toMatch(/: 50% \(49–51%\)$/);
    expect(chart.shadowRoot!.querySelectorAll(".cursor")).toHaveLength(1);
    slider.dispatchEvent(new Event("blur")); await chart.updateComplete;
    expect(chart.shadowRoot!.querySelectorAll(".cursor")).toHaveLength(0);
  });
  it("shows the axis and the readout in Home Assistant's temperature unit", async () => {
    const series = { ...props, points: [at(3, 10), at(2, 20), at(1, 15)], unit: "°C", band: null, markers: [], bandLabel: "" };
    const axis = (chart: LitElement) => [...chart.shadowRoot!.querySelectorAll("svg text[text-anchor=end]")].map(tick => Number(tick.textContent));
    const celsius = await mount("sp-history-chart", series);
    const fahrenheit = await mount("sp-history-chart", { ...series, l: createLocalizer({ config: { unit_system: { temperature: "°F" } } }) });
    expect(axis(celsius).length).toBeGreaterThan(1);
    expect(axis(fahrenheit)).toEqual(axis(celsius).map(tick => tick * 9 / 5 + 32));
    expect(fahrenheit.shadowRoot!.querySelector("input[type=range]")!.getAttribute("aria-valuetext")).toMatch(/: 59 °F \(57\.2–60\.8 °F\)$/);
  });
  it("keeps the readout when the panel re-renders with the same series", async () => {
    const chart = await mount("sp-history-chart", props);
    const slider = chart.shadowRoot!.querySelector<HTMLInputElement>("input[type=range]")!;
    slider.value = "1"; slider.dispatchEvent(new Event("input")); await chart.updateComplete;
    // A new array with a fresher live value, as every Home Assistant update hands over.
    chart.points = [...points.slice(0, -1), { ...at(8, 60), t: end - 7.5 * HOUR }]; chart.start = props.start + 1000; await chart.updateComplete;
    expect(chart.shadowRoot!.querySelector(".readout")!.textContent).toMatch(/: 49% \(48–50%\)$/);
    // Another range drops it.
    chart.periodMs = 24 * HOUR; await chart.updateComplete;
    expect(chart.shadowRoot!.querySelector(".readout")!.textContent).toBe("");
    slider.value = "1"; slider.dispatchEvent(new Event("input")); await chart.updateComplete;
    chart.points = points.slice(2); await chart.updateComplete;
    expect(chart.shadowRoot!.querySelector(".readout")!.textContent).toBe("");
  });
  it("pins a clicked point and offers the actions for it", async () => {
    const chart = await mount("sp-history-chart", { ...props, actions: [{ key: "watering", label: "Log watering at this time" }, { key: "care", label: "Log other care" }] });
    const root = chart.shadowRoot!;
    const svg = root.querySelector("svg")!;
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 600, height: 200, right: 600, bottom: 200, x: 0, y: 0, toJSON: () => ({}) });
    // 46 px padding left, 542 px for 48 hours: 10 hours ago sits near x = 475.
    const pointer = (type: string, clientX: number) => svg.dispatchEvent(new PointerEvent(type, { clientX, bubbles: true, composed: true }));
    const readout = () => root.querySelector(".readout")!.textContent!;
    const action = () => root.querySelector<HTMLButtonElement>("button.action");
    const labels = () => [...root.querySelectorAll("button.action")].map(button => button.textContent);
    pointer("pointermove", 475); await chart.updateComplete;
    expect(readout()).toMatch(/: 66% \(65–67%\)$/);
    expect(action()).toBeNull();
    pointer("pointerdown", 475); pointer("pointermove", 100); pointer("pointerleave", 0); await chart.updateComplete;
    expect(readout()).toMatch(/: 66% \(65–67%\)$/);
    expect(labels()).toEqual(["Log watering at this time", "Log other care"]);
    const fired: unknown[] = []; chart.addEventListener("point-action", e => fired.push((e as CustomEvent).detail));
    action()!.click(); await chart.updateComplete;
    expect(fired).toEqual([{ t: end - 10 * HOUR, key: "watering" }]);
    expect(action()).toBeNull();
    pointer("pointerdown", 475); await chart.updateComplete;
    root.querySelectorAll<HTMLButtonElement>("button.action")[1]!.click(); await chart.updateComplete;
    expect(fired[1]).toEqual({ t: end - 10 * HOUR, key: "care" });
    expect(action()).toBeNull();
    // A click on the pinned point, Escape or a click outside unpins it.
    pointer("pointerdown", 475); await chart.updateComplete;
    pointer("pointerdown", 475); await chart.updateComplete;
    expect(action()).toBeNull();
    pointer("pointerdown", 475); await chart.updateComplete;
    root.querySelector(".plot")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await chart.updateComplete;
    expect(action()).toBeNull();
    pointer("pointerdown", 475); await chart.updateComplete;
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); await chart.updateComplete;
    expect(action()).toBeNull();
  });
  it("pins the slider's point with Enter and keeps it while focus moves to the action", async () => {
    const chart = await mount("sp-history-chart", { ...props, actions: [{ key: "watering", label: "Log watering at this time" }] });
    const slider = chart.shadowRoot!.querySelector<HTMLInputElement>("input[type=range]")!;
    slider.value = "0"; slider.dispatchEvent(new Event("input"));
    slider.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); await chart.updateComplete;
    slider.dispatchEvent(new Event("blur")); await chart.updateComplete;
    expect(chart.shadowRoot!.querySelector(".readout")!.textContent).toMatch(/: 50% \(49–51%\)$/);
    expect(chart.shadowRoot!.querySelector("button.action")).not.toBeNull();
    const plain = await mount("sp-history-chart", props);
    const plainSlider = plain.shadowRoot!.querySelector<HTMLInputElement>("input[type=range]")!;
    plainSlider.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); await plain.updateComplete;
    expect(plain.shadowRoot!.querySelector(".readout")!.textContent).toMatch(/: 64% \(63–65%\)$/);
    expect(plain.shadowRoot!.querySelector("button.action")).toBeNull();
  });
  it("omits the spread and the slider when there is nothing to show", async () => {
    const flat = await mount("sp-history-chart", { ...props, points: [at(3, 21, 0), at(2, 21, 0)], unit: "°C", band: null, markers: [], bandLabel: "", l: de });
    expect(flat.shadowRoot!.querySelectorAll("path.spread")).toHaveLength(0);
    expect(flat.shadowRoot!.querySelectorAll("rect.band")).toHaveLength(0);
    expect(flat.shadowRoot!.querySelector("input")!.getAttribute("aria-label")).toBe("Zeitpunkt");
    expect(flat.shadowRoot!.querySelector("input")!.getAttribute("aria-valuetext")).toMatch(/: 21 °C$/);
    const empty = await mount("sp-history-chart", { ...props, points: [] });
    expect(empty.shadowRoot!.querySelector("input")).toBeNull();
    expect(empty.shadowRoot!.querySelectorAll("path.line")).toHaveLength(0);
  });
});
