// 이슈 상세 섹션의 내용. 무엇을 보일지는 공유 화면 상태(selected)가 정한다: 카드 id면 보기·편집, create면 새 카드 작성.
// 작성 중인 초안은 이 섹션 안에만 있고, 저장하면 service가 카드 파일을 바꾸어 탭과 다른 섹션이 따라온다.
import { useEffect, useState } from "react";
import type { Node, StatusId } from "@/types";
import type { Selected } from "@/host/shared";
import type { BoardClient } from "@/host/client";
import { TODAY, RANGE_END } from "@/refs";
import { detailCreate, detailRemove, detailSave, detailStatus } from "@/view/edits";
import { t } from "@/view/i18n";
import { Empty } from "@/ui/parts";
import { IssueForm, IssueView, draftOf, type Draft } from "@/ui/issue";

const blank = (status: StatusId): Draft => ({ title: "", description: "", body: "", type: "task", status, assignee: "me", priority: "medium", points: 3, start: TODAY, due: RANGE_END });

/** node is the card that the service gives for the shared selection. */
export default function Detail({ client, node: given, selected, select, lang }: { client: BoardClient; node: Node | null; selected: Selected; select: (s: Selected) => void; lang: string }) {
  const node = given && given.id === selected.id ? given : null;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Draft>(() => blank(selected.create ?? "todo"));
  useEffect(() => {
    setEditing(false);
    if (selected.create) setDraft(blank(selected.create));
  }, [selected.id, selected.create, selected.parent]);

  const close = () => select({});

  if (selected.create) {
    return (
      <IssueForm draft={draft} lang={lang} creating onChange={setDraft} onCancel={close} onSubmit={() => {
        void client.apply(detailCreate(draft, selected.parent ?? null)).then((results) => {
          const id = results.at(-1)?.nodeId;
          if (typeof id === "string") select({ id });
        });
      }} />
    );
  }
  if (!node) return <Empty>{t("railDetailEmpty", lang)}</Empty>;
  if (editing) {
    return (
      <IssueForm draft={draft} lang={lang} creating={false} onChange={setDraft} onCancel={() => setEditing(false)}
        onDelete={() => { void client.apply(detailRemove(node.id)); close(); }}
        onSubmit={() => { void client.apply(detailSave(node, draft)); setEditing(false); }} />
    );
  }
  return <IssueView node={node} lang={lang} onClose={close} onEdit={() => { setDraft(draftOf(node)); setEditing(true); }} onStatus={(s) => void client.apply(detailStatus(node.id, s))} />;
}
