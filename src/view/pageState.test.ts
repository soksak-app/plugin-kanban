// The state that each page writes for the memory saver, which a restored page reads (docs/spec/pages.md#unload). The board itself is
// in the files and the service, and the focus and the selection are project data, so a page writes only what lives in it alone.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readBoardSectionState, readDetailState, readTabState, selectionKey, UNLOAD } from "./pageState";

const draft = { title: "카드", description: "", body: "본문", type: "task", status: "todo", assignee: "me", priority: "medium", points: 3, start: "2026-06-01", due: "2026-06-02" };

describe("the state of a page", () => {
  it("the tab keeps its view, its scope and its search", () => {
    expect(readTabState({ view: "board", scope: "all", search: "결제" })).toEqual({ view: "board", scope: "all", search: "결제" });
    expect(readTabState(null)).toEqual({ view: "outline", scope: "direct", search: "" });
    expect(readTabState({ view: "nope", scope: 3, search: null })).toEqual({ view: "outline", scope: "direct", search: "" });
  });

  it("the board section keeps its search", () => {
    expect(readBoardSectionState({ search: "WMP" })).toEqual({ search: "WMP" });
    expect(readBoardSectionState("WMP")).toEqual({ search: "" });
  });

  it("the detail section keeps the draft of the card that the selection names", () => {
    const create = selectionKey({ create: "todo", parent: "E2" });
    expect(create).not.toBe(selectionKey({ create: "todo" }));
    expect(readDetailState({ selection: create, editing: false, draft }, { create: "todo", parent: "E2" })).toEqual({ editing: false, draft });
    const card = selectionKey({ id: "WMP-3" });
    expect(readDetailState({ selection: card, editing: true, draft }, { id: "WMP-3" })).toEqual({ editing: true, draft });
    // A draft of another selection, or a value that is no draft, is not restored.
    expect(readDetailState({ selection: card, editing: true, draft }, { id: "WMP-4" })).toBeNull();
    expect(readDetailState({ selection: card, editing: true, draft: { ...draft, points: "3" } }, { id: "WMP-3" })).toBeNull();
    expect(readDetailState(null, { id: "WMP-3" })).toBeNull();
  });
});

it("plugin.json lets the memory saver unload the tab and each section", () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../plugin.json"), "utf8"));
  expect(manifest.surface.unload).toEqual(UNLOAD);
  expect(manifest.background).toBeUndefined();
  for (const section of manifest.sections) expect([section.id, section.unload]).toEqual([section.id, UNLOAD]);
});
