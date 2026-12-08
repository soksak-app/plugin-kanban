// 보드: 포커스 아래 카드를 상태 컬럼으로. 탭과 보드 섹션이 같이 쓴다. 카드를 다른 컬럼에 놓으면 상태가 바뀌고,
// 자식이 있는 카드의 화살표는 그 아래로 들어간다.
import type { Node, StatusId } from "@/types";
import type { KanbanStore } from "@/store";
import { TODAY } from "@/refs";
import { setStatus } from "@/core/algebra";
import { toBoard, type BoardScope } from "@/core/projections";
import { BoardColumns } from "@/ui/issue";

interface Props {
  store: KanbanStore;
  nodes: Node[];
  focusId: string | null;
  scope: BoardScope;
  search: string;
  selectedId?: string | null;
  setFocusId: (id: string | null) => void;
  onOpen: (id: string) => void;
  onCreate?: (status: StatusId) => void;
  lang: string;
}

export default function Board({ store, nodes, focusId, scope, search, selectedId, setFocusId, onOpen, onCreate, lang }: Props) {
  const board = toBoard(nodes, focusId, scope, search);
  return (
    <BoardColumns
      columns={board.columns}
      lang={lang}
      selectedId={selectedId}
      onPick={(card) => onOpen(card.id)}
      onDrill={setFocusId}
      onMove={(id, status) => void store.apply((ns) => setStatus(ns, id, status, "me", TODAY))}
      onCreate={onCreate}
    />
  );
}
