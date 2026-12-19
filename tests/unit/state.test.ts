import { computed, observe } from "axiomjs";
import { describe, expect, it } from "vitest";
import { DATA_KEY } from "../../src/data/local-repository";
import { filterIssues, progressOf, workloadOf } from "../../src/domain/queries";
import type { IssueInput } from "../../src/domain/types";
import { createPreferences, PREFERENCES_KEY, savePreferences } from "../../src/state/preferences";
import { createApp, createMemoryStorage, NOW } from "./helpers";

const input: IssueInput = { title: "New", description: "", projectId: "p-site", assigneeId: "m-ines", priority: "high", status: "todo", labels: [], dueDate: null };

describe("loading", () => {
  it("seeds an empty browser once, and then returns the same data", async () => {
    const first = await createApp();
    expect(first.workspace.status).toBe("ready");
    await first.commands.deleteIssue("WS-101");
    const second = await createApp(first.storage);
    expect(second.workspace.issues).toEqual(first.workspace.issues);
    expect(second.issue("WS-101")).toBeUndefined();
  });

  it.each(["{ broken", '{"version":99}', "null"])("reports saved data it cannot use (%s), keeps it, and can restore the demonstration", async (text) => {
    const storage = createMemoryStorage();
    storage.setItem(DATA_KEY, text);
    const app = await createApp(storage);
    expect(app.workspace.status).toBe("failed");
    expect(app.workspace.problem).toContain("saved workspace");
    expect(storage.getItem(DATA_KEY)).toBe(text);
    await app.commands.reset();
    expect(app.workspace.status).toBe("ready");
    expect(app.workspace.issues.length).toBeGreaterThanOrEqual(30);
  });
});

describe("issues", () => {
  it("creates, edits, comments on and deletes, in state and in storage", async () => {
    const { commands, issue, storage } = await createApp();
    const id = await commands.saveIssue(undefined, input);
    expect(issue(id)).toMatchObject({ ...input, createdAt: NOW.toISOString() });
    await commands.saveIssue(id, { ...input, title: "Better" });
    await commands.addComment(id, "m-luca", "Looks good");
    const reloaded = await createApp(storage);
    expect(reloaded.issue(id)).toEqual(issue(id));
    expect(reloaded.issue(id)).toMatchObject({ title: "Better", comments: [{ authorId: "m-luca", body: "Looks good" }] });
    await commands.deleteIssue(id);
    expect(issue(id)).toBeUndefined();
    expect(await commands.saveIssue(undefined, input)).not.toBe(id);
  });

  it("shows a move at once and records when it happened", async () => {
    const { commands, issue, repository, ui } = await createApp();
    const moving = commands.moveIssue("WS-108", "in-progress");
    expect(issue("WS-108")).toMatchObject({ status: "in-progress", updatedAt: NOW.toISOString() });
    await moving;
    expect((await repository.load()).issues.find(({ id }) => id === "WS-108")!.status).toBe("in-progress");
    expect(ui.toasts.at(-1)).toMatchObject({ tone: "success", message: "WS-108 moved to In Progress." });
  });

  it("does nothing when an issue is dropped where it was", async () => {
    const { commands, workspace } = await createApp();
    const actions: string[] = [];
    observe(workspace, ({ action }) => actions.push(action));
    await commands.moveIssue("WS-108", "todo");
    expect(actions).toEqual([]);
  });

  it("undoes a move that could not be saved, and says so", async () => {
    const { commands, issue, storage, ui } = await createApp();
    const before = issue("WS-108");
    storage.full = true;
    await commands.moveIssue("WS-108", "done");
    expect(issue("WS-108")).toEqual(before);
    expect(ui.toasts.at(-1)!.tone).toBe("error");
  });

  it("returns to the saved state when several quick edits fail", async () => {
    const { commands, issue, storage } = await createApp();
    const before = issue("WS-108");
    storage.full = true;
    await Promise.all([commands.moveIssue("WS-108", "in-progress"), commands.moveIssue("WS-108", "in-review"), commands.changeIssue("WS-108", { priority: "low" })]);
    expect(issue("WS-108")).toEqual(before);
  });

  it("leaves state alone and rejects when a dialog cannot save", async () => {
    const { commands, storage, workspace } = await createApp();
    const before = workspace.issues;
    storage.full = true;
    await expect(commands.saveIssue(undefined, input)).rejects.toThrow("did not save");
    expect(workspace.issues).toBe(before);
  });
});

