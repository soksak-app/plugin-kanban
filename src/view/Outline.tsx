// 아웃라이너 뷰(기본·편집 본진) — Tab/Shift+Tab/Enter/⌫ 키보드 편집 + focus 줌 + 가이드라인.
// 제목 입력은 비제어(성능) — blur·구조변경 시 커밋. 구조 변경 후 pendingFocus 로 입력 재포커스.
// Each edit runs the commands of the plugin (edits.ts), which the service answers; the rows come back with the cards it publishes.
import { useRef, useLayoutEffect } from "react";
import type { Node } from "@/types";
import type { BoardClient, Result } from "@/host/client";
import { byId, hasChildren } from "@/core/tree";
import { toOutlineRows } from "@/core/projections";
import { outlineAdd, outlineCycle, outlineEnter, outlineIndent, outlineOutdent, outlineRemove, outlineTitle, type Edit } from "@/view/edits";
import { OutlineList, OutlineRow } from "@/ui/views";
import { t } from "@/view/i18n";

interface Props {
  client: BoardClient;
  nodes: Node[];
  focusId: string | null;
  setFocusId: (id: string | null) => void;
  onOpen: (id: string) => void;
  lang: string;
}

type Pending = { id: string; caret: number | null };

export default function Outline({ client, nodes, focusId, setFocusId, onOpen, lang }: Props) {
  const rows = toOutlineRows(nodes, focusId);
  const containerRef = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<Pending | null>(null);

  // The input of a pending focus may come with the cards before or after the reply of the command, so both try it.
  const focusPending = () => {
    const pf = pendingFocus.current;
    if (!pf || !containerRef.current) return;
    const el = containerRef.current.querySelector<HTMLInputElement>(`[data-outline-id="${pf.id}"]`);
    if (!el) return;
    pendingFocus.current = null;
    el.focus();
    const p = pf.caret == null ? el.value.length : pf.caret;
    try {
      el.setSelectionRange(p, p);
    } catch {
      /* noop */
    }
  };
  useLayoutEffect(focusPending);

  const run = (edits: Edit[], focus?: Pending | ((results: Result[]) => Pending | null)) => {
    if (focus && typeof focus !== "function") pendingFocus.current = focus;
    void client.apply(edits).then((results) => {
      if (typeof focus === "function") pendingFocus.current = focus(results);
      focusPending();
    });
  };
  const added = (results: Result[]): Pending | null => {
    const id = results.at(-1)?.nodeId;
    return typeof id === "string" ? { id, caret: 0 } : null;
  };

  const addChild = (parentId: string | null) => run(outlineAdd(parentId), added);

  const cycleStatus = (id: string) => {
    const n = byId(nodes, id);
    if (n) run(outlineCycle(n));
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>, id: string) => {
    const real = byId(nodes, id);
    if (!real) return;
    const val = e.currentTarget.value;
    const caret = e.currentTarget.selectionStart ?? null;
    if (e.key === "Enter") {
      e.preventDefault();
      run(outlineEnter(real, val), added);
    } else if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      run(outlineIndent(real, val), { id, caret });
    } else if (e.key === "Tab" && e.shiftKey) {
      e.preventDefault();
      if (real.parentId != null) run(outlineOutdent(real, val), { id, caret });
    } else if (e.key === "Backspace" && val === "") {
      if (hasChildren(nodes, id)) return;
      e.preventDefault();
      const i = rows.findIndex((r) => r.id === id);
      const prev = rows[i - 1];
      run(outlineRemove(id), prev ? { id: prev.id, caret: null } : undefined);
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
        <OutlineRow key={row.id} row={row} lang={lang} onTitle={(v) => v !== row.title && run(outlineTitle(row.id, v))} onKey={(e) => onKey(e, row.id)} onStatus={() => cycleStatus(row.id)} onOpen={() => onOpen(row.id)} onDrill={() => setFocusId(row.id)} />
      ))}
    </OutlineList>
  );
}
