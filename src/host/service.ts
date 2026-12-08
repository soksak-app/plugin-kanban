// service 페이지 — 창마다 하나, 아무것도 그리지 않는다. 보드 명령(CLI·MCP·다른 플러그인)을 화면 없이 처리한다.
// 보드가 없는 프로젝트에서도 명령은 첫 호출 때 .kanban/을 만든다.
import { startPage } from "./page";
import { TAB_ONLY } from "./exposes";

const page = startPage("service kanban");
if (page.start.project) {
  page.store.init().catch((e) => page.report(`service kanban: the board did not open: ${e instanceof Error ? e.message : String(e)}`));
}
page.register((name) => !TAB_ONLY.has(name)).catch((e) => page.report(`service kanban: commands: ${e instanceof Error ? e.message : String(e)}`));
