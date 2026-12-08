// service 페이지 — 창마다 하나, 아무것도 그리지 않는다. It is the one page that holds the board (docs/spec/pages.md): it opens the
// markdown store over the flowmark sidecar, answers the commands of the plugin (CLI, MCP, other plugins and the pages of the plugin)
// and publishes the projection of each kind of page as a status. 보드가 없는 프로젝트에서도 명령은 첫 호출 때 .kanban/을 만든다.
import { createExpose } from "@soksak/plugin-api";
import { createMarkdownStore } from "@/flowmark/store";
import { startPage } from "./page";
import { collectCommands, TAB_ONLY } from "./exposes";
import { boardFeeds } from "./feeds";
import { SIDECAR, sidecarPort, type SidecarHandle } from "./port";

const where = "service kanban";
const page = startPage(where);
const { bridge } = page;
const failed = (what: string) => (e: unknown) => page.report(`${where}: ${what}: ${e instanceof Error ? e.message : String(e)}`);

const store = createMarkdownStore(sidecarPort(bridge.runtime.sidecar(SIDECAR) as SidecarHandle, page.start.surface), {
  onError: (e) => page.report(`${where}: board write refused, the files were read again: ${e instanceof Error ? e.message : String(e)}`),
  // The board that the service holds, after each read of the files.
  onHeld: (held) => void bridge.runtime.log.info("board.held", { page: where, ...held }),
});

if (page.start.project && page.ui) {
  store.init().catch(failed("the board did not open"));
  // The tab and the sections watch these statuses without a surface, which the service of the plugin answers first.
  const expose = createExpose(
    {
      register: (kind, name) => bridge.exposure.register(kind, name),
      onRequest: (fn) => bridge.runtime.native.on("exposure-request", fn),
      reply: (id, payload) => bridge.exposure.reply(id, payload),
      changed: (name, value, version) => bridge.exposure.changed(name, value, version),
      report: (text) => page.report(`${where}: exposure: ${text}`),
    },
    () => page.start.declarations,
  );
  Promise.all([...boardFeeds(store, page.ui)].map(([name, feed]) => expose.status(name, feed.read, feed.subscribe))).catch(failed("statuses"));
}
page.register(collectCommands(store), (name) => !TAB_ONLY.has(name)).catch(failed("commands"));
