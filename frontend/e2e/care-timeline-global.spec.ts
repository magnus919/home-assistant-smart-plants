import { expect, test, type Page } from "@playwright/test";
import { audit, noOverflow } from "./audit.js";

// The care timeline page for all plants in the packaged artifact, with
// synthetic data: the entry points, the plant chip and the filter, paging,
// the viewer across entries and the way back to a plant.
interface TimelineHarness { unexpected: string[]; timelineRequests: Record<string, unknown>[]; timelineFail: number }
type HarnessWindow = { __smartPlantsHarness: TimelineHarness };

// A 2 × 2 PNG, small enough to go up as it is.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNk+M/AwMDAxMDAwMDAAAA3cwMB2mTr3QAAAABJRU5ErkJggg==", "base64");

const FERN = "00000000-0000-4000-8000-000000000002";
const seeded = "/frontend/e2e/harness.html?seed&carephotos&timeline&globaltimeline";
const harness = (page: Page) => page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness);
const panel = (page: Page) => page.locator("smart-plants-panel");
const timelinePage = (page: Page) => page.locator("smart-plants-panel smart-plants-timeline");
const entries = (page: Page) => timelinePage(page).locator(".tl-entry");
const headerButton = (page: Page) => page.locator("smart-plants-panel ha-icon-button.header-timeline");
const filterButton = (page: Page) => timelinePage(page).locator("button.fbtn");

// Synthetic dark Home Assistant tokens.
const dark = (page: Page) => page.evaluate(() => {
  for (const [key, value] of Object.entries({ "primary-text-color": "#eeeeee", "secondary-text-color": "#bdbdbd", "card-background-color": "#252525", "ha-card-background": "#252525", "secondary-background-color": "#303030", "divider-color": "#666666", "primary-color": "#64b5f6", "text-primary-color": "#121212", "success-color": "#81c784", "primary-background-color": "#111111" })) document.documentElement.style.setProperty(`--${key}`, value);
  document.body.style.background = "#111111";
});

