import fs from "node:fs";
import { kstDate } from "./date.ts";
import { TYPE_LABEL } from "./labels.ts";
import { tidyDeep } from "./prose.ts";
import path from "node:path";

// data/derived/stats.json (분석 담당 산출물)을 읽는다. 없거나 필드가 빠져도 화면이 깨지지 않게 모두 선택값으로 취급한다.
export interface Rate { n: number; k: number; rate: number; ci95: [number, number] }
export interface Stats {
  generated_at?: string;
  sample?: { overviews_collected?: number; brands_with_site?: number; probed_reachable?: number; categories?: number; categories_collected?: number; with_genrank_reading?: number; week_start?: string; direct_probe_dates?: string[]; genrank_reading_measured?: string[] };
  overall?: Record<string, Rate | number>;
  by_rank_band?: Record<string, Record<string, Rate | number>>;
  tests?: {
    top10_vs_rest_llms_txt?: { top10: Rate; rest: Rate };
    top10_vs_rest_sitemap?: { top10: Rate; rest: Rate };
    top10_vs_rest_any_core_closed?: { n_a: number; n_b: number; diff: number; p_two_sided: number };
  };
  server_blocked_genrankbot?: { name: string; host: string; status: number; best_rank?: number }[];
  closed_but_top10?: { name: string; host?: string; best_rank?: number }[];
  total_categories?: number;
  limitations?: string[];
  cited_sources?: CitedSources;
  ua_probe?: UaProbeStats;
}

/** stats.json 의 ua_probe: 선언(robots.txt) vs 실제(AI UA 홈 요청 응답) 실측 통계 */
export interface Cross { n: number; cells: Record<string, number>; declared_allow_actual_block: { n: number; k: number; rate: number; ci95?: [number, number] }; declared_block_actual_allow: { n: number; k: number; rate: number; ci95?: [number, number] }; agree: { n: number; k: number; rate: number; ci95?: [number, number] } }
export interface UaProbeStats {
  note?: string;
  method?: { measured_on?: string; uas?: string; requests?: string; classes?: string; declaration?: string; cross_modes?: string; sample_frame?: string };
  sample?: { domains_probed: number; top100_in_sample: number; stopped_429?: number };
  baseline_response?: Record<string, Rate>;
  ai_ua_response_rates?: Record<string, { blocked: Rate; undetermined: Rate }>;
  crosstab_all_sample?: { all?: Record<string, Cross>; baseline_allowed?: Record<string, Cross> };
  crosstab_top100_unweighted?: { baseline_allowed?: Record<string, Cross> };
  crosstab_top100_weighted_by_answers?: { baseline_allowed?: Record<string, Cross> };
  crosstab_top100_weighted_excluding_naver_family?: { baseline_allowed?: Record<string, Cross> };
  baseline_vs_ai_differs?: { all_sample?: Record<string, Rate>; top100?: Record<string, Rate> };
  reference_hasdata?: string;
  limitations?: string[];
}

export interface TypeAgg {
  domains: number; probed: number;
  robots_found: Rate; any_core_ai_crawler_closed_of_robots_found: Rate;
  llms_txt: Rate; sitemap_xml: Rate;
  citation_weighted?: { closed_core_share_of_probed?: number };
}
export interface CitedSources {
  note?: string;
  week_start?: string;
  top100_weighted?: {
    domains: number; probed: number;
    robots_found: Rate; any_core_ai_crawler_closed_of_robots_found: Rate;
    gptbot_closed: Rate; claudebot_closed: Rate; google_extended_closed: Rate; perplexitybot_closed: Rate;
    llms_txt: Rate; sitemap_xml: Rate;
    citation_weighted?: { closed_core_share_of_probed?: number };
  };
  by_type_top100?: Record<string, TypeAgg>;
  top_closed?: { host: string; type: string; responses: number; closed: string[] }[];
  top100_domains?: { domain: string; answers: number; type: string; robots_state: string; core_blocked: number; scope: Scope; checked_at: string }[];
  closed_core_share_excluding_naver?: NaverFree;
}
export interface NaverFree {
  family_definition?: string; excluded_domains?: number; method?: string;
  weighted: { share: number; domains: number; closed_domains: number; answers_closed: number; answers_total: number };
  unweighted: Rate;
}
export type Scope = "full" | "partial" | "none" | "unknown";
/** 인용 상위 도메인 한 곳 (화면용 정규화 형태) */
export interface CitedDomain {
  host: string; type: string; responses: number;
  closed: string[]; // 차단한 핵심 크롤러 토큰 (top_closed 에 있을 때만)
  scope: Scope; // full=핵심 4종 중 하나 이상 Disallow:/ · partial=일부 경로만 · none=robots 없음/차단 없음 · unknown=읽지 못함
  core_blocked: number; // 핵심 4종 중 차단 수
  robots_state?: string;
  probed_at?: string; // 직접 확인일 YYYY-MM-DD
}

