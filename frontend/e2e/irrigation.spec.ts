import { expect, test, type Page } from "@playwright/test";
import { audit, noOverflow } from "./audit.js";

// Irrigations on the Rain and irrigation page, in a plant's care history and in
// the timeline of all plants, in the packaged artifact with synthetic data.
type HarnessWindow = { __smartPlantsHarness: { messages: Array<Record<string, unknown>>; unexpected: string[] } };
const sent = (page: Page, type: string) => page.evaluate(name => (window as unknown as HarnessWindow).__smartPlantsHarness.messages.filter(m => m.type === `smart_plants/water/${name}`), type);
const waterPage = (page: Page) => page.locator("smart-plants-panel smart-plants-water-page");
const irrigation = (page: Page) => waterPage(page).locator("smart-plants-irrigation");
const history = (page: Page) => page.locator("smart-plants-panel .care-history");
const openPage = async (page: Page) => {
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Rain and irrigation", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Rain and irrigation" })).toBeVisible();
};
test.afterEach(async ({ page }) => { expect(await page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness.unexpected)).toEqual([]); });

test("an irrigation is added with a check of what the switch did", async ({ page }, info) => {
  await page.goto("/frontend/e2e/harness.html?seed&irrigation");
  await openPage(page);
  await expect(irrigation(page).getByRole("button", { name: /Drip line.*Last yesterday.*20 min · 1 plant/ })).toBeVisible();
  await expect(irrigation(page).getByRole("button", { name: /Kitchen pump.*On for 3 days/ })).toBeVisible();
  await noOverflow(page); await audit(page, info, "irrigation-page");

  // The two cards start their rows on the same line.
  const left = async (selector: string) => (await waterPage(page).locator(selector).first().boundingBox())!.x;
  expect(await left("#irrigation-heading")).toBe(await left("#rain-heading"));
  // "Add" ends where the arrows of the rows end, with its text and not with its padding.
  const ends = await irrigation(page).evaluate(host => {
    const range = document.createRange(); range.selectNodeContents(host.shadowRoot!.querySelector(".card-h .add")!);
    return [range.getBoundingClientRect().right, host.shadowRoot!.querySelector(".source .end")!.getBoundingClientRect().right];
  });
  expect(ends[0]).toBeCloseTo(ends[1]!, 0);
  // So do the texts of the empty card and of a row.
  expect(await left(".water-empty p")).toBe(await left("smart-plants-irrigation .li-main"));

  const add = irrigation(page).getByRole("button", { name: "Add", exact: true });
  await add.focus(); await page.keyboard.press("Enter");
  const dialog = irrigation(page).getByRole("dialog", { name: "Add irrigation" });
  const save = dialog.getByRole("button", { name: "Save", exact: true });
  await expect(save).toBeDisabled();
  await dialog.getByRole("combobox").selectOption({ label: "Irrigation automation" });
  await expect(dialog).toContainText("On for 3 days. Is this the switch for the automation?");
  await dialog.getByRole("combobox").selectOption({ label: "Herb bed valve" });
  await expect(dialog.getByRole("textbox", { name: "Name" })).toHaveValue("Herb bed valve");
  await expect(dialog).toContainText("7 runs in the last 7 days");
  await expect(dialog).toContainText("An automation already logs a watering for these runs (Office Aloe).");
  await audit(page, info, "irrigation-dialog");
  await page.keyboard.press("Escape"); await expect(dialog).toHaveCount(0); await expect(add).toBeFocused();

  await page.keyboard.press("Enter");
  await dialog.getByRole("combobox").selectOption({ label: "Herb bed valve" });
  await dialog.getByRole("switch", { name: "Garden Fern" }).click();
  await save.click();
  await expect(irrigation(page).getByRole("button", { name: /Herb bed valve.*Hasn't run yet · 1 plant/ })).toBeVisible();
  expect(await sent(page, "set_irrigation")).toMatchObject([{ entity_id: "switch.mock_herbs", name: "Herb bed valve", plant_ids: ["00000000-0000-4000-8000-000000000002"] }]);
});

test("wet soil nobody can explain is listed until it is answered", async ({ page }) => {
  await page.goto("/frontend/e2e/harness.html?seed&irrigation");
  await openPage(page);
  const answers = waterPage(page).getByRole("group", { name: "Office Aloe: What was it?" });
  await expect(answers.getByRole("button")).toHaveText(["Watering", "Irrigation", "False reading"]);
  await answers.getByRole("button", { name: "Irrigation" }).click();
  await expect(waterPage(page).getByRole("heading", { name: "Soil got wet" })).toHaveCount(0);
  await expect(waterPage(page).locator("#rain-heading")).toBeFocused();
  expect(await sent(page, "answer")).toMatchObject([{ record_id: "rise-i", answer: "irrigation" }]);
});

test("runs show in the care history, with the runs of a day on one line", async ({ page }, info) => {
  await page.goto("/frontend/e2e/harness.html?seed&irrigation");
  await page.getByRole("button", { name: "Office Aloe", exact: true }).click();
  await page.getByRole("tab", { name: "Care", exact: true }).click();
  const day = history(page).getByRole("button", { name: /Irrigation 2×, 40 min.*Soil 19\s?% afterwards/ });
  await day.click(); await expect(day).toHaveAttribute("aria-expanded", "true");
  // The two of that day, and the one with a note, which keeps the day before it apart.
  await expect(history(page).getByRole("button", { name: /Options for irrigation on/ })).toHaveCount(4);
  await expect(history(page).getByRole("listitem").filter({ hasText: "Also logged by an automation" })).toContainText("Note: With fertilizer");
  await noOverflow(page); await audit(page, info, "irrigation-history");
  await history(page).getByRole("button", { name: "Irrigation", exact: true }).first().click();
  await expect(history(page)).toContainText("Last 30 days: Irrigation 4×, 80 min");
});

test("the timeline shows rain and irrigation only when they are switched on", async ({ page }, info) => {
  await page.goto("/frontend/e2e/harness.html?seed&rain&irrigation");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Care timeline" }).click();
  const timeline = page.locator("smart-plants-panel smart-plants-timeline");
  const rows = (kind: string) => timeline.locator(`[data-kind=${kind}]`);
  await timeline.locator("button.fbtn").click();
  await expect(rows("rain")).toHaveCount(0); await expect(rows("irrigation")).toHaveCount(0);
  await timeline.getByRole("checkbox", { name: "Rain", exact: true }).click();
  await expect(rows("rain")).toHaveCount(3); await expect(rows("irrigation")).toHaveCount(0);
  await timeline.getByRole("checkbox", { name: "Irrigation", exact: true }).click();
  await expect(rows("irrigation")).toHaveCount(3);
  await expect(rows("irrigation").first()).toContainText("Irrigation 2×, 40 min");
  await expect(timeline.getByText("On for unusually long")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await audit(page, info, "irrigation-timeline");
});

test("a source that is stuck stands out in the timeline", async ({ page }, info) => {
  await page.goto("/frontend/e2e/harness.html?seed&irrigation");
  await page.evaluate(() => {
    const state = (window as unknown as { __smartPlantsHarness: { waterHistory: Record<string, { irrigation: Array<{ name: string; runs: Array<Record<string, unknown>> }> }> } }).__smartPlantsHarness;
    const day = Object.values(state.waterHistory).flatMap(item => item.irrigation)[0]!;
    day.name = "Kitchen pump"; day.runs = [{ ...day.runs[0], minutes: 1440, long_run: true }];
  });
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Care timeline" }).click();
  const timeline = page.locator("smart-plants-panel smart-plants-timeline");
  await timeline.locator("button.fbtn").click();
  await timeline.getByRole("checkbox", { name: "Irrigation", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(timeline.locator("[data-kind=irrigation]").first()).toContainText(/Irrigation, 24 hr\s*Kitchen pump · On for unusually long · /);
  await noOverflow(page); await audit(page, info, "irrigation-timeline-long");
});
