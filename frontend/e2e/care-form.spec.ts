import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFile } from "node:fs/promises";
import { noOverflow } from "./audit.js";

// The care form as an overlay in the packaged artifact, with synthetic data:
// a bottom sheet on a phone and a dialog on a computer, its spacing, closing
// and locking, the entry highlighted after saving, "Show older" and the Plan
// chip.
type HarnessWindow = { __smartPlantsHarness: { unexpected: string[]; holdNext: Record<string, boolean>; failures: Record<string, string>; release(key: string): void } };

const url = "/frontend/e2e/harness.html";
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
// The save button of a new entry shares its name with the buttons that open the form.
const saveButton = (page: Page) => page.locator("smart-plants-panel #care-form .care-actions").getByRole("button", { name: "Log care", exact: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const sheet = (page: Page) => page.locator("smart-plants-panel #care-form");
const dialog = (page: Page) => page.getByRole("dialog", { name: "Log care" });
const rows = (page: Page) => page.locator("smart-plants-panel .care-history li[data-event]");
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNk+M/AwMDAxMDAwMDAAAA3cwMB2mTr3QAAAABJRU5ErkJggg==", "base64");

async function audit(page: Page, info: TestInfo, name: string, topLayer = false) {
  const result = await new AxeBuilder({ page }).analyze();
  const path = info.outputPath(`axe-${name}.json`);
  await writeFile(path, JSON.stringify(result, null, 2));
  await info.attach(`axe-${name}`, { path, contentType: "application/json" });
  process.stdout.write(`AXE ${info.project.name}/${name}: ${result.passes.length} rule passes; ${result.violations.length} violations; ${result.incomplete.length} incomplete (${result.incomplete.map(r => r.id).join(", ") || "none"})\n`);
  expect(result.violations, `${name}: ${JSON.stringify(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })))}`).toEqual([]);
  // axe can't always see the colour behind text in the top layer.
  for (const rule of result.incomplete) expect(topLayer ? rule.id : `${rule.id} (incomplete)`).toBe("color-contrast");
  await noOverflow(page, name);
}

async function openCare(page: Page, query = "seed&carephotos") {
  await page.goto(`${url}?${query}`);
  await button(page, "Office Aloe").click();
  await tab(page, "Care").click();
  await expect(page.getByRole("heading", { name: "Care history" })).toBeVisible();
}

type Box = { x: number; y: number; width: number; height: number };
// Boxes of the overlay's parts, including those inside its shadow root.
const layout = (page: Page) => page.locator("smart-plants-panel #care-form").evaluate(host => {
  const box = (el: Element | null) => { const r = el!.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
  const shadow = host.shadowRoot!;
  // Every field and line of the form, the hidden legend aside.
  const fields = [...host.querySelectorAll("fieldset > :not(legend)")].map(box);
  return { dialog: box(shadow.querySelector("dialog")), head: box(shadow.querySelector(".head")), close: box(shadow.querySelector(".close")), body: box(shadow.querySelector(".body")), foot: box(shadow.querySelector(".foot")),
    heading: box(host.querySelector("#care-form-heading")), fields, firstInput: box(host.querySelector("fieldset select")), save: box(host.querySelector(".care-actions .save")),
    viewport: { width: innerWidth, height: innerHeight } };
});
const round = (n: number) => Math.round(n * 10) / 10;
const report = (info: TestInfo, name: string, values: Record<string, number>) =>
  process.stdout.write(`MEASURE ${info.project.name}/${name}: ${Object.entries(values).map(([k, v]) => `${k}=${round(v)}`).join(" ")}\n`);

test.beforeEach(async ({ page }) => { page.on("pageerror", error => { throw error; }); });
test.afterEach(async ({ page }, info) => { if (info.status === "skipped") return; expect(await page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness.unexpected)).toEqual([]); });

for (const width of [390, 375]) {
  test(`on a ${width} px phone the form is a bottom sheet with even edges and the save button in view`, async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "phones only");
    await page.setViewportSize({ width, height: 812 });
    await openCare(page);
    await button(page, "Log care").last().click();
    await expect(dialog(page)).toBeVisible();
    // A phone starts on the heading, so the keyboard doesn't open.
    await expect(page.getByRole("heading", { name: "Log care" })).toBeFocused();
    const m = await layout(page);
    const gaps = m.fields.slice(1).map((field, i) => field.y - (m.fields[i]!.y + m.fields[i]!.height));
    report(info, `sheet-${width}`, { height: m.dialog.height, maxHeight: m.viewport.height * .9, bottom: m.viewport.height - (m.dialog.y + m.dialog.height), headingLeft: m.heading.x - m.dialog.x, closeRight: m.dialog.x + m.dialog.width - (m.close.x + m.close.width),
      fieldLeft: m.firstInput.x - m.dialog.x, fieldRight: m.dialog.x + m.dialog.width - (m.firstInput.x + m.firstInput.width), gapMin: Math.min(...gaps), gapMax: Math.max(...gaps),
      saveLeft: m.save.x - m.dialog.x, saveRight: m.dialog.x + m.dialog.width - (m.save.x + m.save.width), saveHeight: m.save.height, footTop: m.save.y - m.foot.y, footBottom: m.foot.y + m.foot.height - (m.save.y + m.save.height) });
    expect(m.dialog.width).toBe(width);
    expect(m.dialog.height).toBeLessThanOrEqual(m.viewport.height * .9 + 1);
    expect(m.viewport.height - (m.dialog.y + m.dialog.height)).toBeLessThan(1);
    expect(m.heading.x - m.dialog.x).toBe(16);
    expect(m.firstInput.x - m.dialog.x).toBe(16);
    expect(m.dialog.x + m.dialog.width - (m.firstInput.x + m.firstInput.width)).toBe(16);
    for (const gap of gaps) expect(Math.abs(gap - 16)).toBeLessThan(1);
    expect(m.save.x - m.dialog.x).toBe(16);
    expect(m.save.height).toBe(48);
    expect(m.save.y + m.save.height).toBeLessThanOrEqual(m.viewport.height);
    await audit(page, info, `care-sheet-${width}`, true);
  });
}

