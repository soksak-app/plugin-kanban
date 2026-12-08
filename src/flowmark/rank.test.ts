import { describe, expect, it } from "vitest";
import { assignRanks, isRank, rankBetween } from "./rank";

describe("rankBetween", () => {
  it("엔진과 같은 값", () => {
    expect(rankBetween(null, null)).toBe("i");
    expect(rankBetween("i", null)).toBe("r");
    expect(rankBetween(null, "i")).toBe("9");
    expect(rankBetween("a", "b")).toBe("ai");
    expect(rankBetween("b", "a")).toBeNull();
  });
  it("항상 사이에 있고 rank 형식", () => {
    let lo: string | null = null;
    let hi: string | null = "1";
    for (let i = 0; i < 200; i++) {
      const r = rankBetween(lo, hi) as string;
      expect(isRank(r)).toBe(true);
      if (lo !== null) expect(lo < r).toBe(true);
      if (hi !== null) expect(r < hi).toBe(true);
      if (i % 2) lo = r;
      else hi = r;
    }
  });
});

describe("assignRanks", () => {
  it("맨 앞으로 옮긴 카드만 새 rank", () => {
    const out = assignRanks([
      { id: "c", rank: "r" },
      { id: "a", rank: "a" },
      { id: "b", rank: "i" },
    ]);
    expect([...out.keys()]).toEqual(["c"]);
    expect((out.get("c") as string) < "a").toBe(true);
  });
  it("새 카드는 이웃 사이", () => {
    const out = assignRanks([
      { id: "a", rank: "a" },
      { id: "n", rank: null },
      { id: "b", rank: "b" },
    ]);
    const r = out.get("n") as string;
    expect(out.size).toBe(1);
    expect("a" < r && r < "b").toBe(true);
  });
  it("rank 없는 형제 전부", () => {
    const out = assignRanks([{ id: "x", rank: null }, { id: "y", rank: null }]);
    const [x, y] = [out.get("x") as string, out.get("y") as string];
    expect(x < y).toBe(true);
  });
});
