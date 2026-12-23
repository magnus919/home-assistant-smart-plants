import { expect, test, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFile } from "node:fs/promises";
import { noOverflow } from "./audit.js";

// Cropping care photos in the packaged artifact, with synthetic photos drawn
// in the page. The mobile project is a touch screen: picked photos open in a
// review first. The desktop project has a mouse: photos go straight into the
// form, with a crop button that shows on hover and focus.
interface CarePhotoHarness { requests: Array<{ method: string; path: string; contentType?: string | null }>; unexpected: string[] }
type HarnessWindow = { __smartPlantsHarness: CarePhotoHarness };

const url = "/frontend/e2e/harness.html";
const harness = (page: Page) => page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness);
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
// The save button of a new entry shares its name with the buttons that open the form.
const saveButton = (page: Page) => page.locator("smart-plants-panel #care-form .care-actions").getByRole("button", { name: "Log care", exact: true });

// `editor`: the crop editor or the review is open. axe can't see the colour behind text in the
// top layer, or behind the care form they cover, so only there contrast may stay undecided.
async function audit(page: Page, info: TestInfo, name: string, editor = false) {
  const result = await new AxeBuilder({ page }).analyze();
  const path = info.outputPath(`axe-${name}.json`);
  await writeFile(path, JSON.stringify(result, null, 2));
  await info.attach(`axe-${name}`, { path, contentType: "application/json" });
  process.stdout.write(`AXE ${info.project.name}/${name}: ${result.passes.length} rule passes; ${result.violations.length} violations; ${result.incomplete.length} incomplete (${result.incomplete.map(r => r.id).join(", ") || "none"})\n`);
  expect(result.violations, `${name}: ${JSON.stringify(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })))}`).toEqual([]);
  for (const rule of result.incomplete) expect(editor ? rule.id : `${rule.id} (incomplete)`).toBe("color-contrast");
  await noOverflow(page, name);
}

// A JPEG photo of a pot on a shelf, drawn in the page.
async function photo(page: Page, width: number, height: number, name: string) {
  const data = await page.evaluate(([w, h]) => {
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    const g = canvas.getContext("2d")!;
    const wall = g.createLinearGradient(0, 0, 0, h); wall.addColorStop(0, "#dfe7dd"); wall.addColorStop(1, "#c9d3c6");
    g.fillStyle = wall; g.fillRect(0, 0, w, h);
    g.fillStyle = "#8d6440"; g.fillRect(0, h * 0.75, w, h * 0.25);
    g.fillStyle = "#a4643a"; g.fillRect(w * 0.2, h * 0.5, w * 0.2, h * 0.25);
    g.fillStyle = "#4f8a2e"; g.beginPath(); g.ellipse(w * 0.3, h * 0.4, w * 0.12, h * 0.12, 0, 0, Math.PI * 2); g.fill();
    return canvas.toDataURL("image/jpeg", 0.9).split(",")[1]!;
  }, [width, height] as const);
  return { name, mimeType: "image/jpeg", buffer: Buffer.from(data, "base64") };
}

async function careForm(page: Page) {
  await page.goto(`${url}?seed&carephotos`);
  await button(page, "Office Aloe").click();
  await page.getByRole("tab", { name: "Care", exact: true }).click();
  await button(page, "Log care").first().click();
  return page.locator("smart-plants-panel #care-form");
}

test.beforeEach(async ({ page }) => { page.on("pageerror", error => { throw error; }); });
// A test skipped for its project never loads the harness.
test.afterEach(async ({ page }) => { const state = await harness(page); if (state) expect(state.unexpected).toEqual([]); });

