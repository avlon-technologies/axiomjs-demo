import { component, each, html } from "axiomjs";
import { describeAge, formatInstant } from "../domain/dates";
import type { SortKey } from "../domain/queries";
import type { Issue } from "../domain/types";
import { router } from "../router";
import { clock, memberOf, preferences, projectOf } from "../state/app";
import { dueMark, icon, labelList, person, priorityMark, statusMark } from "./marks";

/** A column that sorts by a key of the shared sort order, and drops out on narrow screens if `extra`. */
const heading = (label: string, key: SortKey, extra = false) => {
  const { sort } = preferences;
  const current = sort.key === key;
  return html`
    <th scope="col" class=${extra ? "extra" : null} aria-sort=${current ? (sort.descending ? "descending" : "ascending") : null}>
      <button @click=${() => preferences.sortBy(key)}>${label}${current ? icon(sort.descending ? "down" : "up") : null}</button>
    </th>
  `;
};

/** Issues in the order they are given. The headings change the sort order that all tables share. */
export const IssueTable = component<{ issues: readonly Issue[]; label: string; hideProject?: boolean }>(function IssueTable(props) {
  return () => html`
    <div class="table-frame">
      <table class="issues" aria-label=${props.label}>
        <thead>
          <tr>
            ${heading("Issue", "title")}
            ${heading("Status", "status")}
            ${heading("Priority", "priority")}
            ${heading("Assignee", "assignee", true)}
            ${heading("Due", "dueDate", true)}
            ${heading("Updated", "updatedAt", true)}
          </tr>
        </thead>
        <tbody>
          ${each(props.issues, (issue) => issue.id, (issue) => html`
            <tr aria-selected=${router.query.issue === issue.id ? "true" : null}>
              <td class="issue-cell">
                <a href="?issue=${issue.id}">${issue.title}</a>
                <span class="meta">${issue.id}${props.hideProject ? null : html` · ${projectOf(issue.projectId)?.name}`} ${labelList(issue.labels)}</span>
              </td>
              <td>${statusMark(issue.status)}</td>
              <td>${priorityMark(issue.priority)}</td>
              <td class="extra">${person(memberOf(issue.assigneeId))}</td>
              <td class="extra">${dueMark(issue) ?? html`<span class="muted">No date</span>`}</td>
              <td class="extra"><time datetime=${issue.updatedAt} title=${formatInstant(issue.updatedAt)}>${describeAge(issue.updatedAt, clock.now)}</time></td>
            </tr>
          `)}
        </tbody>
      </table>
    </div>
  `;
});
