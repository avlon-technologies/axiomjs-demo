import { card, column, expect, message, navigate, open, panel, test } from "./helpers";

test("an issue can be created, edited, commented on and deleted", async ({ page }) => {
  await open(page, "/issues", "Issues");
  await page.getByRole("button", { name: "New issue" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Title")).toBeFocused();

  await dialog.getByRole("button", { name: "Create issue" }).click();
  await expect(dialog.getByText("Enter a title.")).toBeVisible();
  await expect(dialog.getByText("Choose a project.")).toBeVisible();
  await expect(dialog.getByLabel("Title")).toBeFocused();
  await expect(dialog.getByLabel("Title")).toHaveAttribute("aria-invalid", "true");

  await dialog.getByLabel("Title").fill("Check the tide tables");
  await expect(dialog.getByText("Enter a title.")).toHaveCount(0);
  await dialog.getByLabel("Description").fill("<b>Twice</b> a day");
  await dialog.getByLabel("Project").selectOption("Harbor booking portal");
  await dialog.getByLabel("Assignee").selectOption("Aiko Mori");
  await dialog.getByLabel("Labels").fill("Tides, data, tides");
  await dialog.getByLabel("Due date").fill("2031-03-04");
  await dialog.getByRole("button", { name: "Create issue" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(message(page, "WS-137 created.")).toBeVisible();

  const row = page.getByRole("row", { name: /Check the tide tables/ });
  await expect(row).toContainText("tides · data");
  await row.getByRole("link").click();
  const details = panel(page, "WS-137");
  await expect(details).toBeFocused();
  await expect(details.getByText("<b>Twice</b> a day")).toBeVisible();
  await expect(details.getByLabel("Due date")).toHaveValue("2031-03-04");

  await details.getByRole("button", { name: "Add comment" }).click();
  await expect(details.getByText("Write a comment first.")).toBeVisible();
  await details.getByLabel("Add a comment").fill("High tide is at noon.");
  await details.getByRole("button", { name: "Add comment" }).click();
  await expect(details.getByRole("listitem").filter({ hasText: "High tide is at noon." })).toContainText("Aiko Mori");
  await expect(details.getByLabel("Add a comment")).toHaveValue("");

  await details.getByRole("button", { name: "Edit" }).click();
  await expect(dialog.getByLabel("Title")).toHaveValue("Check the tide tables");
  await dialog.getByLabel("Title").fill("Import the tide tables");
  await dialog.getByRole("button", { name: "Save issue" }).click();
  await expect(details.getByRole("heading", { name: "Import the tide tables" })).toBeVisible();
  await expect(details.getByText("High tide is at noon.")).toBeVisible();

  await page.reload();
  await expect(details.getByText("High tide is at noon.")).toBeVisible();
  await details.getByRole("button", { name: "Delete" }).click();
  await dialog.getByRole("button", { name: "Delete issue" }).click();
  await expect(details).toHaveCount(0);
  await expect(page).toHaveURL(/\/issues$/);
  await expect(page.getByRole("row", { name: /tide tables/ })).toHaveCount(0);
});

test("a half-written comment does not move to another issue", async ({ page }) => {
  await open(page, "/board?issue=WS-108", "Board");
  await panel(page, "WS-108").getByLabel("Add a comment").fill("Only for 108");
  await card(page, "WS-110").getByRole("link").click();
  await expect(panel(page, "WS-110").getByLabel("Add a comment")).toHaveValue("");
});

test("a dialog stays open with its values when saving fails", async ({ page }) => {
  await open(page, "/board", "Board");
  await page.getByRole("button", { name: "New issue in In Review" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Status")).toHaveValue("in-review");
  await dialog.getByLabel("Title").fill("Will not fit");
  await dialog.getByLabel("Project").selectOption("Field crew app");
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function () {
      Storage.prototype.setItem = original;
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await dialog.getByRole("button", { name: "Create issue" }).click();
  await expect(dialog.getByRole("alert")).toContainText("did not save the change");
  await expect(dialog.getByLabel("Title")).toHaveValue("Will not fit");
  await dialog.getByRole("button", { name: "Create issue" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(column(page, "In Review")).toContainText("Will not fit");
});

test("a project can be created and edited, with validation", async ({ page }) => {
  await open(page, "/projects", "Projects");
  await page.getByRole("button", { name: "New project" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Tide tables");
  await dialog.getByLabel("Code").fill("hrb");
  await dialog.getByRole("button", { name: "Create project" }).click();
  await expect(dialog.getByText("HRB is already used by another project.")).toBeVisible();
  await expect(dialog.getByText("Choose at least one team member.")).toBeVisible();
  await dialog.getByLabel("Code").fill("tid");
  await dialog.getByLabel("Luca Ferri").check();
  await dialog.getByLabel("Aiko Mori").check();
  await dialog.getByRole("button", { name: "Create project" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Tide tables" })).toBeVisible();
  await expect(page.getByText("No issues in this project")).toBeVisible();
  await expect(page.getByRole("region", { name: "Team" }).getByRole("listitem")).toHaveCount(2);

  await page.getByRole("button", { name: "Edit" }).click();
  await expect(dialog.getByLabel("Luca Ferri")).toBeChecked();
  await dialog.getByLabel("Luca Ferri").uncheck();
  await dialog.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByRole("region", { name: "Team" }).getByRole("listitem")).toHaveCount(1);
});

test("a team member can be added and edited, with validation", async ({ page }) => {
  await open(page, "/team", "Team");
  await page.getByRole("button", { name: "Add team member" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Kim Berg");
  await dialog.getByLabel("Role").fill("Writer");
  await dialog.getByLabel("Email").fill("kim");
  await dialog.getByLabel("Capacity").fill("");
  await dialog.getByRole("button", { name: "Add member" }).click();
  await expect(dialog.getByText("Enter an email address")).toBeVisible();
  await expect(dialog.getByText("Enter a whole number from 1 to 20.")).toBeVisible();
  await dialog.getByLabel("Email").fill("kim@workstream.example");
  await dialog.getByLabel("Capacity").fill("2");
  await dialog.getByRole("button", { name: "Add member" }).click();
  const row = page.getByRole("row", { name: /Kim Berg/ });
  await expect(row).toContainText("0 of 2");
  await row.getByRole("button", { name: "Edit Kim Berg" }).click();
  await dialog.getByLabel("Role").fill("Editor");
  await dialog.getByRole("button", { name: "Save member" }).click();
  await expect(row).toContainText("Editor");
  await navigate(page, "Dashboard");
  await expect(page.getByRole("region", { name: "Open issues and capacity" })).toContainText("Kim Berg");
});
