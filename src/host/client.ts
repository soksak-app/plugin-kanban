// The client of a page: it watches a projection of the service and runs the commands of the plugin (docs/spec/pages.md). A page holds
// no board; the service holds it. The view client goes through the view bridge, and the local client runs the same feeds and commands
// over a store of the page itself, which the design sheet and the tests use.
import type { KanbanStore } from "@/store";
import type { Edit } from "@/view/edits";
import { collectCommands, PLUGIN_ID } from "./exposes";
import { boardFeeds, type FeedName, type FeedValues } from "./feeds";
import type { SharedUi } from "./shared";

export type Result = Record<string, unknown> & { ok?: boolean };

export interface BoardClient {
  /** Calls fn with the value of the projection, at once when the service gives it and after each change. Returns the stop. */
  watch<N extends FeedName>(name: N, fn: (value: FeedValues[N]) => void): () => void;
  /** Runs the commands of an edit in order and resolves with their results. A command that refuses rejects with its code and message. */
  apply(edits: Edit[]): Promise<Result[]>;
}

/** The refusal of a command: {ok: false, code, message}. */
export class RefusedError extends Error {
  constructor(readonly command: string, readonly code: string, message: string) {
    super(`${command}: ${code}: ${message}`);
  }
}

async function runAll(edits: Edit[], run: (name: string, params: Record<string, unknown>) => Promise<unknown>): Promise<Result[]> {
  const results: Result[] = [];
  for (const e of edits) {
    const r = ((await run(e.name, e.params)) ?? {}) as Result;
    if (r.ok === false) throw Object.assign(new RefusedError(`${PLUGIN_ID}.${e.name}`, String(r.code), String(r.message)), { result: r });
    results.push(r);
  }
  return results;
}

/** The view bridge calls that the view client uses. */
export interface ViewRuntime {
  status: { watch(name: string, listener: (value: unknown) => void): () => void };
  command(name: string, params: unknown): Promise<unknown>;
}

/** The client of a tab or section page: the watch without a surface takes the service of the plugin (core exposure.md#choosing-a-surface). */
export function viewClient(runtime: ViewRuntime): BoardClient {
  return {
    watch: (name, fn) => runtime.status.watch(name, (value) => fn(value as never)),
    apply: (edits) => runAll(edits, (name, params) => runtime.command(`${PLUGIN_ID}.${name}`, params)),
  };
}

/** The client over a store of the page itself, with the feeds and the commands of the service. */
export function localClient(store: KanbanStore, ui: SharedUi): BoardClient {
  const feeds = boardFeeds(store, ui);
  const commands = collectCommands(store);
  return {
    watch(name, fn) {
      const feed = feeds.get(name)!;
      let live = true;
      const stop = feed.subscribe(fn as (v: unknown) => void);
      queueMicrotask(() => live && fn(feed.read() as never));
      return () => {
        live = false;
        stop();
      };
    },
    apply: (edits) =>
      runAll(edits, async (name, params) => {
        const spec = commands.get(name);
        if (!spec) throw new Error(`${PLUGIN_ID}.${name} is not a command of the plugin`);
        return spec.handler(params);
      }),
  };
}
