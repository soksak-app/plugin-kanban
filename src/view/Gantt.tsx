// 간트: 에픽과 자손을 기간 막대로.
import type { Node } from "@/types";
import { toGantt } from "@/core/projections";
import { GanttChart } from "@/ui/views";

export default function Gantt({ nodes, onOpen, lang }: { nodes: Node[]; onOpen: (id: string) => void; lang: string }) {
  return <GanttChart g={toGantt(nodes)} lang={lang} onOpen={onOpen} />;
}