test("on a touch screen picked photos open in a review where each can be cropped before Add", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "touch screens only");
  const form = await careForm(page);
  const files = [await photo(page, 1600, 1200, "fern.jpg"), await photo(page, 1200, 1600, "succulent.jpg")];
  await form.locator(".photo-add input[type=file]").setInputFiles(files);
  const review = page.getByRole("dialog", { name: "Review photos" });
  await expect(review).toBeVisible();
  await expect(review.getByText("1 / 2", { exact: true })).toBeVisible();
  await expect(review.getByRole("img", { name: "Photo 1 of 2" })).toBeVisible();
  await expect(review.getByRole("button", { name: "Crop photo 1" })).toBeFocused();
  // Nothing joins the form until Add.
  await expect(form.getByRole("list", { name: "Photos for this entry" }).getByRole("img")).toHaveCount(0);
  await audit(page, info, "photo-review", true);

  await review.getByRole("button", { name: "Crop photo 1" }).click();
  const editor = page.getByRole("dialog", { name: "Crop" });
  await expect(editor).toBeVisible();
  await expect(editor.getByRole("button", { name: /^Crop area, 1600 × 1200 pixels$/ })).toBeFocused();
  await expect(editor.getByText("pinch to zoom", { exact: false })).toBeVisible();
  const dialogStyle = await editor.evaluate(element => { const style = getComputedStyle(element); return [style.touchAction, style.overscrollBehaviorY]; });
  expect(dialogStyle).toEqual(["none", "contain"]);
  await audit(page, info, "photo-crop-editor", true);
  // Escape cancels and returns to the review.
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(review.getByRole("button", { name: "Crop photo 1" })).toBeFocused();

  await review.getByRole("button", { name: "Crop photo 1" }).click();
  await editor.getByRole("button", { name: "Square, 1:1" }).click();
  await expect(editor.getByText("1200 × 1200 px", { exact: true })).toBeVisible();
  await editor.getByRole("button", { name: "Rotate 90°" }).click();
  await editor.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(editor).toHaveCount(0);
  await expect(review.getByRole("img", { name: "Photo 1 of 2, cropped" })).toBeVisible();
  await expect(review.getByRole("button", { name: "Change crop of photo 1" })).toBeFocused();
  // The arrow keys move to the next photo.
  await page.keyboard.press("ArrowRight");
  await expect(review.getByText("2 / 2", { exact: true })).toBeVisible();
  await expect(review.getByRole("button", { name: "Crop photo 2" })).toBeVisible();
  await review.getByRole("button", { name: "Add", exact: true }).click();
  await expect(review).toHaveCount(0);

  const list = form.getByRole("list", { name: "Photos for this entry" });
  await expect(list.getByRole("img", { name: "Photo 1, cropped, not uploaded yet" })).toBeVisible();
  await expect(list.getByRole("img", { name: "Photo 2, not uploaded yet" })).toBeVisible();
  // No crop button on a touch screen: a tap opens the photo again, with Done.
  await expect(list.getByRole("button", { name: /^Crop photo/ })).toHaveCount(0);
  await list.getByRole("button", { name: "Open photo 2 to crop it" }).click();
  await expect(review.getByRole("button", { name: "Done", exact: true })).toBeVisible();
  await review.getByRole("button", { name: "Close", exact: true }).click();
  await expect(review).toHaveCount(0);
  await expect(list.getByRole("img")).toHaveCount(2);

  await saveButton(page).click();
  await expect(page.locator("smart-plants-panel .care-history .care-announce")).toHaveText("Watering saved with 2 photos.");
  const posts = (await harness(page)).requests.filter(r => r.method === "POST");
  // The cropped photo was encoded again; the other went up as it was picked.
  expect(posts.map(r => r.contentType)).toEqual(["image/webp", "image/jpeg"]);
});

test("closing the review discards the photos just picked", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "touch screens only");
  const form = await careForm(page);
  await form.locator(".photo-add input[type=file]").setInputFiles(await photo(page, 800, 600, "leaf.jpg"));
  const review = page.getByRole("dialog", { name: "Review photos" });
  await review.getByRole("button", { name: "Discard photo", exact: true }).click();
  await expect(review).toHaveCount(0);
  await expect(form.getByRole("list", { name: "Photos for this entry" }).getByRole("img")).toHaveCount(0);
  await expect(form.locator(".photo-status")).toHaveText("");
});

test("the crop editor puts its tools beside the photo on a phone held sideways", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "touch screens only");
  const form = await careForm(page);
  await page.setViewportSize({ width: 812, height: 375 });
  await form.locator(".photo-add input[type=file]").setInputFiles(await photo(page, 1600, 1200, "fern.jpg"));
  await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Crop photo 1" }).click();
  const editor = page.getByRole("dialog", { name: "Crop" });
  const stage = await editor.locator(".stage").boundingBox();
  const apply = await editor.getByRole("button", { name: "Apply", exact: true }).boundingBox();
  expect(stage && apply && apply.x >= stage.x + stage.width - 1).toBe(true);
  expect(apply!.height).toBeGreaterThanOrEqual(44);
  await audit(page, info, "photo-crop-editor-landscape", true);
});

