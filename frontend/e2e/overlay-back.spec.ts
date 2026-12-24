import { expect, test, type Page } from "@playwright/test";
import { audit } from "./audit.js";

// Back in the browser, as Android's back gesture, with a layer open in the
// packaged artifact: the care form, the photo review, the crop view and the
// photo viewer close one by one, and nothing is left behind in the browser's
// history. Also the short messages inside the photo viewer.
type HarnessWindow = { __smartPlantsHarness: { unexpected: string[]; holdNext: Record<string, boolean>; release(key: string): void; emit(name: string): void } };

const url = "/frontend/e2e/harness.html";
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: typeof name === "string" });
const sheet = (page: Page) => page.locator("smart-plants-panel #care-form");
const viewer = (page: Page) => page.locator("smart-plants-panel sp-photo-viewer");
const timeline = (page: Page) => page.locator("smart-plants-panel .care-history .tl");
const note = (page: Page) => sheet(page).getByRole("textbox", { name: /note/i });
const layer = (page: Page) => page.evaluate(() => (history.state as { smartPlantsLayer?: number } | null)?.smartPlantsLayer ?? 0);
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGNk+M/AwMDAxMDAwMDAAAA3cwMB2mTr3QAAAABJRU5ErkJggg==", "base64");

// The browser's own Back and Forward, without waiting for a page load.
const back = (page: Page) => page.evaluate(() => history.back());
const forward = (page: Page) => page.evaluate(() => history.forward());

