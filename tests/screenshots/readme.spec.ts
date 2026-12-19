import { expect, test, type Page } from "@playwright/test";

const take = async (page: Page, name: string) => {
  await page.evaluate(() => Promise.all([document.fonts.ready, ...document.getAnimations().map((animation) => animation.finished)]));
  await page.screenshot({ path: `docs/screenshots/${name}.png` });
};
const open = async (page: Page, path: string) => {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
};

for (const [name, path] of [["dashboard", "/dashboard"], ["issues", "/issues"], ["board", "/board"], ["project", "/projects/p-harbor"], ["team", "/team"]] as const) {
  test(name, async ({ page }) => {
    await open(page, path);
    await take(page, name);
  });
}

test("issue panel, dark", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await open(page, "/issues?issue=WS-104");
  await take(page, "issue-dark");
});

test("board, dark, with a message", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await open(page, "/board");
  await page.getByRole("button", { name: "Move WS-108 to In Progress" }).click();
  await expect(page.getByText("WS-108 moved")).toBeVisible();
  await page.evaluate(() => scrollTo(0, 0));
  await take(page, "board-dark");
});

test("form with errors", async ({ page }) => {
  await open(page, "/issues");
  await page.getByRole("button", { name: "New issue" }).click();
  await page.getByRole("button", { name: "Create issue" }).click();
  await expect(page.getByText("Enter a title.")).toBeVisible();
  await take(page, "issue-form");
});

test("narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/dashboard");
  await take(page, "mobile-dashboard");
  await open(page, "/board");
  await take(page, "mobile-board");
});
