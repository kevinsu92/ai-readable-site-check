import type { CrawlerState } from "./types.ts";

interface Group { agents: string[]; rules: { allow: boolean; path: string }[] }

/** RFC 9309 §2.5: 크롤러는 최소 500KiB 를 파싱해야 한다. 우리는 정확히 500KiB(512,000바이트)까지만 읽는다. */
export const MAX_PARSE_BYTES = 500 * 1024;

export function truncateForParse(text: string): { text: string; truncated: boolean } {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length <= MAX_PARSE_BYTES) return { text, truncated: false };
  return { text: new TextDecoder("utf-8").decode(bytes.slice(0, MAX_PARSE_BYTES)), truncated: true };
}

/**
 * RFC 9309 §2.3.1 robots.txt 요청 결과 처리:
 *  - 2xx → 파싱 · 4xx("unavailable") → 크롤러는 아무 곳이나 접근 가능 · 5xx 와 연결 실패("unreachable") → 전면 금지로 간주.
 * 단, 우리 쪽 시간 초과·연결 실패는 사이트의 응답이 아니므로 'unknown'(판정 불가)으로 따로 둔다.
 */
export type RobotsFetchOutcome = "ok" | "unavailable" | "unreachable" | "unknown";
export function robotsOutcome(status: number | null, error?: string): RobotsFetchOutcome {
  if (status === null) return error === "redirects" ? "unavailable" : "unknown";
  if (status >= 200 && status < 300) return "ok";
  if (status >= 300 && status < 400) return "unavailable"; // 리다이렉트 한도 초과 등
  if (status >= 400 && status < 500) return "unavailable";
  if (status >= 500) return "unreachable";
  return "unknown";
}

export const looksHtml = (text: string) => /<html[\s>]/i.test(text.slice(0, 500));

/** 응답에서 규칙으로 읽을 글. 4xx 와 HTML 응답은 규칙 없음(""), 읽지 못함(5xx, 429, 연결 실패)은 null. */
export const robotsText = (status: number | null, text: string): string | null =>
  status === 200 ? (looksHtml(text) ? "" : text) : status !== null && status >= 400 && status < 500 && status !== 429 ? "" : null;

// 남의 서버가 보낸 글이라 한 줄이 수십만 자일 수 있다. 정규식 `#.*$` 는 U+2028 이 섞인 긴 줄에서
// 길이의 제곱만큼 걸리므로 주석은 indexOf 로 자르고, 값은 무엇이든 한 번에 받는 [\s\S]* 를 쓴다.
const LINE_BREAK = /\r\n|\r|\n/; // RFC 9309: CR, LF, CRLF
export const robotsLines = (text: string): string[] => text.split(LINE_BREAK);
export function robotsField(raw: string): { key: string; value: string } | null {
  const hash = raw.indexOf("#");
  const m = (hash < 0 ? raw : raw.slice(0, hash)).trim().match(/^([A-Za-z-]+)\s*:([\s\S]*)$/);
  return m ? { key: m[1].toLowerCase(), value: m[2].trim() } : null;
}

export function parseRobots(input: string): { groups: Group[]; sitemaps: string[]; truncated: boolean } {
  const { text, truncated } = truncateForParse(input);
  const groups: Group[] = [];
  const sitemaps: string[] = [];
  let cur: Group | null = null;
  let lastWasAgent = false;
  for (const raw of robotsLines(text)) {
    const field = robotsField(raw);
    if (!field) continue;
    const { key: k, value: v } = field;
    if (k === "user-agent") {
      if (!cur || !lastWasAgent) {
        cur = { agents: [], rules: [] };
        groups.push(cur);
      }
      cur.agents.push(v.toLowerCase());
      lastWasAgent = true;
    } else if (k === "allow" || k === "disallow") {
      lastWasAgent = false;
      if (cur && v.length <= MAX_PATTERN) cur.rules.push({ allow: k === "allow", path: v }); // 비정상적으로 긴 규칙은 무시
    } else if (k === "sitemap") {
      if (v) sitemaps.push(v);
    } else lastWasAgent = false;
  }
  return { groups, sitemaps, truncated };
}

