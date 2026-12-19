import { component, effect, html, onCleanup, type Renderable } from "axiomjs";
import { icon } from "./marks";

/** A modal dialog. The native element keeps focus inside, and returns it when it closes. */
export const Modal = component<{ title: string; onClose: () => void; children: Renderable }>(function Modal(props) {
  let dialog!: HTMLDialogElement;
  effect(() => dialog.showModal());
  onCleanup(() => dialog.close());

  // The browser would close the element by itself; the state decides instead.
  const cancel = (event: Event) => {
    event.preventDefault();
    props.onClose();
  };

  return () => html`
    <dialog class="modal" aria-labelledby="modal-title" ref=${(element: HTMLDialogElement) => (dialog = element)} @cancel=${cancel}>
      <header>
        <h2 id="modal-title">${props.title}</h2>
        <button type="button" class="icon-button" aria-label="Close dialog" @click=${props.onClose}>${icon("close")}</button>
      </header>
      ${props.children}
    </dialog>
  `;
});
