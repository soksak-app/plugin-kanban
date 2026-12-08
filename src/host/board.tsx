// 탭 페이지 — 보드 화면. 탭은 보드를 갖지 않는다: service가 주는 카드(kanban.feed.nodes)를 React 앱으로 shadow root에 그리고,
// 바꿀 때는 plugin 명령을 실행한다(docs/spec/pages.md). 이 탭은 focus.set만 등록한다(열린 보드를 움직이는 명령).
import { createRoot } from "react-dom/client";
import type { Node } from "@/types";
import App from "@/view/App";
import { startPage } from "./page";
import { mountRoot } from "./mount";
import { collectCommands, readStore, TAB_ONLY } from "./exposes";
import { FEEDS } from "./feeds";
import { tabViewStore } from "@/view/pageState";
import { TAB_VIEW, tabViewStatus } from "./statuses";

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

// focus.set names a card by its key too, which it finds among the cards that the tab watches.
let cards: Node[] = [];
page
  .register(
    collectCommands(readStore(() => cards), (topic, payload) => {
      if (topic === "kanban:nav") for (const cb of nav) cb(payload as Nav);
    }),
    (name) => TAB_ONLY.has(name),
  )
  .catch((e) => page.report(`view kanban: commands: ${e instanceof Error ? e.message : String(e)}`));

const host = mountRoot();

if (!page.start.project) {
  host.textContent = "프로젝트를 연 창에서 보드를 볼 수 있습니다.";
} else {
  page.client.watch(FEEDS.nodes, (v) => (cards = v));
  void page.restored().then((saved) => {
    // The view and the scope that the tab wrote before an unload, written again at each change and shown as the status kanban.tab.view
    // (docs/spec/pages.md#unload).
    const tabView = tabViewStore(saved, page.state.write);
    const status = tabViewStatus(tabView);
    page.status(TAB_VIEW, status.read, status.subscribe).catch((e) =>
      page.report(`view kanban: status ${TAB_VIEW}: ${e instanceof Error ? e.message : String(e)}`),
    );
    createRoot(host).render(<App client={page.client} ui={page.ui} app={app as never} tabView={tabView} />);
  });
}
