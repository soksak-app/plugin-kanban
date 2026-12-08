// 디자인 시트: 앱이 쓰는 컴포넌트와 스타일시트를 그대로, 표본 카드와 앱 테마(midnight) 토큰으로 그린다.
// 미디어 쿼리가 실제처럼 걸리도록 각 자리(탭, 위쪽 사이드바, 좌·우 사이드바)는 그 크기의 iframe이다.
// ?f=<자리>는 한 자리만, 없으면 시트 전체.
import type { ReactElement } from "react";
import { createRoot } from "react-dom/client";
import type { Node, StatusId } from "@/types";
import { jsonBytes, type KanbanStore } from "@/store";
import { localUi, type Selected, type SharedUi } from "@/host/shared";
import { localClient, type BoardClient } from "@/host/client";
import App from "@/view/App";
import { BoardSection, DetailSection, TreeSection } from "@/view/Sections";
import { GLOBAL_CSS } from "@/styles";
import { UI_CSS } from "@/ui/styles";
import { SKIN_CSS } from "@/ui/skins";

const THEMES = {
  dark: { bg: "#0e0f15", card: "#171923", fg: "#ececef", muted: "#888a96", edge: "#33364d", rule: "#232534", rail: "#7b82ff", focus: "#ffb36b", ok: "#4cc38a", warn: "#f0a33a", bg4: "#212331", line2: "#33364d", bg1: "#12141c", bg2: "#171923", line: "#232534", fg2: "#afb1bb", fg3: "#888a96", "acc-soft": "#7b82ff2b", bg0: "#0b0b0f" },
  light: { bg: "#ffffff", card: "#f6f7f8", fg: "#1a1b23", muted: "#636574", edge: "#c4c6cf", rule: "#e0e0e6", rail: "#4a50d0", focus: "#c06a1f", ok: "#17784c", warn: "#9e5000", bg4: "#ebebf0", line2: "#c4c6cf", bg1: "#fefefe", bg2: "#f6f7f8", line: "#e0e0e6", fg2: "#494c5a", fg3: "#636574", "acc-soft": "#4a50d02b", bg0: "#dddee4" },
};
const FONT = "ui-monospace,SFMono-Regular,Menlo,monospace";

let n = 0;
const node = (key: string, title: string, status: StatusId, parentId: string | null, extra: Partial<Node> = {}): Node => ({
  id: key, key, parentId, order: n++, title, body: "", type: "task", status, assignee: "me", priority: "medium", points: 3, start: "2026-12-01", due: "2026-12-19", collapsed: false, history: [], created: 0, updated: 0, ...extra,
});
const SAMPLE: Node[] = [
  node("WEB-1", "웹사이트 개편", "inprogress", null, { type: "epic", points: 0, description: "12월 출시 목표" }),
  node("WEB-2", "디자인 시안 확정", "done", "WEB-1", { assignee: "JH", priority: "high", history: [{ from: "inprogress", to: "done", by: "JH", at: "2026-12-04" }] }),
  node("WEB-3", "도메인 이전", "done", "WEB-1", { assignee: "SP" }),
  node("WEB-4", "로그인 화면", "inprogress", "WEB-1", { assignee: "me", priority: "highest", description: "이메일, 소셜 로그인, 비밀번호 재설정", history: [{ from: "todo", to: "inprogress", by: "me", at: "2026-12-06" }] }),
  node("WEB-5", "상품 목록 페이지", "review", "WEB-1", { assignee: "DY", type: "story" }),
  node("WEB-6", "결제 연동", "inprogress", "WEB-1", { assignee: "AK", type: "story", priority: "high" }),
  node("WEB-7", "검색 기능", "todo", "WEB-1", { assignee: "SY" }),
  node("WEB-8", "모바일에서 메뉴가 안 열림", "todo", "WEB-1", { type: "bug", priority: "high", assignee: "TL" }),
  node("WEB-9", "이용약관 페이지", "backlog", "WEB-1", { priority: "low" }),
  node("WEB-10", "뉴스레터 구독", "backlog", "WEB-1"),
];

