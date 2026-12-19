import type { Issue, Member, Project, WorkspaceData } from "../domain/types";
import { RepositoryError, type Repository } from "./repository";

export const DATA_KEY = "workstream:data";
const VERSION = 1;

interface Saved extends WorkspaceData {
  readonly version: typeof VERSION;
  /** The number of the next issue. Numbers of deleted issues are not used again. */
  readonly nextIssue: number;
}

export interface LocalRepositoryOptions {
  storage: Pick<Storage, "getItem" | "setItem">;
  seed: (now: Date) => WorkspaceData;
  /** Milliseconds each operation takes, so that the interface has to deal with waiting. */
  latency?: number;
  now?: () => Date;
}

const replaceIn = <T extends { readonly id: string }>(list: readonly T[], next: T): T[] => {
  if (!list.some((item) => item.id === next.id)) throw new RepositoryError("missing", `${next.id} no longer exists.`);
  return list.map((item) => (item.id === next.id ? next : item));
};

const isSaved = (value: any): value is Saved =>
  value?.version === VERSION && Number.isInteger(value.nextIssue) && [value.projects, value.members, value.issues].every(Array.isArray);

/** Keeps the workspace as one JSON document, so that every change is written completely or not at all. */
export function createLocalRepository({ storage, seed, latency = 0, now = () => new Date() }: LocalRepositoryOptions): Repository {
  let queue: Promise<unknown> = Promise.resolve();

  /** Runs operations one at a time, in the order they were requested. */
  const enqueue = <T>(work: () => T): Promise<T> => {
    const result = queue.then(() => new Promise((resolve) => setTimeout(resolve, latency))).then(work);
    queue = result.catch(() => {});
    return result;
  };

  const write = (saved: Saved): Saved => {
    try {
      storage.setItem(DATA_KEY, JSON.stringify(saved));
    } catch (cause) {
      throw new RepositoryError("unwritable", "The browser did not save the change. Its storage may be full or turned off.", { cause });
    }
    return saved;
  };

  const start = (): Saved => {
    const data = seed(now());
    const numbers = data.issues.map((issue) => Number(issue.id.split("-")[1]));
    return write({ ...data, version: VERSION, nextIssue: Math.max(100, ...numbers) + 1 });
  };

  const read = (): Saved => {
    let saved: unknown;
    try {
      const text = storage.getItem(DATA_KEY);
      if (text === null) return start();
      saved = JSON.parse(text);
    } catch (cause) {
      if (cause instanceof RepositoryError) throw cause;
      throw new RepositoryError("unreadable", "The saved workspace could not be read.", { cause });
    }
    if (!isSaved(saved)) throw new RepositoryError("unreadable", "The saved workspace has a format this version does not know.");
    return saved;
  };

  const change = (edit: (saved: Saved) => Partial<Saved>): Promise<void> =>
    enqueue(() => {
      const saved = read();
      write({ ...saved, ...edit(saved) });
    });

  const publish = ({ projects, members, issues }: Saved): WorkspaceData => ({ projects, members, issues });

  return {
    load: () => enqueue(() => publish(read())),
    reset: () => enqueue(() => publish(start())),

    createIssue: (input) =>
      enqueue(() => {
        const saved = read();
        const at = now().toISOString();
        const issue: Issue = { ...input, id: `WS-${saved.nextIssue}`, comments: [], createdAt: at, updatedAt: at };
        write({ ...saved, nextIssue: saved.nextIssue + 1, issues: [...saved.issues, issue] });
        return issue;
      }),
    saveIssue: (issue) => change(({ issues }) => ({ issues: replaceIn(issues, issue) })),
    deleteIssue: (id) => change(({ issues }) => ({ issues: issues.filter((issue) => issue.id !== id) })),

    createProject: (input) =>
      enqueue(() => {
        const saved = read();
        const project: Project = { ...input, id: crypto.randomUUID(), createdAt: now().toISOString() };
        write({ ...saved, projects: [...saved.projects, project] });
        return project;
      }),
    saveProject: (project) => change(({ projects }) => ({ projects: replaceIn(projects, project) })),
    deleteProject: (id) =>
      change(({ projects, issues }) => ({
        projects: projects.filter((project) => project.id !== id),
        issues: issues.filter((issue) => issue.projectId !== id),
      })),

    createMember: (input) =>
      enqueue(() => {
        const saved = read();
        const member: Member = { ...input, id: crypto.randomUUID() };
        write({ ...saved, members: [...saved.members, member] });
        return member;
      }),
    saveMember: (member) => change(({ members }) => ({ members: replaceIn(members, member) })),
  };
}
