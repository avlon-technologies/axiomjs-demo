/** The one instance of each store, the repository behind them, and the values derived from them. */
import { computed, state } from "axiomjs";
import { createLocalRepository } from "../data/local-repository";
import { createSeed } from "../data/seed";
import { dayOf } from "../domain/dates";
import { countByPriority, filterIssues, isOpen, labelsOf, progressOf, sortIssues, summarizeProject, workloadOf } from "../domain/queries";
import { createCommands } from "./commands";
import { createPreferences } from "./preferences";
import { createUi } from "./ui";
import { createWorkspace } from "./workspace";

export const workspace = createWorkspace();
export const preferences = createPreferences(matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
export const ui = createUi();
export const commands = createCommands({
  repository: createLocalRepository({
    // Merely reading `localStorage` throws when the browser blocks it. Inside these functions, that is reported.
    storage: { getItem: (key) => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value) },
    seed: createSeed,
    latency: 120,
  }),
  workspace,
  preferences,
  ui,
});

/** Computed values follow state, not the clock, so the current time is state. `App` keeps it up to date. */
export const clock = state({ now: Date.now() });
const day = computed(() => dayOf(new Date(clock.now)));
export const today = () => day.value;

export const overall = computed(() => progressOf(workspace.issues, day.value));
export const openByPriority = computed(() => countByPriority(workspace.issues.filter(isOpen)));
export const projectSummaries = computed(() => workspace.projects.map((project) => summarizeProject(project, workspace.issues, day.value)));
export const workloads = computed(() => workspace.members.map((member) => workloadOf(member, workspace.issues, day.value)));
export const recentIssues = computed(() => sortIssues(workspace.issues, { key: "updatedAt", descending: true }, []).slice(0, 7));
export const allLabels = computed(() => labelsOf(workspace.issues));

/** What the table and the board show: one set of filters for both. */
export const visibleIssues = computed(() =>
  sortIssues(filterIssues(workspace.issues, preferences.filters, preferences.search, day.value), preferences.sort, workspace.members),
);

const projectsById = computed(() => new Map(workspace.projects.map((project) => [project.id, project])));
const membersById = computed(() => new Map(workspace.members.map((member) => [member.id, member])));
const issuesById = computed(() => new Map(workspace.issues.map((issue) => [issue.id, issue])));
export const projectOf = (id: string) => projectsById.value.get(id);
export const memberOf = (id: string | null) => (id === null ? undefined : membersById.value.get(id));
export const issueOf = (id: string) => issuesById.value.get(id);
