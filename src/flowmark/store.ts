// 마크다운 보드 스토어 — 프로젝트 폴더의 보드 저장소(.kanban/) 위 in-memory 미러. 진실은 카드 파일들이다.
// 변이: 순수 op 적용 → 낙관적 미러 갱신·notify → 바뀐 카드 파일만 엔진으로 쓴다(삽입·수정·삭제).
// 수정은 바꾸기 전 값을 expected로 걸어서, 그 사이 다른 쪽(사람·에이전트·다른 창)이 같은 카드를 고쳤으면 거부되고
// 보드는 파일을 다시 읽는다. 다른 카드끼리는 충돌하지 않는다. 파일이 바뀌었다는 알림이 오면 다시 읽는다.
import type { Node } from "@/types";
import { jsonBytes, type Held, type KanbanStore } from "@/store";
import { assignRanks } from "./rank";
import { diffFields, fromRecord, toFields, type Fields } from "./codec";
import { BOARD_DIR, BOARD_SCHEMA } from "./schema";

/** 엔진 사이드카로 가는 통로: body 하나를 보내고 답 body를 받는다. 변경 알림을 구독한다. */
export interface BoardPort {
  call(body: Record<string, unknown>): Promise<unknown>;
  onChanged(listener: (e: { paths: string[]; lost: boolean }) => void): () => void;
}

/** 엔진이 거부한 동작. code는 엔진의 오류 묶음(conflict, transition, invalid …). */
export class BoardError extends Error {
  constructor(
    readonly operation: string,
    readonly detail: Record<string, unknown>,
  ) {
    super(`${operation}: ${String(detail.code ?? "error")} ${JSON.stringify(detail)}`);
  }
  get code(): string {
    return String(this.detail.code ?? "");
  }
}

/** A card as the files hold it: the card itself (the same object that the views read until a change replaces it), its rank, and the
 * fields of the file that the card cannot hold (file), such as an assignee that the file leaves out and the card shows as "me". */
interface Known {
  node: Node;
  rank: string;
  file?: Fields;
}

/** The fields that the files hold for a known card, which a write compares. */
const fieldsOf = (k: Known): Fields => (k.file ? { ...toFields(k.node), ...k.file } : toFields(k.node));

/** The fields that differ from the fields of the card, or undefined when the card holds them all. */
function apart(node: Node, fields: Fields): Fields | undefined {
  const shown = toFields(node);
  let out: Fields | undefined;
  for (const k of Object.keys(shown)) if (JSON.stringify(shown[k]) !== JSON.stringify(fields[k])) (out ??= {})[k] = fields[k];
  return out;
}

export interface MarkdownStoreOptions {
  /** 보드 저장소 폴더(프로젝트 루트 기준). */
  dir?: string;
  /** 변이가 파일에 쓰인 뒤마다. */
  onPersisted?: () => void;
  /** 쓰기가 거부되어 파일을 다시 읽었을 때. */
  onError?: (error: unknown) => void;
  /** 파일을 다 읽을 때마다, 스토어가 가진 것(held). */
  onHeld?: (held: Held) => void;
}

const PAGE = 100;
const KEY_RE = /^([A-Za-z]+)-(\d+)$/;

