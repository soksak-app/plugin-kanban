// The detail section reports its form as modified while it holds input that is not saved, so the memory saver keeps the section
// (keep:modified) and an unload loses no draft (docs/spec/pages.md#unload).
import { describe, expect, it } from "vitest";
import type { Node } from "@/types";
import { draftOf } from "@/ui/issue";
import { blankDraft, formModified, modifiedReporter } from "./detailForm";

const node: Node = {
  id: "WMP-3", key: "WMP-3", parentId: null, order: 0, title: "카드", body: "", type: "task", status: "todo", assignee: "me", priority: "medium",
  points: 3, start: "2026-06-01", due: "2026-06-02", collapsed: false, history: [], created: 0, updated: 0,
};

describe("the form of the detail section", () => {
  it("is modified while a new card holds input", () => {
    const blank = blankDraft("review");
    expect(formModified({ create: "review" }, false, blank, null)).toBe(false);
    expect(formModified({ create: "review" }, false, { ...blank, title: "새" }, null)).toBe(true);
  });

  it("is modified while the edit of a card differs from the card", () => {
    expect(formModified({ id: "WMP-3" }, true, draftOf(node), node)).toBe(false);
    expect(formModified({ id: "WMP-3" }, true, { ...draftOf(node), body: "더" }, node)).toBe(true);
    // A form that is not open holds nothing.
    expect(formModified({ id: "WMP-3" }, false, { ...draftOf(node), body: "더" }, node)).toBe(false);
    expect(formModified({}, true, draftOf(node), null)).toBe(false);
  });

  it("reports each change of the modified state once", () => {
    const sent: boolean[] = [];
    const report = modifiedReporter((v) => sent.push(v));
    report(false);
    report(true);
    report(true);
    report(false);
    expect(sent).toEqual([true, false]);
  });
});
