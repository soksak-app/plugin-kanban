// 반응 셸 — 헤더(뷰 탭·검색·테마) + stats strip(스킨·진행률·병목) + 뷰 스위치 + 모달.
// UI 상태(view·theme·skin·focus·search·modal)는 창-로컬. The cards are the projection kanban.feed.nodes of the service, which holds
// the one board; each edit runs the commands of the plugin (docs/spec/pages.md).
import { useState, useEffect, useSyncExternalStore, useMemo } from "react";
import type { StatusId, ViewId } from "@/types";
import type { BoardClient } from "@/host/client";
import { FEEDS } from "@/host/feeds";
import { useFeed } from "@/view/useFeed";
import { tabNodePath, NEW_ISSUE_NODE } from "@/view/nodePaths";
import { t, VIEW_TABS } from "@/view/i18n";
import Outline from "@/view/Outline";
import Board from "@/view/Board";
import Tree from "@/view/Tree";
import Gantt from "@/view/Gantt";
import Timeline from "@/view/Timeline";
import Table from "@/view/Table";
import Calendar from "@/view/Calendar";
import type { SharedUi, Selected } from "@/host/shared";
import { breadcrumb, toBoard, toOutlineRows } from "@/core/projections";
import { tabViewStore, type TabViewStore } from "@/view/pageState";
import { Icon, Toggle, Button, Crumbs, Grow, Segmented, Shell, TextInput, TopBar } from "@/ui/parts";

const NONE: Selected = {};

type Disp = { dispose(): void } | (() => void);
interface AppProps {
  client: BoardClient;
  // 탭과 사이드바 섹션이 같이 보는 화면 상태(focus, 상세에 열 카드). 없으면 이 탭 안에서만 쓴다.
  ui?: SharedUi | null;
  app?: {
    bus?: { on?: (topic: string, cb: (p: { focusId: string | null; view?: ViewId }) => void) => Disp };
    locale?: () => string;
    on?: (event: string, cb: (p: { language: string }) => void) => Disp;
  };
}

const dispose = (d: Disp | undefined) => {
  if (typeof d === "function") d();
  else d?.dispose?.();
};

/** 공유 화면 상태를 React 상태처럼 쓴다. ui가 없으면 이 컴포넌트 안의 상태. */
export function useSharedFocus(ui: SharedUi | null | undefined): [string | null, (id: string | null) => void] {
  const [local, setLocal] = useState<string | null>(null);
  const shared = useSyncExternalStore((fn) => ui?.subscribe(fn) ?? (() => {}), () => ui?.focus() ?? null);
  return ui ? [shared, (id) => ui.setFocus(id)] : [local, setLocal];
}

/** tabView holds the view and the scope of the tab, which its tab state keeps across an unload (docs/spec/pages.md#unload); without it
 * they live in this component. */
export default function App({ client, ui, app, initialView = "outline", tabView }: AppProps & { initialView?: ViewId; tabView?: TabViewStore }) {
  const nodes = useFeed(client, FEEDS.nodes);
  const own = useMemo(() => tabView ?? tabViewStore(null, undefined, initialView), [tabView, initialView]);
  const { view, scope } = useSyncExternalStore(own.subscribe, own.get);
  const setView = (v: ViewId) => own.set({ view: v });
  const setScope = (s: "direct" | "all") => own.set({ scope: s });
  const [search, setSearch] = useState("");
  const [focusId, setFocusId] = useSharedFocus(ui);
  const selected = useSyncExternalStore((fn) => ui?.subscribe(fn) ?? (() => {}), () => ui?.selected() ?? NONE);
  const [lang, setLang] = useState<string>(() => app?.locale?.() ?? "ko");

  // 명령 focus.set → GUI 관점(focus)·뷰 이동.
  useEffect(() => {
    const d = app?.bus?.on?.("kanban:nav", (p) => {
      setFocusId(p?.focusId ?? null);
      if (p?.view) setView(p.view);
    });
    return () => dispose(d);
  }, [app, ui, own]);

  // 로케일 변경 구독.
  useEffect(() => {
    const d = app?.on?.("locale.changed", (p) => setLang(p.language));
    return () => dispose(d);
  }, [app]);

  if (!nodes) return <div style={{ padding: 24, color: "#888" }}>보드를 여는 중…</div>;
  // 상세와 새 카드 작성은 사이드바의 상세 섹션이 연다(탭 안에 오버레이를 두지 않는다).
  const openDetail = (id: string) => ui?.select({ id });
  const selectedId = selected.id ?? null;
  const openCreate = (status: StatusId) => ui?.select({ create: status, ...(focusId ? { parent: focusId } : {}) });

  return (
    <Shell>
      <TopBar>
        <Segmented value={view} onChange={setView} nodePath={tabNodePath} options={VIEW_TABS.map(({ id, en, ko }) => ({ id: id as ViewId, label: lang === "ko" ? ko : en }))} />
      </TopBar>
      <TopBar>
        <Crumbs items={breadcrumb(nodes, focusId)} onPick={setFocusId} />
        {view === "board" && <Toggle on={scope === "all"} onChange={(on) => setScope(on ? "all" : "direct")} title={t("expandSubtasksTitle", lang)}>{t("expandSubtasks", lang)}</Toggle>}
        <Grow />
        <TextInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchPlaceholder", lang)} />
        <Button variant="primary" data-node={NEW_ISSUE_NODE} onClick={() => openCreate("todo")}><Icon name="plus" size={12} />{t("newIssueBtn", lang)}</Button>
      </TopBar>
      <main className="kb-scroll" style={{ display: "flex", flexDirection: "column" }}>
        {view === "outline" && <Outline client={client} nodes={nodes} focusId={focusId} setFocusId={setFocusId} onOpen={openDetail} lang={lang} />}
        {view === "board" && <Board client={client} board={toBoard(nodes, focusId, scope, search)} setFocusId={setFocusId} selectedId={selectedId} onOpen={openDetail} onCreate={openCreate} lang={lang} />}
        {view === "tree" && <Tree rows={toOutlineRows(nodes, focusId)} selectedId={selectedId} setFocusId={setFocusId} onOpen={openDetail} lang={lang} />}
        {view === "gantt" && <Gantt nodes={nodes} onOpen={openDetail} lang={lang} />}
        {view === "timeline" && <Timeline nodes={nodes} onOpen={openDetail} lang={lang} />}
        {view === "table" && <Table nodes={nodes} onOpen={openDetail} lang={lang} />}
        {view === "calendar" && <Calendar nodes={nodes} onOpen={openDetail} lang={lang} />}
      </main>
    </Shell>
  );
}
