import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { audit } from "./audit.js";

// Photos on care entries in the packaged artifact, with synthetic data: the
// Add photo control in the care form, the upload after saving, thumbnails in
// the history and the full-window viewer.
interface CarePhotoHarness { requests: Array<{ method: string; path: string }>; unexpected: string[] }
type HarnessWindow = { __smartPlantsHarness: CarePhotoHarness };

const url = "/frontend/e2e/harness.html";
const harness = (page: Page) => page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness);
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
// The save button of a new entry shares its name with the buttons that open the form.
const saveButton = (page: Page) => page.locator("smart-plants-panel #care-form .care-actions").getByRole("button", { name: "Log care", exact: true });
const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
// A 2 × 2 PNG, small enough to go up as it is.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNk+M/AwMDAxMDAwMDAAAA3cwMB2mTr3QAAAABJRU5ErkJggg==", "base64");


// On a touch screen picked photos open in a review first; Add puts them into the form.
async function addPhoto(page: Page, info: TestInfo) {
  await page.locator("smart-plants-panel #care-form .photo-add input[type=file]").setInputFiles({ name: "leaf.png", mimeType: "image/png", buffer: PNG });
  if (info.project.name === "mobile") await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Add", exact: true }).click();
}

test.beforeEach(async ({ page }) => { page.on("pageerror", error => { throw error; }); });
test.afterEach(async ({ page }) => { expect((await harness(page)).unexpected).toEqual([]); });

test("a photo picked in the care form uploads after the entry is saved", async ({ page }, info) => {
  await page.goto(`${url}?seed&carephotos`);
  await button(page, "Office Aloe").click();
  await tab(page, "Care").click();
  await button(page, "Log care").first().click();
  const form = page.locator("smart-plants-panel #care-form");
  await expect(form.getByText("Add photo", { exact: true })).toBeVisible();
  await addPhoto(page, info);
  await expect(form.getByRole("list", { name: "Photos for this entry" }).getByRole("img", { name: "Photo 1, not uploaded yet" })).toBeVisible();
  await expect(form.getByRole("status").filter({ hasText: "1 photo is uploaded on save." })).toBeVisible();
  await audit(page, info, "care-form-photo");
  await saveButton(page).click();
  // The overlay closes onto the new entry and says what was saved.
  await expect(form).toHaveCount(0);
  await expect(page.locator("smart-plants-panel .care-history .care-announce")).toHaveText("Watering saved with 1 photo.");
  const posts = (await harness(page)).requests.filter(r => r.method === "POST");
  expect(posts).toHaveLength(1);
  expect(posts[0]!.path).toMatch(/\/care\/[^/]+\/photos\?expected_revision=\d+&photo_key=[0-9a-f]{32}$/);
  // The new entry shows its photo in the history, highlighted and focused.
  await expect(page.getByRole("button", { name: /^Open photo 1 of 1: Watering on / })).toBeVisible();
  await expect(page.locator("smart-plants-panel .care-history li.flash")).toBeFocused();
});

// Photos are prepared through createImageBitmap; this holds them there until released.
const holdPreparing = (page: Page) => page.evaluate(() => {
  const w = window as unknown as { __releasePreparing: () => void };
  const original = window.createImageBitmap.bind(window);
  const gate = new Promise<void>(resolve => { w.__releasePreparing = resolve; });
  window.createImageBitmap = (async (...args: Parameters<typeof createImageBitmap>) => { await gate; return original(...args); }) as typeof createImageBitmap;
});
const releasePreparing = (page: Page) => page.evaluate(() => (window as unknown as { __releasePreparing: () => void }).__releasePreparing());
const holdUpload = (page: Page) => page.evaluate(() => { (window as unknown as { __smartPlantsHarness: { holdNext: Record<string, boolean> } }).__smartPlantsHarness.holdNext.care_photo_upload = true; });
const releaseUpload = (page: Page) => page.evaluate(() => (window as unknown as { __smartPlantsHarness: { release(key: string): void } }).__smartPlantsHarness.release("care_photo_upload"));

