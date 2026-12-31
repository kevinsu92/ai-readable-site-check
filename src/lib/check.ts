import { AI_CRAWLERS, fixes, readiness, stamps, type Stamps } from "./readiness.ts";
import { checkGet } from "./outbound-cap.ts";
import { createGate, robotsGroups } from "./robots-gate.ts";
import { getFootnotes } from "./footnotes/data.ts";
import { doorRow, type DoorRow } from "./footnotes/own.ts";
import { previewFor, type Preview } from "./footnotes/preview.ts";
import { mineFor, type Mine } from "./footnotes/mine.ts";
import { lastWeek } from "./footnotes/move-data.ts";
import { allowedPaths, judge, looksHtml, parseRobots, robotsOutcome, type RobotsFetchOutcome } from "./robots-parse.ts";
import { validateLlms } from "./llms-validate.ts";
import { buildLlmsDraft, parseHome } from "./llms-draft.ts";
import { buildReport, type Report } from "./report.ts";
import { probeAgents, PROBE_AGENTS, simUa, type ProbeSummary } from "./ua-probe.ts";
import { extractBotView, judgeBotView, type BotView, type BotSuspicion } from "./bot-view.ts";
import { SITE_URL } from "./genrank.ts";
import { findBrandByHost, getCategory, getDataset } from "./data.ts";
import { decideVerdict, type Verdict } from "./verdict.ts";
import { fmtReadRange } from "./date.ts";
import { categoryLabel } from "./labels.ts";
import { findCited, getStats, type CitedDomain } from "./stats.ts";
import { genrankBrandUrl } from "./genrank.ts";
import { lookupDomain, type DomainLookup } from "./live.ts";
import { compareWithCategory, sampleStanding, type Compare } from "./compare.ts";
import type { CrawlerState, Reading } from "./types.ts";

export interface CheckResult {
  host: string;
  checkedAt: string;
  /** 저장해 둔 순위(dataset.json)의 측정 주. 저장본 순위를 보일 때만 쓴다. */
  savedWeek: string;
  reading: Reading;
  perCrawler: { token: string; ua: string; operator: string; state: CrawlerState | null; allowPaths: string[] }[];
  robots: { status: number | null; found: boolean; missing: boolean; unreadable: boolean; sitemaps: string[]; outcome: RobotsFetchOutcome; unread?: boolean; truncated: boolean; rfcNote?: string };
  llms: { status: number | null; found: boolean; exists: boolean; links: number; note?: string };
  portalBots: { label: string; state: CrawlerState | null }[];
  /** AI 출입 명부 한 줄: 첫 화면(/) 기준 AI별 문과, 표본 각주에 실린 적이 있는지 */
  doors?: DoorRow;
  preview?: Preview | null;
  /** 이번 주 표본 각주에 이 도메인이 실린 횟수 */
  mine?: Mine;
  /** 총평·항목 체크리스트·지금 할 일(화면은 이것만 쓴다) */
  report: Report;
  /** 홈페이지에서 읽은 값으로 만든 llms.txt 초안 */
  llmsDraft: { text: string; needsInput: boolean };
  /** 고친 파일을 만들 때 살릴 원문. 파일이 없으면 "", 읽지 못했거나 잘렸으면 null */
  robotsText: string | null;
  /** 허용된 AI 봇 이름으로 홈페이지를 요청한 응답. 생략·속도 제한이면 state 로 표시 */
  probe: ProbeSummary;
  /** 항목별 ‘원 응답 보기’: 상태 코드·콘텐츠 유형·최종 호스트·본문 앞부분(저장하지 않음) */
  raw: Record<"robots" | "llms" | "sitemap" | "home", { status: number | null; contentType: string; finalHost: string; snippet: string }>;
  /** AI 봇(GPTBot 시뮬레이션)이 JavaScript 없이 홈 HTML 에서 읽는 글자. 시뮬레이션을 끄면 skipped */
  botView: { state: "done"; status: number; view: BotView; judge: BotSuspicion } | { state: "skipped" | "unavailable"; status: number | null; note: string };
  sitemap: { status: number | null; found: boolean; listedInRobots: boolean; note?: string };
  score: number | null;
  stamps: Stamps;
  fixes: string[];
  genrank: { slug: string; name: string; url: string; categories: { key: string; rank: number; total: number; previous_rank: number | null }[] } | null;
  /** 입력 도메인을 GenRank API(/entities/search → /overview)로 조회한 결과. 키가 없거나 실패하면 state=unavailable + 사람 말 이유 */
  genrankLive: DomainLookup;
  /** 이 도메인이 GenRank 브랜드인지의 단일 판정(화면은 이 값만 읽는다) */
  verdict: Verdict;
  /** GenRank 가 읽은 같은 사이트의 점수(있으면) — 지금 직접 점검한 점수와 시점·방식이 다르다는 설명에 쓴다 */
  genrankReading: { score: number | null; readAt: string | null; source: "live" | "saved" } | null;
  /** 같은 카테고리 AI 추천 상위 10곳과의 준비도 비교(없으면 저장 표본 안의 위치만) */
  compare: Compare;
  /** GenRank 인용 출처 연결: 입력 도메인이 AI 답변에서 많이 인용된 상위 출처 목록에 있는가 */
  cited: { exact: CitedDomain | null; related: CitedDomain[]; listed: "all" | "closed-only"; week: string | null } | null;
}
export type CheckError = { error: "timeout" | "unreachable"; message: string };

