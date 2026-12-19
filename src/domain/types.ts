/** The vocabulary of the application. Entities are immutable: a change replaces them. */

export const STATUSES = [
  { id: "backlog", label: "Backlog" },
  { id: "todo", label: "To Do" },
  { id: "in-progress", label: "In Progress" },
  { id: "in-review", label: "In Review" },
  { id: "done", label: "Done" },
] as const;
export type Status = (typeof STATUSES)[number]["id"];

export const PRIORITIES = [
  { id: "urgent", label: "Urgent" },
  { id: "high", label: "High" },
  { id: "medium", label: "Medium" },
  { id: "low", label: "Low" },
] as const;
export type Priority = (typeof PRIORITIES)[number]["id"];

export const statusLabel = (id: Status): string => STATUSES.find((status) => status.id === id)!.label;
export const priorityLabel = (id: Priority): string => PRIORITIES.find((priority) => priority.id === id)!.label;

/** An instant, as an ISO 8601 string. */
export type Instant = string;
/** A calendar day, as YYYY-MM-DD. */
export type Day = string;

export interface Comment {
  readonly id: string;
  readonly authorId: string;
  readonly body: string;
  readonly createdAt: Instant;
}

export interface Issue {
  /** Also the reference people see, such as "WS-104". */
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly projectId: string;
  readonly assigneeId: string | null;
  readonly priority: Priority;
  readonly status: Status;
  readonly labels: readonly string[];
  readonly dueDate: Day | null;
  readonly comments: readonly Comment[];
  readonly createdAt: Instant;
  readonly updatedAt: Instant;
}

export interface Project {
  readonly id: string;
  /** A short code, such as "HRB". */
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly memberIds: readonly string[];
  readonly createdAt: Instant;
}

export interface Member {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly email: string;
  /** How many open issues this person can carry at once. */
  readonly capacity: number;
}

export type IssueInput = Omit<Issue, "id" | "comments" | "createdAt" | "updatedAt">;
export type ProjectInput = Omit<Project, "id" | "createdAt">;
export type MemberInput = Omit<Member, "id">;

export interface WorkspaceData {
  readonly projects: readonly Project[];
  readonly members: readonly Member[];
  readonly issues: readonly Issue[];
}
