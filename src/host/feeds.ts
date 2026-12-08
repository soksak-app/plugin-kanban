// The projections of the board that the service publishes as statuses, one per kind of page (docs/spec/pages.md#projections).
// The service holds the one board; a page watches its status and draws it without the other cards.
import type { Node } from "@/types";
import type { KanbanStore } from "@/store";
import { breadcrumb, toBoard, toOutlineRows, type BoardVM, type Crumb, type OutlineRowVM } from "@/core/projections";
import { byId } from "@/core/tree";
import type { SharedUi } from "./shared";

export const FEEDS = {
  nodes: "kanban.feed.nodes",
  board: "kanban.feed.board",
  tree: "kanban.feed.tree",
  detail: "kanban.feed.detail",
} as const;
export type FeedName = (typeof FEEDS)[keyof typeof FEEDS];

export interface TreeFeed {
  breadcrumb: Crumb[];
  rows: OutlineRowVM[];
}
export interface DetailFeed {
  node: Node | null;
}
export interface FeedValues {
  [FEEDS.nodes]: Node[];
  [FEEDS.board]: BoardVM;
  [FEEDS.tree]: TreeFeed;
  [FEEDS.detail]: DetailFeed;
}

/** A status of the service: read() gives its value, subscribe(fn) calls fn with the value after each change and returns the stop. */
export interface Feed<T = unknown> {
  read(): T;
  subscribe(fn: (value: T) => void): () => void;
}

const OBJECT = { type: "object" } as const;
const CRUMBS = { type: "array", items: { type: "object", properties: { id: { type: ["string", "null"] }, label: { type: "string" } } } };

/** The exposes.status entries of plugin.json. */
export const FEED_DECLARATIONS = [
  { name: FEEDS.nodes, description: "Every card of the board, which the tab projects into its views.", schema: { type: "array", items: OBJECT } },
  {
    name: FEEDS.board,
    description: "The board of the cards under the shared focus, by status column.",
    schema: { type: "object", properties: { focusId: { type: ["string", "null"] }, breadcrumb: CRUMBS, scope: { type: "string" }, columns: { type: "array", items: OBJECT } } },
  },
  {
    name: FEEDS.tree,
    description: "The breadcrumb of the shared focus and the outline rows under it.",
    schema: { type: "object", properties: { breadcrumb: CRUMBS, rows: { type: "array", items: OBJECT } } },
  },
  {
    name: FEEDS.detail,
    description: "The card that the shared selection names, or null.",
    schema: { type: "object", properties: { node: { type: ["object", "null"] } } },
  },
];

/** The statuses of the board of store under the shared screen state ui, by name. */
export function boardFeeds(store: KanbanStore, ui: Pick<SharedUi, "focus" | "selected" | "subscribe">): Map<FeedName, Feed> {
  const feed = <T,>(read: () => T, followsUi: boolean): Feed<T> => ({
    read,
    subscribe(fn) {
      const deliver = () => fn(read());
      const stops = [store.subscribe(deliver), ...(followsUi ? [ui.subscribe(deliver)] : [])];
      return () => stops.forEach((stop) => stop());
    },
  });
  return new Map<FeedName, Feed>([
    [FEEDS.nodes, feed(() => store.get(), false)],
    [FEEDS.board, feed(() => toBoard(store.get(), ui.focus(), "direct", ""), true)],
    [FEEDS.tree, feed((): TreeFeed => ({ breadcrumb: breadcrumb(store.get(), ui.focus()), rows: toOutlineRows(store.get(), ui.focus()) }), true)],
    [FEEDS.detail, feed((): DetailFeed => ({ node: ui.selected().id ? byId(store.get(), ui.selected().id!) : null }), true)],
  ]);
}