test("on a computer the form is a 560 px dialog with 24 px edges", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "computers only");
  await openCare(page);
  await button(page, "Log care").last().click();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByLabel("Care type")).toBeFocused();
  const m = await layout(page);
  const gaps = m.fields.slice(1).map((field, i) => field.y - (m.fields[i]!.y + m.fields[i]!.height));
  report(info, "dialog", { width: m.dialog.width, headingLeft: m.heading.x - m.dialog.x, fieldLeft: m.firstInput.x - m.dialog.x, fieldRight: m.dialog.x + m.dialog.width - (m.firstInput.x + m.firstInput.width),
    gapMin: Math.min(...gaps), gapMax: Math.max(...gaps), saveRight: m.dialog.x + m.dialog.width - (m.save.x + m.save.width), footTop: m.save.y - m.foot.y, footBottom: m.foot.y + m.foot.height - (m.save.y + m.save.height) });
  expect(m.dialog.width).toBe(560);
  expect(m.heading.x - m.dialog.x).toBe(24);
  expect(m.firstInput.x - m.dialog.x).toBe(24);
  expect(m.dialog.x + m.dialog.width - (m.save.x + m.save.width)).toBe(24);
  for (const gap of gaps) expect(Math.abs(gap - 16)).toBeLessThan(1);
  await expect(sheet(page).getByRole("button", { name: "Cancel", exact: true })).toBeVisible();
  await audit(page, info, "care-dialog", true);
  // Tab stays inside the dialog.
  await saveButton(page).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Close form" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(saveButton(page)).toBeFocused();
});

test("asks before dropping changes, Escape keeps editing, and focus goes back to Log care", async ({ page }, info) => {
  await openCare(page);
  const open = button(page, "Log care").last();
  await open.click();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(open).toBeFocused();
  await open.click();
  await page.getByLabel("Note (optional)").fill("Half a can");
  await button(page, "Close form").click();
  const ask = page.getByRole("alertdialog", { name: "Discard?" });
  await expect(ask).toBeVisible();
  await expect(ask.getByRole("button", { name: "Keep editing" })).toBeFocused();
  await audit(page, info, "care-discard", true);
  await page.keyboard.press("Escape");
  await expect(ask).toHaveCount(0);
  await expect(page.getByLabel("Note (optional)")).toHaveValue("Half a can");
  await button(page, "Close form").click();
  await ask.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(open).toBeFocused();
});

