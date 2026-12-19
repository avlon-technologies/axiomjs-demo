import { store } from "axiomjs";
import type { Comment, Instant, Issue, Member, Project, WorkspaceData } from "../domain/types";

export type LoadStatus = "loading" | "ready" | "failed";
export type IssueChanges = Partial<Omit<Issue, "id" | "comments" | "createdAt" | "updatedAt">>;

const put = <T extends { readonly id: string }>(list: T[], next: T): void => {
  const at = list.findIndex((item) => item.id === next.id);
  if (at < 0) list.push(next);
  else list[at] = next;
};

/** The single source of projects, people and issues. Every view reads it; only these actions change it. */
export const createWorkspace = () =>
  store({
    name: "workspace",
    state: {
      status: "loading" as LoadStatus,
      problem: "",
      projects: [] as Project[],
      members: [] as Member[],
      issues: [] as Issue[],
    },
    actions: {
      loading(draft) {
        draft.status = "loading";
        draft.problem = "";
      },
      loaded(draft, data: WorkspaceData) {
        draft.projects = [...data.projects];
        draft.members = [...data.members];
        draft.issues = [...data.issues];
        draft.status = "ready";
        draft.problem = "";
      },
      failed(draft, problem: string) {
        draft.status = "failed";
        draft.problem = problem;
      },
      putIssue(draft, issue: Issue) {
        put(draft.issues, issue);
      },
      changeIssue(draft, id: string, changes: IssueChanges, at: Instant) {
        const issue = draft.issues.find((issue) => issue.id === id);
        if (issue) put(draft.issues, { ...issue, ...changes, updatedAt: at });
      },
      addComment(draft, id: string, comment: Comment) {
        const issue = draft.issues.find((issue) => issue.id === id);
        if (issue) put(draft.issues, { ...issue, comments: [...issue.comments, comment], updatedAt: comment.createdAt });
      },
      removeIssue(draft, id: string) {
        draft.issues = draft.issues.filter((issue) => issue.id !== id);
      },
      putProject(draft, project: Project) {
        put(draft.projects, project);
      },
      removeProject(draft, id: string) {
        draft.projects = draft.projects.filter((project) => project.id !== id);
        draft.issues = draft.issues.filter((issue) => issue.projectId !== id);
      },
      putMember(draft, member: Member) {
        put(draft.members, member);
      },
    },
    check(next) {
      const projects = new Set(next.projects.map((project) => project.id));
      const stray = next.issues.find((issue) => !projects.has(issue.projectId));
      if (stray) throw new Error(`${stray.id} belongs to a project that does not exist`);
    },
  });

export type Workspace = ReturnType<typeof createWorkspace>;