const MAX_PATTERN = 4096; // 이보다 긴 규칙은 비정상으로 보고 무시한다(처리 시간 상한)

/** `*`(임의 문자열)와 끝의 `$`(경로 끝)만 지원하는 글롭 매칭. `*` 사이 조각을 앞에서부터 차례로 찾는다.
 *  글자 하나씩 되돌아가는 방식은 `*aaa…b` 같은 규칙 수백 줄과 긴 경로에서 서버를 수십 초 멈췄다. */
function globMatch(pat: string, s: string): boolean {
  const anchored = pat.endsWith("$");
  const parts = (anchored ? pat.slice(0, -1) : pat).split("*");
  if (parts.length === 1) return anchored ? s === parts[0] : s.startsWith(parts[0]);
  if (!s.startsWith(parts[0])) return false;
  const end = anchored ? parts.pop()! : "";
  let i = parts[0].length;
  for (const p of parts.slice(1)) {
    const at = s.indexOf(p, i);
    if (at < 0) return false;
    i = at + p.length;
  }
  return !anchored || (s.length - end.length >= i && s.endsWith(end));
}

export function matches(pattern: string, path: string): number {
  // 반환: 일치 시 패턴 길이(우선순위), 아니면 -1. * 와 $ 지원.
  if (pattern === "" || pattern.length > MAX_PATTERN) return -1;
  return globMatch(pattern, path) ? pattern.length : -1;
}

/** 이 크롤러에게 적용되는 그룹에서 '/' 밖의 일부 경로를 허용(Allow)한 규칙의 경로들(홈이 막혀 있어도 여기만 열어 둔 경우를 구분해 보여 주기 위함) */
export function allowedPaths(groups: Group[], token: string): string[] {
  const t = token.toLowerCase();
  let g = groups.filter((x) => x.agents.includes(t));
  if (!g.length) g = groups.filter((x) => x.agents.includes("*"));
  const seen = new Set<string>();
  for (const r of g.flatMap((x) => x.rules)) if (r.allow && r.path !== "" && r.path !== "/") seen.add(r.path);
  return [...seen];
}

/** 이 크롤러가 해당 경로를 열어도 되는지. 가장 긴 규칙이 우선이고 길이가 같으면 허용(RFC 9309). */
export function pathAllowed(groups: Group[], token: string, path: string): boolean {
  const t = token.toLowerCase();
  let g = groups.filter((x) => x.agents.includes(t));
  if (!g.length) g = groups.filter((x) => x.agents.includes("*"));
  let best = { len: -1, allow: true };
  for (const r of g.flatMap((x) => x.rules)) {
    const len = matches(r.path, path);
    if (len > best.len || (len === best.len && r.allow)) best = { len, allow: r.allow };
  }
  return best.len < 0 || best.allow;
}

/** 크롤러 토큰 하나에 대한 '/' 접근 판정. open=전부 허용 · partial=일부 경로 차단 · closed='/' 차단 */
export function judge(groups: Group[], token: string): CrawlerState {
  const t = token.toLowerCase();
  let g = groups.filter((x) => x.agents.includes(t));
  if (!g.length) g = groups.filter((x) => x.agents.includes("*"));
  if (!g.length) return "open";
  const rules = g.flatMap((x) => x.rules);
  let best = { len: -1, allow: true };
  for (const r of rules) {
    const len = matches(r.path, "/");
    if (len > best.len || (len === best.len && r.allow)) best = { len, allow: r.allow };
  }
  if (best.len >= 0 && !best.allow) return "closed";
  // "/" 전체 차단은 위에서 이미 판정했다. 여기서는 일부 경로만 막는 경우를 partial 로 본다.
  return rules.some((r) => !r.allow && r.path !== "" && r.path !== "/") ? "partial" : "open";
}