/** 호스트(이미 parseDomain 통과)의 robots.txt·llms.txt·sitemap.xml 을 읽어 판정한다. 결과는 저장하지 않는다. */
export async function runCheck(host: string, opts: { withGenrank?: boolean; withProbe?: boolean; withBotView?: boolean } = {}): Promise<CheckResult | CheckError> {
  // GenRank 조회는 사이트 읽기와 동시에 시작한다(둘 다 네트워크 대기). 공유 카드(OG)는 조회를 생략한다.
  const lookup: Promise<DomainLookup> = opts.withGenrank === false ? Promise.resolve({ state: "unavailable", reason: "skipped" }) : lookupDomain(host).catch(() => ({ state: "unavailable", reason: "network", message: "GenRank에 연결하지 못했습니다." }));
  // robots.txt 를 먼저 읽고, 그것이 우리에게 허용한 경로만 요청한다.
  const get = checkGet(host);
  const robots = await get(host, "/robots.txt");
  if (robots.error === "robots") return { error: "unreachable", message: "이 주소가 넘겨 보내는 곳에 요청이 몰렸어요. 1분 뒤에 다시 시도해 주세요." };
  if (robots.error === "blocked" || robots.status === null) {
    const timeout = robots.error === "timeout";
    return { error: timeout ? "timeout" : "unreachable", message: timeout ? "사이트가 8초 안에 응답하지 않았어요." : "사이트에 연결하지 못했어요. 주소를 확인해 주세요." };
  }

  const gate = createGate(get);
  gate.seed(`https://${host}`, robots);
  const [llms, sitemap, home] = await Promise.all([gate.get(host, "/llms.txt"), gate.get(host, "/sitemap.xml"), gate.get(host, "/", { maxBytes: 200_000, totalMs: 6000 })]);
  const skipped = { llms: llms.error === "robots", sitemap: sitemap.error === "robots", home: home.error === "robots" };

  // robots.txt 처리는 RFC 9309 를 따른다: 2xx 파싱 · 4xx 는 아무 곳이나 접근 가능 · 5xx 는 전면 금지로 간주 · 우리 쪽 시간 초과는 판정 불가.
  const outcome: RobotsFetchOutcome = robots.status === 429 ? "unknown" : robots.status === 200 && looksHtml(robots.text) ? "unavailable" : robotsOutcome(robots.status, robots.error);
  const robotsOk = outcome === "ok";
  const robotsMissing = outcome === "unavailable";
  const robotsDenied = outcome === "unreachable";
  const parsed = robotsOk ? parseRobots(robots.text) : null;
  // 파일이 없는 것(404, 410, 대신 온 HTML)과 있는데 읽지 못한 것(401, 403, 넘어가기 반복)은 다르다.
  // 규칙 판정은 RFC 9309 대로 두되, 읽지 못한 쪽은 읽은 것처럼 말하지 않는다.
  const robotsUnread = robotsMissing && ![200, 404, 410].includes(robots.status ?? -1);
  const robotsSeen = robotsOk ? robots.text : robotsMissing && !robotsUnread ? "" : null;
  const allOf = (st: CrawlerState): Record<string, CrawlerState> => Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, st]));
  const crawlers: Record<string, CrawlerState> | null = parsed
    ? Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, judge(parsed.groups, c.ua)]))
    : robotsMissing ? allOf("open") : robotsDenied ? allOf("closed") : null;
  // 한국 포털·검색 봇 표시(점수에는 넣지 않는다)
  const portalBots = [{ label: "Yeti(네이버)", ua: "Yeti" }, { label: "Daumoa(다음)", ua: "Daumoa" }, { label: "Googlebot", ua: "Googlebot" }].map((b) => ({
    label: b.label, state: (robotsUnread ? null : parsed ? judge(parsed.groups, b.ua) : robotsMissing ? "open" : robotsDenied ? "closed" : null) as CrawlerState | null,
  }));

  const llmsCheck = validateLlms(llms.status, llms.text);
  const llmsOk = llmsCheck.valid;
  const sitemapOk = sitemap.status === 200 && /<(urlset|sitemapindex)[\s>]/i.test(sitemap.text.slice(0, 5000));
  const sitemapListed = (parsed?.sitemaps.length ?? 0) > 0;
  // 401, 403, 429, 5xx, 시간 초과는 '없음'이 아니라 '지금은 못 읽음'이다. robots.txt 를 못 읽어 요청하지 않은 파일도 같다.
  const noRules = robotsGroups(robots.status, robots.text) === null;
  const unreadable = (s: number | null) => s === null || s === 401 || s === 403 || s === 429 || s === 451 || s >= 500;
  const llmsUnread = !llmsCheck.exists && (skipped.llms ? noRules : unreadable(llms.status));
  const sitemapUnread = !sitemapOk && (skipped.sitemap ? noRules : unreadable(sitemap.status));

  // 선언(robots) 대 실제(UA별 응답): 이 서버가 시뮬레이션 UA 5개로 홈페이지를 1회씩 요청한다(헤더만 읽음, 24시간 캐시).
  const botViewP: Promise<CheckResult["botView"]> = (opts.withBotView ?? opts.withProbe) === false
    ? Promise.resolve({ state: "skipped" as const, status: null, note: "AI 봇 접속을 껐어요." })
    : gate.get(host, "/", { userAgent: simUa(PROBE_AGENTS.find((a) => a.token === "gptbot")!, SITE_URL), maxBytes: 200_000, totalMs: 6000 }, ["GPTBot"]).then((r): CheckResult["botView"] => {
        if (r.error === "robots") return { state: "skipped", status: null, note: "robots.txt가 GPTBot에게 홈페이지를 막아 두었거나 읽지 못해 요청하지 않았어요." };
        if (r.status === null) return { state: "unavailable", status: null, note: "홈페이지를 AI 봇 요청으로 읽지 못했어요." };
        if (r.status !== 200) return { state: "unavailable", status: r.status, note: `AI 봇 요청에 ${r.status} 응답 코드가 돌아와 본문을 읽지 못했어요.` };
        if (!/html|xml|text\//i.test(r.contentType) && r.contentType) return { state: "unavailable", status: r.status, note: "홈페이지가 HTML 이 아니라서 글자를 뽑지 않았어요." };
        const view = extractBotView(r.text);
        return { state: "done", status: r.status, view, judge: judgeBotView(view) };
      }, (): CheckResult["botView"] => ({ state: "unavailable", status: null, note: "홈페이지를 AI 봇 요청으로 읽지 못했어요." }));
  const probe: ProbeSummary = opts.withProbe === false
    ? { state: "skipped", rows: [] }
    : await probeAgents(host, SITE_URL, { gptbot: crawlers?.["gptbot"] ?? null, claudebot: crawlers?.["claudebot"] ?? null, "oai-searchbot": crawlers?.["oai-searchbot"] ?? null, perplexitybot: crawlers?.["perplexitybot"] ?? null }, (h, p, o, bots) => gate.get(h, p, o, bots));

  const botView = await botViewP;
  const half = outcome !== "unreachable"; // 5xx 는 크롤러에게도 닫힌 것으로 본다
  const reading: Reading = {
    robots: robotsOk || robotsDenied ? "found" : "none",
    robots_state: robotsOk || robotsDenied ? "found" : robotsMissing ? "none" : "unreadable",
    status: robots.status,
    crawlers: robotsOk || robotsDenied ? crawlers : null,
    sitemap: sitemapOk || sitemapListed,
    llms_txt: llmsOk,
    unread: { sitemap: half && sitemapUnread && !sitemapListed, llms: half && llmsUnread },
    https: true, // https 로 먼저 요청하고, 응답이 없으면 위에서 이미 돌려보냈다
  };
  const llmsDraft = buildLlmsDraft(host, home.status === 200 ? parseHome(home.text, host) : null, sitemapOk || sitemapListed);
  const homeOk = home.status !== null && home.status >= 200 && home.status < 300;
  const seenHome = botView.state === "done" ? botView.judge : homeOk && (!home.contentType || /html/i.test(home.contentType)) ? judgeBotView(extractBotView(home.text)) : null;
  // robots.txt 를 429 로 못 읽으면 아무것도 확인하지 못했으므로 점수를 매기지 않는다.
  const score = outcome === "unknown" ? null : readiness(reading);
  const report = buildReport({
    homeFailed: !skipped.home && !homeOk ? { status: home.status } : null, unjudged: robotsUnread && noRules, emptyHome: seenHome?.level === "empty",
    score, https: reading.https, robots: { status: robots.status, outcome, unread: robotsUnread }, sitemap: { found: sitemapOk, listedInRobots: sitemapListed, skipped: skipped.sitemap && !noRules, unread: sitemapUnread }, llms: { found: llmsOk, exists: llmsCheck.exists, skipped: skipped.llms && !noRules, unread: llmsUnread }, noRules,
    perCrawler: AI_CRAWLERS.map((c) => ({ token: c.token, ua: c.ua, state: crawlers?.[c.token] ?? null, allowPaths: parsed && crawlers?.[c.token] === "closed" ? allowedPaths(parsed.groups, c.ua) : [] })), probe,
  });
  const brand = findBrandByHost(host);
  const genrankLive = await lookup;
  // 단일 판정: 실시간 조회 → 저장본 → 판단 불가. 카테고리 비교와 모든 문구가 이 값을 쓴다.
  const savedBrand = brand ? { id: brand.id, slug: brand.slug, name: brand.name, categories: brand.categories.map((c) => ({ key: c.key, name: categoryLabel(getCategory(c.key)?.name), rank: c.rank, total: c.total })) } : null;
  const verdict = decideVerdict(genrankLive, savedBrand, genrankBrandUrl);
  const cat = verdict.categories[0];
  const genrankReading = genrankLive.state === "found" && genrankLive.reading
    ? { score: readiness(genrankLive.reading), readAt: genrankLive.reading.read_at ?? null, source: "live" as const }
    : brand?.reading ? { score: readiness(brand.reading), readAt: brand.reading.read_at ?? (fmtReadRange(getDataset().meta.reading_measured) || null), source: "saved" as const } : null;
  const compare = opts.withGenrank === false
    ? { state: "unavailable" as const, rows: [], sample: null }
    : verdict.state === "unknown"
      ? { state: "unavailable" as const, message: "GenRank 조회가 되지 않아 같은 카테고리 비교를 하지 못했습니다. 아래 저장 표본 안의 위치만 보여 드립니다.", rows: [], sample: sampleStanding(report.score) }
      : await compareWithCategory({ score: report.score, youId: verdict.id, category: cat ? { key: cat.key, name: cat.name } : undefined });
  return {
    host,
    checkedAt: new Date().toISOString(),
    savedWeek: getDataset().meta.week_start,
    reading,
    perCrawler: AI_CRAWLERS.map((c) => ({ token: c.token, ua: c.ua, operator: c.operator, state: crawlers?.[c.token] ?? null, allowPaths: parsed && crawlers?.[c.token] === "closed" ? allowedPaths(parsed.groups, c.ua).slice(0, 6) : [] })),
    robots: { status: robots.status, found: robotsOk, missing: robotsMissing, unreadable: !robotsOk && !robotsMissing && !robotsDenied, unread: robotsUnread, sitemaps: parsed?.sitemaps.slice(0, 5) ?? [], outcome, truncated: parsed?.truncated ?? false, rfcNote: robotsDenied ? "robots.txt 가 5xx 를 돌려줘 RFC 9309 에 따라 크롤러는 전면 금지로 간주합니다" : robots.status !== null && robots.status >= 400 && robots.status < 500 ? `robots.txt 가 ${robots.status} 를 돌려줘 RFC 9309 에 따라 접근 가능으로 간주합니다(서버가 실제로 막고 있는지는 아래 봇 요청 결과 참고)` : undefined },
    llms: { status: llms.status, found: llmsOk, exists: llmsCheck.exists, links: llmsCheck.links, note: llmsCheck.note },
    portalBots,
    probe,
    raw: Object.fromEntries((["robots", "llms", "sitemap", "home"] as const).map((k) => { const f = { robots, llms, sitemap, home }[k]; return [k, { status: f.status, contentType: f.contentType ?? "", finalHost: f.finalHost ?? "", snippet: (f.text ?? "").replace(/\s+/g, " ").slice(0, 300) }]; })) as CheckResult["raw"],
    botView,
    llmsDraft,
    robotsText: robotsOk && parsed?.truncated ? null : robotsSeen,
    report,
    doors: doorRow(getFootnotes(), host, robotsSeen),
    preview: previewFor(getFootnotes(), host, { categoryKey: cat?.key, robots: robotsSeen }),
    mine: { ...mineFor(getFootnotes(), host, { categoryKey: cat?.key, robots: robotsSeen }), move: lastWeek(host) },
    sitemap: { status: sitemap.status, found: sitemapOk, listedInRobots: sitemapListed, note: sitemap.status === 200 && !sitemapOk ? "200 응답이지만 <urlset>/<sitemapindex> 가 없어 sitemap 으로 보지 않았습니다" : undefined },
    score: report.score,
    // 요청하지 않은 파일은 '없음'이 아니라 '미확인' 도장이다.
    stamps: { ...stamps(reading), ...(robotsUnread && { robots: "unknown" as const }), ...((skipped.llms || llmsUnread) && { llms: "unknown" as const }), ...((skipped.sitemap || sitemapUnread) && !sitemapListed && { sitemap: "unknown" as const }) },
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