let cache: Stats | null | undefined;
export function getStats(): Stats | null {
  if (cache !== undefined) return cache;
  const p = path.join(process.cwd(), "data", "derived", "stats.json");
  try {
    cache = fs.existsSync(p) ? tidyDeep(JSON.parse(fs.readFileSync(p, "utf8")) as Stats) : null;
  } catch {
    cache = null;
  }
  return cache;
}

const isRate = (x: unknown): x is Rate => !!x && typeof x === "object" && "rate" in x && "n" in x;
export const pct = (x: number) => `${Math.round(x * 1000) / 10}%`;
export const ci = (r: Rate) => `95% 신뢰구간 ${Math.round(r.ci95[0] * 100)}~${Math.round(r.ci95[1] * 100)}%`;

export interface ShownFinding { id: string; value: string; label: string; detail: string; basis: string }

/** dataset.findings 가 있으면 그것을, 없으면 stats.json 값으로 문장을 조립한다(숫자는 모두 데이터에서 온다). */
/** 가장 강한 발견: AI 가 많이 인용하는 사이트 중 AI 크롤러를 막은 비율 (stats.cited_sources) */
export function citedHook() {
  const c = getStats()?.cited_sources?.top100_weighted;
  if (!c) return null;
  const r = c.any_core_ai_crawler_closed_of_robots_found;
  return {
    domains: c.domains, robotsN: r.n, closed: r.k, rate: r.rate, ci: r.ci95,
    weighted: c.citation_weighted?.closed_core_share_of_probed,
    when: getStats()?.cited_sources?.week_start ?? getStats()?.sample?.week_start,
  };
}

/** 직접 확인(probe)을 마친 날(KST). 도메인별 확인 시각 중 가장 늦은 것을 우선 쓴다. */
export function probeDate(): string {
  const s = getStats();
  const ts = (s?.cited_sources?.top100_domains ?? []).map((d) => d.checked_at).filter(Boolean).sort();
  return kstDate(ts[ts.length - 1]) || (s?.sample?.direct_probe_dates ?? []).slice(-1)[0] || kstDate(s?.generated_at);
}

/** 발견마다 ‘무엇을 세었는지’ 한 줄 정의 (정의가 서로 다르므로 각 문장 옆에 같이 보여 준다) */
export const FINDING_DEF: Record<string, string> = {
  "cited-sources-closed": "막음 = robots.txt 에서 핵심 4종(GPTBot, ClaudeBot, Google-Extended, PerplexityBot) 중 하나 이상이 사이트 전체(Disallow: /)로 차단된 경우만 집계(전체 차단). 일부 경로만 제한한 곳은 제외.",
  "rank-vs-block": "막음 = GenRank가 읽은 robots.txt 에서 핵심 4종 중 하나라도 closed(차단)로 판독된 경우. 위 ‘사이트 전체 Disallow: /’ 집계와 정의가 다르다.",
  "llms-no-gap": "보유 = /llms.txt 와 /sitemap.xml 이 직접 확인에서 응답한 경우. 크롤러 차단 정의와 무관.",
  "server-block-top": "거절 = GenRank 수집봇이 사이트 서버에서 403 또는 연결 실패를 받은 경우(robots.txt 규칙과 무관).",
};

export function statsFindings(): ShownFinding[] {
  const s = getStats();
  if (!s) return [];
  const out: ShownFinding[] = [];
  const when = probeDate();
  const llms = s.overall?.llms_txt;
  if (isRate(llms))
    out.push({ id: "llms", value: pct(llms.rate), label: `의 사이트만 llms.txt 를 두었다 (${llms.n}곳 중 ${llms.k}곳)`, detail: "AI 답변에 오른 브랜드 사이트를 직접 열어 본 결과입니다.", basis: `n=${llms.n}, ${ci(llms)}, 측정 ${when}` });
  const t = s.tests?.top10_vs_rest_llms_txt;
  if (t)
    out.push({ id: "top10", value: `${pct(t.top10.rate)} vs ${pct(t.rest.rate)}`, label: "llms.txt 보유율: AI 추천 상위 10위 vs 나머지", detail: "순위가 높다고 AI를 위한 준비가 더 되어 있지는 않았습니다(표본이 작아 단정할 수 없음).", basis: `n=${t.top10.n}과 ${t.rest.n}, 측정 ${when}` });
  const b = s.overall?.genrank_bot_blocked_status;
  if (isRate(b))
    out.push({ id: "blocked", value: pct(b.rate), label: `의 사이트가 자동 접속에 403 등으로 응답했다 (${b.n}곳 중 ${b.k}곳)`, detail: (s.server_blocked_genrankbot ?? []).slice(0, 3).map((x) => x.name).join(", ") + " 등. 서버가 막으면 robots.txt 를 열어도 AI가 읽지 못할 수 있습니다.", basis: `n=${b.n}, ${ci(b)}, 측정 ${when}` });
  return out;
}

