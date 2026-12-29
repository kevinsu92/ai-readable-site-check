// "같은 카테고리 AI 추천 상위 10곳과 비교": 입력 도메인이 GenRank 브랜드면 그 카테고리 상위 10(/categories/{key}/rankings)을
// GenRank API 로 읽고, 각 브랜드의 AI 크롤러 준비도를 저장본(dataset)에서 찾거나 없으면 /entities/{id}/overview 의
// entity.site.reading 으로 채운다(최대 5곳, 24시간 캐시). 브랜드를 평가하려는 것이 아니라 '이 표본·robots.txt 기준' 숫자 비교다.
import { describeFailure, getOverview, getRankings } from "./genrank-api.ts";
import { toReading } from "./live.ts";
import { readiness } from "./readiness.ts";
import { brandById, getBrands } from "./data.ts";
import { buildSentence, type CompareRow } from "./compare-text.ts";
export type { CompareRow } from "./compare-text.ts";

export interface Compare {
  state: "ok" | "no_category" | "unavailable";
  message?: string;
  category?: { key: string; name: string; total?: number };
  week?: string | null;
  rows: CompareRow[]; // 상위 10 + 내 사이트(준비도 점수 내림차순이 아니라 순위순, 내 사이트는 따로 표시)
  sentence?: string;
  sample: { n: number; lowerPct: number } | null; // 저장 표본 전체에서 내 점수가 차지하는 위치
}

const DAY = 86_400_000;
const memo = new Map<string, { at: number; v: { rows: CompareRow[]; week: string | null; total?: number } | { error: string } }>();
const MAX_OVERVIEW = 5;

export async function topTen(key: string): Promise<{ rows: CompareRow[]; week: string | null; total?: number } | { error: string }> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < DAY) return hit.v;
  const r = await getRankings(key);
  if (!r.ok) return { error: describeFailure(r) }; // 실패는 캐시하지 않는다
  // 200 인데 모양이 다르면 비교만 빼고 점검 결과는 보여 준다.
  if (!Array.isArray(r.data?.rankings)) return { error: "GenRank 순위의 모양이 달라 비교를 뺐어요." };
  const top = r.data.rankings.slice(0, 10);
  let budget = MAX_OVERVIEW;
  const rows = await Promise.all(
    top.map(async (t): Promise<CompareRow> => {
      const saved = brandById(t.id)?.reading ?? null;
      let reading = saved;
      if (!reading && budget > 0) {
        budget--;
        const o = await getOverview(t.id);
        if (o.ok) reading = toReading(o.data.entity?.site?.reading);
      }
      return { id: t.id, name: t.name, rank: t.rank, ready: readiness(reading) };
    }),
  );
  const v = { rows, week: r.data.week_start, total: r.data.total };
  memo.set(key, { at: Date.now(), v });
  if (memo.size > 200) memo.delete(memo.keys().next().value as string);
  return v;
}

/** 저장 표본(브랜드 사이트 읽기 결과) 안에서 내 점수보다 낮은 곳의 비율 */
export function sampleStanding(score: number | null): { n: number; lowerPct: number } | null {
  if (score === null) return null;
  const all = getBrands().map((b) => readiness(b.reading)).filter((x): x is number => x !== null);
  if (all.length < 10) return null;
  return { n: all.length, lowerPct: Math.round((all.filter((x) => x < score).length / all.length) * 100) };
}

export async function compareWithCategory(args: { score: number | null; youId?: string; category?: { key: string; name: string } }): Promise<Compare> {
  const sample = sampleStanding(args.score);
  if (args.score === null) return { state: "unavailable", message: "준비도를 계산하지 못해 비교하지 않았습니다.", rows: [], sample };
  if (!args.category) return { state: "no_category", rows: [], sample };
  const t = await topTen(args.category.key);
  if ("error" in t) return { state: "unavailable", message: t.error, category: args.category, rows: [], sample };
  const rows: CompareRow[] = t.rows.filter((r) => r.id !== args.youId);
  const youRow: CompareRow = { id: args.youId ?? null, name: "내 사이트", rank: t.rows.find((r) => r.id === args.youId)?.rank ?? null, ready: args.score, you: true };
  const all = [...rows, youRow];
  return { state: "ok", category: { ...args.category, total: t.total }, week: t.week, rows: all, sentence: buildSentence(args.score, all, args.category.name), sample };
}