// The browser closes a dialog by itself once Escape was pressed several
// times without other input; the form opens again at once and asks as usual.
const modal = (page: Page) => sheet(page).evaluate(host => host.shadowRoot!.querySelector("dialog")!.matches(":modal"));
const escapes = async (page: Page, count = 4) => { for (let i = 0; i < count; i++) await page.keyboard.press("Escape"); };

test("Escape pressed again and again keeps a changed form open, and it opens again after Discard", async ({ page }) => {
  await openCare(page);
  const open = button(page, "Log care").last();
  await open.click();
  await page.getByLabel("Note (optional)").fill("Half a can");
  await escapes(page);
  expect(await modal(page)).toBe(true);
  await expect(page.getByLabel("Note (optional)")).toHaveValue("Half a can");
  const ask = page.getByRole("alertdialog", { name: "Discard?" });
  if (!await ask.count()) await button(page, "Close form").click();
  await ask.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
  await open.click();
  await expect(dialog(page)).toBeVisible();
  expect(await modal(page)).toBe(true);
});

test("Escape pressed again and again in the crop editor leaves the form open", async ({ page }, info) => {
  await openCare(page);
  await button(page, "Log care").last().click();
  await page.getByLabel("Note (optional)").fill("Half a can");
  await sheet(page).locator(".photo-add input[type=file]").setInputFiles({ name: "leaf.png", mimeType: "image/png", buffer: PNG });
  if (info.project.name === "mobile") await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Crop photo 1" }).click();
  else await sheet(page).getByRole("button", { name: "Crop photo 1" }).click();
  await expect(page.getByRole("dialog", { name: "Crop" })).toBeVisible();
  await escapes(page);
  await expect(page.locator("smart-plants-panel sp-photo-crop")).toHaveCount(0);
  expect(await modal(page)).toBe(true);
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByLabel("Note (optional)")).toHaveValue("Half a can");
});

test("Escape pressed again and again while an entry is saved changes nothing", async ({ page }) => {
  await openCare(page);
  await button(page, "Log care").last().click();
  await page.evaluate(() => { (window as unknown as HarnessWindow).__smartPlantsHarness.holdNext["smart_plants/care/add"] = true; });
  await saveButton(page).click();
  await expect(button(page, "Saving…")).toBeVisible();
  await escapes(page);
  expect(await modal(page)).toBe(true);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness.release("smart_plants/care/add"));
  await expect(dialog(page)).toHaveCount(0);
  await expect(rows(page).first()).toBeFocused();
});

test("a text selection dragged out of the form does not close it", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "mouse only");
  await openCare(page);
  await button(page, "Log care").last().click();
  const note = page.getByLabel("Note (optional)");
  await note.fill("Half a can of rain water");
  const box = (await note.boundingBox())!;
  await page.mouse.move(box.x + box.width - 8, box.y + box.height / 2); await page.mouse.down();
  await page.mouse.move(box.x - 200, box.y + box.height / 2, { steps: 5 }); await page.mouse.move(8, 8, { steps: 5 });
  await page.mouse.up();
  await expect(dialog(page)).toBeVisible();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  // A plain click on the backdrop still asks.
  await page.mouse.click(8, 8);
  await expect(page.getByRole("alertdialog", { name: "Discard?" })).toBeVisible();
});

test("closed without saving, the page goes back to the tab it was opened from", async ({ page }) => {
  await page.goto(`${url}?seed&carephotos`);
  await button(page, "Office Aloe").click();
  const open = page.locator("smart-plants-panel .hero-buttons").getByRole("button", { name: "Log care", exact: true });
  await open.click();
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(tab(page, "Overview")).toHaveAttribute("aria-selected", "true");
  await expect(open).toBeFocused();
});