/**
 * 표본 규모를 한 줄로 — 홈·/about·README 가 모두 이 문장을 쓴다.
 * 조회(overview) → 사이트 저장 → 직접 확인, 그리고 인용 상위 100개 도메인 중 robots.txt 확인 수.
 */
export function sampleLine(categoryCount?: number, totalCategories = 561): string {
  const s = getStats();
  if (!s?.sample) return "";
  const a = s.sample;
  const top = s.cited_sources?.top100_weighted;
  const cats = categoryCount ?? a.categories_collected ?? a.categories;
  const parts = [`브랜드를 ${a.overviews_collected ?? "—"}곳 조회했고 사이트가 저장된 곳은 ${a.brands_with_site ?? "—"}곳, 직접 확인한 곳은 ${a.probed_reachable ?? "—"}곳`];
  if (top) parts.push(`인용 상위 ${top.domains}개 도메인 중 robots.txt 확인 ${top.robots_found.k}`);
  parts.push(`표본 브랜드가 있는 카테고리 ${cats ?? "—"}개(전체 ${s.total_categories ?? totalCategories}개 중)`);
  return parts.join(". ");
}

/** llms.txt 보유율 한 값: 직접 확인한 브랜드 사이트 기준 (overall.llms_txt). 다른 비율(순위 구간별·인용 도메인)은 이름을 붙여 따로 표기한다. */
export function llmsShare() {
  const r = getStats()?.overall?.llms_txt;
  return isRate(r) ? { rate: r.rate, k: r.k, n: r.n, ci: r.ci95 } : null;
}

/** 네이버 계열(naver.com·naver.net·nate.com·daum.net·kakao.com 및 하위)을 뺀 비율 — 분석 담당이 stats.json 에 구조화해 둔 값 */
export function naverFree(): NaverFree | null {
  return getStats()?.cited_sources?.closed_core_share_excluding_naver ?? null;
}

export const SCOPE_LABEL: Record<Scope, string> = { full: "전체 차단", partial: "일부 경로만 제한", none: "차단 없음", unknown: "확인 불가" };
export const SCOPE_ORDER: Scope[] = ["full", "partial", "none", "unknown"];

/** 인용 상위 도메인 100곳(정규화). top100_domains 가 없으면 차단 도메인 목록(top_closed)만으로 구성한다. */
export function citedDomains(): { list: CitedDomain[]; complete: boolean } {
  const c = getStats()?.cited_sources;
  if (!c) return { list: [], complete: false };
  const closedBy = new Map((c.top_closed ?? []).map((d) => [d.host, d.closed]));
  if (c.top100_domains?.length) {
    return {
      complete: true,
      list: c.top100_domains.map((d) => ({
        host: d.domain, type: d.type, responses: d.answers, scope: d.scope, core_blocked: d.core_blocked,
        closed: closedBy.get(d.domain) ?? [], robots_state: d.robots_state, probed_at: kstDate(d.checked_at),
      })),
    };
  }
  return { complete: false, list: (c.top_closed ?? []).map((d) => ({ host: d.host, type: d.type, responses: d.responses, closed: d.closed, scope: "full" as Scope, core_blocked: d.closed.length })) };
}

export function scopeCounts(list: CitedDomain[]): Record<Scope, number> {
  const c: Record<Scope, number> = { full: 0, partial: 0, none: 0, unknown: 0 };
  for (const d of list) c[d.scope]++;
  return c;
}

/** 입력 도메인이 인용 상위 도메인에 있는지 (정확히 같거나 하위 도메인 관계) */
export function findCited(host: string): { exact: CitedDomain | null; related: CitedDomain[]; listed: "all" | "closed-only" } | null {
  const { list, complete } = citedDomains();
  if (!getStats()?.cited_sources) return null;
  const bare = (x: string) => x.toLowerCase().replace(/^www\./, "");
  const h = bare(host);
  const exact = list.find((d) => bare(d.host) === h) ?? list.find((d) => h.endsWith("." + bare(d.host))) ?? null;
  const related = exact ? [] : list.filter((d) => bare(d.host).endsWith("." + h)).slice(0, 5);
  return { exact, related, listed: complete ? "all" : "closed-only" };
}

