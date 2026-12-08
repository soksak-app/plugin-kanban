// 수동 순서 rank — `0-9a-z` 36진 소수의 사전순 문자열(끝 글자는 0이 아님). 두 rank 사이엔 항상 새 rank가 있어서
// 카드 하나를 옮기면 그 카드 파일 하나만 바뀐다. 엔진의 rank_between과 같은 계산.
const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";

export function isRank(s: string): boolean {
  return s.length > 0 && [...s].every((c) => DIGITS.includes(c)) && !s.endsWith("0");
}

const digit = (s: string, i: number) => (i < s.length ? DIGITS.indexOf(s[i]) : 0);

function midpoint(a: string, b: string | null): string {
  if (b !== null) {
    let n = 0;
    while (n < b.length && (n < a.length ? a[n] : "0") === b[n]) n++;
    if (n > 0) return b.slice(0, n) + midpoint(a.slice(n), b.slice(n));
  }
  const da = digit(a, 0);
  const db = b === null ? 36 : digit(b, 0);
  if (db - da > 1) return DIGITS[Math.ceil((da + db) / 2)];
  if (b !== null && b.length > 1) return b[0];
  return DIGITS[da] + midpoint(a.slice(1), null);
}

/** a와 b 사이의 rank(null은 처음/끝). a가 b보다 작지 않거나 rank가 아니면 null. */
export function rankBetween(a: string | null, b: string | null): string | null {
  const lo = a ?? "";
  if ((lo !== "" && !isRank(lo)) || (b !== null && !isRank(b)) || (b !== null && lo >= b)) return null;
  return midpoint(lo, b);
}

/**
 * 형제들의 새 순서에 맞는 rank. 이미 rank가 있고 서로 순서가 맞는 가장 긴 부분열은 그대로 두고(파일 무변경),
 * 나머지만 이웃 사이 rank를 새로 받는다. 반환: id → rank (바뀌거나 새로 받은 것만).
 */
export function assignRanks(ordered: { id: string; rank: string | null }[]): Map<string, string> {
  const n = ordered.length;
  // 기존 rank의 최장 증가 부분열(O(n log n))
  const tails: number[] = [];
  const prev = new Array<number>(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const r = ordered[i].rank;
    if (r === null || !isRank(r)) continue;
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((ordered[tails[mid]].rank as string) < r) lo = mid + 1;
      else hi = mid;
    }
    prev[i] = lo > 0 ? tails[lo - 1] : -1;
    tails[lo] = i;
  }
  const keep = new Set<number>();
  for (let i = tails.length ? tails[tails.length - 1] : -1; i >= 0; i = prev[i]) keep.add(i);

  const out = new Map<string, string>();
  const ranks: (string | null)[] = ordered.map((o, i) => (keep.has(i) ? o.rank : null));
  for (let i = 0; i < n; i++) {
    if (ranks[i] !== null) continue;
    let j = i + 1;
    while (j < n && ranks[j] === null) j++;
    const after = j < n ? ranks[j] : null;
    let before = i > 0 ? ranks[i - 1] : null;
    // i..j-1 구간을 before와 after 사이에 차례로 채운다
    for (let k = i; k < j; k++) {
      const r = rankBetween(before, after);
      if (r === null) throw new Error(`no rank between ${before} and ${after}`);
      ranks[k] = r;
      out.set(ordered[k].id, r);
      before = r;
    }
    i = j - 1;
  }
  return out;
}
