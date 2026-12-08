// A page changes the board only through the commands that the service answers (docs/spec/pages.md#changes). Each edit of a page
// runs commands whose board is the board of the pure operation that the page applied to its own store before.
import { describe, expect, it, vi } from "vitest";
import type { Node } from "@/types";
import { createStore, type KanbanStore } from "@/store";
import { seedNodes } from "@/core/seed";
import { indent, insertNode, outdent, removeNode, setStatus } from "@/core/algebra";
import { searchBoard, toBoard } from "@/core/projections";
import { byId } from "@/core/tree";
import { TODAY, RANGE_END } from "@/refs";
import { localClient } from "@/host/client";
import { FEEDS } from "@/host/feeds";
import { localUi } from "@/host/shared";
import * as edits from "./edits";

const NEW = "n-new";

async function seeded(): Promise<KanbanStore> {
  const store = { ...createStore({}), genId: () => NEW };
  await store.apply(() => seedNodes(0));
  return store;
}

/** What a page shows of a card. */
const shown = (nodes: Node[]) =>
  nodes.map((n) => ({
    id: n.id, key: n.key, parentId: n.parentId, order: n.order, title: n.title, description: n.description, body: n.body, type: n.type,
    status: n.status, assignee: n.assignee, priority: n.priority, points: n.points, start: n.start, due: n.due, history: n.history,
  }));

/** The board after the commands of an edit, and the board after the pure operation of the same edit. */
async function both(edit: (nodes: Node[]) => edits.Edit[], pure: (nodes: Node[], store: KanbanStore) => Node[]) {
  const viaCommands = await seeded();
  await localClient(viaCommands, localUi()).apply(edit(viaCommands.get()));
  const viaPure = await seeded();
  await viaPure.apply((ns) => pure(ns, viaPure));
  return [shown(viaCommands.get()), shown(viaPure.get())];
}

const blankNode = (store: KanbanStore, over: Partial<Node>): Node => ({
  id: store.genId(), key: store.nextKey(), parentId: null, order: 0, title: "", body: "", type: "task", status: "todo", assignee: "me",
  priority: "medium", points: 3, start: TODAY, due: RANGE_END, collapsed: false, history: [], created: 0, updated: 0, ...over,
});

describe("the edits of the outline", () => {
  it("Enter keeps the title and adds a card after it with its status and assignee", async () => {
    const [a, b] = await both(
      (ns) => edits.outlineEnter(byId(ns, "202")!, "메일 인증"),
      (ns, s) => {
        const real = byId(ns, "202")!;
        const titled = ns.map((n) => (n.id === "202" ? { ...n, title: "메일 인증" } : n));
        return insertNode(titled, blankNode(s, { parentId: real.parentId, status: real.status, assignee: real.assignee }), "202");
      },
    );
    expect(a).toEqual(b);
  });

  it("Tab keeps the title and nests the card under the card above it", async () => {
    const [a, b] = await both(
      (ns) => edits.outlineIndent(byId(ns, "203")!, "체크리스트"),
      (ns) => indent(ns.map((n) => (n.id === "203" ? { ...n, title: "체크리스트" } : n)), "203"),
    );
    expect(a).toEqual(b);
  });

  it("Shift+Tab moves the card up one level", async () => {
    const [a, b] = await both((ns) => edits.outlineOutdent(byId(ns, "511")!, byId(ns, "511")!.title), (ns) => outdent(ns, "511"));
    expect(a).toEqual(b);
  });

  it("the title, the status cycle, the new card and Backspace on an empty card", async () => {
    for (const [edit, pure] of [
      [(ns: Node[]) => edits.outlineTitle("204", "환영 메일"), (ns: Node[]) => ns.map((n) => (n.id === "204" ? { ...n, title: "환영 메일" } : n))],
      [(ns: Node[]) => edits.outlineCycle(byId(ns, "203")!), (ns: Node[]) => setStatus(ns, "203", "inprogress", "me", TODAY)],
      [() => edits.outlineAdd("E2"), (ns: Node[], s: KanbanStore) => insertNode(ns, blankNode(s, { parentId: "E2" }))],
      [() => edits.outlineAdd(null), (ns: Node[], s: KanbanStore) => insertNode(ns, blankNode(s, { type: "epic", points: 0 }))],
      [() => edits.outlineRemove("205"), (ns: Node[]) => removeNode(ns, "205")],
    ] as const) {
      const [a, b] = await both(edit, pure as (ns: Node[], s: KanbanStore) => Node[]);
      expect(a).toEqual(b);
    }
  });
});

