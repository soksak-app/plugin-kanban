// 탭 페이지 — 보드 화면. 같은 스토어 위에 React 앱을 shadow root에 그린다.
// 이 탭은 focus.set만 등록한다(열린 보드를 움직이는 명령). 나머지 명령은 service가 답한다.
import { createRoot } from "react-dom/client";
import App from "@/view/App";
import { GLOBAL_CSS } from "@/styles";
import { startPage } from "./page";
import { TAB_ONLY } from "./exposes";

type Nav = { focusId: string | null; view?: string };

const page = startPage("view kanban");
const nav = new Set<(p: Nav) => void>();
const app = {
  locale: () => "ko",
  bus: {
    on(topic: string, cb: (p: Nav) => void) {
      if (topic !== "kanban:nav") return () => {};
      nav.add(cb);
      return () => nav.delete(cb);
    },
  },
};

page
  .register(
    (name) => TAB_ONLY.has(name),
    (topic, payload) => {
      if (topic === "kanban:nav") for (const cb of nav) cb(payload as Nav);
    },
  )
  .catch((e) => page.report(`view kanban: commands: ${e instanceof Error ? e.message : String(e)}`));

const container = document.body.appendChild(document.createElement("div"));
container.style.cssText = "position:fixed;inset:0";
const shadow = container.attachShadow({ mode: "open" });
const style = document.createElement("style");
style.textContent = GLOBAL_CSS;
shadow.appendChild(style);
const host = shadow.appendChild(document.createElement("div"));
host.className = "kanban-root";
host.style.cssText = "position:absolute;inset:0;overflow:hidden";

if (!page.start.project) {
  host.textContent = "프로젝트를 연 창에서 보드를 볼 수 있습니다.";
} else {
  createRoot(host).render(<App store={page.store} app={app as never} viewId={page.start.surface} />);
  page.store.init().catch((e) => page.report(`view kanban: the board did not open: ${e instanceof Error ? e.message : String(e)}`));
}
