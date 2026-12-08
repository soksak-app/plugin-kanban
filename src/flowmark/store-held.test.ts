// What the board store of a page holds, as numbers that a person reads: the cards and the bytes of each copy of them. Each page of the
// plugin (the tab, the three sections and the service) opens its own store, so these numbers name the memory of the board per page.
import { describe, expect, it } from "vitest";
import { createMarkdownStore, type BoardPort } from "./store";

/** A port whose engine answers the open and one page of the list with the given records. */
function listingPort(records: { key: string; fields: Record<string, unknown> }[]): BoardPort {
  return {
    async call(body) {
      if (body.operation === "open") return {};
      if (body.operation === "list") return { records, has_more: false };
      throw new Error(`unexpected operation ${String(body.operation)}`);
    },
    onChanged: () => () => {},
  };
}

const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;

describe("held", () => {
  it("names the cards and the bytes of the cards and of the written fields that the store holds", async () => {
    const records = [
      { key: "WMP-1", fields: { title: "첫 카드", status: "todo", rank: "a0" } },
      { key: "WMP-2", fields: { title: "둘째", status: "done", parent: "WMP-1", rank: "a1" } },
    ];
    const store = createMarkdownStore(listingPort(records));
    expect(store.held()).toEqual({ cards: 0, bytes: { nodes: bytes([]), known: bytes([]) } });
    await store.init();
    const held = store.held();
    expect(held.cards).toBe(2);
    expect(held.bytes.nodes).toBe(bytes(store.get()));
    expect(held.bytes.known).toBeGreaterThan(0);
  });

  it("reports what the store holds after each read of the files", async () => {
    const seen: unknown[] = [];
    const store = createMarkdownStore(listingPort([{ key: "WMP-1", fields: { title: "카드", status: "todo", rank: "a0" } }]), {
      onHeld: (held) => seen.push(held),
    });
    await store.init();
    expect(seen).toEqual([store.held()]);
  });
});
