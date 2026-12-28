// 점검 이력(브라우저 localStorage) 병합 규칙: 새로고침·재제출로 같은 결과가 쌓이지 않게 한다.
import { kstDate } from "./date.ts";
import { FAMILIES, type Door, type Doors, type Family } from "./footnotes/doors.ts";

export interface Snap { at: string; score: number | null; llms: boolean | null; sitemap: boolean | null; crawlers: Record<string, string | null>; botChars?: number | null; genrank?: { url: string; name: string; week: string | null } | null; doors?: Doors; cited?: string[] }

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** 저장돼 있던 글자를 점검 이력으로 읽는다. 다른 모양의 값은 버려, 화면이 저장값 때문에 멈추지 않게 한다. */
export function parseHist(raw: string | null): Record<string, Snap[]> {
  let all: unknown;
  try { all = JSON.parse(raw ?? "{}"); } catch { return {}; }
  if (!isObject(all)) return {};
  return Object.fromEntries(Object.entries(all).flatMap(([host, v]) => {
    const list = Array.isArray(v) ? v.filter((s): s is Snap => isObject(s) && typeof s.at === "string" && isObject(s.crawlers)) : [];
    return list.length ? [[host, list]] : [];
  }));
}

const sig = (s: Snap) => JSON.stringify([s.score, s.llms, s.sitemap, s.crawlers, s.botChars ?? null, s.doors ?? null, s.cited ?? null]);

/**
 * 같은 분 안의 재점검이거나, 같은 날(KST)에 결과가 완전히 같으면 마지막 기록을 '갱신'만 하고 새로 쌓지 않는다.
 * previous 는 이번 결과와 비교할 '지난번'(갱신이면 그 이전 기록)이다.
 */
export function mergeSnapshot(list: Snap[], next: Snap, max = 10): { list: Snap[]; previous: Snap | null; refreshed: boolean } {
  const last = list[list.length - 1];
  const refresh = !!last && (last.at.slice(0, 16) === next.at.slice(0, 16) || (kstDate(last.at) === kstDate(next.at) && sig(last) === sig(next)));
  if (refresh) {
    const out = [...list.slice(0, -1), next];
    return { list: out.slice(-max), previous: list.length > 1 ? list[list.length - 2] : null, refreshed: true };
  }
  return { list: [...list, next].slice(-max), previous: last ?? null, refreshed: false };
}

/** 마지막 점검이 새 GenRank 측정(since)보다 먼저인 기록. since 는 측정 완료 시각이거나 측정 주 시작일이다. */
export function checkedBefore<T extends { at: string }>(recs: T[], since: string): T[] {
  const t = Date.parse(since);
  return Number.isNaN(t) ? [] : recs.filter((r) => Date.parse(r.at) < t);
}

const DOOR_TEXT: Record<Door, string> = { open: "열림", shut: "닫힘", unknown: "확인 못 함" };

/** 지난번과 달라진 문과 새로 실린 각주. 지난 기록에 그 값이 없으면 견주지 않는다(compared=false). */
export function doorChanges(prev: Snap, doors: Doors | undefined, cited: string[] | undefined): { compared: boolean; lines: string[]; fresh: string[] } {
  const lines = prev.doors && doors ? (Object.keys(FAMILIES) as Family[]).filter((f) => prev.doors![f] !== doors[f]).map((f) => `${FAMILIES[f].label} 문이 ${DOOR_TEXT[prev.doors![f]]}이었는데 지금은 ${DOOR_TEXT[doors[f]]}이에요`) : [];
  const fresh = prev.cited && cited ? cited.filter((k) => !prev.cited!.includes(k)) : [];
  return { compared: !!(prev.doors && prev.cited), lines, fresh };
}
