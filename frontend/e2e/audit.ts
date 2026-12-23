import { expect, type Page, type TestInfo } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFile } from "node:fs/promises";

// The panel's app bar clips its host and scrolls an inner box, so content that
// is too wide never widens the document. Measure that box as well.
export async function noOverflow(page: Page, label = "page") {
  const wide = await page.evaluate(() => {
    const content = document.querySelector("smart-plants-panel")?.shadowRoot?.querySelector("ha-top-app-bar-fixed")?.shadowRoot?.querySelector(".content");
    return [document.documentElement, content].flatMap(el => el && el.scrollWidth > el.clientWidth ? [`${el.className || el.localName} ${el.scrollWidth} > ${el.clientWidth}`] : []);
  });
  expect(wide, `${label}: no horizontal scroll`).toEqual([]);
}

// Runs every axe rule on the page and keeps the full result with the test.
// Axe cannot always decide the contrast of text over other layers; those
// results are listed in the output, any other undecided rule fails.
export async function audit(page: Page, info: TestInfo, name: string) {
  const result = await new AxeBuilder({ page }).analyze();
  const path = info.outputPath(`axe-${name}.json`);
  await writeFile(path, JSON.stringify(result, null, 2));
  await info.attach(`axe-${name}`, { path, contentType: "application/json" });
  process.stdout.write(`AXE ${info.project.name}/${name}: ${result.passes.length} rule passes; ${result.violations.length} violations; ${result.incomplete.length} incomplete (${result.incomplete.map(r => r.id).join(", ") || "none"})\n`);
  expect(result.violations, `${name}: ${JSON.stringify(result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })))}`).toEqual([]);
  expect(result.incomplete.map(rule => rule.id).filter(id => id !== "color-contrast"), `${name}: undecided rules`).toEqual([]);
  await noOverflow(page, name);
}
