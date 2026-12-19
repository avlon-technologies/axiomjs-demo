import { component, createRouter, html } from "axiomjs";
import { Shell } from "./components/Shell";
import { Board } from "./pages/Board";
import { Dashboard } from "./pages/Dashboard";
import { Issues } from "./pages/Issues";
import { missing, useTitle } from "./pages/page";
import { ProjectDetail, Projects } from "./pages/Projects";
import { Settings } from "./pages/Settings";
import { MemberDetail, Team } from "./pages/Team";
import { preferences } from "./state/app";

const NotFound = component(function NotFound() {
  useTitle(() => "Page not found");
  return () => missing("Page not found", "There is nothing at this address.", html`<a class="button" href=${router.href("/")}>Go to the start page</a>`);
});

/** An open issue is part of the query (`?issue=WS-104`), so it works on every page and can be shared. */
export const router = createRouter({
  // "/" unless the build is for a subfolder, as on GitHub Pages.
  base: import.meta.env.BASE_URL,
  routes: [
    {
      path: "/",
      component: Shell,
      children: [
        // `redirect` is a fixed path, so the preferred start page needs a guard.
        { path: "", component: NotFound, guard: () => ({ redirect: preferences.defaultView }) },
        { path: "dashboard", component: Dashboard },
        { path: "projects", component: Projects },
        { path: "projects/:id", component: ProjectDetail },
        { path: "issues", component: Issues },
        { path: "board", component: Board },
        { path: "team", component: Team },
        { path: "team/:id", component: MemberDetail },
        { path: "settings", component: Settings },
        { path: "*", component: NotFound },
      ],
    },
  ],
});
