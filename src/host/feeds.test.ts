// The service holds the one board and gives each page its projection as a status (docs/spec/pages.md).
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createStore } from "@/store";
import { seedNodes } from "@/core/seed";
import { setStatus } from "@/core/algebra";
import { breadcrumb, toBoard, toOutlineRows } from "@/core/projections";
import { byId } from "@/core/tree";
import { boardFeeds, FEEDS, FEED_DECLARATIONS } from "./feeds";
import { localUi } from "./shared";

async function seeded() {
  const store = createStore({});
  await store.apply(() => seedNodes(0));
  return store;
}

describe("the projections of the service", () => {
  it("give each page its projection of the one board", async () => {
    const store = await seeded();
    const ui = localUi({ id: "202" }, "E2");
    const feeds = boardFeeds(store, ui);
    const nodes = store.get();
    expect(feeds.get(FEEDS.nodes)!.read()).toBe(nodes);
    expect(feeds.get(FEEDS.board)!.read()).toEqual(toBoard(nodes, "E2", "direct", ""));
    expect(feeds.get(FEEDS.tree)!.read()).toEqual({ breadcrumb: breadcrumb(nodes, "E2"), rows: toOutlineRows(nodes, "E2") });
    expect(feeds.get(FEEDS.detail)!.read()).toEqual({ node: byId(nodes, "202") });
    ui.select({});
    expect(feeds.get(FEEDS.detail)!.read()).toEqual({ node: null });
  });

  it("follow each change of the board and of the shared screen state until the watch stops", async () => {
    const store = await seeded();
    const ui = localUi({}, "E2");
    const feeds = boardFeeds(store, ui);
    const boards: unknown[] = [];
    const details: unknown[] = [];
    const stopBoard = feeds.get(FEEDS.board)!.subscribe((v) => boards.push(v));
    feeds.get(FEEDS.detail)!.subscribe((v) => details.push(v));

    await store.apply((ns) => setStatus(ns, "203", "done", "me", "2026-06-20"));
    expect(boards.at(-1)).toEqual(toBoard(store.get(), "E2", "direct", ""));

    ui.setFocus("201");
    expect(boards.at(-1)).toEqual(toBoard(store.get(), "201", "direct", ""));

    ui.select({ id: "501" });
    expect(details.at(-1)).toEqual({ node: byId(store.get(), "501") });

    const seen = boards.length;
    stopBoard();
    ui.setFocus(null);
    expect(boards.length).toBe(seen);
  });

  it("are the statuses that plugin.json declares", () => {
    const manifest = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../plugin.json"), "utf8"));
    expect(manifest.exposes.status).toEqual(FEED_DECLARATIONS);
    expect(FEED_DECLARATIONS.map((d) => d.name).sort()).toEqual(Object.values(FEEDS).sort());
  });
});

describe("the owner of the board", () => {
  it("is the service alone: no other module opens the store of the files", () => {
    const src = path.resolve(__dirname, "..");
    const opens: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) && /createMarkdownStore\(/.test(fs.readFileSync(p, "utf8"))) {
          opens.push(path.relative(src, p));
        }
      }
    };
    walk(src);
    // flowmark/store.ts defines it; the service is the one page that calls it.
    expect(opens.sort()).toEqual(["flowmark/store.ts", "host/service.ts"]);
  });
});
