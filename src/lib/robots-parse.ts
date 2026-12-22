import type { CrawlerState } from "./types";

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

export function parseRobots(input: string): { groups: Group[]; sitemaps: string[]; truncated: boolean } {
  const { text, truncated } = truncateForParse(input);
  const groups: Group[] = [];
  const sitemaps: string[] = [];
  let cur: Group | null = null;
  let lastWasAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const k = m[1].toLowerCase();
    const v = m[2].trim();
    if (k === "user-agent") {
      if (!cur || !lastWasAgent) {
        cur = { agents: [], rules: [] };
        groups.push(cur);
      }
      cur.agents.push(v.toLowerCase());
      lastWasAgent = true;
    } else if (k === "allow" || k === "disallow") {
      lastWasAgent = false;
      if (cur) cur.rules.push({ allow: k === "allow", path: v });
    } else if (k === "sitemap") {
      if (v) sitemaps.push(v);
    } else lastWasAgent = false;
  }
  return { groups, sitemaps, truncated };
}

function matches(pattern: string, path: string): number {
  // 반환: 일치 시 패턴 길이(우선순위), 아니면 -1. * 와 $ 지원.
  if (pattern === "") return -1;
  const re = new RegExp("^" + pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
  return re.test(path) ? pattern.length : -1;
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
