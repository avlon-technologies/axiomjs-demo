import { component, computed, each, html, settled, state, when } from "axiomjs";
import { FilterBar } from "../components/FilterBar";
import { avatar, dueMark, icon, labelList, priorityMark } from "../components/marks";
import { STATUSES, statusLabel, type Issue, type Status } from "../domain/types";
import { router } from "../router";
import { commands, memberOf, projectOf, ui, visibleIssues } from "../state/app";
import { pageHead, useTitle } from "./page";

export const Board = component(function Board() {
  useTitle(() => "Board");
  /** The card being dragged, and the column under it. */
  const drag = state({ id: "", over: "" as Status | "" });
  const columns = computed(() => STATUSES.map((status) => ({ ...status, issues: visibleIssues.value.filter((issue) => issue.status === status.id) })));

  const onDragStart = (event: DragEvent, id: string) => {
    event.dataTransfer!.effectAllowed = "move";
    // Firefox only starts dragging when there is data.
    event.dataTransfer!.setData("text/plain", id);
    drag.id = id;
  };
  const onDragOver = (event: DragEvent, status: Status) => {
    if (!drag.id) return;
    event.preventDefault();
    drag.over = status;
  };
  const onDragEnd = () => {
    drag.id = drag.over = "";
  };
  const onDrop = (event: DragEvent, status: Status) => {
    event.preventDefault();
    const { id } = drag;
    onDragEnd();
    if (id) void commands.moveIssue(id, status);
  };

  /** The same change without dragging. A card in another column is a new element, so focus has to follow it. */
  const step = async (issue: Issue, by: -1 | 1) => {
    const status = STATUSES[STATUSES.findIndex(({ id }) => id === issue.status) + by]!.id;
    void commands.moveIssue(issue.id, status);
    await settled();
    const card = document.getElementById(`card-${issue.id}`);
    const button = card?.querySelector<HTMLElement>(`button[data-step="${by}"]:enabled`) ?? card?.querySelector<HTMLElement>("button:enabled");
    button?.focus();
    card?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const stepButton = (issue: Issue, by: -1 | 1) => {
    const target = STATUSES[STATUSES.findIndex(({ id }) => id === issue.status) + by];
    return html`
      <button class="icon-button" data-step=${by} disabled=${!target} aria-label=${target ? `Move ${issue.id} to ${statusLabel(target.id)}` : `${issue.id} cannot move further`} @click=${() => step(issue, by)}>${icon(by < 0 ? "left" : "right")}</button>
    `;
  };

  const card = (issue: Issue) => html`
    <li class="issue-card" id="card-${issue.id}" draggable="true" data-dragged=${drag.id === issue.id} data-selected=${router.query.issue === issue.id}
      @dragstart=${(event: DragEvent) => onDragStart(event, issue.id)} @dragend=${onDragEnd}>
      <p class="meta"><span class="key">${projectOf(issue.projectId)?.key}</span> ${issue.id}</p>
      <a href="?issue=${issue.id}" draggable="false">${issue.title}</a>
      ${labelList(issue.labels)}
      <p class="card-facts">
        ${priorityMark(issue.priority)} ${issue.status === "done" ? null : dueMark(issue)}
        ${when(issue.comments.length, (count) => html`<span class="comment-count">${icon("comment")}${count}<span class="visually-hidden"> comments</span></span>`)}
      </p>
      <footer>
        <span class="person">${avatar(memberOf(issue.assigneeId))}<span class="clip">${memberOf(issue.assigneeId)?.name ?? "Unassigned"}</span></span>
        <span class="steps">${stepButton(issue, -1)}${stepButton(issue, 1)}</span>
      </footer>
    </li>
  `;

  return () => html`
    ${pageHead("Board", "Drag a card to another column, or use the arrows on it.")}
    ${FilterBar()}
    <div class="board" role="region" aria-label="Board columns" tabindex="0">
      ${each(columns.value, (column) => column.id, (column) => html`
        <section class="column" data-status=${column.id} data-over=${drag.over === column.id} aria-labelledby="column-${column.id}"
          @dragover=${(event: DragEvent) => onDragOver(event, column.id)} @drop=${(event: DragEvent) => onDrop(event, column.id)}>
          <header>
            <span class="status" data-status=${column.id}><span class="gauge" aria-hidden="true"><i></i><i></i><i></i><i></i></span></span>
            <h2 id="column-${column.id}">${column.label}</h2><span class="count">${column.issues.length}</span>
            <button class="icon-button" aria-label="New issue in ${column.label}" @click=${() => ui.open({ kind: "issue", status: column.id })}>${icon("plus")}</button>
          </header>
          <ul>${each(column.issues, (issue) => issue.id, card)}</ul>
          ${when(!column.issues.length, () => html`<p class="column-empty">No issues here</p>`)}
        </section>
      `)}
    </div>
  `;
});