function memoryStore(): KanbanStore {
  let nodes = SAMPLE;
  const subs = new Set<() => void>();
  let next = SAMPLE.length + 1;
  return {
    get: () => nodes,
    held: () => ({ cards: nodes.length, bytes: { nodes: jsonBytes(nodes), known: 0 } }),
    async apply(fn) { nodes = fn(nodes); subs.forEach((f) => f()); },
    subscribe(cb) { subs.add(cb); return () => subs.delete(cb); },
    nextKey: () => `WEB-${next}`,
    genId: () => `WEB-${next++}`,
    init: async () => {},
    dispose() {},
    putPrompt: async () => {},
    getPrompt: async () => null,
  };
}

const params = new URLSearchParams(location.search);
const theme = (params.get("t") === "light" ? "light" : "dark") as keyof typeof THEMES;
const root = document.documentElement;
root.style.colorScheme = theme;
for (const [k, v] of Object.entries(THEMES[theme])) root.style.setProperty(`--${k}`, v);
root.style.setProperty("--font", FONT);
root.style.setProperty("--font-mono", FONT);
const style = document.head.appendChild(document.createElement("style"));
style.textContent = `html,body{margin:0;height:100%;background:var(--bg)}${GLOBAL_CSS}${UI_CSS}${SKIN_CSS}`;


const f = params.get("f");
const host = document.body.appendChild(document.createElement("div"));
host.style.cssText = "position:fixed;inset:0";
const store = memoryStore();
/** One place of the sheet: its own screen state over the one sample board, with the feeds and commands of the service. */
const place = (selected: Selected, focus: string | null, draw: (client: BoardClient, ui: SharedUi) => ReactElement) => {
  const ui = localUi(selected, focus);
  return draw(localClient(store, ui), ui);
};
const FRAMES: Record<string, () => ReactElement> = {
  tab: () => place({}, null, (client, ui) => <App client={client} ui={ui} />),
  "tab-board": () => place({ id: "WEB-4" }, "WEB-1", (client, ui) => <App client={client} ui={ui} initialView="board" />),
  top: () => place({ id: "WEB-4" }, "WEB-1", (client, ui) => <BoardSection client={client} ui={ui} />),
  tree: () => place({ id: "WEB-4" }, null, (client, ui) => <TreeSection client={client} ui={ui} />),
  detail: () => place({ id: "WEB-4" }, "WEB-1", (client, ui) => <DetailSection client={client} ui={ui} />),
  side: () => place({ id: "WEB-4" }, "WEB-1", (client, ui) => <BoardSection client={client} ui={ui} />),
};
if (f && FRAMES[f]) createRoot(host).render(FRAMES[f]());
else {
  host.style.cssText = "";
  document.body.style.cssText = `margin:0;background:${theme === "dark" ? "#0b0b0f" : "#dddee4"};color:var(--fg);font:13px/1.5 ${FONT};overflow:auto`;
  const frame = (id: string, w: number, h: number, label: string) => `<figure style="margin:0;display:grid;gap:6px;align-content:start"><figcaption style="color:var(--fg3);font-size:11px">${label} · ${w}×${h}</figcaption><iframe src="?f=${id}&t=${theme}" width="${w}" height="${h}" style="border:1px solid var(--line2);border-radius:8px;background:${id === "tab" || id === "tab-board" ? "var(--bg)" : "var(--card)"}"></iframe></figure>`;
  host.innerHTML = `<main style="padding:20px;display:grid;gap:18px;max-width:1300px">
    <header><h1 style="margin:0;font-size:24px">칸반 화면 · 원장</h1><p style="margin:4px 0 0;color:var(--fg2)">앱과 같은 컴포넌트와 스타일시트. 카드는 예시 프로젝트(웹사이트 개편)이고, 앱 테마는 midnight. <a style="color:var(--rail)" href="?t=${theme === "dark" ? "light" : "dark"}">${theme === "dark" ? "밝은" : "어두운"} 테마로 보기</a></p></header>
    <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:start">${frame("top", 750, 160, "위쪽 사이드바: 보드")}</div>
    <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:start">${frame("tree", 200, 440, "왼쪽: 이슈 트리")}${frame("tab-board", 760, 440, "탭: 보드")}${frame("detail", 240, 440, "오른쪽: 이슈 상세")}</div>
    <div style="display:flex;flex-wrap:wrap;gap:16px;align-items:start">${frame("tab", 760, 440, "탭: 아웃라이너")}${frame("side", 220, 440, "좌·우 사이드바의 보드")}</div>
  </main>`;
}