test("a photo shows a seedling while it is prepared and a vine while it uploads", async ({ page }, info) => {
  await page.goto(`${url}?seed&carephotos`);
  await button(page, "Office Aloe").click();
  await tab(page, "Care").click();
  await button(page, "Log care").first().click();
  const form = page.locator("smart-plants-panel #care-form");
  const list = form.getByRole("list", { name: "Photos for this entry" });
  await holdPreparing(page);
  await addPhoto(page, info);
  await expect(list.getByRole("img", { name: "Photo 1, preparing" })).toBeVisible();
  await expect(form.locator(".photo-previews li.preparing svg.sprout")).toBeVisible();
  await expect(form.locator(".photo-previews li.preparing button")).toHaveCount(0);
  await expect(form.getByRole("status").filter({ hasText: "Preparing 1 photo…" })).toBeVisible();
  await audit(page, info, "care-photo-preparing");
  await releasePreparing(page);
  await expect(list.getByRole("img", { name: "Photo 1, not uploaded yet" })).toBeVisible();
  await expect(form.locator(".photo-previews li.preparing")).toHaveCount(0);
  await holdUpload(page);
  await saveButton(page).click();
  await expect(list.getByRole("img", { name: "Photo 1, uploading, 50%" })).toBeVisible();
  await expect(form.getByRole("status").filter({ hasText: "Uploading photo 1 of 1, 50%" })).toBeVisible();
  await expect(form.locator(".photo-previews .vine")).toBeVisible();
  await expect(form.locator(".photo-previews .pct")).toHaveText(/^5\d%$/);
  await expect(form.locator(".photo-previews .vine .vl.on")).toHaveCount(2);
  await audit(page, info, "care-photo-uploading");
  await releaseUpload(page);
  await expect(form).toHaveCount(0);
  await expect(page.locator("smart-plants-panel .care-history .care-announce")).toHaveText("Watering saved with 1 photo.");
  await expect(page.locator("smart-plants-panel .care-history .photo-grid.sprouting")).toHaveCount(1);
  await expect(page.locator("smart-plants-panel .care-history .photo-grid.sprouting")).toHaveCount(0, { timeout: 5000 });
});

test("the viewer shows one entry's photos, moves by key and closes with Escape", async ({ page }, info) => {
  await page.goto(`${url}?seed&carephotos`);
  await button(page, "Office Aloe").click();
  // Recent care: one thumbnail with "+1".
  const recent = page.getByRole("button", { name: /^Open photo 1 of 2: Repotting on / });
  await expect(recent).toContainText("+1");
  await tab(page, "Care").click();
  await expect(button(page, "With photos")).toBeVisible();
  const second = page.getByRole("button", { name: /^Open photo 2 of 2: Repotting on / });
  await second.click();
  const dialog = page.getByRole("dialog", { name: /^Repotting · / });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText("Photo 2 of 2", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Moved to a larger pot", { exact: true })).toBeVisible();
  await expect(dialog.locator("sp-care-photo img")).toHaveJSProperty("naturalWidth", 160);
  await audit(page, info, "care-photo-viewer");
  await page.keyboard.press("ArrowLeft");
  await expect(dialog.getByText("Photo 1 of 2", { exact: true })).toBeVisible();
  const gets = (await harness(page)).requests.filter(r => r.method === "GET" && r.path.includes("/photos/"));
  expect(gets.some(r => r.path.includes("size=large&v="))).toBe(true);
  expect(gets.every(r => /size=(thumb|thumb2x|large)&v=[0-9a-f]+$/.test(r.path))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(second).toBeFocused();
});

test("a note can be only a photo", async ({ page }, info) => {
  await page.goto(`${url}?seed&carephotos`);
  await button(page, "Office Aloe").click();
  await tab(page, "Care").click();
  await button(page, "Log care").first().click();
  const form = page.locator("smart-plants-panel #care-form");
  await form.getByRole("combobox", { name: "Care type" }).selectOption("note");
  await addPhoto(page, info);
  await expect(form.getByRole("textbox", { name: "Note (optional with a photo)" })).toBeVisible();
  await audit(page, info, "photo-note-form");
  await saveButton(page).click();
  await expect(page.locator("smart-plants-panel .care-history .care-announce")).toHaveText("Note saved with 1 photo.");
  const posts = (await harness(page)).requests.filter(r => r.method === "POST");
  expect(posts.map(r => r.path)).toEqual([expect.stringMatching(/\/care\/photos$/)]);
  await expect(page.getByRole("button", { name: /^Open photo 1 of 1: Note on / })).toBeVisible();
});
