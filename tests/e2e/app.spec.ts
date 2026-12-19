import { card, column, expect, expectAccessible, navigate, open, panel, test } from "./helpers";

test("pages, titles, browser history and unknown addresses", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page).toHaveTitle("Dashboard – Workstream");
  await navigate(page, "Projects");
  await page.getByRole("main").getByRole("link", { name: "Field crew app" }).click();
  await expect(page).toHaveTitle("Field crew app – Workstream");
  await page.getByRole("link", { name: "Meter data pipeline" }).last().click();
  await expect(page.getByRole("heading", { level: 1, name: "Meter data pipeline" })).toBeVisible();
  await expect(page.getByRole("main")).toBeFocused();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Field crew app" })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole("heading", { level: 1, name: "Meter data pipeline" })).toBeVisible();
  for (const [path, heading] of [["/nowhere", "Page not found"], ["/projects/x", "Project not found"], ["/team/x", "Team member not found"]] as const) await open(page, path, heading);
  await page.goto("/issues?issue=WS-999");
  await expect(page.getByRole("heading", { name: "Issue not found" })).toBeVisible();
});

test("preferences and filters survive a reload, and filters apply to the list and the board", async ({ page }) => {
  await open(page, "/settings", "Settings");
  await page.getByLabel("Dark").check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Default view").selectOption("Board");

  await navigate(page, "Issues");
  await page.getByLabel("Project", { exact: true }).selectOption("Field crew app");
  await page.getByLabel("Priority", { exact: true }).selectOption("High");
  await page.getByLabel("Search issues").fill("battery");
  await expect(page.getByText("1 of 36 issues")).toBeVisible();

  await page.goto("/");
  await expect(page).toHaveURL(/\/board$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByLabel("Project", { exact: true })).toHaveValue("p-field");
  await expect(page.getByLabel("Search issues")).toHaveValue("");
  await expect(page.locator(".issue-card")).toHaveCount(3);
  await page.getByRole("button", { name: "Clear 2 filters" }).click();
  await expect(page.locator(".issue-card")).toHaveCount(36);
});

test("searching, sorting and the empty state", async ({ page }) => {
  await open(page, "/issues", "Issues");
  const titles = page.locator(".issue-cell a");
  await page.getByRole("button", { name: "Priority" }).click();
  await expect(page.getByRole("columnheader", { name: "Priority" })).toHaveAttribute("aria-sort", "ascending");
  await expect(titles.first()).toHaveText("Take card payments when a berth is reserved");
  await page.getByRole("button", { name: "Priority" }).click();
  await expect(titles.first()).toHaveText("Show prices in the visitor's currency");
  await page.getByLabel("Sort by").selectOption("Title");
  await page.getByRole("button", { name: "Descending" }).click();
  await expect(titles.first()).toHaveText("Add a waiting list for full weekends");
  await page.getByLabel("Search issues").fill("no such thing");
  await expect(page.getByRole("heading", { name: "No issues match" })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(titles).toHaveCount(36);
});

test("a card can be moved with the keyboard, and keeps focus", async ({ page }) => {
  await open(page, "/board", "Board");
  await card(page, "WS-108").getByRole("button", { name: "Move WS-108 to In Progress" }).focus();
  await page.keyboard.press("Enter");
  await expect(column(page, "In Progress").locator("#card-WS-108")).toBeVisible();
  await expect(card(page, "WS-108").getByRole("button", { name: "Move WS-108 to In Review" })).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(column(page, "Done").locator("#card-WS-108")).toBeVisible();
  await expect(card(page, "WS-108").getByRole("button", { name: "Move WS-108 to In Review" })).toBeFocused();
});

test("Escape closes the dialog first, then the panel, and focus returns each time", async ({ page }) => {
  await open(page, "/board", "Board");
  const link = card(page, "WS-108").getByRole("link");
  await link.focus();
  await page.keyboard.press("Enter");
  const details = panel(page, "WS-108");
  await expect(details).toBeFocused();
  const edit = details.getByRole("button", { name: "Edit" });
  await edit.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(details).toBeVisible();
  await expect(edit).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(details).toHaveCount(0);
  await expect(link).toBeFocused();
});

test("damaged data leads to an explanation and a way out", async ({ page }) => {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("damaged")) localStorage.setItem("workstream:data", "{ damaged");
    sessionStorage.setItem("damaged", "yes");
  });
  await open(page, "/projects", "The workspace did not load");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "The workspace did not load" })).toBeVisible();
  await page.getByRole("button", { name: "Restore demonstration data" }).click();
  await page.getByRole("button", { name: "Restore data" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("on a narrow screen the menu opens and closes, and nothing is wider than the page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/dashboard", "Dashboard");
  const navigation = page.getByRole("navigation", { name: "Main" });
  for (const name of ["Projects", "Issues", "Board", "Team", "Settings"]) {
    await expect(navigation).toBeHidden();
    await page.getByRole("button", { name: "Menu" }).click();
    await navigate(page, name);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), name).toBe(0);
  }
  await page.getByRole("button", { name: "Menu" }).click();
  await page.keyboard.press("Escape");
  await expect(navigation).toBeHidden();
});

for (const theme of ["light", "dark"] as const) {
  test(`pages pass axe in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    for (const [path, heading] of [
      ["/dashboard", "Dashboard"],
      ["/projects", "Projects"],
      ["/projects/p-harbor", "Harbor booking portal"],
      ["/issues", "Issues"],
      ["/board?issue=WS-104", "Board"],
      ["/team", "Team"],
      ["/team/m-dele", "Dele Okafor"],
      ["/settings", "Settings"],
    ] as const) {
      await open(page, path, heading);
      await expectAccessible(page);
    }
    await page.getByRole("button", { name: "New issue" }).click();
    await page.getByRole("button", { name: "Create issue" }).click();
    await expect(page.getByText("Enter a title.")).toBeVisible();
    await expectAccessible(page);
  });
}
