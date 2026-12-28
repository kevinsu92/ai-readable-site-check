import type { CrawlerState, Reading } from "./types.ts";

/** 점검·생성기·표에서 쓰는 AI 크롤러 (GenRank crawlers 키와 같은 소문자 토큰) */
export type CrawlerKind = "train" | "search" | "user"; // 학습용 · 검색(AI 답변 근거) · 사용자 요청 시 열람
export const AI_CRAWLERS: { token: string; ua: string; operator: string; purpose: string; kind: CrawlerKind }[] = [
  { token: "gptbot", ua: "GPTBot", operator: "OpenAI", purpose: "학습", kind: "train" },
  { token: "oai-searchbot", ua: "OAI-SearchBot", operator: "OpenAI", purpose: "ChatGPT 검색", kind: "search" },
  { token: "chatgpt-user", ua: "ChatGPT-User", operator: "OpenAI", purpose: "사용자 요청 시 열람", kind: "user" },
  { token: "claudebot", ua: "ClaudeBot", operator: "Anthropic", purpose: "학습", kind: "train" },
  { token: "claude-searchbot", ua: "Claude-SearchBot", operator: "Anthropic", purpose: "Claude 검색", kind: "search" },
  { token: "google-extended", ua: "Google-Extended", operator: "Google", purpose: "Gemini 학습과 근거", kind: "train" },
  { token: "perplexitybot", ua: "PerplexityBot", operator: "Perplexity", purpose: "검색", kind: "search" },
  { token: "ccbot", ua: "CCBot", operator: "Common Crawl", purpose: "공개 웹 크롤", kind: "train" },
  { token: "bytespider", ua: "Bytespider", operator: "ByteDance", purpose: "학습", kind: "train" },
];

export const CRAWLER_LABEL: Record<CrawlerState, string> = { open: "허용", partial: "일부", closed: "차단" };

export type RobotsState = "found" | "none" | "unreadable";

/** robots.txt 상태의 단일 기준. 데이터의 robots_state 가 있으면 그것을, 없으면(구형·샘플) 필드로 추정한다. */
export function robotsState(r: Reading): RobotsState {
  if (r.robots_state) return r.robots_state;
  const found = r.robots === true || r.robots === "found";
  if (found) return r.crawlers ? "found" : "unreadable";
  if (typeof r.status === "number" && r.status >= 400 && r.status !== 404 && r.status !== 410) return "unreadable";
  return "none";
}
export const robotsFound = (r: Reading | null) => !!r && robotsState(r) === "found";
export const robotsUnreadable = (r: Reading | null) => !!r && robotsState(r) === "unreadable";

/** 크롤러 하나의 유효 상태: found → 규칙대로 · none(robots.txt 없음) → 허용 · unreadable → null(미확인) */
export function crawlerStateOf(r: Reading | null, token: string): CrawlerState | null {
  if (!r) return null;
  const st = robotsState(r);
  if (st === "none") return "open";
  if (st === "unreadable") return null;
  return r.crawlers?.[token] ?? null;
}

export function crawlerCounts(r: Reading | null) {
  const c = { open: 0, partial: 0, closed: 0, unknown: 0 };
  for (const { token } of AI_CRAWLERS) {
    const s = crawlerStateOf(r, token);
    if (s) c[s]++;
    else c.unknown++;
  }
  return c;
}

/**
 * 준비도 0~100 — 이 앱이 GenRank 공개 값(reading)으로 계산한 파생 지표이며 GenRank.com 의 점수가 아니다.
 * robots.txt 20 + AI 크롤러 개방 40 + sitemap 15 + llms.txt 15 + https 10.
 * robots.txt 가 없으면(404) 기본 허용으로 크롤러 40 만점(대신 robots 20 없음). 판독 불가(403 등)면 크롤러 항목은 절반.
 * 읽지 못한 sitemap 과 llms.txt(429·403·시간 초과)는 없다고 보지 않고 절반만 센다.
 */
export function readiness(r: Reading | null): number | null {
  if (!r) return null;
  const n = AI_CRAWLERS.length;
  const c = crawlerCounts(r); // none → 전부 허용(40), unreadable → 전부 미확인(절반 20)
  const crawl = ((c.open + c.partial * 0.5 + c.unknown * 0.5) / n) * 40;
  return Math.round((robotsFound(r) ? 20 : 0) + crawl + (r.sitemap ? 15 : r.unread?.sitemap ? 7.5 : 0) + (r.llms_txt ? 15 : r.unread?.llms ? 7.5 : 0) + (r.https ? 10 : 0));
}

