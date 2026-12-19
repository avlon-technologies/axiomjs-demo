# Workstream

A project and issue management application built with [AxiomJS](https://github.com/avlon-technologies/axiomjs). It runs entirely in the browser and keeps its data in local storage.

**[Open the online demo](https://avlon-technologies.github.io/axiomjs-demo/)**. Nothing to install, and everything you change stays in your own browser.

It also serves as an evaluation of the framework. See [AXIOMJS-FEEDBACK.md](AXIOMJS-FEEDBACK.md) for the findings.

![Dashboard with work by status, project completion, workloads and priorities](docs/screenshots/dashboard.png)

## Getting started

Requires Node.js 22 or later.

```sh
npm install
npm run dev
```

Open <http://localhost:5180>. The first launch creates four projects, seven people and 36 issues, dated relative to today.

AxiomJS is not published to npm, so an unmodified build of it is included as `vendor/axiomjs-0.1.0.tgz`. [How it was built](#the-axiomjs-package) is described below.

## Features

| Area | What you can do |
| --- | --- |
| Dashboard | See work by status and priority, project completion, each person's workload and recent changes. Statuses, priorities, and the overdue and unassigned counts open the matching issue list. |
| Projects | Create, edit and delete projects, assign people, follow progress, and step from one project to the next. |
| Issues | Create, edit, delete, assign, comment, search, sort and filter. An open issue is part of the URL, so it can be linked to from any page. |
| Board | Move cards between five columns by dragging, or with the arrow buttons on each card for keyboard and touch. |
| Team | Add and edit people, and compare open work with capacity. |
| Settings | Choose a light or dark theme and the view that opens first. Filters and sort order are remembered too. |

Changes made in a view appear at once and are undone, with a message, if the browser cannot save them. Dialogs stay open and explain the problem instead.

Status is shown by a four-segment gauge, priority by the shape of its icon, and overdue work by an icon and words, so none of them relies on color.

| | |
| --- | --- |
| ![Board](docs/screenshots/board.png) | ![Board in the dark theme after moving a card](docs/screenshots/board-dark.png) |
| ![Issue list](docs/screenshots/issues.png) | ![Issue details beside the list, dark theme](docs/screenshots/issue-dark.png) |
| ![Project page](docs/screenshots/project.png) | ![Team page](docs/screenshots/team.png) |
| ![New issue form with validation messages](docs/screenshots/issue-form.png) | <img src="docs/screenshots/mobile-dashboard.png" alt="Dashboard on a phone" width="240"> <img src="docs/screenshots/mobile-board.png" alt="Board on a phone" width="240"> |

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server on port 5180 |
| `npm run build` | Check types and build into `dist/` |
| `npm run build:pages` | Build the online demo into `dist-pages/`, for the path `/axiomjs-demo/` |
| `npm run preview` | Serve the build on port 5181 |
| `npm run typecheck` | Check types only |
| `npm run test:unit` | Test the domain, repository, stores and commands in Node.js |
| `npm run test:e2e` | Test the production build in Chromium, Firefox and WebKit |
| `npm run test:pages` | Test the build for the online demo, after `build:pages` |
| `npm test` | Run both test suites |
| `npm run screenshots` | Retake the pictures in this file |

Run `npm run build` before `test:e2e` and `screenshots`, because both use the production build. Before the first run, install the browsers with `npx playwright install chromium firefox webkit`.

## Deployment

Every push to `main` runs the tests and then publishes the [online demo](https://avlon-technologies.github.io/axiomjs-demo/) to GitHub Pages. See `.github/workflows/pages.yml`.

GitHub Pages cannot answer unknown paths with `index.html`, so a copy of it serves as `404.html`. Opening a deep link there works, although the server responds with status 404.

To host the app elsewhere, serve `dist/` and answer unknown paths with `index.html`. For a subfolder, build with `npx vite build --base=/your-folder/`.

## How it is built

```text
src/
  domain/      Types, dates, validation and pure queries. Knows nothing about AxiomJS.
  data/        The asynchronous Repository interface, its local storage version, and the demonstration data.
  state/       Stores, the commands that connect them to the repository, and derived values.
  components/  Shared components: shell, dialogs, issue panel, table, filters and charts.
  pages/       One module for each routed page.
  router.ts    Routes.
  main.ts      Restores preferences and mounts the application.
```

- **One source of state.** The `workspace` store holds projects, people and issues. Counts, progress, workloads and filtered lists are `computed` from it and never stored. The `preferences` and `ui` stores hold settings and open dialogs. The open page and issue live in the URL.
- **One direction.** A view calls a command in `state/commands.ts`. The command talks to the repository and calls store actions with the result.
- **Saving.** The repository writes the workspace as one JSON document, so a change is saved completely or not at all. Preferences use the framework's `persist`.
- **Simulated delay.** Each repository operation takes 120 ms, so that loading and saving states are visible. Set `latency` in `state/app.ts` to change that.

The application has no runtime dependencies other than AxiomJS and a font.

### The AxiomJS package

The archive was built from commit `35274996451f6a459c2679973e6b6c87197527c5`:

```sh
git clone https://github.com/avlon-technologies/axiomjs.git
cd axiomjs
git checkout 35274996451f6a459c2679973e6b6c87197527c5
npm install
npm pack -w axiomjs
```

Copy the resulting file to `vendor/` and run `npm install ./vendor/axiomjs-0.1.0.tgz`.

## Limits

- Data belongs to one browser profile. There are no accounts and no synchronization.
- A second open tab does not update by itself. It shows changes after a reload.
- Dragging uses native drag and drop, which most touch browsers do not offer. The arrow buttons on each card do the same.

## License

[MIT](LICENSE). The included AxiomJS package is MIT licensed as well. The Schibsted Grotesk font, installed from npm, uses the SIL Open Font License.
