import { defineConfig, devices } from "@playwright/test";
import tests from "./playwright.config";

/** Takes the pictures for the README from the production build. */
export default defineConfig({
  ...tests,
  testDir: "tests/screenshots",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } }],
});
