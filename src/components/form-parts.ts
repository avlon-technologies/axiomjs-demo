import { html, type Form, type Renderable, type View } from "axiomjs";
import { icon } from "./marks";

interface FieldOptions {
  id: string;
  label: string;
  error: string | undefined;
  control: Renderable;
  hint?: string;
}

/** A label, a control and its message. The control refers to `<id>-note` with aria-describedby. */
export const field = ({ id, label, error, control, hint }: FieldOptions): View => html`
  <div class="field">
    <label for=${id}>${label}</label>
    ${control}
    ${note(id, error, hint)}
  </div>
`;

export const note = (id: string, error: string | undefined, hint?: string): View => html`
  <p class="note" id="${id}-note" data-error=${!!error}>${error ? html`${icon("alert")}${error}` : hint}</p>
`;

/** Why saving failed, and the buttons at the end of a dialog. */
export const formEnd = (form: Pick<Form<object>, "error" | "submitting">, action: string, onCancel: () => void, danger = false): View => html`
  <div role="alert">${form.error ? html`<p class="problem">${icon("alert")}${form.error.message}</p>` : null}</div>
  <footer>
    <button type="button" class="button" @click=${onCancel}>Cancel</button>
    <button class="button primary" data-danger=${danger} disabled=${form.submitting}>${form.submitting ? "Working…" : action}</button>
  </footer>
`;
