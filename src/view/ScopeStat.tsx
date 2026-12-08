// 포커스 범위의 진행 요약(완료/진행, 병목·지연).
import type { Node } from "@/types";
import { stats } from "@/core/projections";
import { ScopeStats } from "@/ui/views";

export default function ScopeStat({ nodes, focusId }: { nodes: Node[]; focusId: string | null }) {
  return <ScopeStats st={stats(nodes, focusId)} />;
}
