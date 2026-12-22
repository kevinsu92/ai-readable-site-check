import { AI_CRAWLERS, fixes, readiness, stamps, type Stamps } from "./readiness";
import { safeGet } from "./safe-fetch";
import { judge, parseRobots } from "./robots-parse";
import { findBrandByHost, getCategory, getDataset } from "./data";
import { decideVerdict, type Verdict } from "./verdict";
import { fmtReadRange } from "./date";
import { findCited, getStats, type CitedDomain } from "./stats";
import { genrankBrandUrl } from "./genrank";
import { lookupDomain, type DomainLookup } from "./live";
import { compareWithCategory, sampleStanding, type Compare } from "./compare";
import type { CrawlerState, Reading } from "./types";

export interface CheckResult {
  host: string;
  checkedAt: string;
  reading: Reading;
  perCrawler: { token: string; ua: string; operator: string; state: CrawlerState | null }[];
  robots: { status: number | null; found: boolean; missing: boolean; unreadable: boolean; sitemaps: string[] };
  llms: { status: number | null; found: boolean; note?: string };
  sitemap: { status: number | null; found: boolean; listedInRobots: boolean; note?: string };
  score: number | null;
  stamps: Stamps;
  fixes: string[];
  genrank: { slug: string; name: string; url: string; categories: { key: string; rank: number; total: number; previous_rank: number | null }[] } | null;
  /** GenRank 인용 출처 연결: 입력 도메인이 AI 답변에서 많이 인용된 상위 출처 목록에 있는가 */
  /** 입력 도메인을 GenRank API(/entities/search → /overview)로 조회한 결과. 키가 없거나 실패하면 state=unavailable + 사람 말 이유 */
  genrankLive: DomainLookup;
  /** 이 도메인이 GenRank 브랜드인지의 단일 판정(화면은 이 값만 읽는다) */
  verdict: Verdict;
  /** GenRank 가 읽은 같은 사이트의 점수(있으면) — 지금 직접 점검한 점수와 시점·방식이 다르다는 설명에 쓴다 */
  genrankReading: { score: number | null; readAt: string | null; source: "live" | "saved" } | null;
  /** 같은 카테고리 AI 추천 상위 10곳과의 준비도 비교(없으면 저장 표본 안의 위치만) */
  compare: Compare;
  cited: { exact: CitedDomain | null; related: CitedDomain[]; listed: "all" | "closed-only"; week: string | null } | null;
}
export type CheckError = { error: "timeout" | "unreachable"; message: string };

