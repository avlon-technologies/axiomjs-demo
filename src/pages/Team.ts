import { component, computed, each, html, when, type RouteProps } from "axiomjs";
import { IssueTable } from "../components/IssueTable";
import { avatar, icon, loadMeter, ring } from "../components/marks";
import { Stream } from "../components/Stream";
import { sortIssues } from "../domain/queries";
import { router } from "../router";
import { preferences, ui, workloads, workspace } from "../state/app";
import { empty, missing, pageHead, useTitle } from "./page";

export const Team = component(function Team() {
  useTitle(() => "Team");
  return () => html`
    ${pageHead("Team", "Who is working on what, and who has room for more.", html`<button class="button primary" @click=${() => ui.open({ kind: "member" })}>${icon("plus")}Add team member</button>`)}
    <div class="table-frame">
      <table class="team" aria-label="Team members">
        <thead><tr><th scope="col">Name</th><th scope="col">Open issues and capacity</th><th scope="col" class="extra">Overdue</th><th scope="col" class="extra">Done</th><th scope="col">Completion</th><th scope="col"><span class="visually-hidden">Actions</span></th></tr></thead>
        <tbody>
          ${each(workloads.value, (workload) => workload.member.id, ({ member, open, done, overdue, percent }) => html`
            <tr>
              <td><span class="person large">${avatar(member)}<span><a href=${router.href(`/team/${member.id}`)}>${member.name}</a><span class="meta">${member.role}</span></span></span></td>
              <td>${loadMeter(open, member.capacity)}</td>
              <td class="extra number">${overdue ? html`<span class="late">${icon("alert")}${overdue}</span>` : 0}</td>
              <td class="extra number">${done}</td>
              <td>${ring(percent)}</td>
              <td><button class="icon-button" aria-label="Edit ${member.name}" @click=${() => ui.open({ kind: "member", id: member.id })}>${icon("edit")}</button></td>
            </tr>
          `)}
        </tbody>
      </table>
    </div>
  `;
});

export const MemberDetail = component<RouteProps<"/team/:id">>(function MemberDetail(props) {
  const workload = computed(() => workloads.value.find(({ member }) => member.id === props.params.id));
  const issues = computed(() => sortIssues(workload.value?.issues ?? [], preferences.sort, workspace.members));
  useTitle(() => workload.value?.member.name ?? "Team member not found");

  return () => when(
    workload.value,
    (workload) => {
      const { member, open, done, overdue, percent, load } = workload;
      const projects = workspace.projects.filter((project) => project.memberIds.includes(member.id));
      return html`
        <nav class="neighbors" aria-label="Team"><a class="button quiet" href=${router.href("/team")}>${icon("left")}Whole team</a></nav>
        ${pageHead(member.name, html`${member.role} · <a href="mailto:${member.email}">${member.email}</a>`, html`
          <button class="button" @click=${() => ui.open({ kind: "member", id: member.id })}>${icon("edit")}Edit</button>
        `)}
        <div class="detail-grid">
          <section class="card stream-card" aria-labelledby="flow">
            <header><h2 id="flow">Assigned work</h2><ul class="facts"><li><strong>${percent}%</strong> complete</li><li><strong>${done}</strong> done</li><li><strong>${overdue}</strong> overdue</li></ul></header>
            ${Stream({ progress: workload })}
          </section>
          <section class="card" aria-labelledby="load">
            <h2 id="load">Workload</h2>
            <p class="figure">${load}%</p>
            ${loadMeter(open, member.capacity)}
            <h3>Projects</h3>
            <ul class="people">${each(projects, (project) => project.id, (project) => html`<li><a href=${router.href(`/projects/${project.id}`)}><span class="key">${project.key}</span> ${project.name}</a></li>`)}</ul>
            ${when(!projects.length, () => html`<p class="muted">Not on a project yet.</p>`)}
          </section>
        </div>
        <h2 class="section-title">Assigned issues <span class="count">${workload.total}</span></h2>
        ${workload.total ? IssueTable({ issues: issues.value, label: `Issues of ${member.name}` }) : empty("Nothing assigned", `${member.name} has no issues yet.`)}
      `;
    },
    () => missing("Team member not found", "Check the address, or choose someone from the team.", html`<a class="button" href=${router.href("/team")}>Whole team</a>`),
  );
});
