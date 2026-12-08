// 카드 Node ↔ 보드 레코드 필드. 레코드 키가 카드 id이자 key(파일 이름)다. 구조는 parent(부모 키)와 rank(형제 순서).
// 화면 상태(collapsed)와 순서 번호(order)는 파일에 쓰지 않는다 — order는 읽을 때 rank 순서로 다시 매긴다.
import type { Badge, HistoryEntry, Node, NodeType, PriorityId, StatusId } from "@/types";

export type Fields = Record<string, unknown>;

const STATUS: StatusId[] = ["backlog", "todo", "inprogress", "review", "done"];
const TYPE: NodeType[] = ["epic", "story", "task", "bug"];
const PRIORITY: PriorityId[] = ["highest", "high", "medium", "low"];
const BADGE: Badge[] = ["검수전", "o", "x", "f"];

/** 여러 줄 값의 앞뒤 빈 줄을 걷는다(엔진은 앞뒤 빈 줄이 있는 섹션 값을 표현할 수 없다고 거부한다). 빈 값은 null. */
function block(s: string | undefined): string | null {
  if (s === undefined) return null;
  const t = s.replace(/^(?:[ \t]*\n)+/, "").replace(/(?:\n[ \t]*)+$/, "").replace(/\s+$/, "");
  return t === "" ? null : t;
}
const line = (s: string | undefined): string | null => (s === undefined || s.trim() === "" ? null : s.replace(/\s*\n\s*/g, " ").trim());
const date = (s: string): string | null => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null);

export function historyText(h: HistoryEntry[]): string | null {
  return h.length ? h.map((e) => `- ${e.at} ${e.from} → ${e.to} (${e.by})`).join("\n") : null;
}

export function parseHistory(text: unknown): HistoryEntry[] {
  if (typeof text !== "string") return [];
  const out: HistoryEntry[] = [];
  for (const l of text.split("\n")) {
    const m = /^- (\d{4}-\d{2}-\d{2}) (\w+) → (\w+) \((.*)\)$/.exec(l.trim());
    if (m && STATUS.includes(m[2] as StatusId) && STATUS.includes(m[3] as StatusId)) {
      out.push({ at: m[1], from: m[2] as StatusId, to: m[3] as StatusId, by: m[4] });
    }
  }
  return out;
}

/** 카드의 레코드 필드(rank 제외 — rank는 형제 순서에서 따로 정한다). 값이 없는 필드는 null. */
export function toFields(n: Node): Fields {
  return {
    status: n.status,
    type: n.type,
    priority: n.priority,
    assignee: line(n.assignee),
    points: Number.isInteger(n.points) && n.points !== 0 ? n.points : null,
    start: date(n.start),
    due: date(n.due),
    badge: n.badge ?? null,
    origin: line(n.origin),
    category: line(n.category),
    kind: line(n.kind),
    locked: n.locked ? true : null,
    is_draft: n.isDraft ? true : null,
    created: n.created ? Math.trunc(n.created) : null,
    updated: n.updated ? Math.trunc(n.updated) : null,
    title: line(n.title) ?? "(제목 없음)",
    description: block(n.description),
    body: block(n.body),
    result: block(n.result),
    history: historyText(n.history),
    parent: n.parentId,
    blocked_by: n.blockedBy ?? [],
    parent_draft: n.parentDraftId ?? null,
  };
}

const str = (v: unknown): string | undefined => (typeof v === "string" ? v : undefined);

/** 레코드 → 카드. order는 호출자가 rank 순서로 매긴다. */
export function fromRecord(key: string, f: Fields, order: number): Node {
  return {
    id: key,
    key,
    parentId: str(f.parent) ?? null,
    order,
    title: str(f.title) ?? "",
    description: str(f.description),
    body: str(f.body) ?? "",
    blockedBy: Array.isArray(f.blocked_by) ? f.blocked_by.filter((x): x is string => typeof x === "string") : [],
    result: str(f.result) ?? "",
    locked: f.locked === true,
    badge: BADGE.includes(f.badge as Badge) ? (f.badge as Badge) : undefined,
    origin: str(f.origin),
    category: str(f.category),
    isDraft: f.is_draft === true ? true : undefined,
    parentDraftId: str(f.parent_draft) ?? undefined,
    kind: str(f.kind),
    type: TYPE.includes(f.type as NodeType) ? (f.type as NodeType) : "task",
    status: STATUS.includes(f.status as StatusId) ? (f.status as StatusId) : "todo",
    assignee: str(f.assignee) ?? "me",
    priority: PRIORITY.includes(f.priority as PriorityId) ? (f.priority as PriorityId) : "medium",
    points: typeof f.points === "number" ? f.points : 0,
    start: str(f.start) ?? "",
    due: str(f.due) ?? "",
    collapsed: false,
    history: parseHistory(f.history),
    created: typeof f.created === "number" ? f.created : 0,
    updated: typeof f.updated === "number" ? f.updated : 0,
  };
}

/** 두 필드 묶음에서 바뀐 것만: patch(새 값, 지움은 null)와 expected(바꾸기 전 값). */
export function diffFields(before: Fields, after: Fields): { patch: Fields; expected: Fields } {
  const patch: Fields = {};
  const expected: Fields = {};
  const empty = (v: unknown) => v === null || v === undefined || (Array.isArray(v) && v.length === 0);
  for (const k of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const a = before[k];
    const b = after[k];
    if (empty(a) && empty(b)) continue;
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    patch[k] = empty(b) ? null : b;
    // 목록·없는 값은 기대값으로 비교하지 않는다(엔진의 expected는 frontmatter 값 비교) — 스칼라만 건다
    if (!empty(a) && !Array.isArray(a)) expected[k] = a;
  }
  return { patch, expected };
}