async function openCare(page: Page) {
  await page.goto(`${url}?seed&carephotos&timeline`);
  await button(page, "Office Aloe").click();
  await page.getByRole("tab", { name: "Care", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Care history" })).toBeVisible();
}
async function openForm(page: Page) {
  await button(page, "Log care").last().click();
  await expect(sheet(page)).toBeVisible();
  await expect.poll(() => layer(page)).toBe(1);
}
async function onCare(page: Page, address: string) {
  await expect.poll(() => layer(page)).toBe(0);
  await expect(page.getByRole("heading", { name: "Care history" })).toBeVisible();
  expect(page.url()).toBe(address);
}

test.beforeEach(async ({ page }) => { page.on("pageerror", error => { throw error; }); });
test.afterEach(async ({ page }) => { expect(await page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness?.unexpected ?? [])).toEqual([]); });

test("Back closes an untouched care form and stays on the plant", async ({ page }) => {
  await openCare(page); const address = page.url();
  await openForm(page);
  expect(page.url()).toBe(address);
  await back(page);
  await expect(sheet(page)).toHaveCount(0);
  await onCare(page, address);
  // Forward has nothing to show again and changes nothing.
  await forward(page);
  await page.waitForTimeout(100);
  await expect(sheet(page)).toHaveCount(0);
  await onCare(page, address);
});

test("Back asks before typed text is lost, and no keeps the form", async ({ page }) => {
  await openCare(page); const address = page.url();
  await openForm(page);
  await note(page).fill("Fresh water");
  await back(page);
  await expect(sheet(page).locator(".care-ask")).toBeVisible();
  await expect.poll(() => layer(page)).toBe(1);
  // Back answers the open question with no.
  await back(page);
  await expect(sheet(page).locator(".care-ask")).toHaveCount(0);
  await expect(note(page)).toHaveValue("Fresh water");
  await expect.poll(() => layer(page)).toBe(1);
  expect(page.url()).toBe(address);
  await back(page);
  await sheet(page).locator(".care-ask").getByRole("button", { name: "Discard", exact: true }).click();
  await expect(sheet(page)).toHaveCount(0);
  await onCare(page, address);
});

test("Escape repeated without other input asks once and keeps the question", async ({ page }) => {
  await openCare(page);
  await openForm(page);
  await note(page).fill("Fresh water");
  // Odd presses ask, even ones answer the question with no.
  for (const asked of [1, 0, 1]) {
    await page.keyboard.press("Escape");
    await expect(sheet(page).locator(".care-ask")).toHaveCount(asked);
    await expect(sheet(page)).toBeVisible();
  }
  await expect(note(page)).toHaveValue("Fresh water");
  await expect.poll(() => layer(page)).toBe(1);
});

for (const how of ["button", "Escape", "swipe"] as const) {
  test(`closing the form by ${how} leaves no history entry behind`, async ({ page }, info) => {
    test.skip(how === "swipe" && info.project.name !== "mobile", "the sheet of phones only");
    await openCare(page); const address = page.url();
    // The page Back led to before.
    await page.evaluate(() => { history.replaceState({ before: true }, ""); history.pushState(null, ""); });
    await openForm(page);
    if (how === "button") await sheet(page).locator(".close").click();
    else if (how === "Escape") await page.keyboard.press("Escape");
    else {
      const head = (await sheet(page).locator(".top").boundingBox())!;
      await page.mouse.move(head.x + 60, head.y + 10); await page.mouse.down(); await page.mouse.move(head.x + 60, head.y + 220, { steps: 6 }); await page.mouse.up();
    }
    await expect(sheet(page)).toHaveCount(0);
    await onCare(page, address);
    await back(page);
    await expect.poll(() => page.evaluate(() => (history.state as { before?: boolean } | null)?.before)).toBe(true);
  });
}

test("Back closes the crop view, the review and the form one by one", async ({ page }, info) => {
  await openCare(page); const address = page.url();
  await openForm(page);
  const phone = info.project.name === "mobile";
  await sheet(page).locator(".photo-add input[type=file]").setInputFiles({ name: "leaf.png", mimeType: "image/png", buffer: PNG });
  const review = page.getByRole("dialog", { name: "Review photos" }); const editor = page.getByRole("dialog", { name: "Crop" });
  if (phone) {
    // New photos in the review are not dropped without a question.
    await expect(review).toBeVisible();
    await expect.poll(() => layer(page)).toBe(2);
    const questions: string[] = [];
    page.once("dialog", d => { questions.push(d.message()); void d.dismiss(); });
    await back(page);
    await expect.poll(() => questions).toEqual(["Discard photos?"]);
    await expect(review).toBeVisible();
    await expect.poll(() => layer(page)).toBe(2);
    // Chrome on Android gives the back gesture to the dialog like Escape,
    // and closes it by itself when it is repeated.
    page.on("dialog", d => { questions.push(d.message()); void d.dismiss(); });
    // Each press waits for its question: a key pressed while one is open is lost.
    for (let i = 2; i <= 4; i++) {
      await page.keyboard.press("Escape");
      await expect.poll(() => questions.length).toBe(i);
    }
    await expect(review).toBeVisible();
    await expect.poll(() => layer(page)).toBe(2);
    // One question per press, none late.
    expect(questions).toHaveLength(4);
    await review.getByRole("button", { name: "Crop photo 1" }).click();
  } else await sheet(page).getByRole("button", { name: "Crop photo 1" }).click();
  await expect(editor).toBeVisible();
  await expect.poll(() => layer(page)).toBe(phone ? 3 : 2);
  await back(page);
  await expect(editor).toHaveCount(0);
  if (phone) {
    await expect(review).toBeVisible();
    await review.getByRole("button", { name: "Add", exact: true }).click();
    await expect(review).toHaveCount(0);
  }
  await expect(sheet(page).getByRole("img", { name: "Photo 1, not uploaded yet" })).toBeVisible();
  await expect.poll(() => layer(page)).toBe(1);
  await back(page);
  await sheet(page).locator(".care-ask").getByRole("button", { name: "Discard", exact: true }).click();
  await expect(sheet(page)).toHaveCount(0);
  await onCare(page, address);
});

test("Back does not stop a running upload", async ({ page }, info) => {
  await openCare(page); const address = page.url();
  await openForm(page);
  await sheet(page).locator(".photo-add input[type=file]").setInputFiles({ name: "leaf.png", mimeType: "image/png", buffer: PNG });
  if (info.project.name === "mobile") await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Add", exact: true }).click();
  await expect(sheet(page).getByRole("img", { name: "Photo 1, not uploaded yet" })).toBeVisible();
  await page.evaluate(() => { (window as unknown as HarnessWindow).__smartPlantsHarness.holdNext.care_photo_upload = true; });
  await sheet(page).locator(".care-actions").getByRole("button", { name: "Log care", exact: true }).click();
  await expect(sheet(page)).toHaveAttribute("locked", "");
  for (let i = 0; i < 2; i++) {
    await back(page);
    await page.waitForTimeout(100);
    await expect(sheet(page)).toBeVisible();
    await expect.poll(() => layer(page)).toBe(1);
  }
  await page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness.release("care_photo_upload"));
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.locator("smart-plants-panel .care-history li.flash, smart-plants-panel .care-history .flash").first()).toBeVisible();
  await onCare(page, address);
});

