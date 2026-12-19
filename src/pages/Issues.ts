import { bind, component, each, html } from "axiomjs";
import { FilterBar } from "../components/FilterBar";
import { IssueTable } from "../components/IssueTable";
import { icon } from "../components/marks";
import { SORT_KEYS } from "../domain/queries";
import { preferences, ui, visibleIssues, workspace } from "../state/app";
import { empty, pageHead, useTitle } from "./page";

/** The sort order as a control, for keys without a column and for narrow screens. */
const sortControl = () => html`
  <label class="sort">Sort by <select bind:value=${bind(() => preferences.sort.key, (key) => preferences.setSort({ key }))}>
    ${each(SORT_KEYS, (item) => item.id, (item) => html`<option value=${item.id}>${item.label}</option>`)}
  </select></label>
  <button class="button" @click=${() => preferences.setSort({ descending: !preferences.sort.descending })}>
    ${icon(preferences.sort.descending ? "down" : "up")}${preferences.sort.descending ? "Descending" : "Ascending"}
  </button>
`;

export const nothingFound = () =>
  workspace.issues.length
    ? empty("No issues match", "Try other words, or remove some filters.", html`<button class="button" @click=${preferences.clearFilters}>Clear filters</button>`)
    : empty("No issues yet", "Create the first one to get started.", html`<button class="button" @click=${() => ui.open({ kind: "issue" })}>New issue</button>`);

export const Issues = component(function Issues() {
  useTitle(() => "Issues");
  return () => html`
    ${pageHead("Issues", "Everything the team has planned, started and finished.", sortControl())}
    ${FilterBar()}
    ${visibleIssues.value.length ? IssueTable({ issues: visibleIssues.value, label: "Issues" }) : nothingFound()}
  `;
});
