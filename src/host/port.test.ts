// view bridge의 sidecar 위 통로: 답은 cids로 요청과 짝짓고, changed는 알림으로, 사이드카 실패는 기다리던 요청의 실패로.
import { describe, expect, it } from "vitest";
import { sidecarPort, type SidecarHandle } from "./port";

function fake() {
  let listener: ((body: unknown, cids: string[]) => void) | null = null;
  let failure: ((r: unknown) => void) | null = null;
  const sent: { body: unknown; cids: string[] }[] = [];
  const handle: SidecarHandle = {
    send: async (_id, body, cids = []) => {
      sent.push({ body, cids });
      return null;
    },
    on: (_id, fn) => {
      listener = fn;
    },
    onFailure: (_id, fn) => {
      failure = fn;
    },
  };
  return { handle, sent, reply: (b: unknown, c: string[]) => listener?.(b, c), fail: (r: unknown) => failure?.(r) };
}

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("sidecarPort", () => {
  it("순서가 바뀐 답도 cids로 짝짓는다", async () => {
    const f = fake();
    const port = sidecarPort(f.handle, "tab-1");
    const a = port.call({ operation: "get", key: "A" });
    const b = port.call({ operation: "get", key: "B" });
    await tick();
    const [ca, cb] = f.sent.map((s) => s.cids[0]);
    expect(ca).not.toBe(cb);
    f.reply({ key: "B" }, [cb]);
    f.reply({ key: "A" }, [ca]);
    expect(await a).toEqual({ key: "A" });
    expect(await b).toEqual({ key: "B" });
  });

  it("changed는 알림으로", async () => {
    const f = fake();
    const port = sidecarPort(f.handle, "tab-1");
    const seen: unknown[] = [];
    port.onChanged((e) => seen.push(e));
    f.reply({ event: "changed", paths: ["nodes/WMP-1.md"], lost: false }, []);
    expect(seen).toEqual([{ paths: ["nodes/WMP-1.md"], lost: false }]);
  });

  it("사이드카가 끝나면 기다리던 요청은 실패", async () => {
    const f = fake();
    const port = sidecarPort(f.handle, "tab-1");
    const p = port.call({ operation: "schema" });
    await tick();
    f.fail("exit status 1");
    await expect(p).rejects.toThrow(/exit status 1/);
  });
});
