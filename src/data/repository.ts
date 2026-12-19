import type { Issue, IssueInput, Member, MemberInput, Project, ProjectInput, WorkspaceData } from "../domain/types";

/**
 * Where the workspace is kept. Everything is asynchronous, so a server could
 * take the place of browser storage without changes to the rest of the app.
 */
export interface Repository {
  load(): Promise<WorkspaceData>;
  createIssue(input: IssueInput): Promise<Issue>;
  saveIssue(issue: Issue): Promise<void>;
  deleteIssue(id: string): Promise<void>;
  createProject(input: ProjectInput): Promise<Project>;
  saveProject(project: Project): Promise<void>;
  /** Also deletes the issues of the project. */
  deleteProject(id: string): Promise<void>;
  createMember(input: MemberInput): Promise<Member>;
  saveMember(member: Member): Promise<void>;
  /** Replaces everything with the demonstration data. */
  reset(): Promise<WorkspaceData>;
}

export class RepositoryError extends Error {
  override readonly name = "RepositoryError";
  constructor(
    readonly kind: "unreadable" | "unwritable" | "missing",
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}
