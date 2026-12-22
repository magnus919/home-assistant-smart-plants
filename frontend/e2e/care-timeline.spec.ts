import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFile } from "node:fs/promises";

// The care timeline in the packaged artifact, with synthetic data: the With
// photos chip turns the care history into a timeline, its entries keep their
// options, and the viewer pages through every photo of the timeline.
interface TimelineHarness { unexpected: string[] }
type HarnessWindow = { __smartPlantsHarness: TimelineHarness };

const url = "/frontend/e2e/harness.html?seed&carephotos&timeline";
const harness = (page: Page) => page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness);
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const timeline = (page: Page) => page.locator("smart-plants-panel .care-history .tl");
const photoButtons = (page: Page) => timeline(page).getByRole("button", { name: /^Open photo / });

async function audit(page: Page, info: TestInfo, name: string) {
  const result = await new AxeBuilder({ page }).analyze();
  const path = info.outputPath(`axe-${name}.json`);
  await writeFile(path, JSON.stringify(result, null, 2));
  await info.attach(`axe-${name}`, { path, contentType: "application/json" });
  process.stdout.write(`AXE ${info.project.name}/${name}: ${result.passes.length} rule passes; ${result.violations.length} violations; ${result.incomplete.length} incomplete (${result.incomplete.map(r => r.id).join(", ") || "none"})\n`);
  expect(result.violations, `${name}: ${JSON.stringify(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })))}`).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${name}: no horizontal scroll`).toBe(true);
}

// Synthetic dark Home Assistant tokens, to check the timeline inherits them.
const dark = (page: Page) => page.evaluate(() => {
  for (const [key, value] of Object.entries({ "primary-text-color": "#eeeeee", "secondary-text-color": "#bdbdbd", "card-background-color": "#252525", "ha-card-background": "#252525", "secondary-background-color": "#303030", "divider-color": "#666666", "primary-color": "#64b5f6", "text-primary-color": "#121212", "success-color": "#81c784", "primary-background-color": "#111111" })) document.documentElement.style.setProperty(`--${key}`, value);
  document.body.style.background = "#111111";
});

async function openTimeline(page: Page) {
  await page.goto(url);
  await button(page, "Office Aloe").click();
  await page.getByRole("tab", { name: "Care", exact: true }).click();
  await button(page, "With photos").click();
  await expect(timeline(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => { page.on("pageerror", error => { throw error; }); });
test.afterEach(async ({ page }) => { expect((await harness(page)).unexpected).toEqual([]); });

test("the With photos chip shows the timeline by month and day, and All goes back to the list", async ({ page }, info) => {
  await openTimeline(page);
  const panel = page.locator("smart-plants-panel");
  await expect(timeline(page).getByRole("heading", { level: 4 })).toHaveCount(2);
  const days = timeline(page).getByRole("heading", { level: 5 });
  await expect(days).toHaveCount(2);
  // The plant was acquired 400 days ago: its age shows on each day.
  await expect(days.first()).toContainText(/· 1 y \d+ m$/);
  await expect(timeline(page).locator(".tl-entry")).toHaveCount(2);
  await expect(photoButtons(page)).toHaveCount(3);
  // The plain watering has no photo and stays out; the list is gone.
  await expect(panel.locator(".care-history .li")).toHaveCount(0);
  await audit(page, info, "care-timeline");
  await dark(page);
  await audit(page, info, "care-timeline-dark");
  await button(page, "All").click();
  await expect(timeline(page)).toHaveCount(0);
  await expect(panel.locator(".care-history .li")).toHaveCount(3);
});

test("an entry on the timeline keeps its options menu", async ({ page }) => {
  await openTimeline(page);
  await timeline(page).getByRole("button", { name: /^Options for Repotting on / }).click();
  await page.getByRole("menuitem", { name: "Edit repotting" }).dispatchEvent("click");
  await expect(page.locator("smart-plants-panel #care-form")).toBeVisible();
});

test("the viewer pages through every photo of the timeline and closes onto the photo shown last", async ({ page }, info) => {
  await openTimeline(page);
  await photoButtons(page).first().click();
  const dialog = page.getByRole("dialog", { name: /^Repotting · / });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Photo 1 of 3", { exact: true })).toBeVisible();
  const strip = page.locator("smart-plants-panel sp-photo-viewer").getByRole("group", { name: "All photos in this view" });
  await expect(strip.getByRole("button")).toHaveCount(3);
  await expect(strip.getByRole("button", { name: "Photo 1 of 3" })).toHaveAttribute("aria-current", "true");
  await expect(dialog.getByText(/^Office Aloe · 1 y \d+ m$/)).toBeVisible();
  await audit(page, info, "care-timeline-viewer");
  await page.keyboard.press("End");
  const note = page.getByRole("dialog", { name: /^Note · / });
  await expect(note).toBeVisible();
  await expect(note.getByText("A new leaf unfurls", { exact: true })).toBeVisible();
  await strip.getByRole("button", { name: "Photo 2 of 3" }).click();
  await expect(dialog.getByText("Photo 2 of 3", { exact: true })).toBeVisible();
  await expect(strip.getByRole("button", { name: "Photo 2 of 3" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("smart-plants-panel sp-photo-viewer")).toHaveCount(0);
  await expect(photoButtons(page).nth(1)).toBeFocused();
});

test("removing the last photo returns to the list with focus on the care heading", async ({ page }) => {
  page.on("dialog", d => void d.accept());
  await openTimeline(page);
  await photoButtons(page).first().click();
  const viewer = page.locator("smart-plants-panel sp-photo-viewer");
  for (const left of [2, 1]) {
    await viewer.getByRole("button", { name: "Photo options" }).click();
    await page.getByRole("menuitem", { name: "Remove photo" }).dispatchEvent("click");
    await expect(viewer.getByText(`Photo 1 of ${left}`, { exact: true })).toBeVisible();
  }
  await viewer.getByRole("button", { name: "Photo options" }).click();
  await page.getByRole("menuitem", { name: "Remove photo" }).dispatchEvent("click");
  await expect(viewer).toHaveCount(0);
  await expect(timeline(page)).toHaveCount(0);
  await expect(page.locator("smart-plants-panel #care-heading")).toBeFocused();
});
