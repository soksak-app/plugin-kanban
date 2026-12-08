// The writes of the store compare the fields of the files that it read or wrote last: an update carries only the changed fields, and
// the scalar values before the change as expected, also for a field of the file that the card cannot hold.
import { describe, expect, it } from "vitest";
import { createMarkdownStore, type BoardPort } from "./store";

/** A port whose engine lists the records and records each write. */
function recordingPort(records: { key: string; fields: Record<string, unknown> }[]) {
  const writes: Record<string, unknown>[] = [];
  const port: BoardPort = {
    async call(body) {
      if (body.operation === "open") return {};
      if (body.operation === "list") return { records, has_more: false };
      writes.push(body);
      return {};
    },
    onChanged: () => () => {},
  };
  return { port, writes };
}

const full = { status: "todo", type: "task", priority: "medium", assignee: "AK" };
const unassigned = { status: "todo", type: "task", priority: "medium" };

describe("the writes of the store", () => {
  it("update only the changed fields against the values of the files", async () => {
    const { port, writes } = recordingPort([
      { key: "WMP-1", fields: { ...full, title: "첫 카드", rank: "i" } },
      { key: "WMP-2", fields: { ...full, title: "둘째", parent: "WMP-1", rank: "i" } },
    ]);
    const store = createMarkdownStore(port);
    await store.init();
    await store.apply((ns) => ns.map((n) => (n.id === "WMP-2" ? { ...n, title: "둘째 카드", status: "done" } : n)));
    expect(writes).toEqual([
      { operation: "update", entity: "node", key: "WMP-2", patch: { title: "둘째 카드", status: "done" }, expected: { title: "둘째", status: "todo" } },
    ]);
    // The second change compares the values that the first one wrote.
    writes.length = 0;
    await store.apply((ns) => ns.map((n) => (n.id === "WMP-2" ? { ...n, title: "셋째" } : n)));
    expect(writes).toEqual([{ operation: "update", entity: "node", key: "WMP-2", patch: { title: "셋째" }, expected: { title: "둘째 카드" } }]);
  });

  it("write the value that the card shows for a field that the file does not hold", async () => {
    const { port, writes } = recordingPort([{ key: "WMP-1", fields: { ...unassigned, title: "카드", rank: "i" } }]);
    const store = createMarkdownStore(port);
    await store.init();
    await store.apply((ns) => ns.map((n) => ({ ...n, title: "새 제목" })));
    expect(writes).toEqual([
      { operation: "update", entity: "node", key: "WMP-1", patch: { title: "새 제목", assignee: "me" }, expected: { title: "카드" } },
    ]);
    writes.length = 0;
    await store.apply((ns) => ns.map((n) => ({ ...n, title: "또" })));
    expect(writes).toEqual([{ operation: "update", entity: "node", key: "WMP-1", patch: { title: "또" }, expected: { title: "새 제목" } }]);
  });

  it("insert a new card and delete a removed one", async () => {
    const { port, writes } = recordingPort([{ key: "WMP-1", fields: { ...full, title: "카드", rank: "i" } }]);
    const store = createMarkdownStore(port);
    await store.init();
    const id = store.genId();
    await store.apply((ns) => [...ns, { ...ns[0], id, key: id, title: "새 카드", order: 1 }]);
    expect(writes.map((w) => [w.operation, w.key])).toEqual([["insert", id]]);
    writes.length = 0;
    await store.apply((ns) => ns.filter((n) => n.id !== "WMP-1"));
    expect(writes.map((w) => [w.operation, w.key])).toEqual([["delete", "WMP-1"]]);
  });
});
