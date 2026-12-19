import { bind, component, each, html, when } from "axiomjs";
import { activeFilterCount, type Filters } from "../domain/queries";
import { PRIORITIES, STATUSES } from "../domain/types";
import { allLabels, preferences, visibleIssues, workspace } from "../state/app";
import { icon } from "./marks";

/** The controls for the filters that the issue list and the board share. */
export const FilterBar = component(function FilterBar() {
  const filter = <K extends keyof Filters>(name: K) => bind<Filters[K]>(() => preferences.filters[name], (value) => preferences.setFilters({ [name]: value }));

  return () => {
    const active = activeFilterCount(preferences.filters) + (preferences.search.trim() ? 1 : 0);
    return html`
      <section class="filters" aria-label="Search and filter">
        <label class="search">
          ${icon("search")}
          <input type="search" placeholder="Search title, text, label or WS number" aria-label="Search issues" bind:value=${bind(() => preferences.search, preferences.setSearch)}>
        </label>
        <select aria-label="Project" data-active=${!!preferences.filters.projectId} bind:value=${filter("projectId")}>
          <option value="">All projects</option>
          ${each(workspace.projects, (project) => project.id, (project) => html`<option value=${project.id}>${project.name}</option>`)}
        </select>
        <select aria-label="Assignee" data-active=${!!preferences.filters.assigneeId} bind:value=${filter("assigneeId")}>
          <option value="">Anyone</option>
          <option value="none">Unassigned</option>
          ${each(workspace.members, (member) => member.id, (member) => html`<option value=${member.id}>${member.name}</option>`)}
        </select>
        <select aria-label="Status" data-active=${!!preferences.filters.status} bind:value=${filter("status")}>
          <option value="">Any status</option>
          ${each(STATUSES, (status) => status.id, (status) => html`<option value=${status.id}>${status.label}</option>`)}
        </select>
        <select aria-label="Priority" data-active=${!!preferences.filters.priority} bind:value=${filter("priority")}>
          <option value="">Any priority</option>
          ${each(PRIORITIES, (priority) => priority.id, (priority) => html`<option value=${priority.id}>${priority.label}</option>`)}
        </select>
        <select aria-label="Label" data-active=${!!preferences.filters.label} bind:value=${filter("label")}>
          <option value="">Any label</option>
          ${each(allLabels.value, (label) => label, (label) => html`<option value=${label}>${label}</option>`)}
        </select>
        <label class="check"><input type="checkbox" bind:checked=${filter("overdue")}> Overdue only</label>
        <p class="filter-result" role="status">${visibleIssues.value.length} of ${workspace.issues.length} issues</p>
        ${when(active, () => html`<button class="button quiet" @click=${preferences.clearFilters}>Clear ${active === 1 ? "filter" : `${active} filters`}</button>`)}
      </section>
    `;
  };
});