test("a swipe down closes the sheet, but not while it saves", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "phones only");
  await openCare(page);
  await button(page, "Log care").last().click();
  const swipe = async (dy: number) => {
    const grip = await sheet(page).evaluate(host => { const r = host.shadowRoot!.querySelector(".grip")!.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + 4 }; });
    await page.mouse.move(grip.x, grip.y); await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(grip.x, grip.y + dy * i / 6);
    await page.mouse.up();
  };
  await swipe(40);
  await expect(dialog(page)).toBeVisible();
  await swipe(200);
  await expect(dialog(page)).toHaveCount(0);

  await button(page, "Log care").last().click();
  await page.evaluate(() => { (window as unknown as HarnessWindow).__smartPlantsHarness.holdNext["smart_plants/care/add"] = true; });
  await saveButton(page).click();
  await expect(button(page, "Saving…")).toBeVisible();
  await expect(button(page, "Close form")).toBeDisabled();
  await swipe(200);
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeVisible();
  await page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness.release("smart_plants/care/add"));
  await expect(dialog(page)).toHaveCount(0);
  await expect(rows(page).first()).toBeFocused();
});

test("a failed save shows inside, above the save button, and the form stays open", async ({ page }, info) => {
  await openCare(page);
  await button(page, "Log care").last().click();
  await page.evaluate(() => { (window as unknown as HarnessWindow).__smartPlantsHarness.failures["smart_plants/care/add"] = "storage_failed"; });
  await saveButton(page).click();
  const error = sheet(page).locator(".care-error");
  await expect(error).toBeVisible();
  const [errorBox, saveBox] = [await error.boundingBox(), await saveButton(page).boundingBox()] as Box[];
  expect(errorBox!.y + errorBox!.height).toBeLessThanOrEqual(saveBox!.y);
  await expect(saveButton(page)).toBeFocused();
  await audit(page, info, "care-error", true);
  await page.evaluate(() => { delete (window as unknown as HarnessWindow).__smartPlantsHarness.failures["smart_plants/care/add"]; });
  await saveButton(page).click();
  await expect(dialog(page)).toHaveCount(0);
});

test("after saving the new entry is highlighted and focused", async ({ page }, info) => {
  await openCare(page);
  await button(page, "Log care").last().click();
  await page.getByLabel("Note (optional)").fill("Fresh water");
  await saveButton(page).click();
  await expect(dialog(page)).toHaveCount(0);
  const row = rows(page).filter({ hasText: "Fresh water" });
  await expect(row).toHaveClass(/flash/);
  await expect(row).toBeFocused();
  await audit(page, info, "care-saved");
  await expect(row).not.toHaveClass(/flash/, { timeout: 4000 });
});

test("the photo review and the crop editor open above the form and give focus back to it", async ({ page }, info) => {
  await openCare(page);
  await button(page, "Log care").last().click();
  await sheet(page).locator(".photo-add input[type=file]").setInputFiles({ name: "leaf.png", mimeType: "image/png", buffer: PNG });
  const top = (name: string) => page.evaluate(n => [...document.querySelector("smart-plants-panel")!.shadowRoot!.querySelectorAll(n)].some(el => el.shadowRoot?.querySelector("dialog")?.matches(":modal")), name);
  if (info.project.name === "mobile") {
    const review = page.getByRole("dialog", { name: "Review photos" });
    await expect(review).toBeVisible();
    expect(await top("sp-photo-review")).toBe(true);
    // The review covers the form: what is in its middle belongs to the review.
    const hit = await page.evaluate(() => document.querySelector("smart-plants-panel")!.shadowRoot!.elementFromPoint(innerWidth / 2, innerHeight / 2)?.tagName);
    expect(hit).toBe("SP-PHOTO-REVIEW");
    await review.getByRole("button", { name: "Add", exact: true }).click();
    await expect(review).toHaveCount(0);
  }
  await expect(sheet(page).getByRole("img", { name: "Photo 1, not uploaded yet" })).toBeVisible();
  const crop = info.project.name === "mobile" ? sheet(page).getByRole("button", { name: "Open photo 1 to crop it" }) : sheet(page).getByRole("button", { name: "Crop photo 1" });
  await crop.focus(); await crop.click();
  if (info.project.name === "mobile") await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Crop photo 1" }).click();
  const editor = page.getByRole("dialog", { name: "Crop" });
  await expect(editor).toBeVisible();
  expect(await top("sp-photo-crop")).toBe(true);
  await editor.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(editor).toHaveCount(0);
  if (info.project.name === "mobile") await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Done", exact: true }).click();
  await expect(dialog(page)).toBeVisible();
  // Focus is back inside the form.
  expect(await page.evaluate(() => { const panel = document.querySelector("smart-plants-panel")!.shadowRoot!; return !!panel.activeElement?.closest("#care-form"); })).toBe(true);
});

