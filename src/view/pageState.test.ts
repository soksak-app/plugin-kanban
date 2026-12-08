// The tab state of the tab for the memory saver, which a restored tab reads (docs/spec/pages.md#unload). The board is in the files and
// the service, and the focus and the selection are project data, so the tab writes only its view and its scope.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readTabState, tabViewStore, UNLOAD, type TabView } from "./pageState";

describe("the tab state of the tab", () => {
  it("is written at each change of the view or the scope, and a tab restored from it shows the same view and scope", () => {
    const written: TabView[] = [];
    const tab = tabViewStore(null, (v) => written.push(v));
    expect(tab.get()).toEqual({ view: "outline", scope: "direct" });
    tab.set({ view: "board" });
    tab.set({ scope: "all" });
    tab.set({ view: "board" });
    expect(written).toEqual([{ view: "board", scope: "direct" }, { view: "board", scope: "all" }]);

    const restored = tabViewStore(written.at(-1));
    expect(restored.get()).toEqual({ view: "board", scope: "all" });
  });

  it("tells its subscribers of each change until they stop", () => {
    const tab = tabViewStore({ view: "gantt", scope: "direct" });
    const seen: TabView[] = [];
    const stop = tab.subscribe(() => seen.push(tab.get()));
    tab.set({ view: "table" });
    stop();
    tab.set({ view: "calendar" });
    expect(seen).toEqual([{ view: "table", scope: "direct" }]);
  });

  it("reads a value of another form as the start of the tab", () => {
    expect(readTabState(null)).toEqual({ view: "outline", scope: "direct" });
    expect(readTabState({ view: "nope", scope: 3 })).toEqual({ view: "outline", scope: "direct" });
    expect(tabViewStore(null, undefined, "board").get()).toEqual({ view: "board", scope: "direct" });
  });
});

it("plugin.json lets the memory saver unload the tab and each section", () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../plugin.json"), "utf8"));
  expect(manifest.surface.unload).toEqual(UNLOAD);
  expect(manifest.background).toBeUndefined();
  const unload = Object.fromEntries(manifest.sections.map((s: { id: string; unload?: unknown }) => [s.id, s.unload ?? null]));
  // The detail section reports its unsaved form as modified (detailForm.test.ts), which keeps it while the form holds input.
  expect(unload).toEqual({ "kanban.board": UNLOAD, "kanban.tree": UNLOAD, "kanban.detail": UNLOAD });
});
