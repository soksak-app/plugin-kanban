// 사이드바 섹션 페이지의 시작. 섹션마다 따로 뜬 페이지이고, 탭과는 카드 파일(같은 sidecar 스토어)과
// 공유 화면 상태(focus, selected)로만 이어진다. 어느 섹션인지는 페이지 파일이 넘긴다.
import { createRoot } from "react-dom/client";
import { BoardSection, DetailSection, TreeSection } from "@/view/Sections";
import { startPage } from "./page";
import { mountRoot } from "./mount";

const SECTIONS = { board: BoardSection, tree: TreeSection, detail: DetailSection };

export function startSection(which: keyof typeof SECTIONS) {
  const where = `section kanban.${which}`;
  const page = startPage(where, { ui: true });
  const host = mountRoot();
  if (!page.ui) {
    host.textContent = "프로젝트를 연 창에서 볼 수 있습니다.";
    return;
  }
  const Section = SECTIONS[which];
  createRoot(host).render(<Section store={page.store} ui={page.ui} />);
  page.store.init().catch((e) => page.report(`${where}: the board did not open: ${e instanceof Error ? e.message : String(e)}`));
}
