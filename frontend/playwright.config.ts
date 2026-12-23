import { defineConfig } from "@playwright/test";
import { origin } from "./e2e/origin.js";

export default defineConfig({
  testDir: "./e2e",
  // Every test has its own page and the harness server only serves files.
  fullyParallel: true,
  retries: 0,
  workers: 4,
  reporter: [["line"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: origin,
    browserName: "chromium",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Axe and screenshots check content at rest, not halfway through a fade.
    // motion.spec.ts turns motion back on to test the fades themselves.
    reducedMotion: "reduce",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 1000 } } },
    { name: "mobile", use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: "node scripts/serve-harness.mjs",
    url: `${origin}/frontend/e2e/harness.html`,
    reuseExistingServer: false,
  },
});