test("with a mouse a crop button shows on hover, and a crop is uploaded instead of the original", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "mouse only");
  const form = await careForm(page);
  await form.locator(".photo-add input[type=file]").setInputFiles(await photo(page, 1600, 1200, "fern.jpg"));
  await expect(page.getByRole("dialog", { name: "Review photos" })).toHaveCount(0);
  const list = form.getByRole("list", { name: "Photos for this entry" });
  await expect(list.getByRole("img", { name: "Photo 1, not uploaded yet" })).toBeVisible();
  const crop = list.getByRole("button", { name: "Crop photo 1" });
  const remove = list.getByRole("button", { name: "Remove photo 1" });
  await expect(crop).toHaveCSS("opacity", "0");
  await list.locator("li").first().hover();
  await expect(crop).toHaveCSS("opacity", "1");
  // Remove top right, crop bottom left: the two targets don't overlap.
  const a = (await crop.boundingBox())!; const b = (await remove.boundingBox())!;
  expect(a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true);
  expect(Math.min(a.width, a.height, b.width, b.height)).toBeGreaterThanOrEqual(44);
  await page.mouse.move(0, 0);
  await expect(crop).toHaveCSS("opacity", "0");
  // Keyboard focus shows it too.
  await crop.focus();
  await expect(crop).toHaveCSS("opacity", "1");
  await audit(page, info, "care-form-crop-button");

  await page.keyboard.press("Enter");
  const editor = page.getByRole("dialog", { name: "Crop" });
  await expect(editor).toBeVisible();
  await expect(editor.getByText("mouse wheel", { exact: false })).toBeVisible();
  await audit(page, info, "photo-crop-editor-desktop", true);
  // Plus zooms the photo in the frame, the arrows move it, the wheel zooms back out a little.
  const frame = editor.getByRole("button", { name: /^Crop area, / });
  await expect(frame).toBeFocused();
  await page.keyboard.press("+"); await page.keyboard.press("+");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(frame).toHaveAttribute("aria-label", /^Crop area, 1276 × 957 pixels$/);
  const stage = (await editor.locator(".stage").boundingBox())!;
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2);
  await page.mouse.wheel(0, 100);
  await expect(frame).not.toHaveAttribute("aria-label", /^Crop area, 1276 × 957 pixels$/);
  await expect(editor.getByText("Cropped", { exact: true })).toBeVisible();
  // Tab stays inside the editor.
  await editor.getByRole("button", { name: "Apply", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(editor.getByRole("button", { name: "Reset", exact: true })).toBeFocused();
  await editor.getByRole("button", { name: "Apply", exact: true }).click();
  await expect(editor).toHaveCount(0);
  await expect(list.getByRole("img", { name: "Photo 1, cropped, not uploaded yet" })).toBeVisible();
  await expect(list.getByRole("button", { name: "Change crop of photo 1" })).toBeFocused();
  await saveButton(page).click();
  await expect(page.locator("smart-plants-panel .care-history .care-announce")).toHaveText("Watering saved with 1 photo.");
  const posts = (await harness(page)).requests.filter(r => r.method === "POST");
  expect(posts.map(r => r.contentType)).toEqual(["image/webp"]);
  // After the upload the overlay is closed, and nothing can be cropped.
  await expect(form).toHaveCount(0);
});

type Box = { x: number; y: number; width: number; height: number };
const box = async (locator: import("@playwright/test").Locator): Promise<Box> => (await locator.boundingBox())!;
const overlap = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const round = (n: number) => Math.round(n * 10) / 10;
const report = (info: TestInfo, name: string, values: Record<string, number>) =>
  process.stdout.write(`MEASURE ${info.project.name}/${name}: ${Object.entries(values).map(([k, v]) => `${k}=${round(v)}`).join(" ")}\n`);

