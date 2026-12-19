import { bind, component, each, html } from "axiomjs";
import { activeFilterCount } from "../domain/queries";
import { preferences, ui } from "../state/app";
import { VIEWS, type Theme } from "../state/preferences";
import { pageHead, useTitle } from "./page";

const THEMES: readonly { id: Theme; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

export const Settings = component(function Settings() {
  useTitle(() => "Settings");
  return () => {
    const active = activeFilterCount(preferences.filters);
    return html`
      ${pageHead("Settings", "Saved in this browser as you change them.")}
      <div class="settings card">
        <fieldset>
          <legend>Theme</legend>
          <div class="choices">
            ${each(THEMES, (theme) => theme.id, (theme) => html`
              <label><input type="radio" name="theme" value=${theme.id} bind:group=${bind(() => preferences.theme, preferences.setTheme)}> ${theme.label}</label>
            `)}
          </div>
        </fieldset>
        <div class="field">
          <label for="default-view">Default view</label>
          <select id="default-view" aria-describedby="default-view-note" bind:value=${bind(() => preferences.defaultView, preferences.setDefaultView)}>
            ${each(VIEWS, (view) => view.path, (view) => html`<option value=${view.path}>${view.label}</option>`)}
          </select>
          <p class="note" id="default-view-note">Opens first when you visit Workstream.</p>
        </div>
        <section>
          <h2>Filters</h2>
          <p>${active ? `${active} ${active === 1 ? "filter is" : "filters are"} saved for the issue list and the board.` : "No filters are saved. The issue list and the board show everything."}</p>
          <button class="button" disabled=${!active} @click=${preferences.clearFilters}>Clear saved filters</button>
        </section>
        <section>
          <h2>Demonstration data</h2>
          <p>Replace everything in this browser with the original projects, issues and people.</p>
          <button class="button" @click=${() => ui.open({ kind: "reset" })}>Restore demonstration data</button>
        </section>
      </div>
    `;
  };
});