test("going back from another page passes over the entry of a form left open", async ({ page }) => {
  await openCare(page); const address = page.url();
  await openForm(page);
  // Home Assistant leaves for another page while the form is open.
  await page.evaluate(() => { history.pushState(null, "", "/lovelace"); document.querySelector("smart-plants-panel")!.remove(); });
  await page.waitForTimeout(50);
  expect(new URL(page.url()).pathname).toBe("/lovelace");
  await back(page);
  await expect.poll(() => page.url()).toBe(address);
  await expect.poll(() => layer(page)).toBe(0);
});

test("Back closes the photo viewer, also after paging", async ({ page }) => {
  await openCare(page); const address = page.url();
  await button(page, "With photos").click();
  await timeline(page).getByRole("button", { name: /^Open photo / }).first().click();
  await expect(viewer(page).getByText("Photo 1 of 3", { exact: true })).toBeVisible();
  await expect.poll(() => layer(page)).toBe(1);
  await viewer(page).getByRole("button", { name: "Next photo" }).click();
  await expect(viewer(page).getByText("Photo 2 of 3", { exact: true })).toBeVisible();
  await back(page);
  await expect(viewer(page)).toHaveCount(0);
  await onCare(page, address);
});

test("a reload with the form open starts without a stray entry", async ({ page }) => {
  await openCare(page); const address = page.url();
  await openForm(page);
  await page.reload();
  await expect.poll(() => layer(page)).toBe(0);
  expect(page.url()).toBe(address);
  await button(page, "Office Aloe").click();
  await page.getByRole("tab", { name: "Care", exact: true }).click();
  await openForm(page);
  await back(page);
  await expect(sheet(page)).toHaveCount(0);
  await onCare(page, address);
});

test("a removed photo is confirmed inside the viewer, a failed removal too", async ({ page }, info) => {
  page.on("dialog", d => void d.accept());
  await page.addInitScript(() => { (window as unknown as { toasts: string[] }).toasts = []; window.addEventListener("hass-notification", e => (window as unknown as { toasts: string[] }).toasts.push((e as CustomEvent<{ message: string }>).detail.message)); });
  const toasts = () => page.evaluate(() => (window as unknown as { toasts: string[] }).toasts);
  const remove = async () => {
    await viewer(page).getByRole("button", { name: "Photo options" }).click();
    await page.getByRole("menuitem", { name: "Remove photo" }).dispatchEvent("click");
  };
  await openCare(page);
  await button(page, "With photos").click();
  await timeline(page).getByRole("button", { name: /^Open photo / }).first().click();
  // The first removal fails.
  await page.evaluate(() => { const real = window.fetch; window.fetch = async (input, init) => {
    if (init?.method !== "DELETE") return real(input, init);
    window.fetch = real; return Response.json({ error: { code: "storage_failed" } }, { status: 500 });
  }; });
  await remove();
  await expect(viewer(page).getByRole("alert")).toBeVisible();
  await remove();
  const message = viewer(page).getByRole("status").getByText("Photo removed", { exact: true });
  await expect(message).toBeVisible();
  await expect(viewer(page).getByRole("alert")).toHaveCount(0);
  // Inside the photo's area, clear of the buttons and the caption.
  const box = (await message.boundingBox())!; const stage = (await viewer(page).locator(".stage").boundingBox())!;
  expect(box.y + box.height).toBeLessThanOrEqual(stage.y + stage.height);
  expect(box.x).toBeGreaterThanOrEqual(16);
  expect(await toasts()).toEqual([]);
  await audit(page, info, "viewer-message");
  await remove(); await expect(viewer(page).getByText("Photo 1 of 1", { exact: true })).toBeVisible();
  await remove(); await expect(viewer(page)).toHaveCount(0);
  await expect.poll(toasts).toEqual(["Photo removed"]);
  await expect.poll(() => layer(page)).toBe(0);
});

