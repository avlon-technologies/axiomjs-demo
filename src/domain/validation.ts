/** Rules for what people type. Each function returns a message per invalid field. */
import type { Priority, Project, Status } from "./types";

export interface IssueValues {
  title: string;
  description: string;
  projectId: string;
  /** "" for unassigned. */
  assigneeId: string;
  priority: Priority;
  status: Status;
  /** Separated by commas. */
  labels: string;
  /** YYYY-MM-DD, or "" for none. */
  dueDate: string;
}

export const parseLabels = (text: string): string[] => [...new Set(text.split(",").map((label) => label.trim().toLowerCase()).filter(Boolean))];

const required = (text: string, what: string, max: number): string | undefined => {
  if (!text.trim()) return `Enter ${what}.`;
  return text.trim().length > max ? `Use ${max} characters or fewer.` : undefined;
};

export function validateIssue(values: Readonly<IssueValues>) {
  const labels = parseLabels(values.labels);
  return {
    title: required(values.title, "a title", 120),
    projectId: values.projectId ? undefined : "Choose a project.",
    labels: labels.length > 5 ? "Use 5 labels or fewer." : labels.some((label) => label.length > 20) ? "Keep each label to 20 characters or fewer." : undefined,
  };
}

export interface ProjectValues {
  name: string;
  key: string;
  description: string;
  memberIds: string[];
}

export function validateProject(values: Readonly<ProjectValues>, others: readonly Project[]) {
  const key = values.key.trim().toUpperCase();
  return {
    name: required(values.name, "a project name", 60),
    key: !/^[A-Z]{2,4}$/.test(key)
      ? "Use 2 to 4 letters."
      : others.some((project) => project.key === key)
        ? `${key} is already used by another project.`
        : undefined,
    memberIds: values.memberIds.length ? undefined : "Choose at least one team member.",
  };
}

export interface MemberValues {
  name: string;
  role: string;
  email: string;
  capacity: number | null;
}

export function validateMember(values: Readonly<MemberValues>, others: readonly { email: string }[]) {
  const email = values.email.trim().toLowerCase();
  return {
    name: required(values.name, "a name", 60),
    role: required(values.role, "a role", 60),
    email: !/^\S+@\S+\.\S+$/.test(email)
      ? "Enter an email address, such as name@example.com."
      : others.some((other) => other.email.toLowerCase() === email)
        ? "Another team member uses this address."
        : undefined,
    capacity: values.capacity === null || !Number.isInteger(values.capacity) || values.capacity < 1 || values.capacity > 20 ? "Enter a whole number from 1 to 20." : undefined,
  };
}
