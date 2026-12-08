// 이슈 트리: 포커스 아래 전부를 들여쓰기로. 행을 누르면 상세가 열리고, 화살표는 그 아래로 들어간다.
import type { Node } from "@/types";
import { toOutlineRows } from "@/core/projections";
import { IssueTree } from "@/ui/issue";

export default function Tree({ nodes, focusId, selectedId, setFocusId, onOpen, lang }: { nodes: Node[]; focusId: string | null; selectedId?: string | null; setFocusId: (id: string | null) => void; onOpen: (id: string) => void; lang: string }) {
  return <IssueTree rows={toOutlineRows(nodes, focusId)} lang={lang} selectedId={selectedId} onPick={onOpen} onDrill={setFocusId} />;
}
