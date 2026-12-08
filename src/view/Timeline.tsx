// 타임라인: 상태 전환을 날짜별로(최근 먼저).
import type { Node } from "@/types";
import { toTimeline } from "@/core/projections";
import { TimelineList } from "@/ui/views";

export default function Timeline({ nodes, onOpen, lang }: { nodes: Node[]; onOpen: (id: string) => void; lang: string }) {
  return <TimelineList groups={toTimeline(nodes)} lang={lang} onOpen={onOpen} />;
}