// The care timeline of all plants, whose viewer sits in the page's own shadow root.
const timelinePage = (page: Page) => page.locator("smart-plants-panel smart-plants-timeline");
const plantTitle = (page: Page) => page.getByRole("heading", { level: 1, name: "Office Aloe" });
const jump = (page: Page, delta: number) => page.evaluate(n => history.go(n), delta);
async function openTimelinePage(page: Page) {
  await page.goto(`${url}?seed&carephotos&timeline&globaltimeline`);
  await page.locator("smart-plants-panel ha-icon-button.header-timeline").click();
  await expect(timelinePage(page).locator(".tl-entry")).toHaveCount(5);
}
// From the timeline to a plant's form with a photo that isn't saved.
async function formFromTimeline(page: Page, phone: boolean) {
  await openTimelinePage(page);
  await timelinePage(page).getByRole("button", { name: "Open Office Aloe" }).last().click();
  await expect(plantTitle(page)).toBeVisible();
  const address = page.url();
  await openForm(page);
  await sheet(page).locator(".photo-add input[type=file]").setInputFiles({ name: "leaf.png", mimeType: "image/png", buffer: PNG });
  if (phone) await page.getByRole("dialog", { name: "Review photos" }).getByRole("button", { name: "Add", exact: true }).click();
  await expect(sheet(page).getByRole("img", { name: "Photo 1, not uploaded yet" })).toBeVisible();
  await expect.poll(() => layer(page)).toBe(1);
  return address;
}

test("Back in the care timeline's photo viewer closes only the viewer", async ({ page }) => {
  await openTimelinePage(page); const address = page.url();
  await timelinePage(page).getByRole("button", { name: /^Open photo / }).first().click();
  const open = timelinePage(page).locator("sp-photo-viewer");
  await expect(open.getByText(/^Photo 1 of /)).toBeVisible();
  await expect.poll(() => layer(page)).toBe(1);
  await open.getByRole("button", { name: "Next photo" }).click();
  await expect(open.getByText(/^Photo 2 of /)).toBeVisible();
  await back(page);
  await expect(open).toHaveCount(0);
  await expect(timelinePage(page).locator(".tl-entry")).toHaveCount(5);
  await expect.poll(() => layer(page)).toBe(0);
  expect(page.url()).toBe(address);
  expect(new URL(address).pathname).toBe("/smart-plants/timeline");
  // The next Back leaves the timeline, as it did before.
  await back(page);
  await expect(timelinePage(page)).toHaveCount(0);
});

test("a lost connection shows inside the care timeline's photo viewer", async ({ page }) => {
  await openTimelinePage(page);
  await timelinePage(page).getByRole("button", { name: /^Open photo / }).first().click();
  const open = timelinePage(page).locator("sp-photo-viewer");
  await expect(open.getByText(/^Photo 1 of /)).toBeVisible();
  await page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness.emit("disconnected"));
  await expect(open.getByRole("alert")).toBeVisible();
  await expect(open.getByRole("alert")).toHaveText(/\w/);
  // Gone once the connection is back.
  await page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness.emit("ready"));
  await expect(open.getByRole("alert")).toHaveCount(0);
});

test("a retired plant's photo viewer closes on Back and shows a lost connection", async ({ page }) => {
  await openTimelinePage(page);
  // The seeded retired plant has no photo of its own.
  await page.evaluate(() => { const state = (window as unknown as { __smartPlantsHarness: { archived: { id: string; events: Record<string, unknown>[] }[]; plants: { care_events: { photos?: string[] }[] }[] } }).__smartPlantsHarness; state.archived[0]!.events[0]!.photos = state.plants[0]!.care_events.find(e => e.photos)!.photos; });
  await timelinePage(page).getByRole("button", { name: "Open Old Basil" }).first().click();
  const archive = page.locator("smart-plants-panel smart-plants-archive"); const open = archive.locator("sp-photo-viewer");
  await expect(archive).toContainText("Old Basil"); const address = page.url();
  await archive.getByRole("button", { name: /^Open photo / }).first().click();
  await expect(open.getByText(/^Photo 1 of /)).toBeVisible();
  await expect.poll(() => layer(page)).toBe(1);
  await page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness.emit("disconnected"));
  await expect(open.getByRole("alert")).toHaveText(/\w/);
  await back(page);
  await expect(open).toHaveCount(0);
  await expect.poll(() => layer(page)).toBe(0);
  expect(page.url()).toBe(address);
  await expect(archive).toContainText("Old Basil");
});