async function openFromMenu(page: Page) {
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Care timeline" }).dispatchEvent("click");
  await expect(timelinePage(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => { page.on("pageerror", error => { throw error; }); });
test.afterEach(async ({ page }) => { expect((await harness(page)).unexpected).toEqual([]); });

test("the menu always offers the care timeline; the header button comes with the first photo", async ({ page }, info) => {
  await page.goto("/frontend/e2e/harness.html?seed");
  await expect(panel(page).getByText("Office Aloe").first()).toBeVisible();
  await expect(headerButton(page)).toHaveCount(0);
  await openFromMenu(page);
  // No care at all: an empty state and no controls.
  await expect(timelinePage(page).getByRole("heading", { name: "No care recorded yet" })).toBeVisible();
  await expect(filterButton(page)).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Care timeline" })).toBeFocused();
  expect(new URL(page.url()).pathname).toBe("/smart-plants/timeline");
  await audit(page, info, "timeline-empty");
  await panel(page).locator(".back").click();
  await expect(timelinePage(page)).toHaveCount(0);
  await page.goto("/frontend/e2e/harness.html?seed&carephotos");
  await expect(headerButton(page)).toBeVisible();
});

test("the page shows the entries of all plants, a retired one marked, in light and dark", async ({ page }, info) => {
  await page.goto(seeded);
  await headerButton(page).click();
  await expect(entries(page)).toHaveCount(5);
  await expect(page.getByRole("heading", { level: 2, name: "Entries" })).toBeAttached();
  await expect(timelinePage(page).locator(".tl-plant")).toHaveText([/Office Aloe/, /Garden Fern/, /Old Basil/, /Old Basil/, /Office Aloe/]);
  await expect(entries(page).nth(2).locator(".tl-retired")).toHaveText("Retired");
  await expect(filterButton(page)).toHaveAccessibleName("Filter");
  await audit(page, info, "timeline");
  await dark(page);
  await audit(page, info, "timeline-dark");
});

test("the filter applies at once, counts what is on, and folds plain waterings", async ({ page }, info) => {
  await page.goto(seeded);
  await headerButton(page).click();
  await expect(entries(page)).toHaveCount(5);
  await filterButton(page).click();
  await expect(filterButton(page)).toHaveAttribute("aria-expanded", "true");
  const filter = page.getByRole("dialog", { name: "Filter" });
  await expect(filter).toBeVisible();
  // On a phone the options are slotted into the sheet, so they are looked up on the page.
  const option = (name: string) => timelinePage(page).getByRole("checkbox", { name, exact: true });
  await expect(option("Only entries with photos")).not.toBeChecked();
  // At first only waterings without a photo are left out.
  await expect(option("Watering")).toBeChecked();
  const plain = option("Waterings without photos");
  await expect(plain).not.toBeChecked();
  await audit(page, info, "timeline-filter");
  await option("Watering").uncheck();
  await expect(plain).toBeDisabled();
  await expect(filterButton(page)).toHaveAccessibleName("Filter, 1 active");
  await option("Watering").check();
  await plain.check();
  // The waterings of two plants share a row; on a wide screen also those of
  // the days around, whose photos stand above.
  await expect(timelinePage(page).locator(".tl-slim").first()).toHaveText(/(Garden Fern, Office Aloe [23]×|Office Aloe [23]×, Garden Fern)\s*Watering/);
  await expect(filterButton(page)).toHaveAccessibleName("Filter, 1 active");
  await option("Pruning").uncheck();
  await expect(filterButton(page)).toHaveAccessibleName("Filter, 2 active");
  await expect(timelinePage(page).locator(".badge")).toHaveText("2");
  await timelinePage(page).getByRole("button", { name: "Reset", exact: true }).click();
  await expect(option("Pruning")).toBeChecked();
  await expect(plain).not.toBeChecked();
  if (info.project.name === "mobile") await timelinePage(page).getByRole("button", { name: "Done" }).click();
  else await page.keyboard.press("Escape");
  await expect(filter).toHaveCount(0);
  await expect(filterButton(page)).toBeFocused();
  // Nothing matches: a way back.
  await filterButton(page).click();
  for (const name of ["Watering", "Fertilizing", "Pruning", "Repotting", "Pest control", "Note", "Care task"]) if (await option(name).count()) await option(name).uncheck();
  await option("Only entries with photos").check();
  await expect(timelinePage(page).getByRole("heading", { name: "No entries with photos for this selection." })).toBeVisible();
  if (info.project.name === "mobile") await timelinePage(page).getByRole("button", { name: "Done" }).click();
  else await page.keyboard.press("Escape");
  await timelinePage(page).getByRole("button", { name: "Reset filters" }).click();
  await expect(entries(page)).toHaveCount(5);
});

test("the plant chip narrows to one plant, retired ones listed apart, with its age", async ({ page }, info) => {
  await page.goto(seeded);
  await headerButton(page).click();
  await expect(entries(page)).toHaveCount(5);
  const chip = timelinePage(page).getByRole("button", { name: "Plant: All plants" });
  await expect(chip).toHaveAttribute("aria-haspopup", "menu");
  await chip.click();
  const items = timelinePage(page).locator("ha-dropdown-item");
  await expect(items).toHaveText([/All plants/, /Garden Fern/, /Office Aloe/, /Resting Cactus/, /Old Basil\s*Retired/]);
  await timelinePage(page).getByRole("menuitem", { name: /Old Basil/ }).click();
  await expect(timelinePage(page).getByRole("button", { name: "Plant: Old Basil" })).toBeVisible();
  await expect(entries(page)).toHaveCount(2);
  await expect(timelinePage(page).locator(".tl-plant")).toHaveCount(0);
  await expect(timelinePage(page).locator(".tl-age").first()).toHaveText(/· 1 y \d+ m/);
  expect((await harness(page)).timelineRequests.at(-1)).toMatchObject({ plant_id: "00000000-0000-4000-8000-000000000070" });
  await audit(page, info, "timeline-one-plant");
});

test("a plant button opens the plant's care with the entry highlighted, a retired one its page", async ({ page }) => {
  await page.goto(seeded);
  await headerButton(page).click();
  await timelinePage(page).getByRole("button", { name: "Open Garden Fern" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Garden Fern" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Care", exact: true })).toHaveAttribute("aria-selected", "true");
  const row = panel(page).locator(".care-history [data-event].flash");
  await expect(row).toContainText("Cut back the brown fronds");
  await expect(row).toBeFocused();
  await panel(page).locator(".back").click();
  await timelinePage(page).getByRole("button", { name: "Open Old Basil" }).first().click();
  await expect(page.locator("smart-plants-panel smart-plants-archive")).toBeVisible();
  expect(new URL(page.url()).pathname).toBe("/smart-plants/retired/00000000-0000-4000-8000-000000000070");
});

// How far down the screen an entry is.
const topOf = (page: Page, text: string) => entries(page).filter({ hasText: text }).evaluate(e => Math.round(e.getBoundingClientRect().top));
const plantPage = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });
async function toOverview(page: Page) {
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Back to overview" }).dispatchEvent("click");
}

