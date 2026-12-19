import { expect, test as base, type Locator, type Page } from "@playwright/test";

/** Every test fails on an uncaught error, a console message of level error, or a request that leaves the machine. */
export const test = base.extend<{ health: void }>({
  health: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
      page.on("request", (request) => !/^(http:\/\/localhost|data:|blob:)/.test(request.url()) && problems.push(request.url()));
      await use();
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

export const open = async (page: Page, path: string, heading: string | RegExp) => {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
};

export const navigate = async (page: Page, name: string) => {
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
};

export const column = (page: Page, name: string): Locator => page.getByRole("region", { name, exact: true });
export const card = (page: Page, id: string): Locator => page.locator(`#card-${id}`);
export const panel = (page: Page, id: string): Locator => page.getByRole("complementary", { name: `Issue ${id}` });
export const message = (page: Page, text: string | RegExp): Locator => page.getByRole("status", { name: "Messages" }).getByText(text);

/** Checks the current page with axe-core. */
export async function expectAccessible(page: Page): Promise<void> {
  // Colors are not final while something still fades in.
  await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished)));
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  const violations = await page.evaluate(async () => {
    const result = await (window as any).axe.run();
    return result.violations.map((violation: any) => `${violation.id}: ${violation.nodes.map((node: any) => `${node.html} ${node.failureSummary}`).join(" | ")}`);
  });
  expect(violations).toEqual([]);
}
