// The statuses of the plugin: the projections of the service and the view of each tab, which a reader such as sok reads to judge an
// unload and a restore of the tab by statuses and events (docs/spec/pages.md#unload).
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { tabViewStore } from "@/view/pageState";
import { FEED_DECLARATIONS, FEEDS } from "./feeds";
import { STATUS_DECLARATIONS, TAB_VIEW, tabViewStatus } from "./statuses";

describe("the status kanban.tab.view", () => {
  it("reads the view and the scope of the tab and follows each change until the watch stops", () => {
    const tab = tabViewStore({ view: "board", scope: "all" });
    const status = tabViewStatus(tab);
    expect(status.read()).toEqual({ view: "board", scope: "all" });
    const seen: unknown[] = [];
    const stop = status.subscribe((v) => seen.push(v));
    tab.set({ view: "gantt" });
    stop();
    tab.set({ scope: "direct" });
    expect(seen).toEqual([{ view: "gantt", scope: "all" }]);
  });
});

it("plugin.json declares the projections of the service and the view of the tab", () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../plugin.json"), "utf8"));
  expect(STATUS_DECLARATIONS.map((d) => d.name)).toEqual([...Object.values(FEEDS), TAB_VIEW]);
  expect(STATUS_DECLARATIONS.slice(0, FEED_DECLARATIONS.length)).toEqual(FEED_DECLARATIONS);
  expect(manifest.exposes.status).toEqual(STATUS_DECLARATIONS);
});
