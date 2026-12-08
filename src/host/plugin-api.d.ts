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
    };
    commands: { register(name: string, run: (params: unknown, context: unknown) => unknown): Promise<void> };
  };
}
