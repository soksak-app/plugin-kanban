// 앱이 import map으로 주는 모듈의 쓰는 부분만.
declare module "@soksak/plugin-api/view" {
  export function createViewReporter(opts: { reportError: (e: Error) => void; console: Console }): (event: unknown) => void;
  export function createViewBridge(opts: { handler: unknown; report: (event: unknown) => void }): {
    runtime: {
      sidecar(name: string): unknown;
      data: {
        get(key: string): Promise<unknown>;
        set(key: string, value: unknown): Promise<unknown>;
        on(listener: (e: { key: string }) => void): unknown;
      };
      log: { error(name: string, data: unknown): unknown; info(name: string, data: unknown): unknown };
      status: { watch(name: string, listener: (value: unknown) => void): () => void };
      command(name: string, params: unknown): Promise<unknown>;
      native: { on(name: string, listener: (data: never) => void): Promise<() => void> };
    };
    commands: { register(name: string, run: (params: unknown, context: unknown) => unknown): Promise<void> };
    calls: { request(name: string, params: unknown): Promise<unknown> };
    exposure: {
      register(kind: string, name: string): Promise<unknown>;
      reply(id: string, payload: unknown): Promise<unknown>;
      changed(name: string, value: unknown, version: number): Promise<unknown>;
    };
  };
}

declare module "@soksak/plugin-api" {
  export interface ExposePort {
    register(kind: string, name: string): Promise<unknown>;
    onRequest(fn: (request: never) => void): Promise<() => void>;
    reply(id: string, payload: unknown): Promise<unknown>;
    changed(name: string, value: unknown, version: number): Promise<unknown>;
    report(text: string): unknown;
  }
  export function createExpose(
    port: ExposePort,
    load: () => unknown,
  ): {
    status(name: string, read: () => unknown, subscribe: (fn: (value: unknown) => void) => () => void): Promise<void>;
  };
}
