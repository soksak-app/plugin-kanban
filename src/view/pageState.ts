// The tab state of the tab for the memory saver (docs/spec/pages.md#unload): the shown view and the scope of the board, written at each
// change and read before the tab draws when it is restored. A value of another form reads as the start of the tab.
import type { ViewId } from "@/types";

/** The unload declaration of the tab and of the board and tree sections in plugin.json. */
export const UNLOAD = { format: 1, maxBytes: 256 } as const;

const VIEWS: ViewId[] = ["outline", "board", "gantt", "timeline", "tree", "table", "calendar"];

export interface TabView {
  view: ViewId;
  scope: "direct" | "all";
}

export function readTabState(value: unknown, initialView: ViewId = "outline"): TabView {
  const r = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  return { view: VIEWS.includes(r.view as ViewId) ? (r.view as ViewId) : initialView, scope: r.scope === "all" ? "all" : "direct" };
}

/** The view and the scope of the tab: get() reads them, set(patch) changes them and writes the tab state, subscribe(fn) follows them. */
export interface TabViewStore {
  get(): TabView;
  set(patch: Partial<TabView>): void;
  subscribe(fn: () => void): () => void;
}

/** The store that starts from the saved tab state and writes each change with write. */
export function tabViewStore(saved: unknown, write?: (value: TabView) => void, initialView: ViewId = "outline"): TabViewStore {
  let current = readTabState(saved, initialView);
  const subs = new Set<() => void>();
  return {
    get: () => current,
    set(patch) {
      const next = { ...current, ...patch };
      if (next.view === current.view && next.scope === current.scope) return;
      current = next;
      write?.(current);
      subs.forEach((fn) => fn());
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}