describe("the edits of the board and of the detail", () => {
  it("a drop on another column changes the status of the card", async () => {
    const [a, b] = await both(() => edits.boardDrop("206", "todo"), (ns) => setStatus(ns, "206", "todo", "me", TODAY));
    expect(a).toEqual(b);
  });

  const draft = {
    title: " 결제 취소 ", description: " 환불 ", body: "본문", type: "bug" as const, status: "review" as const, assignee: "AK",
    priority: "high" as const, points: 2, start: "2026-06-10", due: "2026-06-12",
  };

  it("the detail creates a card with every field of its draft under the parent", async () => {
    const [a, b] = await both(
      () => edits.detailCreate(draft, "E2"),
      (ns, s) => insertNode(ns, blankNode(s, { ...draft, parentId: "E2", title: "결제 취소", description: "환불" })),
    );
    expect(a).toEqual(b);
  });

  it("the detail saves the fields of its draft and appends the change of status to the history", async () => {
    const [a, b] = await both(
      (ns) => edits.detailSave(byId(ns, "203")!, draft),
      (ns) => {
        const moved = setStatus(ns, "203", draft.status, "me", TODAY);
        return moved.map((n) => (n.id === "203" ? { ...n, ...draft, status: n.status, title: "결제 취소", description: "환불" } : n));
      },
    );
    expect(a).toEqual(b);
  });

  it("the detail removes the card with its subtree and sets its status", async () => {
    for (const [edit, pure] of [
      [() => edits.detailRemove("201"), (ns: Node[]) => removeNode(ns, "201")],
      [() => edits.detailStatus("202", "done"), (ns: Node[]) => setStatus(ns, "202", "done", "me", TODAY)],
    ] as const) {
      const [a, b] = await both(edit, pure);
      expect(a).toEqual(b);
    }
  });
});

describe("the client of a page", () => {
  it("answers the identifier of the card that a change added", async () => {
    const store = await seeded();
    const results = await localClient(store, localUi()).apply(edits.outlineAdd("E2"));
    expect(results.at(-1)).toMatchObject({ ok: true, nodeId: NEW });
  });

  it("fails the change with the code of a command that refuses it", async () => {
    const store = await seeded();
    await store.apply((ns) => ns.map((n) => (n.id === "206" ? { ...n, locked: true } : n)));
    await expect(localClient(store, localUi()).apply(edits.boardDrop("206", "todo"))).rejects.toMatchObject({ code: "LOCKED" });
    expect(byId(store.get(), "206")!.status).toBe("backlog");
  });

  it("delivers the projection at once and after each change until the watch stops", async () => {
    const store = await seeded();
    const ui = localUi({}, "E2");
    const client = localClient(store, ui);
    const fn = vi.fn();
    const stop = client.watch(FEEDS.board, fn);
    await vi.waitFor(() => expect(fn).toHaveBeenCalledWith(toBoard(store.get(), "E2", "direct", "")));
    await client.apply(edits.boardDrop("206", "todo"));
    expect(fn).toHaveBeenLastCalledWith(toBoard(store.get(), "E2", "direct", ""));
    stop();
    const calls = fn.mock.calls.length;
    ui.setFocus("201");
    expect(fn.mock.calls.length).toBe(calls);
  });
});

describe("the search of the board section", () => {
  it("filters the cards of the projection as the board of the search", async () => {
    const nodes = (await seeded()).get();
    for (const [focus, q] of [["E2", "이메일"], ["E2", "wmp-20"], [null, "  "], ["E3", "없는 카드"]] as const) {
      expect(searchBoard(toBoard(nodes, focus, "direct", ""), q)).toEqual(toBoard(nodes, focus, "direct", q));
    }
  });
});