test("Back closes the care timeline's filter on a phone", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "the filter is a sheet on phones only");
  await openTimelinePage(page); const address = page.url();
  await timelinePage(page).locator("button.fbtn").click();
  const filter = page.getByRole("dialog", { name: "Filter" });
  await expect(filter).toBeVisible();
  await expect.poll(() => layer(page)).toBe(1);
  await back(page);
  await expect(filter).toHaveCount(0);
  await expect(timelinePage(page).locator(".tl-entry")).toHaveCount(5);
  await expect.poll(() => layer(page)).toBe(0);
  expect(page.url()).toBe(address);
});

test("a form opened on a plant from the timeline: Back closes the form first, then returns to the entry", async ({ page }, info) => {
  const address = await formFromTimeline(page, info.project.name === "mobile");
  await back(page);
  const ask = sheet(page).locator(".care-ask");
  await expect(ask).toBeVisible();
  await ask.locator(".keep").click();
  await expect(ask).toHaveCount(0);
  await expect.poll(() => layer(page)).toBe(1);
  expect(page.url()).toBe(address);
  await back(page);
  await ask.getByRole("button", { name: "Discard", exact: true }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect.poll(() => layer(page)).toBe(0);
  await expect(plantTitle(page)).toBeVisible();
  await back(page);
  await expect(timelinePage(page)).toBeVisible();
  await expect(timelinePage(page).getByRole("button", { name: "Open Office Aloe" }).last()).toBeFocused();
});

test("Back over two entries at once asks, and no keeps the plant and the form", async ({ page }, info) => {
  const address = await formFromTimeline(page, info.project.name === "mobile");
  const questions: string[] = [];
  page.once("dialog", d => { questions.push(d.message()); void d.dismiss(); });
  await jump(page, -2);
  await expect.poll(() => questions).toHaveLength(1);
  await expect(sheet(page).getByRole("img", { name: "Photo 1, not uploaded yet" })).toBeVisible();
  // The form has its entry again, so the next Back asks about the form.
  await expect.poll(() => layer(page)).toBe(1);
  expect(page.url()).toBe(address);
  await back(page);
  await sheet(page).locator(".care-ask").getByRole("button", { name: "Discard", exact: true }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect.poll(() => layer(page)).toBe(0);
  await expect(plantTitle(page)).toBeVisible();
  await back(page);
  await expect(timelinePage(page)).toBeVisible();
});

test("jumping from the care timeline's photo viewer back to a plant leaves no viewer behind", async ({ page }) => {
  await openTimelinePage(page);
  await timelinePage(page).getByRole("button", { name: "Open Office Aloe" }).last().click();
  await expect(plantTitle(page)).toBeVisible();
  // To the timeline again as a new entry, as from Home Assistant's sidebar.
  await page.evaluate(() => { history.pushState(null, "", "/smart-plants/timeline"); window.dispatchEvent(new CustomEvent("location-changed")); });
  await expect(timelinePage(page)).toBeVisible();
  await timelinePage(page).getByRole("button", { name: /^Open photo / }).first().click();
  await expect.poll(() => layer(page)).toBe(1);
  await jump(page, -2);
  await expect(plantTitle(page)).toBeVisible();
  await expect(timelinePage(page).locator("sp-photo-viewer")).toHaveCount(0);
  // The plant's page can be used, and its form is the only layer.
  await openForm(page);
  await expect.poll(() => layer(page)).toBe(1);
  await back(page);
  await expect(sheet(page)).toHaveCount(0);
  await expect(plantTitle(page)).toBeVisible();
  await expect.poll(() => layer(page)).toBe(0);
});
