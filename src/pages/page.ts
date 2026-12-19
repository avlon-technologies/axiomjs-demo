import { effect, html, type Renderable, type View } from "axiomjs";
import { icon } from "../components/marks";

/** Keeps the title of the browser tab up to date. Call it in the setup of a page. */
export const useTitle = (title: () => string): void => {
  effect(() => {
    document.title = `${title()} – Workstream`;
  });
};

export const pageHead = (title: string, description: Renderable, actions?: Renderable): View => html`
  <header class="page-head">
    <div><h1>${title}</h1><p>${description}</p></div>
    <div class="row">${actions}</div>
  </header>
`;

/** Takes the place of a whole page, so it has the main heading. */
export const missing = (title: string, text: string, action: Renderable): View => html`
  <div class="empty">${icon("search")}<h1>${title}</h1><p>${text}</p>${action}</div>
`;

export const empty = (title: string, text: string, action?: Renderable): View => html`
  <div class="empty">${icon("search")}<h2>${title}</h2><p>${text}</p>${action}</div>
`;
