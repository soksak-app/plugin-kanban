// 엔진 사이드카로 가는 통로 — view bridge의 runtime.sidecar(name) 위. 요청마다 상관 id(cids)를 하나 붙이고,
// 사이드카가 같은 cids로 답하면 그 요청의 답으로 넘긴다. {event: "changed"}는 변경 알림이다.
import type { BoardPort } from "@/flowmark/store";

export interface SidecarHandle {
  send(id: string, body: unknown, cids?: string[]): Promise<unknown>;
  on(id: string, listener: (body: unknown, cids: string[]) => void): Promise<unknown> | unknown;
  onFailure?(id: string, listener: (reason: unknown) => void): Promise<unknown> | unknown;
}

export const SIDECAR = "@soksak/sidecar-flowmark-engine";

export function sidecarPort(sidecar: SidecarHandle, surface: string): BoardPort {
  let seq = 0;
  const waiting = new Map<string, { resolve: (b: unknown) => void; reject: (e: unknown) => void }>();
  const changed = new Set<(e: { paths: string[]; lost: boolean }) => void>();
  const ready = Promise.resolve(
    sidecar.on(surface, (body, cids) => {
      const b = body as { event?: string; paths?: string[]; lost?: boolean } | null;
      if (b && b.event === "changed") {
        for (const fn of changed) fn({ paths: b.paths ?? [], lost: b.lost === true });
        return;
      }
      for (const cid of cids) {
        const w = waiting.get(cid);
        if (w) {
          waiting.delete(cid);
          w.resolve(body);
        }
      }
    }),
  );
  void Promise.resolve(
    sidecar.onFailure?.(surface, (reason) => {
      // 사이드카가 끝나면 기다리던 요청은 답을 받지 못한다 — 실패로 끝낸다
      for (const [cid, w] of waiting) {
        waiting.delete(cid);
        w.reject(new Error(`sidecar ${SIDECAR} failed: ${String(reason)}`));
      }
    }),
  );
  return {
    async call(body) {
      await ready;
      const cid = `kanban-${++seq}`;
      return new Promise((resolve, reject) => {
        waiting.set(cid, { resolve, reject });
        sidecar.send(surface, body, [cid]).then(undefined, (e) => {
          waiting.delete(cid);
          reject(e);
        });
      });
    },
    onChanged(fn) {
      changed.add(fn);
      return () => changed.delete(fn);
    },
  };
}