// Every photo's targets: 44 × 44, clear of the middle of each photo and of every other photo's targets.
async function checkTiles(page: Page, info: TestInfo, name: string) {
  const items = page.locator("smart-plants-panel #care-form .photo-previews li:not(.photo-add)");
  const count = await items.count();
  const tiles: Box[] = []; const targets: { tile: number; box: Box }[] = [];
  for (let i = 0; i < count; i++) {
    const item = items.nth(i);
    tiles.push(await box(item.locator(".preview")));
    for (const selector of ["button.remove", "button.crop"]) {
      const button = item.locator(selector);
      if (await button.count()) targets.push({ tile: i, box: await box(button) });
    }
  }
  expect(targets.length).toBeGreaterThan(0);
  for (const { tile, box: target } of targets) {
    expect(target.width).toBeGreaterThanOrEqual(44); expect(target.height).toBeGreaterThanOrEqual(44);
    const own = tiles[tile]!;
    const middle = { x: own.x + own.width / 2 - 1, y: own.y + own.height / 2 - 1, width: 2, height: 2 };
    expect(overlap(target, middle), `${name}: a target covers the middle of photo ${tile + 1}`).toBe(false);
    tiles.forEach((other, index) => { if (index !== tile) expect(overlap(target, other), `${name}: photo ${tile + 1} reaches photo ${index + 1}`).toBe(false); });
    for (const other of targets) if (other.box !== target) expect(overlap(target, other.box), `${name}: targets overlap`).toBe(false);
  }
  report(info, name, { tile: tiles[0]!.width, gap: tiles.length > 1 ? tiles[1]!.x - tiles[0]!.x - tiles[0]!.width : 0, remove: targets[0]!.box.width });
}

// The Add photo tile: the size of a photo, 12 px after the last one, its
// focus ring clear of the photos and of the overlay's edge; the "Photos"
// heading 6 px above the tiles.
async function checkSpacing(page: Page, info: TestInfo, name: string) {
  const form = page.locator("smart-plants-panel #care-form");
  const tiles = form.locator(".photo-previews li:not(.photo-add) .preview");
  const last = await box(tiles.last()); const first = await box(tiles.first());
  const add = await box(form.locator(".photo-add .add-tile"));
  const label = await box(form.locator(".photo-field .field-label"));
  const list = await box(form.locator(".photo-previews"));
  const body = await form.evaluate(el => { const r = el.shadowRoot!.querySelector(".body")!.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  const sameRow = Math.abs(add.y - last.y) < 1;
  const after = sameRow ? add.x - (last.x + last.width) : add.y - (last.y + last.height);
  const heading = list.y - (label.y + label.height);
  await form.locator(".photo-add input[type=file]").focus();
  const ring = await form.locator(".photo-add label").evaluate(el => { const style = getComputedStyle(el); return Number.parseFloat(style.outlineWidth) + Number.parseFloat(style.outlineOffset); });
  report(info, name, { tile: add.width, after, heading, ring, edge: first.x - body.x });
  expect(Math.abs(add.width - last.width)).toBeLessThan(1); expect(Math.abs(add.height - last.height)).toBeLessThan(1);
  expect(after).toBe(12);
  expect(heading).toBe(6);
  expect(ring * 2).toBeLessThan(after);
  expect(add.x - ring).toBeGreaterThan(body.x);
  expect(add.x + add.width + ring).toBeLessThan(body.x + body.width);
}

for (const width of [390, 375]) {
  test(`photo targets and spacing in the form on a ${width} px phone, also for saved photos while editing`, async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "touch screens only");
    await page.setViewportSize({ width, height: 844 });
    const form = await careForm(page);
    await form.locator(".photo-add input[type=file]").setInputFiles([await photo(page, 800, 600, "a.jpg"), await photo(page, 800, 600, "b.jpg"), await photo(page, 800, 600, "c.jpg")]);
    await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Add", exact: true }).click();
    await expect(form.getByRole("img", { name: "Photo 3, not uploaded yet" })).toBeVisible();
    await checkTiles(page, info, `tiles-${width}`);
    await checkSpacing(page, info, `spacing-${width}`);
    // A tap in the middle of a photo opens it; it doesn't remove it.
    await form.getByRole("button", { name: "Open photo 2 to crop it" }).click();
    await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Close", exact: true }).click();
    await expect(form.getByRole("img")).toHaveCount(3);
    // The saved photos of an entry being edited.
    await button(page, "Close form").click();
    await page.getByRole("alertdialog", { name: "Discard?" }).getByRole("button", { name: "Discard", exact: true }).click();
    await expect(form).toHaveCount(0);
    await page.getByRole("button", { name: /^Options for Repotting on / }).click();
    // The test double of the menu takes the pointer itself, so the item is clicked directly.
    await page.getByRole("menuitem", { name: "Edit repotting" }).dispatchEvent("click");
    await expect(form.getByRole("img", { name: "Photo 2, saved" })).toBeVisible();
    await expect(form.getByRole("button", { name: /crop/i })).toHaveCount(0);
    await checkTiles(page, info, `saved-tiles-${width}`);
  });
}

