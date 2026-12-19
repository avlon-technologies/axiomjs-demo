/** One change has to reach every view that shows the same data. */
import { card, column, expect, message, navigate, open, panel, test } from "./helpers";

const stage = (name: string) => new RegExp(`^\\d+ ${name}$`);

test("dragging a card updates the board, dashboard, project, team and list, and survives a reload", async ({ page }) => {
  // Wide enough for all columns: Playwright would otherwise scroll after pressing the button, and drag another card.
  await page.setViewportSize({ width: 1500, height: 1000 });
  await open(page, "/dashboard", "Dashboard");
  await expect(page.getByRole("link", { name: "8 To Do" })).toBeVisible();
  await expect(page.getByRole("link", { name: "10 Done" })).toBeVisible();

  await navigate(page, "Board");
  await card(page, "WS-108").getByRole("link").scrollIntoViewIfNeeded();
  await card(page, "WS-108").dragTo(column(page, "Done"), { targetPosition: { x: 60, y: 400 } });
  await expect(column(page, "Done").locator("#card-WS-108")).toBeVisible();
  await expect(column(page, "To Do").locator("#card-WS-108")).toHaveCount(0);
  await expect(message(page, "WS-108 moved to Done.")).toBeVisible();

  await navigate(page, "Dashboard");
  await expect(page.getByRole("link", { name: "7 To Do" })).toBeVisible();
  await expect(page.getByRole("link", { name: "11 Done" })).toBeVisible();
  await expect(page.getByText("25 of 36 issues are open")).toBeVisible();
  // The most recent change is first.
  await expect(page.getByRole("region", { name: "Recently updated" }).getByRole("listitem").first()).toContainText("Add a waiting list");

  await page.getByRole("navigation", { name: "Projects" }).getByRole("link", { name: /Harbor/ }).click();
  await expect(page.getByRole("region", { name: "Progress" })).toContainText("40% complete");
  await navigate(page, "Team");
  await expect(page.getByRole("row", { name: /Ines Carvalho/ })).toContainText("2 of 5");
  await navigate(page, "Issues");
  await expect(page.getByRole("row", { name: /Add a waiting list/ })).toContainText("Done");

  await page.reload();
  await expect(page.getByRole("row", { name: /Add a waiting list/ })).toContainText("Done");
});

test("the issue panel and the view behind it stay in step, in both directions", async ({ page }) => {
  await open(page, "/board?issue=WS-108", "Board");
  const details = panel(page, "WS-108");
  await details.getByLabel("Status").selectOption("In Review");
  await expect(column(page, "In Review").locator("#card-WS-108")).toBeVisible();
  await details.getByLabel("Assignee").selectOption("Luca Ferri");
  await expect(card(page, "WS-108")).toContainText("Luca Ferri");
  await details.getByLabel("Priority").selectOption("Urgent");
  await expect(card(page, "WS-108")).toContainText("Urgent");

  await card(page, "WS-108").getByRole("button", { name: "Move WS-108 to In Progress" }).click();
  await expect(details.getByLabel("Status")).toHaveValue("in-progress");
});

test("assigning an issue changes both people's workloads", async ({ page }) => {
  await open(page, "/team?issue=WS-104", "Team");
  const row = (name: string) => page.getByRole("row", { name: new RegExp(name) });
  await expect(row("Dele Okafor")).toContainText("3 of 6");
  await expect(row("Luca Ferri")).toContainText("2 of 5");
  await panel(page, "WS-104").getByLabel("Assignee").selectOption("Luca Ferri");
  await expect(row("Dele Okafor")).toContainText("2 of 6");
  await expect(row("Luca Ferri")).toContainText("3 of 5");
});

test("deleting a project removes it and its issues everywhere", async ({ page }) => {
  await open(page, "/projects/p-site", "Public website refresh");
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("dialog")).toContainText("Its 7 issues will be deleted");
  await page.getByRole("button", { name: "Delete project" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Public website/ })).toHaveCount(0);
  await navigate(page, "Issues");
  await expect(page.getByText("29 of 29 issues")).toBeVisible();
});

test("a change that cannot be saved is undone in every view", async ({ page }) => {
  await open(page, "/board?issue=WS-108", "Board");
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await panel(page, "WS-108").getByLabel("Status").selectOption("Done");
  await expect(message(page, /WS-108 was not changed/)).toBeVisible();
  await expect(column(page, "To Do").locator("#card-WS-108")).toBeVisible();
  await expect(panel(page, "WS-108").getByLabel("Status")).toHaveValue("todo");
  await page.getByRole("button", { name: "Dismiss message" }).click();
  await expect(message(page, /not changed/)).toHaveCount(0);
});

test("numbers on the dashboard open the matching list", async ({ page }) => {
  await open(page, "/dashboard", "Dashboard");
  await page.getByRole("link", { name: stage("In Review") }).click();
  await expect(page.getByText("5 of 36 issues")).toBeVisible();
  await expect(page.getByLabel("Status", { exact: true })).toHaveValue("in-review");
  await navigate(page, "Dashboard");
  await page.getByRole("link", { name: "3 overdue" }).click();
  await expect(page.getByText("3 of 36 issues")).toBeVisible();
  await expect(page.getByLabel("Status", { exact: true })).toHaveValue("");
});
