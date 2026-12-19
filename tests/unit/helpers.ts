import { createLocalRepository } from "../../src/data/local-repository";
import { createSeed } from "../../src/data/seed";
import { createCommands } from "../../src/state/commands";
import { createPreferences } from "../../src/state/preferences";
import { createUi } from "../../src/state/ui";
import { createWorkspace } from "../../src/state/workspace";

export const NOW = new Date(2026, 4, 20, 10, 0);

/** Storage in memory. Set `full` to make writing fail, as when the quota is used up. */
export function createMemoryStorage() {
  const items = new Map<string, string>();
  return {
    full: false,
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem(key: string, value: string) {
      if (this.full) throw new Error("QuotaExceededError");
      items.set(key, value);
    },
    removeItem: (key: string) => void items.delete(key),
  };
}

/** A complete application without a user interface. */
export async function createApp(storage = createMemoryStorage()) {
  const repository = createLocalRepository({ storage, seed: createSeed, now: () => NOW });
  const workspace = createWorkspace();
  const preferences = createPreferences();
  const ui = createUi();
  const commands = createCommands({ repository, workspace, preferences, ui, now: () => NOW });
  await commands.load();
  return { storage, repository, workspace, preferences, ui, commands, issue: (id: string) => workspace.issues.find((issue) => issue.id === id) };
}
