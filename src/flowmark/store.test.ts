// 실제 엔진 사이드카(flowmark-sidecar) 위에서 스토어를 돌린다: 카드 파일이 생기고, 옮기면 파일 하나만 바뀌고,
// 손으로 고친 파일이 보드에 들어오고, 같은 카드를 동시에 고치면 거부 뒤 파일 값으로 맞춰진다.
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { once } from "node:events";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Node } from "@/types";
import { boardMove, indent, insertNode, removeNode, reorder } from "@/core/algebra";
import type { KanbanStore } from "@/store";
import { BoardError, createMarkdownStore, type BoardPort } from "./store";

const BIN =
  process.env.FLOWMARK_SIDECAR ?? path.join(os.homedir(), "Projects/polyspec/flowmark-engine/target/debug/flowmark-sidecar");
const HAVE = fs.existsSync(BIN);

/** 사이드카 프로세스 하나 위의 표면 하나: 요청은 cids로 답과 짝짓는다. */
function sidecarPort(child: ChildProcessWithoutNullStreams, root: string, surface: string): BoardPort {
  let seq = 0;
  const waiting = new Map<string, (body: unknown) => void>();
  const listeners = new Set<(e: { paths: string[]; lost: boolean }) => void>();
  readline.createInterface({ input: child.stdout }).on("line", (l) => {
    const m = JSON.parse(l);
    if (m.surface !== surface) return;
    if (m.body?.event === "changed") {
      for (const fn of listeners) fn({ paths: m.body.paths, lost: m.body.lost });
      return;
    }
    const cid = m.cids?.[0];
    const w = waiting.get(cid);
    if (w) {
      waiting.delete(cid);
      w(m.body);
    }
  });
  return {
    call(body) {
      const cid = `${surface}-${++seq}`;
      return new Promise((resolve) => {
        waiting.set(cid, resolve);
        child.stdin.write(JSON.stringify({ surface, root, cids: [cid], body }) + "\n");
      });
    },
    onChanged(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

const card = (id: string, parentId: string | null, order: number, title: string): Node => ({
  id,
  key: id,
  parentId,
  order,
  title,
  body: "",
  type: "task",
  status: "todo",
  assignee: "me",
  priority: "medium",
  points: 0,
  start: "",
  due: "",
  collapsed: false,
  history: [],
  created: 0,
  updated: 0,
});

const until = async (cond: () => boolean, ms = 5000) => {
  const end = Date.now() + ms;
  while (!cond()) {
    if (Date.now() > end) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 20));
  }
};

describe.skipIf(!HAVE)("markdown store on the flowmark sidecar", () => {
  let root: string;
  let child: ChildProcessWithoutNullStreams;
  let store: KanbanStore;
  const file = (key: string) => path.join(root, ".kanban/nodes", `${key}.md`);

  beforeEach(async () => {
    root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "kanban-md-")));
    child = spawn(BIN, [], { stdio: "pipe" });
    store = createMarkdownStore(sidecarPort(child, root, "s1"));
    await store.init();
  });
  afterEach(async () => {
    store.dispose();
    // The sidecar ends when its input ends, and it may still write the index of the board (.flowmark/) until then: the folder is
    // removed after the process closed.
    const closed = child.exitCode !== null || child.signalCode !== null ? Promise.resolve() : once(child, "close");
    child.stdin.end();
    await closed;
    fs.rmSync(root, { recursive: true, force: true });
  });

  it("새 보드는 index.md를 만들고 카드는 파일 하나씩", async () => {
    expect(fs.existsSync(path.join(root, ".kanban/index.md"))).toBe(true);
    const a = store.genId();
    expect(store.nextKey()).toBe(a);
    await store.apply((ns) => insertNode(ns, { ...card(a, null, 0, "첫 카드"), body: "내용\n\n" }));
    const b = store.genId();
    store.nextKey();
    await store.apply((ns) => insertNode(ns, card(b, null, 0, "둘째"), a));
    expect(fs.readFileSync(file(a), "utf8")).toContain("# 첫 카드\n\n내용\n");
    expect(store.get().map((n) => n.title)).toEqual(["첫 카드", "둘째"]);
  });

  it("순서 바꾸기·들여쓰기·상태 이동은 그 카드 파일만 바꾼다", async () => {
    const ids: string[] = [];
    for (const t of ["a", "b", "c"]) {
      const id = store.genId();
      store.nextKey();
      ids.push(id);
      await store.apply((ns) => insertNode(ns, card(id, null, 0, t), ids[ids.length - 2]));
    }
    const snap = () => Object.fromEntries(ids.map((k) => [k, fs.readFileSync(file(k), "utf8")]));
    let before = snap();
    await store.apply((ns) => reorder(ns, ids[2], 0));
    let after = snap();
    expect(ids.filter((k) => before[k] !== after[k])).toEqual([ids[2]]);
    expect(store.get().filter((n) => !n.parentId).sort((x, y) => x.order - y.order).map((n) => n.title)).toEqual(["c", "a", "b"]);

    before = after;
    await store.apply((ns) => indent(ns, ids[1]));
    after = snap();
    expect(ids.filter((k) => before[k] !== after[k])).toEqual([ids[1]]);
    expect(after[ids[1]]).toContain(`parent: ${ids[0]}`);

    before = after;
    await store.apply((ns) => boardMove(ns, ids[0], "done", "me", "2026-12-08"));
    after = snap();
    expect(ids.filter((k) => before[k] !== after[k])).toEqual([ids[0]]);
    expect(after[ids[0]]).toMatch(/status: done[\s\S]*## History\n\n- 2026-12-08 todo → done \(me\)/);
  });

  it("손으로 고친 파일이 보드에 들어온다", async () => {
    const id = store.genId();
    store.nextKey();
    await store.apply((ns) => insertNode(ns, card(id, null, 0, "원래")));
    fs.writeFileSync(file(id), fs.readFileSync(file(id), "utf8").replace("# 원래", "# 손으로"));
    await until(() => store.get()[0]?.title === "손으로");
  });

  it("같은 카드를 동시에 고치면 거부되고 파일 값으로 맞춘다", async () => {
    const id = store.genId();
    store.nextKey();
    await store.apply((ns) => insertNode(ns, card(id, null, 0, "원래")));
    // 다른 쪽이 먼저 제목을 바꾼다(엔진을 거친 다른 표면)
    const other = sidecarPort(child, root, "s2");
    await other.call({ operation: "open", store: ".kanban" });
    await other.call({ operation: "update", entity: "node", key: id, patch: { title: "다른 쪽" } });
    // 이 보드는 아직 옛 제목을 기대하고 고친다 → 거부
    const err = await store
      .apply((ns) => ns.map((n) => (n.id === id ? { ...n, title: "이쪽" } : n)))
      .then(() => null, (e) => e);
    expect(err).toBeInstanceOf(BoardError);
    expect((err as BoardError).code).toBe("conflict");
    expect(store.get()[0].title).toBe("다른 쪽");
  });

  it("다른 카드끼리는 충돌하지 않는다", async () => {
    const a = store.genId();
    store.nextKey();
    await store.apply((ns) => insertNode(ns, card(a, null, 0, "a")));
    const b = store.genId();
    store.nextKey();
    await store.apply((ns) => insertNode(ns, card(b, null, 0, "b"), a));
    const other = sidecarPort(child, root, "s2");
    await other.call({ operation: "open", store: ".kanban" });
    await other.call({ operation: "update", entity: "node", key: a, patch: { title: "a2" } });
    await store.apply((ns) => ns.map((n) => (n.id === b ? { ...n, title: "b2" } : n)));
    expect(fs.readFileSync(file(b), "utf8")).toContain("# b2");
    expect(fs.readFileSync(file(a), "utf8")).toContain("# a2");
  });

  it("서브트리 삭제와 가리키던 참조 정리", async () => {
    const p = store.genId();
    store.nextKey();
    await store.apply((ns) => insertNode(ns, card(p, null, 0, "부모")));
    const c = store.genId();
    store.nextKey();
    await store.apply((ns) => insertNode(ns, card(c, p, 0, "자식")));
    const d = store.genId();
    store.nextKey();
    await store.apply((ns) => insertNode(ns, { ...card(d, null, 0, "의존"), blockedBy: [c] }, p));
    expect(fs.readFileSync(file(d), "utf8")).toContain(`blocked_by: [${c}]`);
    await store.apply((ns) => removeNode(ns, p));
    expect(fs.existsSync(file(p)) || fs.existsSync(file(c))).toBe(false);
    expect(fs.readFileSync(file(d), "utf8")).not.toContain("blocked_by");
  });

  it("프롬프트는 해시 키로 한 번만", async () => {
    const h = "ab12cd";
    await store.putPrompt(h, { schema: { a: 1 } });
    await store.putPrompt(h, { schema: { a: 1 } });
    expect(await store.getPrompt(h)).toEqual({ schema: { a: 1 } });
    expect(await store.getPrompt("ffff")).toBeNull();
  });
});
