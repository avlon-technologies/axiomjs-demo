/** Pure questions about the data. `state/derived.ts` connects them to the stores. */
import { PRIORITIES, STATUSES, type Day, type Issue, type Member, type Priority, type Project, type Status } from "./types";

export interface Filters {
  readonly projectId: string;
  /** A member ID, "none" for unassigned issues, or "" for anyone. */
  readonly assigneeId: string;
  readonly status: Status | "";
  readonly priority: Priority | "";
  readonly label: string;
  readonly overdue: boolean;
}

export const NO_FILTERS: Filters = { projectId: "", assigneeId: "", status: "", priority: "", label: "", overdue: false };

export const SORT_KEYS = [
  { id: "updatedAt", label: "Last updated" },
  { id: "createdAt", label: "Created" },
  { id: "dueDate", label: "Due date" },
  { id: "priority", label: "Priority" },
  { id: "status", label: "Status" },
  { id: "title", label: "Title" },
  { id: "assignee", label: "Assignee" },
] as const;
export type SortKey = (typeof SORT_KEYS)[number]["id"];
export interface Sort {
  readonly key: SortKey;
  readonly descending: boolean;
}

const rank = <T extends string>(list: readonly { id: T }[], id: T) => list.findIndex((item) => item.id === id);
export const priorityRank = (id: Priority): number => rank(PRIORITIES, id);
export const statusRank = (id: Status): number => rank(STATUSES, id);

export const isOpen = (issue: Issue): boolean => issue.status !== "done";
export const isOverdue = (issue: Issue, today: Day): boolean => isOpen(issue) && issue.dueDate !== null && issue.dueDate < today;

export const activeFilterCount = (filters: Filters): number => Object.values(filters).filter(Boolean).length;

/** Every word has to occur in the reference, title, description or labels. */
function matchesSearch(issue: Issue, search: string): boolean {
  const text = [issue.id, issue.title, issue.description, ...issue.labels].join("\n").toLowerCase();
  return search.toLowerCase().split(/\s+/).every((word) => text.includes(word));
}

export function filterIssues(issues: readonly Issue[], filters: Filters, search: string, today: Day): Issue[] {
  return issues.filter(
    (issue) =>
      (!filters.projectId || issue.projectId === filters.projectId) &&
      (!filters.assigneeId || (issue.assigneeId ?? "none") === filters.assigneeId) &&
      (!filters.status || issue.status === filters.status) &&
      (!filters.priority || issue.priority === filters.priority) &&
      (!filters.label || issue.labels.includes(filters.label)) &&
      (!filters.overdue || isOverdue(issue, today)) &&
      matchesSearch(issue, search.trim()),
  );
}

/** Sorts a copy. Missing due dates and assignees come last in both directions. */
export function sortIssues(issues: readonly Issue[], { key, descending }: Sort, members: readonly Member[]): Issue[] {
  const names = new Map(members.map((member) => [member.id, member.name]));
  const valueOf = (issue: Issue): string | number | null => {
    if (key === "priority") return priorityRank(issue.priority);
    if (key === "status") return statusRank(issue.status);
    if (key === "assignee") return names.get(issue.assigneeId ?? "") ?? null;
    if (key === "title") return issue.title.toLowerCase();
    return issue[key];
  };
  return issues.toSorted((a, b) => {
    const [x, y] = [valueOf(a), valueOf(b)];
    if (x === y) return a.id.localeCompare(b.id, "en", { numeric: true });
    if (x === null) return 1;
    if (y === null) return -1;
    const order = typeof x === "string" ? x.localeCompare(String(y), "en") : x - Number(y);
    return descending ? -order : order;
  });
}

export type StatusCounts = Readonly<Record<Status, number>>;
export type PriorityCounts = Readonly<Record<Priority, number>>;

export function countByStatus(issues: readonly Issue[]): StatusCounts {
  const counts: Record<Status, number> = { backlog: 0, todo: 0, "in-progress": 0, "in-review": 0, done: 0 };
  for (const issue of issues) counts[issue.status]++;
  return counts;
}

export function countByPriority(issues: readonly Issue[]): PriorityCounts {
  const counts: Record<Priority, number> = { urgent: 0, high: 0, medium: 0, low: 0 };
  for (const issue of issues) counts[issue.priority]++;
  return counts;
}

export interface Progress {
  readonly total: number;
  readonly open: number;
  readonly done: number;
  readonly overdue: number;
  /** Whole percent of issues that are done; 0 when there are none. */
  readonly percent: number;
  readonly counts: StatusCounts;
}

export function progressOf(issues: readonly Issue[], today: Day): Progress {
  const counts = countByStatus(issues);
  const total = issues.length;
  return {
    total,
    open: total - counts.done,
    done: counts.done,
    overdue: issues.filter((issue) => isOverdue(issue, today)).length,
    percent: total ? Math.round((counts.done / total) * 100) : 0,
    counts,
  };
}

export interface ProjectSummary extends Progress {
  readonly project: Project;
  readonly issues: readonly Issue[];
}

export interface Workload extends Progress {
  readonly member: Member;
  readonly issues: readonly Issue[];
  /** Open issues as a whole percent of capacity; can exceed 100. */
  readonly load: number;
}

export const summarizeProject = (project: Project, issues: readonly Issue[], today: Day): ProjectSummary => {
  const own = issues.filter((issue) => issue.projectId === project.id);
  return { project, issues: own, ...progressOf(own, today) };
};

export const workloadOf = (member: Member, issues: readonly Issue[], today: Day): Workload => {
  const own = issues.filter((issue) => issue.assigneeId === member.id);
  const progress = progressOf(own, today);
  return { member, issues: own, ...progress, load: Math.round((progress.open / member.capacity) * 100) };
};

export const labelsOf = (issues: readonly Issue[]): string[] => [...new Set(issues.flatMap((issue) => issue.labels))].sort();
