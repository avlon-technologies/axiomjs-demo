import { component, computed, each, html } from "axiomjs";
import { avatar, icon, loadMeter, priorityMark, ring, statusMark } from "../components/marks";
import { filterTo, Stream } from "../components/Stream";
import { describeAge } from "../domain/dates";
import { PRIORITIES } from "../domain/types";
import { router } from "../router";
import { clock, memberOf, openByPriority, overall, projectSummaries, recentIssues, workloads, workspace } from "../state/app";
import { empty, pageHead, useTitle } from "./page";

const ProjectCards = component(function ProjectCards() {
  return () => html`
    <ul class="project-cards">
      ${each(projectSummaries.value, (summary) => summary.project.id, ({ project, percent, open, overdue }) => html`
        <li>
          ${ring(percent)}
          <div>
            <h3><a href=${router.href(`/projects/${project.id}`)}>${project.name}</a></h3>
            <p class="meta"><span class="key">${project.key}</span> ${open} open${overdue ? html` · <span class="late">${icon("alert")}${overdue} overdue</span>` : null}</p>
          </div>
        </li>
      `)}
    </ul>
  `;
});

const PriorityChart = component(function PriorityChart() {
  return () => {
    const counts = openByPriority.value;
    const most = Math.max(1, ...Object.values(counts));
    return html`
      <ul class="bars">
        ${each(PRIORITIES, (priority) => priority.id, ({ id }) => html`
          <li>
            <a href=${router.href("/issues")} @click=${filterTo({ priority: id })}>${priorityMark(id)}</a>
            <span class="bar"><i style="width:${(counts[id] / most) * 100}%"></i><b>${counts[id]}</b></span>
          </li>
        `)}
      </ul>
    `;
  };
});

const WorkloadChart = component(function WorkloadChart() {
  return () => html`
    <ul class="workloads">
      ${each(workloads.value, (workload) => workload.member.id, ({ member, open }) => html`
        <li><a class="person" href=${router.href(`/team/${member.id}`)}>${avatar(member)}<span>${member.name}</span></a>${loadMeter(open, member.capacity)}</li>
      `)}
    </ul>
  `;
});

const RecentIssues = component(function RecentIssues() {
  return () => html`
    <ul class="recent">
      ${each(recentIssues.value, (issue) => issue.id, (issue) => html`
        <li>
          ${avatar(memberOf(issue.assigneeId))}
          <div><a href="?issue=${issue.id}">${issue.title}</a><p class="meta">${issue.id} · ${describeAge(issue.updatedAt, clock.now)}</p></div>
          ${statusMark(issue.status)}
        </li>
      `)}
    </ul>
  `;
});

export const Dashboard = component(function Dashboard() {
  useTitle(() => "Dashboard");
  const unassigned = computed(() => workspace.issues.filter((issue) => issue.assigneeId === null && issue.status !== "done").length);

  return () => {
    const { total, open, overdue, percent } = overall.value;
    if (!total) return html`${pageHead("Dashboard", "Nothing is flowing yet.")}${empty("No issues yet", "Create the first issue to see how work moves through your projects.")}`;
    return html`
      ${pageHead("Dashboard", `${open} of ${total} issues are open across ${workspace.projects.length} projects.`)}
      <section class="card stream-card" aria-labelledby="flow">
        <header>
          <h2 id="flow">Work by status</h2>
          <ul class="facts">
            <li><strong>${percent}%</strong> complete</li>
            <li><a href=${router.href("/issues")} data-late=${overdue > 0} @click=${filterTo({ overdue: true })}><strong>${overdue}</strong> overdue</a></li>
            <li><a href=${router.href("/issues")} @click=${filterTo({ assigneeId: "none" })}><strong>${unassigned.value}</strong> open and unassigned</a></li>
          </ul>
        </header>
        ${Stream({ progress: overall.value })}
      </section>
      <div class="dashboard-grid">
        <div>
          <section class="card" aria-labelledby="projects"><h2 id="projects">Project completion</h2>${ProjectCards()}</section>
          <section class="card" aria-labelledby="recent"><h2 id="recent">Recently updated</h2>${RecentIssues()}</section>
        </div>
        <div>
          <section class="card" aria-labelledby="workload"><h2 id="workload">Open issues and capacity</h2>${WorkloadChart()}</section>
          <section class="card" aria-labelledby="priority"><h2 id="priority">Open issues by priority</h2>${PriorityChart()}</section>
        </div>
      </div>
    `;
  };
});