test("photo targets and spacing in the form with a mouse", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "mouse only");
  const form = await careForm(page);
  await form.locator(".photo-add input[type=file]").setInputFiles([await photo(page, 800, 600, "a.jpg"), await photo(page, 800, 600, "b.jpg"), await photo(page, 800, 600, "c.jpg")]);
  await expect(form.getByRole("img", { name: "Photo 3, not uploaded yet" })).toBeVisible();
  await checkTiles(page, info, "tiles-desktop");
  await checkSpacing(page, info, "spacing-desktop");
});

// The review and the editor keep a 16 px edge; the editor's frame and corner targets stay clear of the screen edge.
async function checkEdges(page: Page, info: TestInfo, name: string, review: boolean) {
  const width = page.viewportSize()!.width;
  const editor = page.getByRole("dialog", { name: "Crop" });
  const dialog = await box(editor);
  // Head and foot span the dialog, or its right-hand column on a phone held sideways.
  const head = await box(editor.locator(".head")); const foot = await box(editor.locator(".foot"));
  const left = (b: Box, area: Box) => b.x - area.x; const right = (b: Box, area: Box) => area.x + area.width - (b.x + b.width);
  const title = await box(editor.getByRole("heading", { name: "Crop" }));
  const reset = await box(editor.getByRole("button", { name: "Reset", exact: true }));
  const cancel = await box(editor.getByRole("button", { name: "Cancel", exact: true }));
  const apply = await box(editor.getByRole("button", { name: "Apply", exact: true }));
  expect(right(foot, dialog)).toBeLessThan(1);
  const frame = await box(editor.getByRole("button", { name: /^Crop area, / }));
  const corners = await Promise.all(["Top left corner", "Top right corner", "Bottom left corner", "Bottom right corner"].map(n => box(editor.getByRole("button", { name: n }))));
  const cornerEdge = Math.min(...corners.map(c => Math.min(c.x, width - (c.x + c.width))));
  const frameEdge = Math.min(frame.x, width - (frame.x + frame.width));
  const values: Record<string, number> = { cancel: left(cancel, foot), apply: right(apply, foot), reset: right(reset, head), title: left(title, head), frameEdge, cornerEdge };
  for (const key of ["cancel", "apply", "reset", "title"]) expect(values[key], `${name}: ${key}`).toBe(16);
  // The size of the stored photo stays on one line.
  const size = editor.locator(".result span").last();
  await expect(size).toHaveText(/^\d+ × \d+ px$/);
  values.sizeLine = (await box(size)).height;
  expect(values.sizeLine).toBeLessThan(24);
  expect(frameEdge).toBeGreaterThanOrEqual(24); expect(cornerEdge).toBeGreaterThanOrEqual(16);
  if (review) {
    const view = page.getByRole("dialog", { name: "Review photos" });
    values.close = (await box(view.getByRole("button", { name: /^Discard photo/ }))).x;
    const crop = await box(view.getByRole("button", { name: /crop photo 1$/i }));
    values.crop = width - (crop.x + crop.width);
    const add = await box(view.getByRole("button", { name: "Add", exact: true }));
    values.add = width - (add.x + add.width);
    values.thumb = (await box(view.getByRole("button", { name: "Show photo 1 of 2" }))).x;
    for (const key of ["close", "crop", "add", "thumb"]) expect(values[key], `${name}: ${key}`).toBe(16);
  }
  report(info, name, values);
}

for (const [width, height] of [[390, 844], [375, 812], [812, 375]] as const) {
  test(`the review and the editor keep their edges at ${width} × ${height}`, async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "touch screens only");
    await page.setViewportSize({ width, height });
    const form = await careForm(page);
    await form.locator(".photo-add input[type=file]").setInputFiles([await photo(page, 1600, 1200, "a.jpg"), await photo(page, 1200, 1600, "b.jpg")]);
    const review = page.getByRole("dialog", { name: "Review photos" });
    await review.getByRole("button", { name: "Crop photo 1" }).click();
    await expect(page.getByRole("dialog", { name: "Crop" })).toBeVisible();
    await checkEdges(page, info, `edges-${width}x${height}`, true);
  });
}

test("the editor keeps its edges as a window on a computer", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "mouse only");
  const form = await careForm(page);
  await form.locator(".photo-add input[type=file]").setInputFiles(await photo(page, 1600, 1200, "a.jpg"));
  await form.getByRole("button", { name: "Crop photo 1" }).click();
  await expect(page.getByRole("dialog", { name: "Crop" })).toBeVisible();
  await checkEdges(page, info, "edges-desktop", false);
});
