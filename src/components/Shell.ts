import { component, each, effect, html, resource, when, type Renderable, type RouteProps } from "axiomjs";
import { router } from "../router";
import { clock, commands, preferences, ui, workspace } from "../state/app";
import { VIEWS } from "../state/preferences";
import { Dialogs } from "./dialogs";
import { IssuePanel } from "./IssuePanel";
import { icon, type IconName } from "./marks";
import { Toasts } from "./Toasts";

const NAVIGATION = [...VIEWS, { path: "/settings", label: "Settings" }] as const;

const Sidebar = component(function Sidebar() {
  const current = (path: string) => (router.path === path ? "page" : router.path.startsWith(`${path}/`) ? "true" : null);
  return () => {
    const dark = preferences.theme === "dark";
    return html`
      <section class="sidebar" id="sidebar" aria-label="Sidebar" data-open=${ui.navigationOpen}>
        <p class="brand">
          <svg viewBox="0 0 32 20" aria-hidden="true"><path d="M2 5h8c6 0 6 6 12 6h8"></path><path class="brand-second" d="M2 12h6c6 0 6 5 12 5h10"></path></svg>
          Workstream
        </p>
        <button class="button primary" @click=${() => ui.open({ kind: "issue" })} disabled=${workspace.status !== "ready"}>${icon("plus")}New issue</button>
        <nav aria-label="Main">
          <ul>
            ${each(NAVIGATION, (item) => item.path, (item) => html`
              <li><a href=${router.href(item.path)} aria-current=${current(item.path)}>${icon(item.path.slice(1) as IconName)}${item.label}</a></li>
            `)}
          </ul>
        </nav>
        <nav aria-label="Projects">
          <h2>Projects</h2>
          <ul>
            ${each(workspace.projects, (project) => project.id, (project) => html`
              <li><a href=${router.href(`/projects/${project.id}`)} aria-current=${current(`/projects/${project.id}`)}><span class="key">${project.key}</span><span class="clip">${project.name}</span></a></li>
            `)}
          </ul>
        </nav>
        <button class="theme-toggle" @click=${() => preferences.setTheme(dark ? "light" : "dark")}>${icon(dark ? "sun" : "moon")}Use ${dark ? "light" : "dark"} theme</button>
      </section>
    `;
  };
});

/** The frame around every page. It stays mounted while pages change, and loads the workspace once. */
export const Shell = component<RouteProps>(function Shell(props) {
  let main!: HTMLElement;
  let shown = router.path;
  const loading = resource(({ signal }) => commands.load(signal));

  effect(() => {
    document.documentElement.dataset.theme = preferences.theme;
  });
  effect(() => {
    const timer = setInterval(() => (clock.now = Date.now()), 60_000);
    return () => clearInterval(timer);
  });
  // On the document, because Safari does not focus a button that is clicked.
  effect(() => {
    if (!ui.navigationOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") ui.setNavigationOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });
  // After navigation, continue from the new page for keyboard and screen reader users.
  effect(() => {
    if (router.path === shown) return;
    shown = router.path;
    ui.setNavigationOpen(false);
    main.focus({ preventScroll: true });
  });

  const page = (): Renderable => {
    if (workspace.status === "ready") return props.outlet;
    if (workspace.status === "loading") {
      return html`
        <div class="loading" role="status">
          <span class="visually-hidden">Loading the workspace…</span>
          <i class="bone title"></i><i class="bone wide"></i><i class="bone"></i><i class="bone"></i>
        </div>
      `;
    }
    return html`
      <div class="empty" role="alert">
        ${icon("alert")}
        <h1>The workspace did not load</h1>
        <p>${workspace.problem} You can try again, or replace it with the demonstration data.</p>
        <p class="row">
          <button class="button primary" @click=${loading.reload}>Try again</button>
          <button class="button" @click=${() => ui.open({ kind: "reset" })}>Restore demonstration data</button>
        </p>
      </div>
    `;
  };

  return () => html`
    <a class="skip" href="#main">Skip to content</a>
    <div class="frame">
      <header class="topbar">
        <button class="icon-button" aria-label="Menu" aria-expanded=${ui.navigationOpen} aria-controls="sidebar" @click=${() => ui.setNavigationOpen(!ui.navigationOpen)}>${icon("menu")}</button>
        <span>Workstream</span>
      </header>
      ${Sidebar()}
      ${when(ui.navigationOpen, () => html`<div class="scrim" @click=${() => ui.setNavigationOpen(false)}></div>`)}
      <main id="main" tabindex="-1" ref=${(element: HTMLElement) => (main = element)}>${page()}</main>
      ${when(workspace.status === "ready" && router.query.issue, (id) => IssuePanel({ id }))}
    </div>
    ${Dialogs()}
    ${Toasts()}
  `;
});
