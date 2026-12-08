// 보드: 포커스 아래 카드를 상태 컬럼으로. 탭과 보드 섹션이 같이 쓴다. 카드를 다른 컬럼에 놓으면 상태가 바뀌고,
// 자식이 있는 카드의 화살표는 그 아래로 들어간다. The board is a projection: the tab makes it from the cards it watches, and the
// board section takes it from the service.
import type { StatusId } from "@/types";
import type { BoardVM } from "@/core/projections";
import type { BoardClient } from "@/host/client";
import { boardDrop } from "@/view/edits";
import { BoardColumns } from "@/ui/issue";

interface Props {
  client: BoardClient;
  board: BoardVM;
  selectedId?: string | null;
  setFocusId: (id: string | null) => void;
  onOpen: (id: string) => void;
  onCreate?: (status: StatusId) => void;
  lang: string;
}

export default function Board({ client, board, selectedId, setFocusId, onOpen, onCreate, lang }: Props) {
  return (
    <BoardColumns
      columns={board.columns}
      lang={lang}
      selectedId={selectedId}
      onPick={(card) => onOpen(card.id)}
      onDrill={setFocusId}
      onMove={(id, status) => void client.apply(boardDrop(id, status))}
      onCreate={onCreate}
    />
  );
}