test("Back from a plant leads to the same place on the timeline, with the panel's button and the browser's", async ({ page }) => {
  await page.goto(`${seeded}&timelinepages`);
  await headerButton(page).click();
  await expect(entries(page)).toHaveCount(50);
  // A filter that is kept, and entries from the second page.
  await filterButton(page).click();
  for (const name of ["Pruning", "Repotting"]) await timelinePage(page).getByRole("checkbox", { name, exact: true }).uncheck();
  await expect(filterButton(page)).toHaveAccessibleName("Filter, 2 active");
  const done = timelinePage(page).getByRole("button", { name: "Done" });
  if (await done.count()) await done.click(); else await page.keyboard.press("Escape");
  await expect(entries(page).filter({ hasText: "Cut back the brown fronds" })).toHaveCount(0);
  await timelinePage(page).getByRole("button", { name: "Show older" }).evaluate(e => e.scrollIntoView());
  const last = entries(page).filter({ hasText: /Growth note 58(?!\d)/ });
  await expect(last).toBeAttached();
  const count = await entries(page).count();
  await last.evaluate(e => e.scrollIntoView({ block: "center" }));
  const top = await topOf(page, "Growth note 58");
  expect(await entries(page).first().evaluate(e => e.getBoundingClientRect().top)).toBeLessThan(-2000);

  for (const back of [() => panel(page).locator(".back").click(), () => page.goBack()]) {
    await last.getByRole("button", { name: "Open Garden Fern" }).click();
    await expect(plantPage(page, "Garden Fern")).toBeVisible();
    await expect(timelinePage(page)).toBeHidden();
    expect(new URL(page.url()).pathname).toMatch(/^\/smart-plants\/plant\//);
    await expect(panel(page).locator(".care-history [data-event].flash")).toContainText("Growth note 58");
    const asked = (await harness(page)).timelineRequests.length;
    await back();
    await expect(timelinePage(page)).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/smart-plants/timeline");
    await expect(last.getByRole("button", { name: "Open Garden Fern" })).toBeFocused();
    // The entries are read again without moving the page.
    await expect.poll(async () => (await harness(page)).timelineRequests.length).toBeGreaterThan(asked);
    await expect(timelinePage(page).locator("[aria-busy=true]")).toHaveCount(0);
    await expect(entries(page)).toHaveCount(count);
    expect(Math.abs(await topOf(page, "Growth note 58") - top)).toBeLessThanOrEqual(2);
    await expect(filterButton(page)).toHaveAccessibleName("Filter, 2 active");
  }
  // From the timeline, Back leads to the overview.
  await panel(page).locator(".back").click();
  await expect(headerButton(page)).toBeVisible();
});

test("Back from a retired plant's page leads to the timeline, from the list of retired plants to the overview", async ({ page }) => {
  await page.goto(seeded);
  await headerButton(page).click();
  for (const back of [() => panel(page).locator(".back").click(), () => page.goBack()]) {
    await timelinePage(page).getByRole("button", { name: "Open Old Basil" }).first().click();
    await expect(page.locator("smart-plants-panel smart-plants-archive")).toContainText("Old Basil");
    await back();
    await expect(timelinePage(page).getByRole("button", { name: "Open Old Basil" }).first()).toBeFocused();
  }
  await toOverview(page);
  await page.locator("smart-plants-panel ha-icon-button.header-archive").click();
  await page.locator("smart-plants-archive").getByRole("button", { name: /Old Basil/ }).click();
  await expect(page.locator("smart-plants-archive").getByRole("heading", { name: "Old Basil" })).toBeVisible();
  await panel(page).locator(".back").click();
  await expect(plantPage(page, "Retired plants")).toBeVisible();
});

test("an entry deleted and a photo added on the plant show after going back", async ({ page }, info) => {
  page.on("dialog", d => void d.accept());
  await page.goto(seeded);
  await headerButton(page).click();
  await expect(entries(page)).toHaveCount(5);
  const fern = timelinePage(page).getByRole("button", { name: "Open Garden Fern" });
  await fern.click();
  await expect(panel(page).locator(".care-history [data-event].flash")).toBeFocused();
  await panel(page).getByRole("button", { name: "Log care", exact: true }).first().click();
  const form = panel(page).locator("#care-form");
  await form.locator(".photo-add input[type=file]").setInputFiles({ name: "leaf.png", mimeType: "image/png", buffer: PNG });
  if (info.project.name === "mobile") await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Add", exact: true }).click();
  // It is a watering, which shows at first because it has a photo.
  await form.locator(".care-actions").getByRole("button", { name: "Log care", exact: true }).click();
  await expect(form).toHaveCount(0);
  await panel(page).locator(".back").click();
  await expect(entries(page)).toHaveCount(6);
  await expect(entries(page).first()).toContainText("Garden Fern");
  await expect(entries(page).first().locator("sp-care-photo img")).toBeVisible();
  // The entry the plant was opened from keeps focus, below the new one.
  await expect(entries(page).filter({ hasText: "Cut back the brown fronds" }).getByRole("button", { name: "Open Garden Fern" })).toBeFocused();
  // Now that entry goes: focus lands on the next older one.
  await page.keyboard.press("Enter");
  await panel(page).getByRole("button", { name: /^Options for Pruning on/ }).click();
  await page.getByRole("menuitem", { name: "Delete pruning" }).dispatchEvent("click");
  await expect(panel(page).getByRole("button", { name: /^Options for Pruning on/ })).toHaveCount(0);
  await page.goBack();
  await expect(entries(page)).toHaveCount(5);
  await expect(timelinePage(page)).not.toContainText("Cut back the brown fronds");
  const next = timelinePage(page).locator(".tl-entry", { has: page.locator(".tl-plant:focus") });
  await expect(next.getByRole("button", { name: "Open Old Basil" })).toBeFocused();
  // The newer one of the plant's two entries.
  const basil = await entries(page).filter({ has: page.getByRole("button", { name: "Open Old Basil" }) }).evaluateAll(list => list.map(entry => entry.getAttribute("data-event")));
  const events = await timelinePage(page).evaluate(element => (element as unknown as { _events: { id: string }[] })._events.map(event => event.id));
  expect(await next.getAttribute("data-event")).toBe(events.find(id => basil.includes(id)));
});

test("a picked photo is not dropped without a question when the address changes", async ({ page }, info) => {
  const asked: string[] = []; let answer = false;
  page.on("dialog", d => { asked.push(d.message()); void (answer ? d.accept() : d.dismiss()); });
  await page.goto(seeded);
  await headerButton(page).click();
  await timelinePage(page).getByRole("button", { name: "Open Garden Fern" }).click();
  await expect(plantPage(page, "Garden Fern")).toBeVisible();
  await panel(page).getByRole("button", { name: "Log care", exact: true }).first().click();
  const form = panel(page).locator("#care-form");
  await form.locator(".photo-add input[type=file]").setInputFiles({ name: "leaf.png", mimeType: "image/png", buffer: PNG });
  if (info.project.name === "mobile") await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Add", exact: true }).click();
  const picked = form.getByRole("img", { name: "Photo 1, not uploaded yet" });
  await expect(picked).toBeVisible();
  // "Smart Plants" in Home Assistant's sidebar.
  const sidebar = () => page.evaluate(() => { history.pushState(null, "", "/smart-plants"); window.dispatchEvent(new CustomEvent("location-changed")); });
  await sidebar();
  await expect.poll(() => asked.length).toBe(1);
  await expect(page).toHaveURL(/\/smart-plants\/plant\//);
  await expect(picked).toBeVisible();
  answer = true;
  await sidebar();
  await expect(headerButton(page)).toBeVisible();
  expect(asked).toHaveLength(2);
});

test("a plant opened from the overview or by a link leads back to the overview", async ({ page }) => {
  await page.goto(seeded);
  await headerButton(page).click();
  await timelinePage(page).getByRole("button", { name: "Open Garden Fern" }).click();
  await panel(page).locator(".back").click();
  await expect(timelinePage(page)).toBeVisible();
  await panel(page).locator(".back").click();
  await page.getByRole("button", { name: "Garden Fern", exact: true }).click();
  await expect(plantPage(page, "Garden Fern")).toBeVisible();
  await panel(page).locator(".back").click();
  await expect(headerButton(page)).toBeVisible();
  await expect(timelinePage(page)).toHaveCount(0);
  await page.evaluate(id => { history.pushState(null, "", `/smart-plants/plant/${id}`); window.dispatchEvent(new CustomEvent("location-changed")); }, FERN);
  await expect(plantPage(page, "Garden Fern")).toBeVisible();
  await panel(page).locator(".back").click();
  await expect(headerButton(page)).toBeVisible();
});

test("a plant retired after it was opened on the timeline leaves no dead page behind", async ({ page }) => {
  await page.goto(seeded);
  await headerButton(page).click();
  await timelinePage(page).getByRole("button", { name: "Open Garden Fern" }).click();
  await expect(plantPage(page, "Garden Fern")).toBeVisible();
  await page.getByRole("button", { name: /^More actions for/ }).click();
  await page.getByRole("menuitem", { name: "Retire plant…" }).dispatchEvent("click");
  await page.getByRole("dialog").getByRole("button", { name: "Retire", exact: true }).click();
  await expect(headerButton(page)).toBeVisible();
  await page.goBack();
  await expect(timelinePage(page)).toBeVisible();
  await expect(entries(page).filter({ hasText: "Cut back the brown fronds" }).locator(".tl-retired")).toHaveText("Retired");
  await page.goForward();
  await expect(headerButton(page)).toBeVisible();
});

test("older entries load while scrolling and with Show older; a failed page offers Try again", async ({ page }) => {
  await page.goto(`${seeded}&timelinepages`);
  await headerButton(page).click();
  await expect(entries(page)).toHaveCount(50);
  // By keyboard: Show older, then focus on the first new entry.
  const more = timelinePage(page).getByRole("button", { name: "Show older" });
  await page.evaluate(() => { (window as unknown as HarnessWindow).__smartPlantsHarness.timelineFail = 1; });
  // Reaching the button scrolls the end into view, which asks by itself.
  await more.focus();
  await expect(timelinePage(page).getByRole("alert")).toHaveText("Couldn't load older entries.");
  await expect(entries(page)).toHaveCount(50);
  const retry = timelinePage(page).getByRole("button", { name: "Try again" });
  await expect(retry).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(entries(page)).toHaveCount(65);
  await expect(timelinePage(page).locator(".tl-entry:focus")).toContainText("Growth note 46");
  await expect(timelinePage(page).getByRole("button", { name: "Show older" })).toHaveCount(0);
  // Back to the first page: scrolling to the end loads the rest by itself.
  await panel(page).locator(".back").click();
  await headerButton(page).click();
  await expect(entries(page)).toHaveCount(50);
  await entries(page).last().scrollIntoViewIfNeeded();
  await expect(entries(page)).toHaveCount(65);
  expect((await harness(page)).timelineRequests.filter(r => r.cursor).length).toBeGreaterThanOrEqual(2);
  await noOverflow(page);
});

test("the viewer pages across plants and on into the next page", async ({ page }, info) => {
  await page.goto(`${seeded}&timelinepages`);
  await headerButton(page).click();
  await expect(entries(page)).toHaveCount(50);
  await timelinePage(page).getByRole("button", { name: /^Open photo 1 of 2: Office Aloe: Repotting/ }).click();
  const viewer = page.locator("smart-plants-panel sp-photo-viewer");
  await expect(viewer.getByRole("heading", { level: 2 })).toHaveText(/^Office Aloe · Repotting · /);
  await expect(viewer.getByText(/^Photo 1 of \d+$/)).toBeVisible();
  await audit(page, info, "timeline-viewer");
  await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight");
  await expect(viewer.getByRole("heading", { level: 2 })).toHaveText(/^Garden Fern · Pruning · /);
  // The last loaded photo: Next asks for the next page and goes on.
  await page.keyboard.press("End");
  const position = await viewer.locator(".position").textContent();
  const loaded = Number(/of (\d+)/.exec(position ?? "")![1]);
  await page.keyboard.press("ArrowRight");
  await expect(viewer.locator(".position")).toHaveText(new RegExp(`^Photo ${loaded + 1} of \\d+$`));
  await expect(viewer.locator("ha-dropdown-item")).toHaveText([/Download/]);
  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(timelinePage(page).locator(".tl-photos button:focus")).toHaveCount(1);
});

test("a link to /timeline opens the page, and Back in the browser leaves it", async ({ page }) => {
  await page.goto(seeded);
  await expect(headerButton(page)).toBeVisible();
  await page.evaluate(() => { history.pushState(null, "", "/smart-plants/timeline"); window.dispatchEvent(new CustomEvent("location-changed")); });
  await expect(timelinePage(page)).toBeVisible();
  await page.goBack();
  await expect(timelinePage(page)).toHaveCount(0);
});

test("reduced motion: no zoom on photos", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(seeded);
  await headerButton(page).click();
  const photo = timelinePage(page).locator(".tl-photos sp-care-photo").first();
  await expect(photo).toBeVisible();
  expect(await photo.evaluate(e => getComputedStyle(e).transitionDuration)).toBe("0s");
});

test("the timeline comes back to the entry after the window changed on the plant's page, and keeps it at another width", async ({ page }, info) => {
  await page.goto(`${seeded}&timelinepages`);
  test.skip(info.project.name !== "desktop", "Resizes a desktop window");
  await headerButton(page).click();
  await expect(entries(page)).toHaveCount(50);
  const entry = entries(page).filter({ hasText: /Growth note 20(?!\d)/ });
  await entry.evaluate(e => e.scrollIntoView({ block: "center", behavior: "instant" }));
  // The place is noted once scrolling pauses.
  await page.waitForTimeout(400);
  for (const [width, layout] of [[480, 0], [1280, 1], [900, 1]] as const) {
    await entry.getByRole("button", { name: "Open Garden Fern" }).click();
    await expect(plantPage(page, "Garden Fern")).toBeVisible();
    await page.setViewportSize({ width, height: 700 });
    await page.waitForTimeout(400);
    await page.goBack();
    await expect(timelinePage(page).locator(".tl.wide")).toHaveCount(layout);
    await expect(entry.getByRole("button", { name: "Open Garden Fern" })).toBeFocused();
    await page.waitForTimeout(400);
    await expect(entry).toBeInViewport();
  }
});
