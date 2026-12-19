import { bind, component, each, effect, form, html, onCleanup, when } from "axiomjs";
import { describeAge, formatInstant } from "../domain/dates";
import { PRIORITIES, STATUSES, type Issue } from "../domain/types";
import { router } from "../router";
import { clock, commands, issueOf, memberOf, projectOf, ui, workspace } from "../state/app";
import { assigneeOptions } from "./dialogs";
import { field } from "./form-parts";
import { avatar, dueMark, icon, labelList } from "./marks";

const CommentForm = component<{ issue: Issue }>(function CommentForm({ issue }) {
  const author = issue.assigneeId ?? workspace.members[0]?.id ?? "";
  const comment = form({
    initial: { authorId: author, body: "" },
    validate: (values) => ({ body: values.body.trim() ? undefined : "Write a comment first." }),
    validateOn: "submit",
    async submit(values) {
      if (await commands.addComment(issue.id, values.authorId, values.body.trim())) comment.reset({ authorId: values.authorId, body: "" });
    },
  });
  return () => html`
    <form class="comment-form" @submit=${comment.submit} novalidate>
      ${field({
        id: "comment-body",
        label: "Add a comment",
        error: comment.errors.body,
        control: html`<textarea id="comment-body" rows="3" aria-describedby="comment-body-note" bind:value=${comment.field("body")}></textarea>`,
      })}
      <div class="comment-end">
        <label>as <select bind:value=${comment.field("authorId")}>${each(workspace.members, (member) => member.id, (member) => html`<option value=${member.id}>${member.name}</option>`)}</select></label>
        <button class="button" disabled=${comment.submitting}>Add comment</button>
      </div>
    </form>
  `;
});

/** The issue named in the URL, beside the page it was opened from. Edits here apply at once. */
export const IssuePanel = component<{ id: string }>(function IssuePanel(props) {
  let panel!: HTMLElement;
  let opener: HTMLElement | null = null;
  const close = () => void router.navigate(router.path);

  // Follow every newly opened issue, and go back to where the latest one was opened.
  effect(() => {
    void props.id;
    if (!panel.contains(document.activeElement)) opener = document.activeElement as HTMLElement | null;
    panel.focus({ preventScroll: true });
  });
  onCleanup(() => {
    if (opener?.isConnected && panel.contains(document.activeElement)) opener.focus({ preventScroll: true });
  });

  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape" && !event.defaultPrevented) close();
  };

  const details = (issue: Issue) => html`
    <h2>${issue.title}</h2>
    <p class="panel-actions">
      <button class="button" @click=${() => ui.open({ kind: "issue", id: issue.id })}>${icon("edit")}Edit</button>
      <button class="button quiet" @click=${() => ui.open({ kind: "delete-issue", id: issue.id })}>${icon("trash")}Delete</button>
    </p>
    <div class="properties">
      <label for="panel-status">Status</label>
      <select id="panel-status" bind:value=${bind(() => issue.status, (status) => void commands.changeIssue(issue.id, { status }))}>
        ${each(STATUSES, (item) => item.id, (item) => html`<option value=${item.id}>${item.label}</option>`)}
      </select>
      <label for="panel-assignee">Assignee</label>
      <select id="panel-assignee" bind:value=${bind(() => issue.assigneeId ?? "", (id) => void commands.changeIssue(issue.id, { assigneeId: id || null }))}>
        ${assigneeOptions(issue.projectId)}
      </select>
      <label for="panel-priority">Priority</label>
      <select id="panel-priority" bind:value=${bind(() => issue.priority, (priority) => void commands.changeIssue(issue.id, { priority }))}>
        ${each(PRIORITIES, (item) => item.id, (item) => html`<option value=${item.id}>${item.label}</option>`)}
      </select>
      <label for="panel-due">Due date</label>
      <span class="due-field">
        <input id="panel-due" type="date" bind:value=${bind(() => issue.dueDate ?? "", (day) => void commands.changeIssue(issue.id, { dueDate: day || null }))}>
        ${dueMark(issue)}
      </span>
      <span>Project</span>
      <a href=${router.href(`/projects/${issue.projectId}`)}>${projectOf(issue.projectId)?.name}</a>
      <span>Labels</span>
      <span>${labelList(issue.labels) ?? html`<span class="muted">None</span>`}</span>
    </div>
    <h3>Description</h3>
    <p class="prose">${issue.description || html`<span class="muted">No description yet.</span>`}</p>
    <h3>Comments <span class="count">${issue.comments.length}</span></h3>
    <ol class="comments">
      ${each(issue.comments, (comment) => comment.id, (comment) => html`
        <li>
          ${avatar(memberOf(comment.authorId))}
          <div>
            <p class="comment-head"><strong>${memberOf(comment.authorId)?.name ?? "Unknown"}</strong> <time datetime=${comment.createdAt} title=${formatInstant(comment.createdAt)}>${describeAge(comment.createdAt, clock.now)}</time></p>
            <p class="prose">${comment.body}</p>
          </div>
        </li>
      `)}
    </ol>
    ${
      // A list of one gives the form a key, so that a half-written comment never moves to another issue.
      each([issue], ({ id }) => id, (issue) => CommentForm({ issue }))
    }
    <p class="dates">Created ${formatInstant(issue.createdAt)}<br>Modified ${formatInstant(issue.updatedAt)}</p>
  `;

  return () => html`
    <aside class="panel" tabindex="-1" aria-label="Issue ${props.id}" ref=${(element: HTMLElement) => (panel = element)} @keydown=${onKey}>
      <header>
        <span class="reference">${props.id}</span>
        <button class="icon-button" aria-label="Close issue" @click=${close}>${icon("close")}</button>
      </header>
      ${when(issueOf(props.id), details, () => html`<h2>Issue not found</h2><p>${props.id} does not exist, or it was deleted.</p>`)}
    </aside>
  `;
});
