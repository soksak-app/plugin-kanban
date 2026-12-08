// 사이드바 섹션 페이지의 시작. 섹션마다 따로 뜬 페이지이고, 보드를 갖지 않는다: service의 투영을 지켜보고 plugin 명령을
// 실행하며, 탭과는 공유 화면 상태(focus, selected)로 이어진다(docs/spec/pages.md). 어느 섹션인지는 페이지 파일이 넘긴다.
import { createRoot } from "react-dom/client";
import { BoardSection, DetailSection, TreeSection } from "@/view/Sections";
import { startPage } from "./page";
import { mountRoot } from "./mount";

const SECTIONS = { board: BoardSection, tree: TreeSection, detail: DetailSection };

export function startSection(which: keyof typeof SECTIONS) {
  const page = startPage(`section kanban.${which}`);
  const host = mountRoot();
  if (!page.ui) {
    host.textContent = "프로젝트를 연 창에서 볼 수 있습니다.";
    return;
  }
  const Section = SECTIONS[which];
  createRoot(host).render(<Section client={page.client} ui={page.ui} onModified={page.modified} />);
}
