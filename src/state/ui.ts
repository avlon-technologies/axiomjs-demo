import { store } from "axiomjs";
import type { Status } from "../domain/types";

export interface Toast {
  readonly id: string;
  readonly tone: "success" | "error";
  readonly message: string;
}

/** The open dialog. Only IDs are kept here; the data itself stays in the workspace. */
export type Dialog =
  | { readonly kind: "issue"; readonly id?: string; readonly projectId?: string; readonly status?: Status }
  | { readonly kind: "project"; readonly id?: string }
  | { readonly kind: "member"; readonly id?: string }
  | { readonly kind: "delete-issue"; readonly id: string }
  | { readonly kind: "delete-project"; readonly id: string }
  | { readonly kind: "reset" };

export const createUi = () =>
  store({
    name: "ui",
    state: { dialog: null as Dialog | null, toasts: [] as Toast[], navigationOpen: false },
    actions: {
      open(draft, dialog: Dialog) {
        draft.dialog = dialog;
      },
      close(draft) {
        draft.dialog = null;
      },
      notify(draft, toast: Toast) {
        draft.toasts = [...draft.toasts, toast].slice(-4);
      },
      dismiss(draft, id: string) {
        draft.toasts = draft.toasts.filter((toast) => toast.id !== id);
      },
      setNavigationOpen(draft, open: boolean) {
        draft.navigationOpen = open;
      },
    },
  });

export type Ui = ReturnType<typeof createUi>;
