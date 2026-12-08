// 표: 작업 항목 목록. 머리를 누르면 정렬한다(화면 정렬이고 파일에는 쓰지 않는다).
import { useState } from "react";
import type { Node } from "@/types";
import type { SortKey } from "@/core/algebra";
import { toTable } from "@/core/projections";
import { IssueTable } from "@/ui/views";

export default function Table({ nodes, onOpen, lang }: { nodes: Node[]; onOpen: (id: string) => void; lang: string }) {
  const [sortKey, setSortKey] = useState<SortKey>("key");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const onSort = (k: SortKey) => {
    if (k === sortKey) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortKey(k);
      setSortDir("asc");
    }
  };
  return <IssueTable rows={toTable(nodes, sortKey, sortDir)} lang={lang} sortKey={sortKey} sortDir={sortDir} onSort={onSort} onOpen={onOpen} />;
}
