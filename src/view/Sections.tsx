// 사이드바 섹션의 화면: 보드, 이슈 트리, 이슈 상세. 스토어와 공유 화면 상태만 받으므로 앱 페이지와 디자인 시트가 같이 쓴다.
// 위·아래 사이드바인지 좌·우인지는 styles.ts의 미디어 쿼리가 맞춘다.
import { useState, useSyncExternalStore } from "react";
import type { StatusId } from "@/types";
import type { KanbanStore } from "@/store";
import type { SharedUi } from "@/host/shared";
import { breadcrumb } from "@/core/projections";
import { useNodes } from "@/view/useStore";
import Board from "@/view/Board";
import Tree from "@/view/Tree";
import Detail from "@/view/Detail";
import { t } from "@/view/i18n";
import { Icon, Button, Crumbs, Grow, Shell, TextInput, TopBar } from "@/ui/parts";

const LANG = "ko";
export type SectionProps = { store: KanbanStore; ui: SharedUi };
type P = SectionProps;

function useUi(ui: SharedUi) {
  return { focus: useSyncExternalStore(ui.subscribe, ui.focus), selected: useSyncExternalStore(ui.subscribe, ui.selected) };
}

export function BoardSection({ store, ui }: P) {
  const nodes = useNodes(store);
  const { focus, selected } = useUi(ui);
  const [search, setSearch] = useState("");
  const create = (status: StatusId) => ui.select({ create: status, ...(focus ? { parent: focus } : {}) });
  return (
    <Shell place="sidebar">
      <TopBar autoHide>
        <Crumbs items={breadcrumb(nodes, focus)} onPick={ui.setFocus} />
        <Grow />
        <TextInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("searchPlaceholder", LANG)} />
        <Button variant="primary" icon onClick={() => create("todo")} title={t("newIssueBtn", LANG)}><Icon name="plus" size={13} /></Button>
      </TopBar>
      <Board store={store} nodes={nodes} focusId={focus} scope="direct" search={search} selectedId={selected.id} setFocusId={ui.setFocus} onOpen={(id) => ui.select({ id })} onCreate={create} lang={LANG} />
    </Shell>
  );
}

export function TreeSection({ store, ui }: P) {
  const nodes = useNodes(store);
  const { focus, selected } = useUi(ui);
  return (
    <Shell place="sidebar">
      <TopBar>
        <Crumbs items={breadcrumb(nodes, focus)} onPick={ui.setFocus} />
      </TopBar>
      <div className="kb-scroll">
        <Tree nodes={nodes} focusId={focus} selectedId={selected.id} setFocusId={ui.setFocus} onOpen={(id) => ui.select({ id })} lang={LANG} />
      </div>
    </Shell>
  );
}

export function DetailSection({ store, ui }: P) {
  const nodes = useNodes(store);
  const { selected } = useUi(ui);
  return (
    <Shell place="sidebar">
      <Detail store={store} nodes={nodes} selected={selected} select={ui.select} lang={LANG} />
    </Shell>
  );
}

