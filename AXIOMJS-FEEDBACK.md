# AxiomJS feedback

Based on building [Workstream](README.md) with AxiomJS 0.1.0, commit `3527499`, in December 2026.

## Verdict

AxiomJS can support an application of this size today. Every required capability was built with its public API. The framework was not modified, and no other frontend library was added. No framework defect blocked the work.

The state model is the strongest part. One `workspace` store feeds eight pages, and keeping them in agreement took no extra code.

Three things should be fixed first:

1. **There is no package to install.** An application outside the framework's repository has to build its own.
2. **Some mistakes are silent.** Dynamic SVG children, misspelled event names and errors in asynchronous event handlers produce no message from the framework.
3. **Changing one item renders every row of a list** in the usual store pattern, which is not what the guide leads you to expect.

### How this was evaluated

The application has 37 unit tests, and 20 browser scenarios that each run in Chromium, Firefox and WebKit. Findings marked **measured** come from a small separate page that exercised the framework directly in Chromium, using the development build. The timings are from one machine and only indicate scale.

## What each requirement used

| Requirement | AxiomJS feature | Result |
| --- | --- | --- |
| Components and composition | `component`, `html`, plain functions returning `html` | Worked well |
| Data binding | `bind`, `bind:value`, `bind:checked`, `bind:group` | Worked well |
| Central state, actions, transitions | `store`, with `check` for an invariant | Worked well |
| Derived state | `computed` | Worked well |
| Conditions and collections | `when`, `each` | Worked, see [1](#1-one-change-renders-every-row) and [4](#4-a-component-cannot-be-given-a-key) |
| Events | `@event`, including native drag and drop | Worked, see [3](#3-errors-in-asynchronous-handlers-bypass-onerror) |
| Form validation | `form` | Worked well |
| Routing | `createRouter`, nested routes, a guard, query values | Worked, see [5](#5-a-redirect-cannot-depend-on-state) |
| Lifecycle | `effect`, `onCleanup`, `ref` | Worked well |
| Asynchronous work | `resource` for loading, `form` for saving | Worked, see [6](#6-persist-cannot-use-an-asynchronous-repository) |
| Error handling | `onError`, `resource`, `form.error` | Worked, see [3](#3-errors-in-asynchronous-handlers-bypass-onerror) |
| Saved preferences | `persist` | Worked well |

`createHttp` was not used, because the application has no backend.

## Strengths

- **Stores make consistency easy.** Dragging a card updates the board, dashboard, project, team and list through one action and some `computed` values. State is frozen outside actions, so no view can change it by accident.
- **The `check` option is a good idea.** A few lines guarantee that no issue belongs to a missing project. A rejected action leaves the state untouched.
- **Stores run in Node.js as they are.** The repository, stores, commands and failure handling are tested without a browser or mocks of the framework.
- **`form` covers the tedious parts.** Messages appear at sensible times, the first invalid field receives focus, repeated submission is ignored, and a failed save keeps the values. The confirmation dialogs use `form` too, only for its `submitting` and `error` values.
- **Setup runs once.** There are no dependency arrays or stale closures. Timers, listeners and the native `<dialog>` needed a few lines each.
- **Bindings are small objects.** A group of checkboxes for one array field reused `form.field()` and replaced only `get` and `set`.
- **The router uses ordinary links.** `<a href="?issue=WS-104">` opens the issue panel on any page, with working history and shareable addresses.
- **`persist` is careful.** It restores before the first render, so the theme does not flash, and it ignores saved data that fails validation.
- **It is small.** The production JavaScript, including the application and its demonstration data, is 31.5 KB compressed.
- **The guide is accurate and short.** It was enough for most of the work, and its Limits section warned about SVG in advance.

## Framework limitations

These are missing or surprising behaviors, not misunderstandings.

### 1. One change renders every row

**Measured.** Changing the priority of one issue out of 36:

| View | List entries rendered | Time for the whole update |
| --- | ---: | ---: |
| Board | 81 | 11 ms |
| Issue table | 83 | 11 ms |

The counts include filter options and columns. Opening an issue rendered 60 entries and took 52 ms, which includes creating the panel.

The guide says that "a changed item updates only its own entry". That does not hold here. The component that calls `each` reads the list from the store, so it renders again, passes a new render function, and `each` then runs every entry. The comment on `reconcile` in `view.ts` confirms that this is deliberate.

- **Impact:** none that is visible at this size, because only changed DOM values are written. The cost grows with the length of the list, not with the size of the change.
- **Workaround:** none was needed.
- **Recommendation:** document when the promise holds. Consider a way to say that a row depends only on its item.

### 2. Dynamic SVG children fail silently

**Measured.** `each` inside `<svg>` creates `<circle>` elements in the HTML namespace. They are in the DOM and look right in its markup, but draw nothing. No error is reported.

- **Impact:** charts with a variable number of marks cannot be written naturally.
- **Workaround:** the status chart is a static SVG with five `<path>` elements and dynamic `d` attributes. Its labels, and the bar charts, are HTML.
- **Recommendation:** support it, for example with an `svg` tag. Until then, report an error when a view is inserted into an SVG element.

### 3. Errors in asynchronous handlers bypass `onError`

**Measured.** If an `async` event handler rejects, `onError` is not called. The browser reports an unhandled rejection. Errors from setup, rendering, effects and synchronous handlers all arrive as documented.

- **Impact:** saving is usually asynchronous, so the failures most worth reporting are the ones that are missed.
- **Workaround:** commands catch their own failures, and `main.ts` listens for `unhandledrejection`.
- **Recommendation:** when a handler returns a promise, report its rejection like any other error. If this is intended, the Diagnostics section should say so.

### 4. A component cannot be given a key

Changing from one issue to another keeps the same panel, which is right. The comment form inside it has to start again, or a half-written comment would move to the other issue. There is no public way to ask for that. The framework has such a key internally and uses it for routes.

- **Impact:** small, but losing track of it puts text in the wrong place.
- **Workaround:** a list with one item, `each([issue], ({ id }) => id, …)`. It works, but needs a comment to explain it.
- **Recommendation:** add a small helper, such as `keyed(issue.id, CommentForm({ issue }))`, or document the pattern.

### 5. A redirect cannot depend on state

`redirect` takes a fixed path, but the start page is a user preference.

- **Impact:** minor.
- **Workaround:** a guard that returns `{ redirect: preferences.defaultView }`. The route still needs a component, although it is never shown.
- **Recommendation:** let `redirect` be a function, or allow a route that has only a guard.

### 6. `persist` cannot use an asynchronous repository

`persist` needs synchronous storage and saves whole properties of a store. This application needs an asynchronous repository with separate operations, a loading state, and an undo when saving fails.

- **Impact:** domain data needs its own layer, `state/commands.ts`. That includes optimistic updates and undoing them, which was the most delicate code in the application.
- **Workaround:** `persist` is used for preferences, and the repository for everything else. This division is sensible in itself.
- **Recommendation:** no change to `persist`. An example of an optimistic update with undo would help, since most real applications need one.

### 7. Templates are not checked

Templates are ordinary strings to TypeScript. **Measured:** `@clcik=${…}` compiles, renders and never fires, with no message. A `<select>` also gives its binding a plain string, even when the binding is typed as `Priority`.

- **Impact:** the type safety of the stores stops at the template. Mistakes there appear only when someone uses the control.
- **Workaround:** browser tests for every control that matters.
- **Recommendation:** an optional editor or lint plugin would help most. Documenting that the value of a `<select>` is not checked costs little.

## Documentation gaps

- **Starting a project.** The README says to work inside the framework's repository. It does not mention that `npm pack -w axiomjs` gives a package that works elsewhere, which is how this application uses it.
- **Structuring an application.** The examples keep one store next to each request function. There is no advice for several stores, a service layer, or passing dependencies for tests.
- **Immutable types in stores.** `store` returns its state as deeply read-only. Types with mutable arrays then no longer fit functions that expect the original type. Declaring the domain types as `readonly` solved it. The guide should recommend that.
- **Dialogs.** Every business application needs modal dialogs. `effect(() => dialog.showModal())` with `onCleanup(() => dialog.close())` works and returns focus correctly, because cleanup runs before the elements are removed. The guide does not mention that order.
- **Hosting in a subfolder.** The guide documents `base` and `router.href`, but not the cost of adding them later. All 19 absolute links in templates had to change for GitHub Pages. A link that is missed leaves the application without any message, because the router treats it as another site's. The guide should recommend `router.href` from the start, or the router could warn during development.
- **Focus when an item changes lists.** `each` keeps focus within one list. A card that moves to another column is a new element and loses focus. That is reasonable, but it deserves a note beside the promise that entries keep their focus.

## Developer tools

**Measured** with the `workspace` store and 36 issues:

- `inspect()` gave a clear component tree with useful names, and counted the renders above. Naming setup functions is worth the small effort.
- `createHistory` recorded 100 actions, and `replay()` reproduced the final state exactly.
- Recording took about 0.50 ms for each action, compared with 0.06 ms without it. It copies the complete state before and after every action, even when nothing is redacted. That is fine for development, but would be noticeable with much more data.

## Mistakes that were mine

These cost time, but the framework was not at fault.

- After a keyboard move, focus went to the wrong arrow button. A selector list returns the first match in the document, not the first alternative.
- The issue panel covered board columns that could not be scrolled into view. The page now makes room for it.
- Escape did not close the menu in WebKit, because Safari does not focus a clicked button. The listener is now on the document.
- A failing drag test looked like an application bug. Playwright had scrolled the board after pressing the mouse button and picked up another card.
- I delayed store changes in `onError`, expecting state to be locked there. A test of errors in setup, rendering and effects showed that it is not.

## Recommended improvements, in order

1. Publish the package, or document `npm pack`.
2. Report rejected promises from event handlers through `onError`.
3. Report an error for dynamic children in SVG, and later support them.
4. Warn about unknown event names during development, if a low-cost check is possible.
5. Correct the guide's statement about list updates, and consider a remedy for long lists.
6. Add a public key for components.
7. Add a larger example with several stores, an asynchronous service, dialogs and an optimistic update.

## Not evaluated

`createHttp`, asynchronous route guards, `form.check`, lists with thousands of rows, real mobile devices and screen readers. axe-core found no problems on eight page states and the issue form in both themes, but it detects only some accessibility problems.
