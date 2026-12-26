import { expect, test, type Page } from "@playwright/test";
import type { PlantRecord } from "../src/types.js";
import { audit, noOverflow } from "./audit.js";

// The "Placement and water" card on a plant's Settings tab, in the packaged
// artifact with synthetic data. Every change is saved right away.
type HarnessWindow = { __smartPlantsHarness: { plants: PlantRecord[]; messages: Array<Record<string, unknown>> } };
const card = (page: Page) => page.locator("smart-plants-panel .placement-card");
const placement = (page: Page) => card(page).getByRole("combobox", { name: "Placement", exact: true });
const detect = (page: Page) => card(page).getByRole("switch", { name: "Detect waterings", exact: true });
const answer = (page: Page, name: string) => card(page).getByRole("button", { name, exact: true });
const lastUpdate = (page: Page) => page.evaluate(() => (window as unknown as HarnessWindow).__smartPlantsHarness.messages.filter(m => m.type === "smart_plants/plants/update").at(-1));

async function openSettings(page: Page, name: string) {
  await page.goto("/frontend/e2e/harness.html?seed");
  await page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("tab", { name: "Settings", exact: true }).click();
  await expect(card(page)).toBeVisible();
}

test("placement, rain and detection follow each other and keep the keyboard focus", async ({ page }, info) => {
  await openSettings(page, "Office Aloe");
  await expect(detect(page)).toBeChecked();
  await expect(answer(page, "Yes, open")).toHaveCount(0);

  await placement(page).selectOption("balcony");
  await expect(card(page)).toContainText("Not answered yet");
  await expect(detect(page)).not.toBeChecked();
  expect(await lastUpdate(page)).toMatchObject({ placement: { mode: "balcony", exposure: "partial_sun", rain_exposure: null, container: true } });
  await audit(page, info, "placement-unanswered");

  await answer(page, "No, covered").focus();
  await page.keyboard.press("Enter");
  await expect(answer(page, "No, covered")).toHaveAttribute("aria-pressed", "true");
  await expect(answer(page, "No, covered")).toBeFocused();
  await expect(detect(page)).toBeChecked();

  await detect(page).focus();
  await page.keyboard.press("Space");
  await expect(detect(page)).not.toBeChecked();
  await expect(detect(page)).toBeFocused();
  expect(await lastUpdate(page)).toMatchObject({ watering_detection: false });
  await card(page).getByRole("button", { name: "Use the default for this placement" }).click();
  await expect(detect(page)).toBeChecked();
  await expect(detect(page)).toBeFocused();
  await expect(card(page).getByRole("button", { name: "Use the default for this placement" })).toHaveCount(0);

  await placement(page).selectOption("outdoor");
  await expect(answer(page, "Yes, open")).toHaveAttribute("aria-pressed", "true");
  await expect(detect(page)).not.toBeChecked();
  await noOverflow(page);
});

test("the card lines up with the cards around it", async ({ page }, info) => {
  await openSettings(page, "Garden Fern");
  const edges = await page.evaluate(() => {
    const root = document.querySelector("smart-plants-panel")!.shadowRoot!;
    const at = (heading: string) => {
      const section = root.querySelector(`#${heading}`)!.closest("section")!; const box = section.getBoundingClientRect();
      const row = section.querySelector(".setrow")!; const text = row.querySelector(".setrow-h")!.getBoundingClientRect();
      return { left: box.left, right: box.right, text: text.left - box.left, heading: section.querySelector("h3")!.getBoundingClientRect().left - box.left, end: box.right - row.lastElementChild!.getBoundingClientRect().right };
    };
    return [at("placement-heading"), at("manage-heading")];
  });
  const [placementCard, manageCard] = edges;
  // On a phone the controls sit below the text, where a button and a select may differ in width.
  if (info.project.name === "mobile") { placementCard!.end = 0; manageCard!.end = 0; }
  expect(placementCard).toEqual(manageCard);
});

test("text buttons line up with the texts and fields around them", async ({ page }, info) => {
  await openSettings(page, "Garden Fern");
  const lefts = await page.evaluate(() => {
    const root = document.querySelector("smart-plants-panel")!.shadowRoot!;
    // Where the label starts, not the button with its padding.
    const label = (element: Element) => { const range = document.createRange(); range.selectNode([...element.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())!); return range.getBoundingClientRect(); };
    const rows = [...root.querySelector("#setting-name")!.closest("section")!.querySelectorAll(".setrow")];
    return {
      rows: rows.map(row => [label(row.querySelector(".setrow-h")!).left, label(row.querySelector(".btn.text")!).left].map(Math.round)),
      targets: [Math.round(root.querySelector(".thr input")!.getBoundingClientRect().left), Math.round(label(root.querySelector(".targets-actions .btn.text")!).left)],
      ends: [root.querySelector("#placement-select")!.getBoundingClientRect(), ...rows.map(row => label(row.querySelector(".btn.text")!))].map(box => Math.round(box.right)),
    };
  });
  expect(lefts.targets[1]).toBe(lefts.targets[0]);
  expect(lefts.rows).toHaveLength(4);
  if (info.project.name === "mobile") for (const [text, button] of lefts.rows) expect(button).toBe(text);
  else for (const end of lefts.ends) expect(end).toBe(lefts.ends[0]);
});
