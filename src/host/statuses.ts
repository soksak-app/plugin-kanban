// The statuses of the plugin in plugin.json: the projections that the service publishes (feeds.ts) and the view of each tab, which the
// tab page registers (docs/spec/pages.md#unload).
import type { TabView, TabViewStore } from "@/view/pageState";
import { FEED_DECLARATIONS, type Feed } from "./feeds";

export const TAB_VIEW = "kanban.tab.view";

export const TAB_VIEW_DECLARATION = {
  name: TAB_VIEW,
  description: "The shown view and the scope of the board of the tab, which its tab state keeps across an unload.",
  schema: {
    type: "object",
    properties: {
      view: { type: "string", enum: ["outline", "board", "gantt", "timeline", "tree", "table", "calendar"] },
      scope: { type: "string", enum: ["direct", "all"] },
    },
  },
};

/** The exposes.status entries of plugin.json. */
export const STATUS_DECLARATIONS = [...FEED_DECLARATIONS, TAB_VIEW_DECLARATION];

/** The status kanban.tab.view of the store of a tab. */
export function tabViewStatus(tab: TabViewStore): Feed<TabView> {
  return {
    read: () => tab.get(),
    subscribe: (fn) => tab.subscribe(() => fn(tab.get())),
  };
}