export type Grade = "good" | "fair" | "poor" | "none";
export function grade(score: number | null): Grade {
  if (score === null) return "none";
  return score >= 80 ? "good" : score >= 55 ? "fair" : "poor";
}
export const GRADE_LABEL: Record<Grade, string> = { good: "잘 읽힘", fair: "보통", poor: "막혀 있음", none: "측정 전" };

/** 배지 옆 글자. '막혀 있음'은 실제로 막은 크롤러가 있을 때만 쓰고, 아니면 점수가 낮은 이유를 적는다. */
export function scoreLabel(score: number | null, r: Reading | null): string {
  const g = grade(score);
  if (g !== "poor" || crawlerCounts(r).closed > 0) return GRADE_LABEL[g];
  return r && (!r.sitemap || !r.llms_txt || !robotsFound(r)) ? "파일 없음" : "준비 부족";
}

/** 막은 곳 없이 점수가 낮을 때 문장에 넣는, 빠진 파일 이름 */
export function missingFiles(r: Reading): string[] {
  return [!robotsFound(r) && !robotsUnreadable(r) && "robots.txt", !r.sitemap && "sitemap", !r.llms_txt && "llms.txt"].filter((x): x is string => !!x);
}

/** "a", "a과 b", "a와 b, c" 꼴. sitemap 뒤에는 '과', robots.txt 뒤에는 '와'. */
export const joinFiles = ([a, ...rest]: string[]) => (rest.length ? `${a}${a === "sitemap" ? "과" : "와"} ${rest.join(", ")}` : (a ?? ""));

/** 도장 3칸: robots(AI 크롤러 허용 여부) · sitemap · llms.txt */
export type StampState = "ok" | "partial" | "denied" | "blank" | "unknown";
export interface Stamps { robots: StampState; sitemap: StampState; llms: StampState }
export function stamps(r: Reading | null): Stamps {
  if (!r) return { robots: "unknown", sitemap: "unknown", llms: "unknown" };
  const st = robotsState(r);
  let robots: StampState;
  if (st === "unreadable") robots = "unknown";
  else {
    const c = crawlerCounts(r); // none → 전부 허용 → ok
    robots = c.closed >= Math.ceil(AI_CRAWLERS.length / 2) ? "denied" : c.closed + c.partial > 0 ? "partial" : "ok";
  }
  return { robots, sitemap: r.sitemap ? "ok" : r.unread?.sitemap ? "unknown" : "blank", llms: r.llms_txt ? "ok" : r.unread?.llms ? "unknown" : "blank" };
}
/** 도장이 '찍힌' 개수 0~3 (차트 y축). partial 은 0.5 가 아니라 찍힘으로 세지 않는다. */
export const stampCount = (s: Stamps) => [s.robots, s.sitemap, s.llms].filter((x) => x === "ok").length;

export function fixes(r: Reading | null): string[] {
  if (!r) return [];
  const out: string[] = [];
  if (!r.https) out.push("https 로 접속되도록 바꾸세요.");
  const noFile = r.status == null || [200, 404, 410].includes(r.status);
  if (!robotsFound(r) && !robotsUnreadable(r)) out.push(noFile ? "robots.txt 가 없습니다. 만들어 AI 크롤러 정책을 명시하세요." : `robots.txt 요청에 ${r.status} 응답이 왔어요. 서버가 자동 요청을 거절하는지 확인하세요.`);
  if (robotsUnreadable(r)) out.push("robots.txt 를 읽지 못했거나 없습니다(접근 거부나 오류도 여기에 들어가요). 크롤러가 받는 응답을 확인하세요.");
  const closed = AI_CRAWLERS.filter((c) => crawlerStateOf(r, c.token) === "closed").map((c) => c.ua);
  if (closed.length) out.push(`AI 크롤러 ${closed.length}종이 막혀 있어요(${closed.join(", ")}). 의도한 것이 아니라면 허용해 주세요.`);
  if (!r.sitemap && !r.unread?.sitemap) out.push("sitemap.xml 을 추가하세요.");
  if (!r.llms_txt && !r.unread?.llms) out.push("llms.txt 를 추가해 AI 가 읽을 핵심 페이지를 안내하세요.");
  return out;
}