describe("derived state", () => {
  it("keeps every view of an issue in agreement after one action", async () => {
    const { commands, workspace, preferences } = await createApp();
    const today = "2026-05-20";
    const column = computed(() => workspace.issues.filter((issue) => issue.status === "done").map(({ id }) => id));
    const progress = computed(() => progressOf(workspace.issues.filter((issue) => issue.projectId === "p-harbor"), today));
    const load = computed(() => workloadOf(workspace.members.find(({ id }) => id === "m-dele")!, workspace.issues, today));
    const list = computed(() => filterIssues(workspace.issues, preferences.filters, preferences.search, today));
    preferences.setFilters({ status: "in-progress" });
    const before = { done: progress.value.done, open: load.value.open, listed: list.value.length };

    await commands.moveIssue("WS-104", "done");

    expect(column.value).toContain("WS-104");
    expect(progress.value.done).toBe(before.done + 1);
    expect(load.value.open).toBe(before.open - 1);
    expect(list.value).toHaveLength(before.listed - 1);
  });

  it("keeps unrelated issues identical, so that their views do not update", async () => {
    const { commands, issue } = await createApp();
    const other = issue("WS-105");
    await commands.changeIssue("WS-104", { priority: "low" });
    expect(issue("WS-105")).toBe(other);
  });
});

describe("projects and people", () => {
  it("creates and edits", async () => {
    const { commands, workspace, storage } = await createApp();
    const id = await commands.saveProject(undefined, { key: "NEW", name: "New", description: "", memberIds: ["m-ines"] });
    await commands.saveProject(id, { key: "NEW", name: "Renamed", description: "", memberIds: ["m-ines", "m-luca"] });
    await commands.saveMember("m-ines", { name: "Ines C.", role: "Lead", email: "ines@workstream.example", capacity: 3 });
    const reloaded = await createApp(storage);
    expect(reloaded.workspace.projects.find((project) => project.id === id)).toMatchObject({ name: "Renamed", memberIds: ["m-ines", "m-luca"] });
    expect(reloaded.workspace.members).toEqual(workspace.members);
    expect(reloaded.workspace.members[0]).toMatchObject({ name: "Ines C.", capacity: 3 });
  });

  it("deletes the issues of a deleted project, and a filter for it", async () => {
    const { commands, workspace, preferences, storage } = await createApp();
    preferences.setFilters({ projectId: "p-site", priority: "high" });
    await commands.deleteProject("p-site");
    expect(workspace.issues.some((issue) => issue.projectId === "p-site")).toBe(false);
    expect(preferences.filters).toMatchObject({ projectId: "", priority: "high" });
    expect((await createApp(storage)).workspace.projects).toHaveLength(3);
  });

  it("refuses issues of unknown projects", async () => {
    const { workspace } = await createApp();
    const before = workspace.issues;
    expect(() => workspace.putIssue({ ...before[0]!, projectId: "nowhere" })).toThrow("does not exist");
    expect(workspace.issues).toBe(before);
  });
});

describe("preferences", () => {
  it("come back after a restart, without the search", () => {
    const storage = createMemoryStorage();
    const first = createPreferences();
    savePreferences(first, storage);
    first.setTheme("dark");
    first.setDefaultView("/board");
    first.setFilters({ priority: "urgent", overdue: true });
    first.sortBy("dueDate");
    first.setSearch("berth");

    const second = createPreferences();
    expect(savePreferences(second, storage).status).toBe("restored");
    expect(second).toMatchObject({ theme: "dark", defaultView: "/board", search: "", sort: { key: "dueDate", descending: false } });
    expect(second.filters).toMatchObject({ priority: "urgent", overdue: true, status: "" });
  });

  it("ignores saved values that no longer make sense", () => {
    const storage = createMemoryStorage();
    storage.setItem(PREFERENCES_KEY, JSON.stringify({ version: 1, state: { theme: "sepia", defaultView: "/board", filters: {}, sort: null } }));
    const preferences = createPreferences();
    expect(savePreferences(preferences, storage).status).toBe("incompatible");
    expect(preferences.theme).toBe("light");
  });

  it("turns the order around when the same column is chosen again", () => {
    const preferences = createPreferences();
    preferences.sortBy("title");
    expect(preferences.sort).toEqual({ key: "title", descending: false });
    preferences.sortBy("title");
    expect(preferences.sort).toEqual({ key: "title", descending: true });
  });
});
