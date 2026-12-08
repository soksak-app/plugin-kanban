// 캘린더: 마감일 기준 한 달.
import type { Node } from "@/types";
import { toCalendar } from "@/core/projections";
import { MonthCalendar } from "@/ui/views";

export default function Calendar({ nodes, onOpen, lang }: { nodes: Node[]; onOpen: (id: string) => void; lang: string }) {
  return <MonthCalendar c={toCalendar(nodes)} lang={lang} onOpen={onOpen} />;
}
