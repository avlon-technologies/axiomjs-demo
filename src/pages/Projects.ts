import { component, computed, each, html, when, type RouteProps } from "axiomjs";
import { IssueTable } from "../components/IssueTable";
import { avatar, icon, person, ring, statusBar } from "../components/marks";
import { Stream } from "../components/Stream";
import { formatDay, dayOf } from "../domain/dates";
import { sortIssues } from "../domain/queries";
import { router } from "../router";
import { memberOf, preferences, projectSummaries, ui, workspace } from "../state/app";
import { empty, missing, pageHead, useTitle } from "./page";

const newProject = () => html`<button class="button primary" @click=${() => ui.open({ kind: "project" })}>${icon("plus")}New project</button>`;

export const Projects = component(function Projects() {
  useTitle(() => "Projects");
  return () => html`
    ${pageHead("Projects", "What the team is working on, and how far each project has come.", newProject())}
    ${when(!workspace.projects.length, () => empty("No projects yet", "A project groups issues and the people who work on them."))}
    <ul class="project-list">
      ${each(projectSummaries.value, (summary) => summary.project.id, (summary) => {
        const { project, percent, open, done, overdue } = summary;
        return html`
          <li class="card">
            <header>
              <div><span class="key">${project.key}</span><h2><a href=${router.href(`/projects/${project.id}`)}>${project.name}</a></h2></div>
              ${ring(percent)}
            </header>
            <p>${project.description}</p>
            ${statusBar(summary)}
            <p class="meta">${open} open · ${done} done${overdue ? html` · <span class="late">${icon("alert")}${overdue} overdue</span>` : null}</p>
            <footer>
              <span class="avatars" role="img" aria-label="Team: ${project.memberIds.map((id) => memberOf(id)?.name).join(", ")}">${each(project.memberIds, (id) => id, (id) => avatar(memberOf(id)))}</span>
              <button class="icon-button" aria-label="Edit ${project.name}" @click=${() => ui.open({ kind: "project", id: project.id })}>${icon("edit")}</button>
              <button class="icon-button" aria-label="Delete ${project.name}" @click=${() => ui.open({ kind: "delete-project", id: project.id })}>${icon("trash")}</button>
            </footer>
          </li>
        `;
      })}
    </ul>
  `;
});

export const ProjectDetail = component<RouteProps<"/projects/:id">>(function ProjectDetail(props) {
  const index = computed(() => projectSummaries.value.findIndex(({ project }) => project.id === props.params.id));
  const summary = computed(() => projectSummaries.value[index.value]);
  const issues = computed(() => sortIssues(summary.value?.issues ?? [], preferences.sort, workspace.members));
  useTitle(() => summary.value?.project.name ?? "Project not found");

  /** A link to the project before or after this one. */
  const neighbor = (step: -1 | 1) => {
    const project = projectSummaries.value[index.value + step]?.project;
    return project && html`<a class="button quiet" rel=${step < 0 ? "prev" : "next"} href=${router.href(`/projects/${project.id}`)}>${step < 0 ? icon("left") : null}${project.name}${step > 0 ? icon("right") : null}</a>`;
  };

  return () => when(
    summary.value,
    (summary) => {
      const { project, total } = summary;
      return html`
        <nav class="neighbors" aria-label="Other projects"><a class="button quiet" href=${router.href("/projects")}>All projects</a><span>${neighbor(-1)}${neighbor(1)}</span></nav>
        ${pageHead(project.name, project.description, html`
          <button class="button" @click=${() => ui.open({ kind: "project", id: project.id })}>${icon("edit")}Edit</button>
          <button class="button" @click=${() => ui.open({ kind: "delete-project", id: project.id })}>${icon("trash")}Delete</button>
          <button class="button primary" @click=${() => ui.open({ kind: "issue", projectId: project.id })}>${icon("plus")}Add issue</button>
        `)}
        <div class="detail-grid">
          <section class="card stream-card" aria-labelledby="progress">
            <header>
              <h2 id="progress">Progress</h2>
              <ul class="facts"><li><strong>${summary.percent}%</strong> complete</li><li><strong>${summary.open}</strong> open</li><li><strong>${summary.overdue}</strong> overdue</li></ul>
            </header>
            ${Stream({ progress: summary })}
          </section>
          <section class="card" aria-labelledby="people">
            <h2 id="people">Team</h2>
            <ul class="people">${each(project.memberIds, (id) => id, (id) => html`<li><a href=${router.href(`/team/${id}`)}>${person(memberOf(id))}</a></li>`)}</ul>
            <p class="meta"><span class="key">${project.key}</span> Started ${formatDay(dayOf(new Date(project.createdAt)))}</p>
          </section>
        </div>
        <h2 class="section-title">Issues <span class="count">${total}</span></h2>
        ${total ? IssueTable({ issues: issues.value, label: `Issues in ${project.name}`, hideProject: true }) : empty("No issues in this project", "Add the first issue to start tracking its progress.")}
      `;
    },
    () => missing("Project not found", "It may have been deleted.", html`<a class="button" href=${router.href("/projects")}>All projects</a>`),
  );
});
