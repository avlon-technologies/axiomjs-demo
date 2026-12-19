import { component, each, form, html, when, type Renderable } from "axiomjs";
import { PRIORITIES, STATUSES, type Member } from "../domain/types";
import { parseLabels, validateIssue, validateMember, validateProject, type IssueValues, type MemberValues, type ProjectValues } from "../domain/validation";
import { router } from "../router";
import { commands, issueOf, preferences, projectOf, ui, workspace } from "../state/app";
import type { Dialog } from "../state/ui";
import { field, formEnd, note } from "./form-parts";
import { Modal } from "./Modal";
import { person } from "./marks";

type Props<Kind extends Dialog["kind"]> = { dialog: Extract<Dialog, { kind: Kind }> };

/** People on the project first, then everyone else, as options of a select. */
export const assigneeOptions = (projectId: string): Renderable => {
  const team = projectOf(projectId)?.memberIds ?? [];
  const options = (members: readonly Member[]) => each(members, (member) => member.id, (member) => html`<option value=${member.id}>${member.name}</option>`);
  return html`
    <option value="">Unassigned</option>
    <optgroup label="On this project">${options(workspace.members.filter((member) => team.includes(member.id)))}</optgroup>
    <optgroup label="Other people">${options(workspace.members.filter((member) => !team.includes(member.id)))}</optgroup>
  `;
};

const IssueDialog = component<Props<"issue">>(function IssueDialog({ dialog }) {
  const issue = dialog.id === undefined ? undefined : issueOf(dialog.id);
  const initial: IssueValues = {
    title: issue?.title ?? "",
    description: issue?.description ?? "",
    projectId: issue?.projectId ?? dialog.projectId ?? preferences.filters.projectId,
    assigneeId: issue?.assigneeId ?? "",
    priority: issue?.priority ?? "medium",
    status: issue?.status ?? dialog.status ?? "backlog",
    labels: issue?.labels.join(", ") ?? "",
    dueDate: issue?.dueDate ?? "",
  };
  const editor = form({
    initial,
    validate: validateIssue,
    async submit(values) {
      await commands.saveIssue(dialog.id, {
        ...values,
        title: values.title.trim(),
        description: values.description.trim(),
        assigneeId: values.assigneeId || null,
        dueDate: values.dueDate || null,
        labels: parseLabels(values.labels),
      });
      ui.close();
    },
  });

  return () => Modal({
    title: issue ? `Edit ${issue.id}` : "New issue",
    onClose: ui.close,
    children: html`
      <form @submit=${editor.submit} novalidate>
        ${field({
          id: "issue-title",
          label: "Title",
          error: editor.errors.title,
          control: html`<input id="issue-title" autofocus autocomplete="off" aria-describedby="issue-title-note" bind:value=${editor.field("title")}>`,
        })}
        ${field({
          id: "issue-description",
          label: "Description",
          error: undefined,
          control: html`<textarea id="issue-description" rows="4" bind:value=${editor.field("description")}></textarea>`,
        })}
        <div class="field-row">
          ${field({
            id: "issue-project",
            label: "Project",
            error: editor.errors.projectId,
            control: html`
              <select id="issue-project" aria-describedby="issue-project-note" bind:value=${editor.field("projectId")}>
                <option value="">Choose a project</option>
                ${each(workspace.projects, (project) => project.id, (project) => html`<option value=${project.id}>${project.name}</option>`)}
              </select>
            `,
          })}
          ${field({
            id: "issue-assignee",
            label: "Assignee",
            error: undefined,
            control: html`<select id="issue-assignee" bind:value=${editor.field("assigneeId")}>${assigneeOptions(editor.values.projectId)}</select>`,
          })}
          ${field({
            id: "issue-status",
            label: "Status",
            error: undefined,
            control: html`<select id="issue-status" bind:value=${editor.field("status")}>${each(STATUSES, (item) => item.id, (item) => html`<option value=${item.id}>${item.label}</option>`)}</select>`,
          })}
          ${field({
            id: "issue-priority",
            label: "Priority",
            error: undefined,
            control: html`<select id="issue-priority" bind:value=${editor.field("priority")}>${each(PRIORITIES, (item) => item.id, (item) => html`<option value=${item.id}>${item.label}</option>`)}</select>`,
          })}
          ${field({
            id: "issue-labels",
            label: "Labels",
            error: editor.errors.labels,
            hint: "Separate labels with commas.",
            control: html`<input id="issue-labels" autocomplete="off" aria-describedby="issue-labels-note" bind:value=${editor.field("labels")}>`,
          })}
          ${field({
            id: "issue-due",
            label: "Due date",
            error: undefined,
            control: html`<input id="issue-due" type="date" bind:value=${editor.field("dueDate")}>`,
          })}
        </div>
        ${formEnd(editor, issue ? "Save issue" : "Create issue", ui.close)}
      </form>
    `,
  });
});

