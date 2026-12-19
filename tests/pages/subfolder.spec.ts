import { expect, test } from "@playwright/test";

const PAGES = ["dashboard", "projects", "projects/p-harbor", "issues?issue=WS-104", "board", "team", "team/m-dele", "settings", "nowhere"];

test("every link on every page stays inside the subfolder", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const outside = await page.locator("a[href]").evaluateAll((links) =>
      (links as HTMLAnchorElement[]).filter((link) => link.protocol !== "mailto:" && !link.pathname.startsWith("/axiomjs-demo/")).map((link) => link.href),
    );
    expect(outside, path).toEqual([]);
  }
});

test("the start page, navigation, deep links and reloading work", async ({ page }) => {
  await page.goto("");
  await expect(page).toHaveURL(/\/axiomjs-demo\/dashboard$/);
  await page.getByRole("navigation", { name: "Projects" }).getByRole("link", { name: /Harbor/ }).click();
  await expect(page).toHaveURL(/\/axiomjs-demo\/projects\/p-harbor$/);
  await page.getByRole("link", { name: "Add a waiting list for full weekends" }).click();
  await expect(page).toHaveURL(/\/axiomjs-demo\/projects\/p-harbor\?issue=WS-108$/);
  await page.reload();
  await expect(page.getByRole("complementary", { name: "Issue WS-108" })).toBeVisible();
  await page.getByRole("button", { name: "Close issue" }).click();
  await expect(page).toHaveURL(/\/axiomjs-demo\/projects\/p-harbor$/);
});
