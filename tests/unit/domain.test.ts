import { describe, expect, it } from "vitest";
import { createSeed } from "../../src/data/seed";
import { dayOf, describeAge, describeDue } from "../../src/domain/dates";
import { filterIssues, isOverdue, labelsOf, NO_FILTERS, priorityRank, progressOf, sortIssues, summarizeProject, workloadOf } from "../../src/domain/queries";
import { parseLabels, validateIssue, validateMember, validateProject } from "../../src/domain/validation";
import { NOW } from "./helpers";

const { issues, members, projects } = createSeed(NOW);
const today = dayOf(NOW);

describe("demonstration data", () => {
  it("is large enough and consistent", () => {
    expect(projects.length).toBeGreaterThanOrEqual(3);
    expect(members.length).toBeGreaterThanOrEqual(6);
    expect(issues.length).toBeGreaterThanOrEqual(30);
    const projectIds = new Set(projects.map(({ id }) => id));
    const memberIds = new Set(members.map(({ id }) => id));
    for (const issue of issues) {
      expect(projectIds).toContain(issue.projectId);
      if (issue.assigneeId) expect(memberIds).toContain(issue.assigneeId);
      for (const comment of issue.comments) expect(memberIds).toContain(comment.authorId);
      expect(issue.createdAt <= issue.updatedAt, issue.id).toBe(true);
    }
  });
});

describe("filters", () => {
  const find = (changes: Partial<typeof NO_FILTERS>, search = "") => filterIssues(issues, { ...NO_FILTERS, ...changes }, search, today);

  it("keeps everything without filters", () => expect(find({})).toHaveLength(issues.length));
  it("combines filters", () => {
    const found = find({ projectId: "p-harbor", status: "in-progress", priority: "urgent" });
    expect(found.map(({ title }) => title)).toEqual(["Reservation totals are wrong across a season change"]);
  });
  it("finds unassigned issues", () => {
    expect(find({ assigneeId: "none" }).length).toBeGreaterThan(0);
    expect(find({ assigneeId: "none" }).every(({ assigneeId }) => assigneeId === null)).toBe(true);
  });
  it("finds every word of a search in any field, ignoring case", () => {
    expect(find({}, "  SEASON bug ").map(({ id }) => id)).toEqual(["WS-104"]);
    expect(find({}, "ws-104")).toHaveLength(1);
    expect(find({}, "season zebra")).toHaveLength(0);
  });
  it("counts only open issues as overdue", () => {
    const overdue = find({ overdue: true });
    expect(overdue.length).toBe(3);
    expect(overdue.every((issue) => issue.status !== "done" && issue.dueDate! < today)).toBe(true);
    expect(isOverdue({ ...overdue[0]!, dueDate: today }, today)).toBe(false);
  });
});

describe("sorting", () => {
  it("orders priorities by urgency, and does not change its input", () => {
    const before = [...issues];
    const ranks = sortIssues(issues, { key: "priority", descending: false }, members).map(({ priority }) => priorityRank(priority));
    expect(ranks).toEqual(ranks.toSorted((a, b) => a - b));
    expect(issues).toEqual(before);
  });
  it.each([false, true])("puts missing due dates last (descending: %s)", (descending) => {
    const dates = sortIssues(issues, { key: "dueDate", descending }, members).map(({ dueDate }) => dueDate);
    const first = dates.indexOf(null);
    expect(first).toBeGreaterThan(0);
    expect(dates.slice(first).every((date) => date === null)).toBe(true);
  });
  it("sorts assignees by name, not by ID", () => {
    const sorted = sortIssues(issues, { key: "assignee", descending: false }, members);
    expect(sorted[0]!.assigneeId).toBe("m-aiko");
    expect(sorted.at(-1)!.assigneeId).toBeNull();
  });
});

describe("statistics", () => {
  it("adds up", () => {
    const all = progressOf(issues, today);
    expect(Object.values(all.counts).reduce((a, b) => a + b)).toBe(all.total);
    expect(all.open + all.done).toBe(issues.length);
    const parts = projects.map((project) => summarizeProject(project, issues, today).total);
    expect(parts.reduce((a, b) => a + b)).toBe(issues.length);
  });
  it("handles nothing at all", () => expect(progressOf([], today)).toMatchObject({ total: 0, percent: 0 }));
  it("compares open work with capacity", () => {
    const member = { ...members[0]!, capacity: 2 };
    const own = issues.slice(0, 4).map((issue, i) => ({ ...issue, assigneeId: member.id, status: i ? ("todo" as const) : ("done" as const) }));
    expect(workloadOf(member, own, today)).toMatchObject({ open: 3, done: 1, percent: 25, load: 150 });
  });
  it("lists labels once, in order", () => {
    const labels = labelsOf(issues);
    expect(labels).toEqual([...new Set(labels)].sort());
  });
});

describe("dates", () => {
  it("describes due dates", () => {
    expect(describeDue("2026-05-20", today)).toBe("Due today");
    expect(describeDue("2026-05-21", today)).toBe("Due tomorrow");
    expect(describeDue("2026-05-19", today)).toBe("1 day overdue");
    expect(describeDue("2026-06-01", today)).toBe("Due in 12 days");
  });
  it("describes ages, including those slightly ahead of the clock", () => {
    expect(describeAge(new Date(NOW.getTime() + 5000).toISOString(), NOW.getTime())).toBe("just now");
    expect(describeAge(new Date(NOW.getTime() - 3 * 3_600_000).toISOString(), NOW.getTime())).toBe("3 h ago");
  });
});

describe("validation", () => {
  const errorsOf = (result: object) => Object.entries(result).filter(([, message]) => message).map(([name]) => name);
  const issue = { title: "Fix it", description: "", projectId: "p-site", assigneeId: "", priority: "low", status: "todo", labels: "", dueDate: "" } as const;

  it("checks issues", () => {
    expect(errorsOf(validateIssue(issue))).toEqual([]);
    expect(errorsOf(validateIssue({ ...issue, title: "  ", projectId: "" }))).toEqual(["title", "projectId"]);
    expect(errorsOf(validateIssue({ ...issue, title: "x".repeat(121), labels: "a,b,c,d,e,f" }))).toEqual(["title", "labels"]);
    expect(parseLabels(" Bug, api ,,bug")).toEqual(["bug", "api"]);
  });
  it("checks projects", () => {
    const project = { name: "New", key: "new", description: "", memberIds: ["m-ines"] };
    expect(errorsOf(validateProject(project, projects))).toEqual([]);
    expect(validateProject({ ...project, key: "hrb" }, projects).key).toContain("already used");
    expect(errorsOf(validateProject({ ...project, key: "A1", memberIds: [] }, projects))).toEqual(["key", "memberIds"]);
  });
  it("checks people", () => {
    const member = { name: "Kim", role: "Engineer", email: "kim@workstream.example", capacity: 5 as number | null };
    expect(errorsOf(validateMember(member, members))).toEqual([]);
    expect(validateMember({ ...member, email: "INES@workstream.example" }, members).email).toContain("uses this address");
    for (const capacity of [null, 0, 2.5, 21]) expect(errorsOf(validateMember({ ...member, capacity }, members))).toEqual(["capacity"]);
  });
});