const ProjectDialog = component<Props<"project">>(function ProjectDialog({ dialog }) {
  const project = dialog.id === undefined ? undefined : projectOf(dialog.id);
  const initial: ProjectValues = {
    name: project?.name ?? "",
    key: project?.key ?? "",
    description: project?.description ?? "",
    memberIds: [...(project?.memberIds ?? [])],
  };
  const editor = form({
    initial,
    validate: (values) => validateProject(values, workspace.projects.filter((other) => other.id !== dialog.id)),
    async submit(values) {
      const id = await commands.saveProject(dialog.id, { ...values, name: values.name.trim(), key: values.key.trim().toUpperCase(), description: values.description.trim() });
      ui.close();
      if (!project) void router.navigate(`/projects/${id}`);
    },
  });
  /** One checkbox of the group. The rest of the field's binding still reports touching and validity. */
  const membership = (id: string) => ({
    ...editor.field("memberIds"),
    get: () => editor.values.memberIds.includes(id),
    set: (on: boolean) => {
      editor.values.memberIds = on ? [...editor.values.memberIds, id] : editor.values.memberIds.filter((other) => other !== id);
    },
  });

  return () => Modal({
    title: project ? `Edit ${project.name}` : "New project",
    onClose: ui.close,
    children: html`
      <form @submit=${editor.submit} novalidate>
        <div class="field-row wide-first">
          ${field({
            id: "project-name",
            label: "Name",
            error: editor.errors.name,
            control: html`<input id="project-name" autofocus autocomplete="off" aria-describedby="project-name-note" bind:value=${editor.field("name")}>`,
          })}
          ${field({
            id: "project-key",
            label: "Code",
            error: editor.errors.key,
            hint: "2 to 4 letters",
            control: html`<input id="project-key" class="code" maxlength="4" autocomplete="off" aria-describedby="project-key-note" bind:value=${editor.field("key")}>`,
          })}
        </div>
        ${field({
          id: "project-description",
          label: "Description",
          error: undefined,
          control: html`<textarea id="project-description" rows="3" bind:value=${editor.field("description")}></textarea>`,
        })}
        <fieldset class="field" aria-describedby="project-members-note">
          <legend>Team members</legend>
          <div class="choices">
            ${each(workspace.members, (member) => member.id, (member) => html`
              <label><input type="checkbox" bind:checked=${membership(member.id)}> ${person(member)}</label>
            `)}
          </div>
          ${note("project-members", editor.errors.memberIds)}
        </fieldset>
        ${formEnd(editor, project ? "Save project" : "Create project", ui.close)}
      </form>
    `,
  });
});

const MemberDialog = component<Props<"member">>(function MemberDialog({ dialog }) {
  const member = workspace.members.find((member) => member.id === dialog.id);
  const initial: MemberValues = { name: member?.name ?? "", role: member?.role ?? "", email: member?.email ?? "", capacity: member?.capacity ?? 5 };
  const editor = form({
    initial,
    validate: (values) => validateMember(values, workspace.members.filter((other) => other.id !== dialog.id)),
    async submit(values) {
      await commands.saveMember(dialog.id, { name: values.name.trim(), role: values.role.trim(), email: values.email.trim(), capacity: values.capacity! });
      ui.close();
    },
  });

  return () => Modal({
    title: member ? `Edit ${member.name}` : "Add team member",
    onClose: ui.close,
    children: html`
      <form @submit=${editor.submit} novalidate>
        ${field({
          id: "member-name",
          label: "Name",
          error: editor.errors.name,
          control: html`<input id="member-name" autofocus autocomplete="off" aria-describedby="member-name-note" bind:value=${editor.field("name")}>`,
        })}
        ${field({
          id: "member-role",
          label: "Role",
          error: editor.errors.role,
          control: html`<input id="member-role" autocomplete="off" aria-describedby="member-role-note" bind:value=${editor.field("role")}>`,
        })}
        ${field({
          id: "member-email",
          label: "Email",
          error: editor.errors.email,
          control: html`<input id="member-email" type="email" autocomplete="off" aria-describedby="member-email-note" bind:value=${editor.field("email")}>`,
        })}
        ${field({
          id: "member-capacity",
          label: "Capacity",
          error: editor.errors.capacity,
          hint: "Open issues this person can carry at once.",
          control: html`<input id="member-capacity" type="number" min="1" max="20" aria-describedby="member-capacity-note" bind:value=${editor.field("capacity")}>`,
        })}
        ${formEnd(editor, member ? "Save member" : "Add member", ui.close)}
      </form>
    `,
  });
});

/** Asks before something is lost. Like the other dialogs, it stays open and says why if the work fails. */
const ConfirmDialog = component<{ title: string; action: string; children: Renderable; run: () => Promise<unknown> }>(function ConfirmDialog(props) {
  const confirmation = form({
    initial: {},
    async submit() {
      await props.run();
      ui.close();
    },
  });
  return () => Modal({
    title: props.title,
    onClose: ui.close,
    children: html`<form @submit=${confirmation.submit}>${props.children}${formEnd(confirmation, props.action, ui.close, true)}</form>`,
  });
});

const dialogFor = (dialog: Dialog): Renderable => {
  switch (dialog.kind) {
    case "issue":
      return IssueDialog({ dialog });
    case "project":
      return ProjectDialog({ dialog });
    case "member":
      return MemberDialog({ dialog });
    case "delete-issue":
      return ConfirmDialog({
        title: `Delete ${dialog.id}?`,
        action: "Delete issue",
        children: html`<p>“${issueOf(dialog.id)?.title}” and its comments will be gone for good.</p>`,
        run: async () => {
          await commands.deleteIssue(dialog.id);
          if (router.query.issue === dialog.id) await router.navigate(router.path);
        },
      });
    case "delete-project": {
      const count = workspace.issues.filter((issue) => issue.projectId === dialog.id).length;
      return ConfirmDialog({
        title: `Delete ${projectOf(dialog.id)?.name}?`,
        action: "Delete project",
        children: html`<p>${count === 1 ? "Its 1 issue" : `Its ${count} issues`} will be deleted as well. This cannot be undone.</p>`,
        run: async () => {
          if (router.path === `/projects/${dialog.id}`) await router.navigate("/projects");
          await commands.deleteProject(dialog.id);
        },
      });
    }
    case "reset":
      return ConfirmDialog({
        title: "Restore the demonstration data?",
        action: "Restore data",
        children: html`<p>All projects, issues and people in this browser will be replaced. Your theme and default view stay.</p>`,
        run: commands.reset,
      });
  }
};

export const Dialogs = component(function Dialogs() {
  return () => when(ui.dialog, dialogFor);
});
