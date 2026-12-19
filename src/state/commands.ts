import type { Repository } from "../data/repository";
import { statusLabel, type IssueInput, type MemberInput, type ProjectInput, type Status, type WorkspaceData } from "../domain/types";
import type { Preferences } from "./preferences";
import type { Toast, Ui } from "./ui";
import type { IssueChanges, Workspace } from "./workspace";

interface Dependencies {
  repository: Repository;
  workspace: Workspace;
  preferences: Preferences;
  ui: Ui;
  now?: () => Date;
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

/**
 * Everything that involves the repository. Store actions have to be synchronous,
 * so the waiting happens here and the stores only receive results.
 *
 * Edits made directly in a view (status, assignee and so on) are shown at once
 * and undone if saving fails. Dialogs wait for the repository instead, and the
 * returned promise rejects so that the form can show why.
 */
export function createCommands({ repository, workspace, preferences, ui, now = () => new Date() }: Dependencies) {
  const notify = (tone: Toast["tone"], message: string) => ui.notify({ id: crypto.randomUUID(), tone, message });
  const issueOf = (id: string) => workspace.issues.find((issue) => issue.id === id);

  /** Applies a change to one issue now, and puts back what was saved if saving fails. */
  async function optimistically(id: string, apply: () => void): Promise<boolean> {
    const before = issueOf(id);
    if (!before) return false;
    apply();
    const after = issueOf(id)!;
    try {
      await repository.saveIssue(after);
      return true;
    } catch (error) {
      // `before` may itself be an edit that failed, so ask for what was really saved.
      const saved = await repository.load().then(
        (data) => data.issues.find((issue) => issue.id === id) ?? before,
        () => before,
      );
      // A newer edit of the same issue is responsible for itself.
      if (issueOf(id) === after) workspace.putIssue(saved);
      notify("error", `${id} was not changed. ${messageOf(error)}`);
      return false;
    }
  }

  async function fill(load: () => Promise<WorkspaceData>, signal?: AbortSignal): Promise<void> {
    workspace.loading();
    try {
      const data = await load();
      if (!signal?.aborted) workspace.loaded(data);
    } catch (error) {
      if (!signal?.aborted) workspace.failed(messageOf(error));
    }
  }

  const changeIssue = (id: string, changes: IssueChanges) => optimistically(id, () => workspace.changeIssue(id, changes, now().toISOString()));

  return {
    changeIssue,
    load: (signal?: AbortSignal) => fill(repository.load, signal),

    async reset(): Promise<void> {
      await fill(repository.reset);
      if (workspace.status !== "ready") return;
      preferences.clearFilters();
      notify("success", "The demonstration data is back.");
    },

    async moveIssue(id: string, status: Status): Promise<void> {
      if (issueOf(id)?.status === status) return;
      if (await changeIssue(id, { status })) notify("success", `${id} moved to ${statusLabel(status)}.`);
    },

    async saveIssue(id: string | undefined, input: IssueInput): Promise<string> {
      const before = id === undefined ? undefined : issueOf(id);
      if (id !== undefined && !before) throw new Error(`${id} no longer exists.`);
      const issue = before ? { ...before, ...input, updatedAt: now().toISOString() } : await repository.createIssue(input);
      if (before) await repository.saveIssue(issue);
      workspace.putIssue(issue);
      notify("success", before ? `${issue.id} saved.` : `${issue.id} created.`);
      return issue.id;
    },

    addComment: (id: string, authorId: string, body: string) =>
      optimistically(id, () => workspace.addComment(id, { id: crypto.randomUUID(), authorId, body, createdAt: now().toISOString() })),

    async deleteIssue(id: string): Promise<void> {
      await repository.deleteIssue(id);
      workspace.removeIssue(id);
      notify("success", `${id} deleted.`);
    },

    async saveProject(id: string | undefined, input: ProjectInput): Promise<string> {
      const before = workspace.projects.find((project) => project.id === id);
      const project = before ? { ...before, ...input } : await repository.createProject(input);
      if (before) await repository.saveProject(project);
      workspace.putProject(project);
      notify("success", `${project.name} ${before ? "saved" : "created"}.`);
      return project.id;
    },

    async deleteProject(id: string): Promise<void> {
      const name = workspace.projects.find((project) => project.id === id)?.name ?? "Project";
      await repository.deleteProject(id);
      workspace.removeProject(id);
      if (preferences.filters.projectId === id) preferences.setFilters({ projectId: "" });
      notify("success", `${name} deleted.`);
    },

    async saveMember(id: string | undefined, input: MemberInput): Promise<void> {
      const before = workspace.members.find((member) => member.id === id);
      const member = before ? { ...before, ...input } : await repository.createMember(input);
      if (before) await repository.saveMember(member);
      workspace.putMember(member);
      notify("success", `${member.name} ${before ? "saved" : "added"}.`);
    },
  };
}

export type Commands = ReturnType<typeof createCommands>;
