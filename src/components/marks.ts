/** Small pieces of view without state of their own. They are functions that return a template. */
import { html, type View } from "axiomjs";
import { describeDue, formatDay } from "../domain/dates";
import { isOverdue, type Progress } from "../domain/queries";
import { priorityLabel, STATUSES, statusLabel, type Issue, type Member, type Priority, type Status } from "../domain/types";
import { today } from "../state/app";

const PATHS = {
  dashboard: "M3 13c3 0 4-6 7-6s4 4 7 4M3 17h14",
  projects: "M3 5h5l2 2h7v9H3z",
  issues: "M4 5h12M4 10h12M4 15h7",
  board: "M4 4h3v12H4zM8.5 4h3v8h-3zM13 4h3v5h-3z",
  team: "M7 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5M2.5 16c0-3 2-4.5 4.5-4.5s4.5 1.5 4.5 4.5M13 9a2 2 0 1 0 0-4M14 11.5c2 .3 3.5 1.8 3.5 4.5",
  settings: "M3 6h7M14 6h3M3 14h3M10 14h7M12 4v4M8 12v4",
  plus: "M10 4v12M4 10h12",
  close: "M5 5l10 10M15 5L5 15",
  menu: "M3 5h14M3 10h14M3 15h14",
  edit: "M4 16l1-4 8-8 3 3-8 8zM11 6l3 3",
  trash: "M4 6h12M8 6V4h4v2M6 6l1 10h6l1-10",
  left: "M12 5l-5 5 5 5",
  right: "M8 5l5 5-5 5",
  up: "M5 12l5-5 5 5",
  down: "M5 8l5 5 5-5",
  search: "M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12M13.5 13.5L17 17",
  check: "M4 10.5l4 4 8-9",
  alert: "M10 3l8 14H2zM10 8v4M10 14.5v.1",
  clock: "M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14M10 6v4l3 2",
  comment: "M3 4h14v9H9l-4 3v-3H3z",
  sun: "M10 13.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M10 2v2M10 16v2M2 10h2M16 10h2M4.3 4.3l1.4 1.4M14.3 14.3l1.4 1.4M4.3 15.7l1.4-1.4M14.3 5.7l1.4-1.4",
  moon: "M16 12.5A7 7 0 0 1 7.5 4 7 7 0 1 0 16 12.5",
  urgent: "M4 10l6-6 6 6M4 16l6-6 6 6",
  high: "M4 13l6-6 6 6",
  medium: "M4 8h12M4 12h12",
  low: "M4 7l6 6 6-6",
} as const;
export type IconName = keyof typeof PATHS;

export const icon = (name: IconName): View => html`<svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d=${PATHS[name]}></path></svg>`;

/** Four segments fill up as work moves downstream, so a status reads without color. */
export const statusMark = (status: Status): View => html`
  <span class="status" data-status=${status}><span class="gauge" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${statusLabel(status)}</span>
`;

export const priorityMark = (priority: Priority): View => html`<span class="priority" data-priority=${priority}>${icon(priority)}${priorityLabel(priority)}</span>`;

const initials = (name: string) => name.split(/\s+/).map((word) => word[0]).slice(0, 2).join("").toUpperCase();

export const avatar = (member: Member | undefined): View => html`<span class="avatar" data-empty=${!member} aria-hidden="true">${member ? initials(member.name) : "–"}</span>`;

export const person = (member: Member | undefined): View => html`<span class="person">${avatar(member)}<span>${member?.name ?? "Unassigned"}</span></span>`;

/** The due date, in words where it needs attention. */
export function dueMark(issue: Issue): View | null {
  if (!issue.dueDate) return null;
  if (issue.status === "done") return html`<span class="due">${formatDay(issue.dueDate)}</span>`;
  const late = isOverdue(issue, today());
  return html`<span class="due" data-late=${late} title=${formatDay(issue.dueDate)}>${icon(late ? "alert" : "clock")}${describeDue(issue.dueDate, today())}</span>`;
}

export const labelList = (labels: readonly string[]): View | null => (labels.length ? html`<span class="labels">${labels.join(" · ")}</span>` : null);

/** Completion as a ring around its number. */
export const ring = (percent: number): View => html`
  <span class="ring" role="img" aria-label="${percent}% complete">
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <circle class="ring-track" cx="22" cy="22" r="18"></circle>
      <circle class="ring-fill" cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="${percent} 100" ?hidden=${!percent}></circle>
    </svg>
    <span aria-hidden="true">${percent}%</span>
  </span>
`;

/** One bar split by status, for places too small for the full stream. */
export const statusBar = ({ counts, total }: Progress): View => {
  const part = (status: Status) => `flex-grow:${counts[status]}`;
  const text = STATUSES.map(({ id, label }) => `${label} ${counts[id]}`).join(", ");
  return html`
    <span class="status-bar" role="img" aria-label=${total ? text : "No issues"} title=${total ? text : "No issues"}>
      <i data-status="backlog" style=${part("backlog")} ?hidden=${!counts.backlog}></i>
      <i data-status="todo" style=${part("todo")} ?hidden=${!counts.todo}></i>
      <i data-status="in-progress" style=${part("in-progress")} ?hidden=${!counts["in-progress"]}></i>
      <i data-status="in-review" style=${part("in-review")} ?hidden=${!counts["in-review"]}></i>
      <i data-status="done" style=${part("done")} ?hidden=${!counts.done}></i>
    </span>
  `;
};

/** Open issues against capacity. The words say "over capacity" as well as the color. */
export const loadMeter = (open: number, capacity: number): View => html`
  <span class="load" data-over=${open > capacity}>
    <span class="load-track" aria-hidden="true"><i style="width:${Math.min(100, (open / capacity) * 100)}%"></i></span>
    <span class="load-text">${open} of ${capacity}${open > capacity ? html` ${icon("alert")}<span>over capacity</span>` : null}</span>
  </span>
`;
