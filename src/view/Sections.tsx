// 사이드바 섹션의 화면: 보드, 이슈 트리, 이슈 상세. 섹션은 보드를 갖지 않는다: service가 주는 투영(kanban.feed.board, .tree,
// .detail)과 공유 화면 상태만 받고, 바꿀 때는 plugin 명령을 실행한다(docs/spec/pages.md). 앱 페이지와 디자인 시트가 같이 쓴다.
// 위·아래 사이드바인지 좌·우인지는 styles.ts의 미디어 쿼리가 맞춘다.
import { useState, useSyncExternalStore } from "react";
import type { StatusId } from "@/types";
import type { SharedUi } from "@/host/shared";
import type { BoardClient } from "@/host/client";
import { FEEDS } from "@/host/feeds";
import { searchBoard } from "@/core/projections";
import { useFeed } from "@/view/useFeed";
import Board from "@/view/Board";
import Tree from "@/view/Tree";
import Detail from "@/view/Detail";
import { t } from "@/view/i18n";
import { Icon, Button, Crumbs, Grow, Shell, TextInput, TopBar } from "@/ui/parts";

const LANG = "ko";
/** onModified reports whether the section holds input that is not saved (the detail section, docs/spec/pages.md#unload). */
export type SectionProps = { client: BoardClient; ui: SharedUi; onModified?: (modified: boolean) => void };
type P = SectionProps;

function useUi(ui: SharedUi) {
  return { focus: useSyncExternalStore(ui.subscribe, ui.focus), selected: useSyncExternalStore(ui.subscribe, ui.selected) };
}

export function BoardSection({ client, ui }: P) {
  const board = useFeed(client, FEEDS.board);
  const { focus, selected } = useUi(ui);
  const [search, setSearch] = useState("");
  const create = (status: StatusId) => ui.select({ create: status, ...(focus ? { parent: focus } : {}) });
  return (
    <Shell place="sidebar">
      <TopBar autoHide>
        <Crumbs items={board?.breadcrumb ?? []} onPick={ui.setFocus} />
        <Grow />
        <TextInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchPlaceholder", LANG)} />
        <Button variant="primary" icon onClick={() => create("todo")} title={t("newIssueBtn", LANG)}><Icon name="plus" size={13} /></Button>
      </TopBar>
      {board && <Board client={client} board={searchBoard(board, search)} selectedId={selected.id} setFocusId={ui.setFocus} onOpen={(id) => ui.select({ id })} onCreate={create} lang={LANG} />}
    </Shell>
  );
}

export function TreeSection({ client, ui }: P) {
  const tree = useFeed(client, FEEDS.tree);
  const { selected } = useUi(ui);
  return (
    <Shell place="sidebar">
      <TopBar>
        <Crumbs items={tree?.breadcrumb ?? []} onPick={ui.setFocus} />
      </TopBar>
      <div className="kb-scroll">
        {tree && <Tree rows={tree.rows} selectedId={selected.id} setFocusId={ui.setFocus} onOpen={(id) => ui.select({ id })} lang={LANG} />}
      </div>
    </Shell>
  );
}

export function DetailSection({ client, ui, onModified }: P) {
  const detail = useFeed(client, FEEDS.detail);
  const { selected } = useUi(ui);
  return (
    <Shell place="sidebar">
      <Detail client={client} node={detail?.node ?? null} selected={selected} select={ui.select} lang={LANG} onModified={onModified} />
    </Shell>
  );
}