export function createMarkdownStore(port: BoardPort, opts: MarkdownStoreOptions = {}): KanbanStore {
  let nodes: Node[] = [];
  let known = new Map<string, Known>();
  const collapsed = new Set<string>();
  const subs = new Set<() => void>();
  let queue: Promise<void> = Promise.resolve();
  let writing = 0;
  let unsubscribe: (() => void) | null = null;
  let reloadTimer: ReturnType<typeof setTimeout> | null = null;
  let counter = 0;
  let pendingKey: string | null = null;

  const notify = () => {
    for (const cb of subs) cb();
  };

  async function call(body: Record<string, unknown>): Promise<Record<string, unknown>> {
    const out = (await port.call(body)) as Record<string, unknown> | null;
    if (out && typeof out === "object" && "error" in out) {
      throw new BoardError(String(body.operation), (out.error ?? {}) as Record<string, unknown>);
    }
    return out ?? {};
  }

  async function hydrate() {
    const recs: { key: string; fields: Fields }[] = [];
    for (let offset = 0; ; offset += PAGE) {
      const page = await call({ operation: "list", entity: "node", order: "rank", offset, limit: PAGE });
      const items = (page.records ?? []) as { key: string; fields?: Fields; error?: unknown }[];
      for (const r of items) if (r.fields) recs.push({ key: r.key, fields: r.fields });
      if (!page.has_more) break;
    }
    // rank 순서로 받았으므로 부모마다 나타난 순서가 형제 순서다
    const seen = new Map<string | null, number>();
    const next: Node[] = [];
    const nextKnown = new Map<string, Known>();
    for (const r of recs) {
      const parent = typeof r.fields.parent === "string" ? r.fields.parent : null;
      const order = seen.get(parent) ?? 0;
      seen.set(parent, order + 1);
      const n = fromRecord(r.key, r.fields, order);
      n.collapsed = collapsed.has(n.id);
      next.push(n);
      const { rank, ...rest } = r.fields;
      nextKnown.set(r.key, { node: n, rank: String(rank ?? ""), file: apart(n, normalize(rest)) });
    }
    nodes = next;
    known = nextKnown;
    notify();
    opts.onHeld?.(held());
  }

  function held(): Held {
    // known holds the cards by reference: its own bytes are the rank and the fields apart from the card.
    return { cards: nodes.length, bytes: { nodes: jsonBytes(nodes), known: jsonBytes([...known].map(([id, k]) => [id, { rank: k.rank, file: k.file }])) } };
  }

  /** 엔진이 돌려준 필드를 toFields와 같은 모양으로(없는 값 null, 목록 기본 []). */
  function normalize(f: Fields): Fields {
    const blank = toFields(fromRecord("X-0", {}, 0));
    const out: Fields = {};
    for (const k of Object.keys(blank)) out[k] = k in f ? f[k] : Array.isArray(blank[k]) ? [] : null;
    return out;
  }

  const depth = (byId: Map<string, Node>, n: Node) => {
    let d = 0;
    for (let p = n.parentId; p && d < 10000; p = byId.get(p)?.parentId ?? null) d++;
    return d;
  };

  async function persist(prev: Node[], next: Node[]) {
    const nextIds = new Set(next.map((n) => n.id));
    const prevById = new Map(prev.map((n) => [n.id, n]));
    const gone = prev.filter((n) => !nextIds.has(n.id) && known.has(n.id));

    // 원하는 필드: 지워지는 카드를 가리키는 참조는 걷는다(가리키는 레코드가 있으면 엔진이 삭제를 거부한다)
    const want = new Map<string, Fields>();
    for (const n of next) {
      const f = toFields(n);
      f.blocked_by = (f.blocked_by as string[]).filter((k) => nextIds.has(k));
      if (f.parent_draft !== null && !nextIds.has(f.parent_draft as string)) f.parent_draft = null;
      if (f.parent !== null && !nextIds.has(f.parent as string)) f.parent = null;
      want.set(n.id, f);
    }

    // 형제 순서 → rank: 순서가 유지된 카드는 rank를 그대로 둔다
    const groups = new Map<string | null, Node[]>();
    for (const n of next) {
      const g = groups.get(n.parentId) ?? [];
      g.push(n);
      groups.set(n.parentId, g);
    }
    const rankOf = new Map<string, string>();
    for (const g of groups.values()) {
      g.sort((a, b) => a.order - b.order);
      const fresh = assignRanks(g.map((n) => ({ id: n.id, rank: known.get(n.id)?.rank ?? null })));
      for (const n of g) rankOf.set(n.id, fresh.get(n.id) ?? (known.get(n.id) as Known).rank);
    }

    // 삽입: 부모가 먼저. 아직 없는 카드를 가리키는 참조는 뒤의 수정에서 채운다
    const byIdNext = new Map(next.map((n) => [n.id, n]));
    const inserts = next.filter((n) => !known.has(n.id)).sort((a, b) => depth(byIdNext, a) - depth(byIdNext, b));
    for (const n of inserts) {
      const f = { ...(want.get(n.id) as Fields) };
      const exists = (k: unknown) => typeof k === "string" && known.has(k);
      if (f.parent !== null && !exists(f.parent)) f.parent = null;
      f.blocked_by = (f.blocked_by as string[]).filter(exists);
      if (f.parent_draft !== null && !exists(f.parent_draft)) f.parent_draft = null;
      const body: Fields = {};
      for (const [k, v] of Object.entries(f)) if (v !== null && !(Array.isArray(v) && v.length === 0)) body[k] = v;
      body.rank = rankOf.get(n.id);
      await call({ operation: "insert", entity: "node", key: n.id, fields: body });
      known.set(n.id, { node: n, rank: rankOf.get(n.id) as string, file: apart(n, normalize(f)) });
    }

    // 수정: 바뀐 필드만, 바꾸기 전 값을 expected로
    for (const n of next) {
      const k = known.get(n.id) as Known;
      const { patch, expected } = diffFields(fieldsOf(k), want.get(n.id) as Fields);
      const rank = rankOf.get(n.id) as string;
      if (rank !== k.rank) {
        patch.rank = rank;
        expected.rank = k.rank;
      }
      if (Object.keys(patch).length === 0) {
        // Nothing to write: the card that the views read becomes the known card, so the store keeps no older object of it.
        if (k.node !== n) known.set(n.id, { node: n, rank: k.rank, file: apart(n, fieldsOf(k)) });
        continue;
      }
      await call({ operation: "update", entity: "node", key: n.id, patch, expected });
      known.set(n.id, { node: n, rank, file: apart(n, want.get(n.id) as Fields) });
    }

    // 삭제: 깊은 카드부터(자식이 부모를 가리키는 동안 부모는 지울 수 없다)
    const byIdPrev = new Map(prev.map((n) => [n.id, n]));
    gone.sort((a, b) => depth(byIdPrev, b) - depth(byIdPrev, a));
    for (const n of gone) {
      if (!prevById.has(n.id)) continue;
      await call({ operation: "delete", entity: "node", key: n.id });
      known.delete(n.id);
    }
  }

  function scheduleReload() {
    if (reloadTimer) clearTimeout(reloadTimer);
    reloadTimer = setTimeout(() => {
      reloadTimer = null;
      if (writing === 0) void hydrate().catch((e) => opts.onError?.(e));
      else scheduleReload();
    }, 30);
  }

  function reserve(): string {
    for (const id of [...known.keys(), ...nodes.map((n) => n.id)]) {
      const m = KEY_RE.exec(id);
      if (m) counter = Math.max(counter, Number(m[2]));
    }
    counter += 1;
    return `WMP-${counter}`;
  }

  return {
    get: () => nodes,
    held,
    apply(fn) {
      const prev = nodes;
      const next = fn(prev);
      if (next === prev) return queue;
      for (const n of next) {
        if (n.collapsed) collapsed.add(n.id);
        else collapsed.delete(n.id);
      }
      nodes = next;
      notify(); // 낙관적
      const run = async () => {
        writing++;
        try {
          await persist(prev, next);
          opts.onPersisted?.();
        } catch (e) {
          // 거부(다른 쪽이 먼저 고침, 허용되지 않은 전이 …): 파일이 진실이므로 다시 읽어 맞춘다
          try {
            await hydrate();
          } finally {
            opts.onError?.(e);
          }
          throw e;
        } finally {
          writing--;
        }
      };
      const p = queue.then(run, run);
      queue = p.catch(() => {});
      return p;
    },
    subscribe(cb) {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    // 새 카드의 id와 key는 같은 값(파일 이름). genId 바로 뒤의 nextKey는 같은 값을 돌려준다.
    genId() {
      pendingKey = reserve();
      return pendingKey;
    },
    nextKey() {
      if (pendingKey !== null) {
        const k = pendingKey;
        pendingKey = null;
        return k;
      }
      return reserve();
    },
    async init() {
      await call({ operation: "open", store: opts.dir ?? BOARD_DIR, schema: BOARD_SCHEMA });
      unsubscribe = port.onChanged(() => scheduleReload());
      await hydrate();
    },
    async putPrompt(hash, value) {
      try {
        await call({ operation: "insert", entity: "prompt", key: hash, fields: { value: JSON.stringify(value) } });
      } catch (e) {
        // 같은 해시 = 같은 내용(콘텐츠 주소) — 이미 있으면 그대로
        if (!(e instanceof BoardError && e.code === "invalid" && e.detail.rule === "unique" && e.detail.field === "id")) throw e;
      }
    },
    async getPrompt(hash) {
      try {
        const r = await call({ operation: "get", entity: "prompt", key: hash });
        const v = (r.fields as Fields | undefined)?.value;
        return typeof v === "string" ? JSON.parse(v) : null;
      } catch (e) {
        if (e instanceof BoardError && e.code === "not_found") return null;
        throw e;
      }
    },
    dispose() {
      unsubscribe?.();
      unsubscribe = null;
      if (reloadTimer) clearTimeout(reloadTimer);
      subs.clear();
    },
  };
}