export { TYPE_LABEL } from "./labels.ts";
export const CORE_LABEL: Record<string, string> = { gptbot: "GPTBot", claudebot: "ClaudeBot", "google-extended": "Google-Extended", perplexitybot: "PerplexityBot" };

/** Wilson 95% 신뢰구간 */
export function wilson(k: number, n: number): [number, number] {
  if (!n) return [0, 1];
  const z = 1.96, p = k / n, d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}

// ---- UA 실측(선언 vs 실제) 화면용 값: 숫자는 모두 stats.json 에서 읽는다(화면 문구에 하드코딩하지 않는다) ----
export interface UaScope { label: string; blockActualAllow: { n: number; k: number; rate: number; ci?: [number, number] }; allowActualBlock: { n: number; k: number; rate: number; ci?: [number, number] }; cells?: Record<string, number> }
export interface UaView {
  measuredOn: string;
  domains: number;
  top100: number;
  differs: { all: Rate | null; top100: Rate | null }; // 기준 UA 와 AI UA 의 응답 분류가 다른 도메인
  scopes: UaScope[]; // 기준 UA 가 허용인 도메인의 쌍(봇 3종 합산)
  perBot: { token: string; blocked: Rate; undetermined: Rate }[];
  method: NonNullable<UaProbeStats["method"]>;
  limitations: string[];
  hasdata: string;
}
export function uaProbeView(): UaView | null {
  const u = getStats()?.ua_probe;
  if (!u?.crosstab_all_sample?.baseline_allowed?.pooled_3bots) return null;
  const mk = (label: string, c?: Cross): UaScope | null => c ? ({ label, blockActualAllow: { n: c.declared_block_actual_allow.n, k: c.declared_block_actual_allow.k, rate: c.declared_block_actual_allow.rate, ci: c.declared_block_actual_allow.ci95 }, allowActualBlock: { n: c.declared_allow_actual_block.n, k: c.declared_allow_actual_block.k, rate: c.declared_allow_actual_block.rate, ci: c.declared_allow_actual_block.ci95 }, cells: c.cells }) : null;
  const scopes = [
    mk("표본 전체", u.crosstab_all_sample.baseline_allowed.pooled_3bots),
    mk("인용 상위 100곳", u.crosstab_top100_unweighted?.baseline_allowed?.pooled_3bots),
    mk("인용 횟수 가중", u.crosstab_top100_weighted_by_answers?.baseline_allowed?.pooled_3bots),
    mk("인용 가중(네이버 계열 제외)", u.crosstab_top100_weighted_excluding_naver_family?.baseline_allowed?.pooled_3bots),
  ].filter((x): x is UaScope => !!x);
  const BOT: Record<string, string> = { gptbot: "GPTBot", claudebot: "ClaudeBot", perplexitybot: "PerplexityBot" };
  return {
    measuredOn: u.method?.measured_on ?? "", domains: u.sample?.domains_probed ?? 0, top100: u.sample?.top100_in_sample ?? 0,
    differs: { all: u.baseline_vs_ai_differs?.all_sample?.class_differs_any_ai_ua ?? null, top100: u.baseline_vs_ai_differs?.top100?.class_differs_any_ai_ua ?? null },
    scopes,
    perBot: Object.entries(u.ai_ua_response_rates ?? {}).map(([k, v]) => ({ token: BOT[k] ?? k, blocked: v.blocked, undetermined: v.undetermined })),
    method: u.method ?? {}, limitations: u.limitations ?? [], hasdata: u.reference_hasdata ?? "",
  };
}

/** 데이터 파일의 방법 문구에 섞인 개발자 용어를 사람 말로 바꿔 보여 준다 */
export function plainUa(t: string): string {
  return t
    .replace(/단일 UA\(GenRankReadinessResearch\/[\d.]+\)/g, "한 가지 식별 정보")
    .replace(/기준 UA/g, "일반 브라우저 요청")
    .replace(/AI UA/g, "AI 봇 요청")
    .replace(/UA당/g, "봇당")
    .replace(/UA별/g, "봇별")
    .replace(/UA만/g, "식별 정보만")
    .replace(/\bUA\b/g, "식별 정보")
    .replace(/User-Agent/gi, "식별 정보");
}
