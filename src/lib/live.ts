// GenRank API(genrank-api.ts) 결과를 화면에서 쓰는 형태로 바꾸고, 실패하면 저장본(data/derived)으로 되돌아가게 한다.
// 화면에는 항상 출처 상태(DataStatus)를 같이 돌려준다: 'API에서 읽음' 또는 '저장본 + 이유'.
import { describeFailure, getOverview, getRankings, getRuns, getSources, latestCompletedWeek, searchEntities, type ApiReading, type ApiFail, type OverviewResponse, type RankingsResponse } from "./genrank-api.ts";
import type { Reading } from "./types.ts";
import { citedDomains, wilson } from "./stats.ts";

export interface DataStatus {
  source: "live" | "saved";
  week: string | null; // 화면 수치의 GenRank 측정 주
  fetchedAt?: string; // live 일 때 읽은 시각
  why?: string; // saved 일 때 이유(사람 말)
}

export const live = (week: string | null, fetchedAt: string): DataStatus => ({ source: "live", week, fetchedAt });
export const saved = (week: string | null, f?: ApiFail): DataStatus => ({ source: "saved", week, why: f ? describeFailure(f) : undefined });

/** API 의 entity.site.reading → 앱의 Reading */
export function toReading(r: ApiReading | null | undefined, https = true): Reading | null {
  if (!r) return null;
  const state = r.robots === "found" || r.robots === "none" || r.robots === "unreadable" ? r.robots : undefined;
  const crawlers = r.crawlers && Object.keys(r.crawlers).length ? r.crawlers : null;
  return { robots: state === "found", robots_state: state, status: r.status ?? null, read_at: r.read_at, crawlers, sitemap: !!r.sitemap, llms_txt: !!r.llms_txt, https: r.https ?? https };
}

export async function liveRanks(key: string, savedWeek: string) {
  const r = await getRankings(key);
  if (!r.ok) return { status: saved(savedWeek, r), ranks: null as Map<string, RankingsResponse["rankings"][number]> | null, total: null as number | null };
  return { status: live(r.data.week_start, r.fetchedAt), ranks: new Map(r.data.rankings.map((x) => [x.id, x])), total: r.data.total };
}

export async function liveOverview(id: string, savedWeek: string) {
  const r = await getOverview(id);
  if (!r.ok) return { status: saved(savedWeek, r), data: null as OverviewResponse | null };
  const week = r.data.trend?.[0]?.points?.slice(-1)[0]?.week_start ?? r.data.runs?.[0]?.week_start ?? null;
  return { status: live(week, r.fetchedAt), data: r.data };
}

export async function liveLatestWeek(savedWeek: string) {
  const r = await getRuns();
  if (!r.ok) return { status: saved(savedWeek, r), week: null as string | null };
  const w = latestCompletedWeek(r.data);
  // 그 주 측정이 처음 끝난 시각(없으면 주 시작일). 이보다 먼저 점검한 기록에는 다시 점검을 권한다.
  const done = r.data.runs.filter((x) => x.week_start === w && x.status === "completed").map((x) => x.completed_at ?? "").filter(Boolean).sort()[0];
  return { status: live(w, r.fetchedAt), week: w, since: done ?? w };
}

// ---- /api/check 용: 입력 도메인 → GenRank 브랜드 조회 (24시간 메모리 캐시) ----
export interface DomainLookup {
  state: "found" | "not_found" | "unavailable";
  message?: string;
  reason?: string;
  week?: string | null;
  reading?: Reading | null; // GenRank 가 읽은 사이트(entity.site.reading) — 지금 직접 점검한 결과와 비교하는 데 쓴다
  entity?: { id: string; slug: string; name: string; citedAnswers: number | null };
  categories?: { key: string; name: string; rank: number; total: number }[];
  sources?: { domain: string; type: string; answers: number }[];
  coMentions?: { name: string; slug: string; answers: number }[];
  trend?: { category: string; points: { week_start: string; rank: number }[] } | null;
}
const memo = new Map<string, { at: number; v: DomainLookup }>();
const DAY = 86_400_000;

