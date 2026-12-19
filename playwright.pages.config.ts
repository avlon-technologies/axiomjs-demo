import { defineConfig, devices } from "@playwright/test";

/** Tests the build for GitHub Pages, which lives in a subfolder. Run `npm run build:pages` first. */
export default defineConfig({
  testDir: "tests/pages",
  reporter: [["list"]],
  use: { ...devices["Desktop Chrome"], baseURL: process.env.PAGES_URL ?? "http://localhost:5182/axiomjs-demo/" },
  ...(!process.env.PAGES_URL && {
    webServer: { command: "npx vite preview --base=/axiomjs-demo/ --outDir dist-pages --port 5182 --strictPort", port: 5182, reuseExistingServer: false },
  }),
});
