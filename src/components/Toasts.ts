import { component, each, effect, html } from "axiomjs";
import { ui } from "../state/app";
import type { Toast } from "../state/ui";
import { icon } from "./marks";

const ToastMessage = component<{ toast: Toast }>(function ToastMessage({ toast }) {
  const dismiss = () => ui.dismiss(toast.id);
  // Problems stay until they are dismissed, because nobody should miss them.
  effect(() => {
    if (toast.tone === "error") return;
    const timer = setTimeout(dismiss, 5000);
    return () => clearTimeout(timer);
  });
  return () => html`
    <li class="toast" data-tone=${toast.tone}>
      ${icon(toast.tone === "error" ? "alert" : "check")}
      <span>${toast.message}</span>
      <button class="icon-button" aria-label="Dismiss message" @click=${dismiss}>${icon("close")}</button>
    </li>
  `;
});

export const Toasts = component(function Toasts() {
  return () => html`
    <div class="toasts" role="status" aria-label="Messages"><ul>${each(ui.toasts, (toast) => toast.id, (toast) => ToastMessage({ toast }))}</ul></div>
  `;
});
