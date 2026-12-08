// 두 페이지(탭 보드, service)가 같이 쓰는 시작: view bridge, 시작 값, 마크다운 스토어, 명령 등록.
// @soksak/plugin-api는 앱이 페이지의 import map으로 제공한다(번들에 넣지 않는다).
import { createViewBridge, createViewReporter } from "@soksak/plugin-api/view";
import { createMarkdownStore } from "@/flowmark/store";
import type { KanbanStore } from "@/store";
import { collectCommands, PLUGIN_ID, type CommandSpec } from "./exposes";
import { SIDECAR, sidecarPort, type SidecarHandle } from "./port";
import { sharedUi, type SharedUi } from "./shared";

export interface Start {
  surface: string;
  project: { id: string; root: string } | null;
}

export interface Page {
  start: Start;
  store: KanbanStore;
  /** 탭·섹션이 같이 보는 화면 상태. project가 없는 페이지에서는 null. */
  ui: SharedUi | null;
  report(text: string): void;
  /** 명령들을 등록한다(이름은 `kanban.<명령>`). emit은 명령이 보내는 화면 이동 알림. */
  register(pick: (name: string) => boolean, emit?: (topic: string, payload: unknown) => void): Promise<void>;
}

export function startPage(where: string, { ui = false }: { ui?: boolean } = {}): Page {
  const start = (window as unknown as { sokSurface?: Start }).sokSurface;
  if (!start || typeof start.surface !== "string") throw new Error(`${where}: the host gave no start values (window.sokSurface)`);
  let report: ((t: string) => void) | null = null;
  const early: string[] = [];
  const handlers = (window as unknown as { webkit: { messageHandlers: Record<string, unknown> } }).webkit.messageHandlers;
  // 호출 수 보고 같은 평상 이벤트는 콘솔로, 잃은 호출만 오류로(bridge가 주는 reporter의 규칙)
  const bridge = createViewBridge({
    handler: handlers["sok-view"],
    report: createViewReporter({
      reportError: (e: Error) => (report ? report(`${where}: ${e.message}`) : early.push(`${where}: ${e.message}`)),
      console,
    }),
  });
  report = (text) => void bridge.runtime.log.error("report", { text });
  for (const t of early.splice(0)) report(t);
  for (const [type, pick] of [
    ["error", (e: ErrorEvent) => e.error],
    ["unhandledrejection", (e: PromiseRejectionEvent) => e.reason],
  ] as const) {
    addEventListener(type, (e) => report?.(`${where}: ${String((pick as (x: Event) => unknown)(e))}`));
  }

  const port = sidecarPort(bridge.runtime.sidecar(SIDECAR) as SidecarHandle, start.surface);
  const store = createMarkdownStore(port, {
    onError: (e) => report?.(`${where}: board write refused, the files were read again: ${e instanceof Error ? e.message : String(e)}`),
    // The board that this page holds, after each read of the files: each page opens its own store, so the record names the memory of
    // the board per page.
    onHeld: (held) => void bridge.runtime.log.info("board.held", { page: where, ...held }),
  });

  return {
    start,
    store,
    ui: ui && start.project ? sharedUi(bridge.runtime.data, (t) => report?.(`${where}: ${t}`)) : null,
    report: (t) => report?.(t),
    async register(pick, emit) {
      const specs: Map<string, CommandSpec> = collectCommands(store, emit);
      await Promise.all(
        [...specs]
          .filter(([name]) => pick(name))
          .map(([name, spec]) => bridge.commands.register(`${PLUGIN_ID}.${name}`, (params: unknown) => spec.handler((params ?? {}) as Record<string, unknown>))),
      );
    },
  };
}