test("the Add photo tile goes away once the entry is full", async ({ page }) => {
  await openCare(page);
  await page.getByRole("button", { name: /^Options for Repotting on / }).click();
  await page.getByRole("menuitem", { name: "Edit repotting" }).dispatchEvent("click");
  const tile = sheet(page).locator(".photo-add");
  await expect(tile).toBeVisible();
  await expect(tile).toHaveText("Add photo");
  // Two saved photos, two more fit.
  const files = [1, 2].map(n => ({ name: `leaf-${n}.png`, mimeType: "image/png", buffer: PNG }));
  await sheet(page).locator(".photo-add input[type=file]").setInputFiles(files);
  const review = page.getByRole("dialog", { name: "Review photos" });
  if (await review.count()) await review.getByRole("button", { name: "Add", exact: true }).click();
  await expect(sheet(page).getByRole("img", { name: "Photo 4, not uploaded yet" })).toBeVisible();
  await expect(tile).toHaveCount(0);
  await expect(sheet(page).locator(".photo-full")).toBeVisible();
});

test("the history shows ten entries, Show older adds ten, and a new filter starts again", async ({ page }, info) => {
  await openCare(page, "seed&manycare");
  await expect(rows(page)).toHaveCount(10);
  // A small button with a 44 px tall target around it.
  const target = await button(page, "Show older").evaluate(el => {
    const box = el.getBoundingClientRect(); const after = getComputedStyle(el, "::after");
    return { height: box.height, target: parseFloat(after.height), width: box.width, bottomGap: el.closest("section")!.getBoundingClientRect().bottom - box.bottom };
  });
  process.stdout.write(`MEASURE ${info.project.name}/show-older: ${JSON.stringify(target)}\n`);
  expect(target.target).toBe(44);
  expect(target.width).toBeGreaterThanOrEqual(44);
  await button(page, "Show older").click();
  await expect(rows(page)).toHaveCount(20);
  await expect(rows(page).nth(10)).toBeFocused();
  await audit(page, info, "care-older");
  await button(page, "Show older").click();
  await expect(rows(page)).toHaveCount(25);
  await expect(button(page, "Show older")).toHaveCount(0);
  await button(page, "Watering").click();
  await expect(rows(page)).toHaveCount(10);
  await button(page, "All").click();
  await expect(rows(page)).toHaveCount(10);
});

test("without a care plan the Plan chip leads to it; with a plan there is no chip", async ({ page }, info) => {
  await openCare(page, "seed&manycare");
  const chip = page.getByRole("button", { name: "Plan", exact: true });
  await expect(chip).toHaveText("Plan");
  // The chip stays on the status line; the line is cut short first.
  const line = await page.locator("smart-plants-panel .care-status").evaluate(row => {
    const text = row.querySelector("p")!.getBoundingClientRect(); const chip = row.querySelector(".plan-chip")!.getBoundingClientRect();
    return { text: row.querySelector("p")!.textContent!.trim(), textMid: text.y + text.height / 2, chipMid: chip.y + chip.height / 2, gap: chip.x - text.right, chipRight: chip.right, cardRight: row.closest("section")!.getBoundingClientRect().right };
  });
  process.stdout.write(`MEASURE ${info.project.name}/plan-chip: ${JSON.stringify(line)}\n`);
  expect(line.text).toMatch(/^Watered \d+× · last /);
  expect(Math.abs(line.textMid - line.chipMid)).toBeLessThan(2);
  await chip.click();
  await expect(page.locator("smart-plants-panel .care-plan .empty-box button")).toBeFocused();
  await expect(page.locator("smart-plants-panel .care-plan")).toBeInViewport();
  await audit(page, info, "care-plan-chip");
  await openCare(page, "seed&manycare&care");
  await expect(page.getByRole("button", { name: "Plan", exact: true })).toHaveCount(0);
});
