import type { CrawlerState } from "./types";

interface Group { agents: string[]; rules: { allow: boolean; path: string }[] }

export function parseRobots(text: string): { groups: Group[]; sitemaps: string[] } {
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
  return { groups, sitemaps };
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