/** 호스트(이미 parseDomain 통과)의 robots.txt·llms.txt·sitemap.xml 을 읽어 판정한다. 결과는 저장하지 않는다. */
export async function runCheck(host: string, opts: { withGenrank?: boolean } = {}): Promise<CheckResult | CheckError> {
  // GenRank 조회는 사이트 읽기와 동시에 시작한다(둘 다 네트워크 대기). 공유 카드(OG)는 조회를 생략한다.
  const lookup: Promise<DomainLookup> = opts.withGenrank === false ? Promise.resolve({ state: "unavailable", reason: "skipped" }) : lookupDomain(host).catch(() => ({ state: "unavailable", reason: "network", message: "GenRank에 연결하지 못했습니다." }));
  const [robots, llms, sitemap] = await Promise.all([safeGet(host, "/robots.txt"), safeGet(host, "/llms.txt"), safeGet(host, "/sitemap.xml")]);

  if (robots.error === "blocked" || (robots.status === null && llms.status === null && sitemap.status === null)) {
    const timeout = robots.error === "timeout";
    return { error: timeout ? "timeout" : "unreachable", message: timeout ? "사이트가 8초 안에 응답하지 않았어요." : "사이트에 연결하지 못했어요. 주소를 확인해 주세요." };
  }

  const robotsOk = robots.status === 200 && !/<html[\s>]/i.test(robots.text.slice(0, 500));
  const robotsMissing = robots.status === 404 || robots.status === 410 || (robots.status === 200 && !robotsOk);
  const parsed = robotsOk ? parseRobots(robots.text) : null;
  const crawlers: Record<string, CrawlerState> | null = parsed ? Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, judge(parsed.groups, c.ua)])) : robotsMissing ? Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, "open" as const])) : null;

  const llmsOk = llms.status === 200 && !/<html[\s>]/i.test(llms.text.slice(0, 500)) && llms.text.trim().length > 0;
  const sitemapOk = sitemap.status === 200 && /<(urlset|sitemapindex)[\s>]/i.test(sitemap.text.slice(0, 5000));
  const sitemapListed = (parsed?.sitemaps.length ?? 0) > 0;

  const reading: Reading = {
    robots: robotsOk ? "found" : "none",
    robots_state: robotsOk ? "found" : robotsMissing ? "none" : "unreadable",
    status: robots.status,
    crawlers: robotsOk ? crawlers : null,
    sitemap: sitemapOk || sitemapListed,
    llms_txt: llmsOk,
    https: robots.finalHost === host || robots.status !== null, // https 로 먼저 요청해 응답을 받았다
  };
  const brand = findBrandByHost(host);
  const genrankLive = await lookup;
  const score = readiness(reading);
  // 단일 판정: 실시간 조회 → 저장본 → 판단 불가. 카테고리 비교와 모든 문구가 이 값을 쓴다.
  const savedBrand = brand ? { id: brand.id, slug: brand.slug, name: brand.name, categories: brand.categories.map((c) => ({ key: c.key, name: getCategory(c.key)?.name ?? c.key, rank: c.rank, total: c.total })) } : null;
  const verdict = decideVerdict(genrankLive, savedBrand, genrankBrandUrl);
  const cat = verdict.categories[0];
  const genrankReading = genrankLive.state === "found" && genrankLive.reading
    ? { score: readiness(genrankLive.reading), readAt: genrankLive.reading.read_at ?? null, source: "live" as const }
    : brand?.reading ? { score: readiness(brand.reading), readAt: brand.reading.read_at ?? (fmtReadRange(getDataset().meta.reading_measured) || null), source: "saved" as const } : null;
  const compare = opts.withGenrank === false
    ? { state: "unavailable" as const, rows: [], sample: null }
    : verdict.state === "unknown"
      ? { state: "unavailable" as const, message: "GenRank 조회가 되지 않아 같은 카테고리 비교를 하지 못했습니다. 아래 저장 표본 안의 위치만 보여 드립니다.", rows: [], sample: sampleStanding(score) }
      : await compareWithCategory({ score, youId: verdict.id, category: cat ? { key: cat.key, name: cat.name } : undefined });
  return {
    host,
    checkedAt: new Date().toISOString(),
    reading,
    perCrawler: AI_CRAWLERS.map((c) => ({ token: c.token, ua: c.ua, operator: c.operator, state: crawlers?.[c.token] ?? null })),
    robots: { status: robots.status, found: robotsOk, missing: robotsMissing, unreadable: !robotsOk && !robotsMissing, sitemaps: parsed?.sitemaps.slice(0, 5) ?? [] },
    llms: { status: llms.status, found: llmsOk, note: llms.status === 200 && !llmsOk ? "200 응답이지만 HTML 페이지(또는 빈 응답)라 llms.txt 로 보지 않았습니다" : undefined },
    sitemap: { status: sitemap.status, found: sitemapOk, listedInRobots: sitemapListed, note: sitemap.status === 200 && !sitemapOk ? "200 응답이지만 <urlset>/<sitemapindex> 가 없어 sitemap 으로 보지 않았습니다" : undefined },
    score: readiness(reading),
    stamps: stamps(reading),
    fixes: fixes(reading),
    genrank: brand ? { slug: brand.slug, name: brand.name, url: genrankBrandUrl(brand.slug), categories: brand.categories } : null,
    genrankLive,
    verdict,
    genrankReading,
    compare,
    cited: (() => {
      const c = findCited(host);
      return c ? { ...c, week: getStats()?.cited_sources?.week_start ?? null } : null;
    })(),
  };
}
