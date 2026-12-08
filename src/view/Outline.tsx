// 아웃라이너 뷰(기본·편집 본진) — Tab/Shift+Tab/Enter/⌫ 키보드 편집 + focus 줌 + 가이드라인.
// 제목 입력은 비제어(성능) — blur·구조변경 시 커밋. 구조 변경 후 pendingFocus 로 입력 재포커스.
import { useRef, useLayoutEffect } from "react";
import type { Node } from "@/types";
import type { KanbanStore } from "@/store";
import { TODAY, RANGE_END, STATUS_IDS } from "@/refs";
import { byId, hasChildren } from "@/core/tree";
import { insertNode, indent, outdent, removeNode, setStatus } from "@/core/algebra";
import { toOutlineRows } from "@/core/projections";
import { OutlineList, OutlineRow } from "@/ui/views";
import { t } from "@/view/i18n";

interface Props {
  store: KanbanStore;
  nodes: Node[];
  focusId: string | null;
  setFocusId: (id: string | null) => void;
  onOpen: (id: string) => void;
  lang: string;
}

export default function Outline({ store, nodes, focusId, setFocusId, onOpen, lang }: Props) {
  const rows = toOutlineRows(nodes, focusId);
  const containerRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<{ id: string; caret: number | null } | null>(null);

  useLayoutEffect(() => {
    const pf = pendingFocus.current;
    if (!pf || !containerRef.current) return;
    pendingFocus.current = null;
    const el = containerRef.current.querySelector<HTMLInputElement>(`[data-outline-id="${pf.id}"]`);
    if (el) {
      el.focus();
      const p = pf.caret == null ? el.value.length : pf.caret;
      try {
        el.setSelectionRange(p, p);
      } catch {
        /* noop */
      }
    }
  });

  const apply = (fn: (ns: Node[]) => Node[]) => void store.apply(fn);
  const commit = (ns: Node[], id: string, title: string) => ns.map((n) => (n.id === id ? { ...n, title } : n));

  const addChild = (parentId: string | null) => {
    const now = Date.now();
    const node: Node = {
      id: store.genId(),
      key: store.nextKey(),
      parentId,
      order: 0,
      title: "",
      body: "",
      type: parentId == null ? "epic" : "task",
      status: "todo",
      assignee: "me",
      priority: "medium",
      points: parentId == null ? 0 : 3,
      start: TODAY,
      due: RANGE_END,
      collapsed: false,
      history: [],
      created: now,
      updated: now,
    };
    pendingFocus.current = { id: node.id, caret: 0 };
    apply((ns) => insertNode(ns, node));
  };

  const cycleStatus = (id: string) => {
    const n = byId(nodes, id);
    if (!n) return;
    const next = STATUS_IDS[(STATUS_IDS.indexOf(n.status) + 1) % STATUS_IDS.length];
    apply((ns) => setStatus(ns, id, next, "me", TODAY));
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>, id: string) => {
    const real = byId(nodes, id);
    if (!real) return;
    const val = e.currentTarget.value;
    const caret = e.currentTarget.selectionStart ?? null;
    if (e.key === "Enter") {
      e.preventDefault();
      const now = Date.now();
      const node: Node = {
        id: store.genId(),
        key: store.nextKey(),
        parentId: real.parentId,
        order: 0,
        title: "",
        body: "",
        type: "task",
        status: real.status,
        assignee: real.assignee,
        priority: "medium",
        points: 3,
        start: TODAY,
        due: RANGE_END,
        collapsed: false,
        history: [],
        created: now,
        updated: now,
      };
      pendingFocus.current = { id: node.id, caret: 0 };
      apply((ns) => insertNode(commit(ns, id, val), node, id));
    } else if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      pendingFocus.current = { id, caret };
      apply((ns) => indent(commit(ns, id, val), id));
    } else if (e.key === "Tab" && e.shiftKey) {
      e.preventDefault();
      if (real.parentId != null) {
        pendingFocus.current = { id, caret };
        apply((ns) => outdent(commit(ns, id, val), id));
      }
    } else if (e.key === "Backspace" && val === "") {
      if (hasChildren(nodes, id)) return;
      e.preventDefault();
      const i = rows.findIndex((r) => r.id === id);
      const prev = rows[i - 1];
      if (prev) pendingFocus.current = { id: prev.id, caret: null };
      apply((ns) => removeNode(ns, id));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const i = rows.findIndex((r) => r.id === id);
      if (rows[i - 1]) focusInput(rows[i - 1].id);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      const i = rows.findIndex((r) => r.id === id);
      if (rows[i + 1]) focusInput(rows[i + 1].id);
    }
  };

  const focusInput = (id: string) => {
    const el = containerRef.current?.querySelector<HTMLInputElement>(`[data-outline-id="${id}"]`);
    el?.focus();
  };

  return (
    <OutlineList listRef={containerRef} onAdd={() => addChild(focusId)} addLabel={t("addItem", lang)}>
      {rows.map((row) => (
        <OutlineRow key={row.id} row={row} lang={lang} onTitle={(v) => apply((ns) => commit(ns, row.id, v))} onKey={(e) => onKey(e, row.id)} onStatus={() => cycleStatus(row.id)} onOpen={() => onOpen(row.id)} onDrill={() => setFocusId(row.id)} />
      ))}
    </OutlineList>
  );
}
