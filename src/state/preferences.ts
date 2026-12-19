import { persist, store } from "axiomjs";
import { NO_FILTERS, SORT_KEYS, type Filters, type Sort, type SortKey } from "../domain/queries";

export const VIEWS = [
  { path: "/dashboard", label: "Dashboard" },
  { path: "/projects", label: "Projects" },
  { path: "/issues", label: "Issues" },
  { path: "/board", label: "Board" },
  { path: "/team", label: "Team" },
] as const;
export type ViewPath = (typeof VIEWS)[number]["path"];
export type Theme = "light" | "dark";

export const PREFERENCES_KEY = "workstream:preferences";

export const createPreferences = (theme: Theme = "light") =>
  store({
    name: "preferences",
    state: {
      theme,
      defaultView: "/dashboard" as ViewPath,
      filters: NO_FILTERS as Filters,
      sort: { key: "updatedAt", descending: true } as Sort,
      /** Not saved: a search from last week would hide issues for no visible reason. */
      search: "",
    },
    actions: {
      setTheme(draft, theme: Theme) {
        draft.theme = theme;
      },
      setDefaultView(draft, view: ViewPath) {
        draft.defaultView = view;
      },
      setFilters(draft, changes: Partial<Filters>) {
        draft.filters = { ...draft.filters, ...changes };
      },
      clearFilters(draft) {
        draft.filters = NO_FILTERS;
        draft.search = "";
      },
      setSearch(draft, search: string) {
        draft.search = search;
      },
      setSort(draft, changes: Partial<Sort>) {
        draft.sort = { ...draft.sort, ...changes };
      },
      /** Choosing the current column again turns the order around. */
      sortBy(draft, key: SortKey) {
        draft.sort = { key, descending: draft.sort.key === key ? !draft.sort.descending : key.endsWith("At") };
      },
    },
  });

export type Preferences = ReturnType<typeof createPreferences>;

interface SavedPreferences {
  theme: unknown;
  defaultView: unknown;
  filters: Record<string, unknown> | null;
  sort: Partial<Sort> | null;
}

const isUsable = (saved: SavedPreferences): boolean =>
  (saved.theme === "light" || saved.theme === "dark") &&
  VIEWS.some((view) => view.path === saved.defaultView) &&
  Object.entries(NO_FILTERS).every(([name, value]) => typeof saved.filters?.[name] === typeof value) &&
  SORT_KEYS.some((item) => item.id === saved.sort?.key) &&
  typeof saved.sort?.descending === "boolean";

export const savePreferences = (preferences: Preferences, storage?: Pick<Storage, "getItem" | "setItem" | "removeItem">) =>
  persist(preferences, { key: PREFERENCES_KEY, include: ["theme", "defaultView", "filters", "sort"], validate: isUsable, ...(storage && { storage }) });
