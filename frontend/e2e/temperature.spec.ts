import { test, expect } from "@playwright/test";

const harness = "/frontend/e2e/harness.html";

test("Fahrenheit readings and winter edits use Celsius on the wire", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-11-22T12:00:00Z"));
  await page.goto(`${harness}?seed&reading&dormant&tz=UTC&fahrenheit`);
  await page.getByRole("button", { name: "Office Aloe", exact: true }).click();
  const header = page.locator(".header-card");
  await expect(header.getByText("48.2 °F", { exact: false }).first()).toBeVisible();
  await header.getByRole("button", { name: "Add winter values" }).click();
  const dialog = page.locator("dialog.winter-dialog");
  const cold = dialog.getByLabel("Too cold below");
  await expect(cold).toHaveValue("50");
  await cold.fill("32");
  await expect(dialog).toContainText("Normally 50 °F");
  await dialog.getByRole("button", { name: "Save winter values" }).click();
  await expect(dialog).toHaveCount(0);
  const messages = await page.evaluate(() => (window as unknown as { __smartPlantsHarness: { messages: unknown[] } }).__smartPlantsHarness.messages);
  expect(messages).toContainEqual(expect.objectContaining({ type: "smart_plants/plants/set_winter_thresholds",
    winter_thresholds: { temperature: { cold_threshold_celsius: 0, cold_clear_celsius: 2, hot_threshold_celsius: 35, hot_clear_celsius: 32 } } }));
});

for (const role of ["temperature", "soil_temperature"]) {
  test(`Fahrenheit ${role} saves only the changed value`, async ({ page }) => {
    await page.goto(`${harness}?diagnostics&fahrenheit`);
    await page.getByRole("button", { name: "Diagnostics Plant", exact: true }).click();
    await page.getByRole("tab", { name: "Settings", exact: true }).click();
    await page.getByRole("button", { name: /^Other targets/ }).click();
    await page.locator(`button[aria-controls="${role}_stress-editor"]`).click();
    const editor = page.locator(`#${role}_stress-editor`);
    const cold = editor.getByLabel("Cold trigger (°F)");
    await expect(cold).toHaveValue("50.5");
    await expect(cold).toHaveAttribute("min", role === "temperature" ? "-40" : "-4");
    await expect(cold).toHaveAttribute("max", role === "temperature" ? "176" : "140");
    await editor.getByRole("button", { name: "Save thresholds" }).click();
    await expect(editor).toHaveCount(0);
    await page.locator(`button[aria-controls="${role}_stress-editor"]`).click();
    await editor.getByLabel("Hot trigger (°F)").fill("200");
    await editor.getByRole("button", { name: "Save thresholds" }).click();
    await expect(editor).toContainText("0.9 °F");
    await editor.getByLabel("Hot trigger (°F)").fill("96.8");
    await editor.getByRole("button", { name: "Save thresholds" }).click();
    await expect(editor).toHaveCount(0);
    const messages = await page.evaluate(() => (window as unknown as { __smartPlantsHarness: { messages: unknown[] } }).__smartPlantsHarness.messages);
    expect(messages).toContainEqual(expect.objectContaining({ type: "smart_plants/roles/set_threshold_overrides", role,
      values: { cold_threshold_celsius: 10.3, cold_clear_celsius: 12, hot_clear_celsius: 32, hot_threshold_celsius: 35 } }));
    expect(messages).toContainEqual(expect.objectContaining({ type: "smart_plants/roles/set_threshold_overrides", role,
      values: { cold_threshold_celsius: 10.3, cold_clear_celsius: 12, hot_clear_celsius: 32, hot_threshold_celsius: 36 } }));
  });
}
