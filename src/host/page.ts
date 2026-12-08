// The start of every page (tab, sections, service): the view bridge, the start values, the report of errors, the shared screen state
// and the registration of commands. A page holds no board: the service opens it (service.ts), and a tab or a section watches the
// projection that the service gives and runs the commands of the plugin (client.ts, docs/spec/pages.md).
// @soksak/plugin-api는 앱이 페이지의 import map으로 제공한다(번들에 넣지 않는다).
import { createExpose } from "@soksak/plugin-api";
import { createViewBridge, createViewReporter } from "@soksak/plugin-api/view";
import { PLUGIN_ID, type CommandSpec } from "./exposes";
import { viewClient, type BoardClient } from "./client";
import { sharedUi, type SharedUi } from "./shared";

export interface Start {
  surface: string;
  project: { id: string; root: string } | null;
  declarations: unknown;
}

export type Bridge = ReturnType<typeof createViewBridge>;

export interface Page {
  start: Start;
  bridge: Bridge;
  /** 탭·섹션·service가 같이 보는 화면 상태. project가 없는 페이지에서는 null. */
  ui: SharedUi | null;
  /** The projections and the commands of the service. */
  client: BoardClient;
  /** Writes the tab state of the page for the memory saver (docs/spec/pages.md#unload); the service has none. */
  state: { write(value: unknown): void };
  /** Reports whether the page holds input that is not saved (tab.modified), which keeps it from an unload. */
  modified(value: boolean): void;
  report(text: string): void;
  /** The tab state that the page wrote before an unload, or null; a failed read is reported and reads as null. */
  restored(): Promise<unknown>;
  /** Registers a status of the plugin that this page answers, with read() and subscribe(fn) of its value. */
  status<T>(name: string, read: () => T, subscribe: (fn: (value: T) => void) => () => void): Promise<void>;
  /** 명령들을 등록한다(이름은 `kanban.<명령>`). */
  register(specs: Map<string, CommandSpec>, pick: (name: string) => boolean): Promise<void>;
}

export function startPage(where: string): Page {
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

  // The exposure of the statuses that this page answers, made at the first registration.
  let expose: ReturnType<typeof createExpose> | null = null;
  const exposure = () =>
    (expose ??= createExpose(
      {
        register: (kind, name) => bridge.exposure.register(kind, name),
        onRequest: (fn) => bridge.runtime.native.on("exposure-request", fn),
        reply: (id, payload) => bridge.exposure.reply(id, payload),
        changed: (name, value, version) => bridge.exposure.changed(name, value, version),
        report: (text) => report?.(`${where}: exposure: ${text}`),
      },
      () => start.declarations,
    ));

  return {
    start,
    bridge,
    ui: start.project ? sharedUi(bridge.runtime.data, (t) => report?.(`${where}: ${t}`)) : null,
    client: viewClient(bridge.runtime),
    state: {
      write: (value) =>
        void bridge.calls.request("tab.state.write", value).catch((e) => report?.(`${where}: tab state write: ${e instanceof Error ? e.message : String(e)}`)),
    },
    modified: (value) =>
      void bridge.calls.request("tab.modified", value).catch((e) => report?.(`${where}: tab modified: ${e instanceof Error ? e.message : String(e)}`)),
    report: (t) => report?.(t),
    async restored() {
      try {
        return await bridge.calls.request("tab.state.read", null);
      } catch (e) {
        report?.(`${where}: tab state read: ${e instanceof Error ? e.message : String(e)}`);
        return null;
      }
    },
    status: (name, read, subscribe) => exposure().status(name, read, subscribe as (fn: (value: unknown) => void) => () => void),
    async register(specs, pick) {
      await Promise.all(
        [...specs]
          .filter(([name]) => pick(name))
          .map(([name, spec]) => bridge.commands.register(`${PLUGIN_ID}.${name}`, (params: unknown) => spec.handler((params ?? {}) as Record<string, unknown>))),
      );
    },
  };
}