export async function lookupDomain(host: string): Promise<DomainLookup> {
  const hit = memo.get(host);
  if (hit && Date.now() - hit.at < DAY) return hit.v;
  const s = await searchEntities({ domain: host });
  let v: DomainLookup;
  if (!s.ok) v = s.reason === "not_found" ? { state: "not_found" } : { state: "unavailable", reason: s.reason, message: describeFailure(s) };
  else if (!s.data.entities.length) v = { state: "not_found" };
  else {
    const e = s.data.entities[0];
    const o = await getOverview(e.id);
    if (!o.ok) v = { state: "unavailable", reason: o.reason, message: describeFailure(o) };
    else {
      const d = o.data;
      const t = d.trend?.[0];
      v = {
        state: "found",
        week: t?.points?.slice(-1)[0]?.week_start ?? d.runs?.[0]?.week_start ?? null,
        reading: toReading(d.entity.site?.reading),
        entity: { id: e.id, slug: e.slug, name: e.name, citedAnswers: d.entity.site?.cited_answers ?? null },
        categories: (d.categories ?? []).slice(0, 3).map((c) => ({ key: c.key, name: c.name_ko, rank: c.rank, total: c.total })),
        sources: (d.sources ?? []).slice(0, 5).map((x) => ({ domain: x.domain, type: x.type, answers: x.answers })),
        coMentions: (d.co_mentions ?? []).slice(0, 5).map((x) => ({ name: x.name, slug: x.slug, answers: x.answers })),
        trend: t ? { category: t.category.name_ko, points: t.points.map((p) => ({ week_start: p.week_start, rank: p.rank })) } : null,
      };
    }
  }
  if (v.state !== "unavailable") { memo.set(host, { at: Date.now(), v }); if (memo.size > 500) memo.delete(memo.keys().next().value as string); }
  return v;
}

// ---- 홈 대표 발견: 인용 상위 100곳 도메인을 /sources 에서 읽고, 저장해 둔 robots.txt 확인 결과와 맞춰 다시 센다 ----
export interface CitedHook {
  week: string | null;
  domains: number; // 이번 주 /sources 상위 도메인 수
  robotsN: number; // 그중 저장본에 robots.txt 확인 결과(found)가 있는 곳
  closed: number; // 그중 핵심 4종 중 하나 이상을 사이트 전체(Disallow: /)로 막은 곳
  rate: number;
  ci: [number, number];
  covered: number; // 저장본 확인 결과와 맞춰진 도메인 수
  topBlockers: { domain: string; responses: number }[];
}
export async function liveCitedHook(savedWeek: string): Promise<{ status: DataStatus; hook: CitedHook | null }> {
  const r = await getSources();
  if (!r.ok) return { status: saved(savedWeek, r), hook: null };
  const bare = (x: string) => x.toLowerCase().replace(/^www\./, "");
  const probed = new Map(citedDomains().list.map((d) => [bare(d.host), d]));
  let robotsN = 0, closed = 0, covered = 0;
  const blockers: { domain: string; responses: number }[] = [];
  for (const d of r.data.domains) {
    const m = probed.get(bare(d.domain));
    if (!m) continue;
    covered++;
    if (m.robots_state === "found") {
      robotsN++;
      if (m.scope === "full") { closed++; blockers.push({ domain: d.domain, responses: d.responses }); }
    }
  }
  const status = live(r.data.week_start, r.fetchedAt);
  // 저장본과 맞춰지는 도메인이 너무 적으면(상위 목록이 크게 바뀐 경우) 새로 센 값을 내세우지 않는다.
  if (!r.data.domains.length || covered < r.data.domains.length * 0.7 || robotsN < 30) return { status, hook: null };
  return { status, hook: { week: r.data.week_start, domains: r.data.domains.length, robotsN, closed, rate: closed / robotsN, ci: wilson(closed, robotsN), covered, topBlockers: blockers.sort((a, b) => b.responses - a.responses).slice(0, 3) } };
}
