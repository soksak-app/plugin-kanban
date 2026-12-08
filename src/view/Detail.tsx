// 이슈 상세 섹션의 내용. 무엇을 보일지는 공유 화면 상태(selected)가 정한다: 카드 id면 보기·편집, create면 새 카드 작성.
// 작성 중인 초안은 이 섹션 안에만 있고, 저장하면 카드 파일이 바뀌어 탭과 다른 섹션이 따라온다.
import { useEffect, useState } from "react";
import type { Node, StatusId } from "@/types";
import type { KanbanStore } from "@/store";
import type { Selected } from "@/host/shared";
import { TODAY, RANGE_END } from "@/refs";
import { byId } from "@/core/tree";
import { insertNode, removeNode, setStatus } from "@/core/algebra";
import { t } from "@/view/i18n";
import { Empty } from "@/ui/parts";
import { IssueForm, IssueView, draftOf, type Draft } from "@/ui/issue";

const blank = (status: StatusId): Draft => ({ title: "", description: "", body: "", type: "task", status, assignee: "me", priority: "medium", points: 3, start: TODAY, due: RANGE_END });

export default function Detail({ store, nodes, selected, select, lang }: { store: KanbanStore; nodes: Node[]; selected: Selected; select: (s: Selected) => void; lang: string }) {
  const node = selected.id ? byId(nodes, selected.id) : null;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => blank(selected.create ?? "todo"));
  useEffect(() => {
    setEditing(false);
    if (selected.create) setDraft(blank(selected.create));
  }, [selected.id, selected.create, selected.parent]);

  const apply = (fn: (ns: Node[]) => Node[]) => void store.apply(fn);
  const close = () => select({});

  if (selected.create) {
    return (
      <IssueForm draft={draft} lang={lang} creating onChange={setDraft} onCancel={close} onSubmit={() => {
        const now = Date.now();
        const id = store.genId();
        const n: Node = { id, key: store.nextKey(), parentId: selected.parent ?? null, order: 0, ...draft, title: draft.title.trim(), description: draft.description.trim(), collapsed: false, history: [], created: now, updated: now };
        apply((ns) => insertNode(ns, n));
        select({ id });
      }} />
    );
  }
  if (!node) return <Empty>{t("railDetailEmpty", lang)}</Empty>;
  if (editing) {
    return (
      <IssueForm draft={draft} lang={lang} creating={false} onChange={setDraft} onCancel={() => setEditing(false)}
        onDelete={() => { apply((ns) => removeNode(ns, node.id)); close(); }}
        onSubmit={() => {
          apply((ns) => {
            const moved = draft.status !== node.status ? setStatus(ns, node.id, draft.status, "me", TODAY) : ns;
            return moved.map((n) => (n.id === node.id ? { ...n, ...draft, status: n.status, title: draft.title.trim(), description: draft.description.trim(), updated: Date.now() } : n));
          });
          setEditing(false);
        }} />
    );
  }
  return <IssueView node={node} lang={lang} onClose={close} onEdit={() => { setDraft(draftOf(node)); setEditing(true); }} onStatus={(s) => apply((ns) => setStatus(ns, node.id, s, "me", TODAY))} />;
}
