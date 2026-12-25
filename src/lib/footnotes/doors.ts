// AI 출입 명부: 각주로 쓰인 주소를 그 AI의 검색용 봇에게 robots.txt 가 열어 두었는지 판정한다.
// 규칙을 '지금' 읽은 것이라 AI 가 글을 읽은 때와 다를 수 있고, 막혀 있는데 실린 것이 규칙 위반이라는 뜻은 아니다.
import { matches, parseRobots, pathAllowed } from "../robots-parse.ts";

export type Family = "claude" | "gpt" | "google" | "naver";
export const FAMILIES: Record<Family, { label: string; search: string[]; training?: string }> = {
  claude: { label: "Claude", search: ["Claude-SearchBot", "Claude-User"], training: "ClaudeBot" },
  gpt: { label: "GPT", search: ["OAI-SearchBot", "ChatGPT-User"], training: "GPTBot" },
  google: { label: "구글", search: ["Googlebot"], training: "Google-Extended" },
  naver: { label: "네이버", search: ["Yeti"] },
};

export function familyOf(modelId: string): Family | null {
  if (modelId.startsWith("anthropic/")) return "claude";
  if (modelId.startsWith("openai/")) return "gpt";
  if (modelId.startsWith("google/") || modelId === "serpapi/google-ai-overview") return "google";
  return modelId.startsWith("serpapi/naver") ? "naver" : null;
}

export type Excluded = "platform" | "reddit";
const under = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);
/** 명부에서 빼는 각주: AI 를 만든 회사 자신의 글, 그리고 제휴가 발표된 레딧. */
export function excludedReason(host: string, family: Family): Excluded | null {
  const h = host.toLowerCase();
  if (under(h, "reddit.com")) return "reddit";
  if (family === "naver" && under(h, "naver.com")) return "platform";
  if (family === "google" && (under(h, "google.com") || under(h, "youtube.com") || h === "youtu.be")) return "platform";
  return null;
}

/** 이 봇에게 path 를 막은 robots.txt 줄을 원문 그대로 돌려준다. 막지 않으면 null. */
export function findRule(text: string, bot: string, path: string): string | null {
  type G = { agents: string[]; lines: string[]; rules: { allow: boolean; path: string; raw: string }[] };
  const groups: G[] = [];
  let cur: G | null = null;
  let lastWasAgent = false;
  for (const line of text.split(/\r?\n/)) {
    const m = line.replace(/#.*$/, "").trim().match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "user-agent") {
      if (!cur || !lastWasAgent) groups.push((cur = { agents: [], lines: [], rules: [] }));
      cur.agents.push(v.toLowerCase());
      cur.lines.push(line.trim());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (cur && (k === "allow" || k === "disallow")) cur.rules.push({ allow: k === "allow", path: v, raw: line.trim() });
    }
  }
  const t = bot.toLowerCase();
  let mine = groups.filter((g) => g.agents.includes(t));
  const who = mine.length ? t : "*";
  if (!mine.length) mine = groups.filter((g) => g.agents.includes("*"));
  let best: { len: number; allow: boolean; raw: string; agent: string } | null = null;
  for (const g of mine) for (const r of g.rules) {
    const len = matches(r.path, path);
    if (len >= 0 && (!best || len > best.len || (len === best.len && r.allow))) {
      best = { len, allow: r.allow, raw: r.raw, agent: g.lines[g.agents.indexOf(who)] };
    }
  }
  return best && !best.allow ? `${best.agent}\n${best.raw}` : null;
}

/** robots.txt 에 이름을 적어 두고 이 경로를 열어 둔 봇(원문 표기). * 묶음은 넣지 않는다. */
export function namedAllowed(robots: string, path: string): string[] {
  const { groups } = parseRobots(robots);
  const written = [...robots.matchAll(/^[ \t]*user-agent[ \t]*:[ \t]*([^#\r\n]+)/gim)].map((m) => m[1].trim());
  return [...new Map(written.filter((a) => a !== "*").map((a) => [a.toLowerCase(), a])).values()].filter((a) => pathAllowed(groups, a, path));
}

export type Door = "shut" | "open" | "unknown";
export interface Judgement { door: Door; blockedBots: string[]; trainingBlocked: boolean; rule?: string; ruleBot?: string }

/** robots: 읽은 원문, 규칙 없음(4xx)이면 "", 읽지 못했으면 null. 검색 봇(search 의 첫 이름)이 금지면 shut. 사용자 요청 봇만 열려 있어도 검색에는 닫힌 것으로 본다. */
export function judgeDoor(robots: string | null, family: Family, path: string): Judgement {
  if (robots === null) return { door: "unknown", blockedBots: [], trainingBlocked: false };
  const { groups } = parseRobots(robots);
  const { search, training } = FAMILIES[family];
  const blockedBots = search.filter((b) => !pathAllowed(groups, b, path));
  const shut = blockedBots.includes(search[0]);
  const trainingBlocked = !!training && !pathAllowed(groups, training, path);
  return { door: shut ? "shut" : "open", blockedBots, trainingBlocked, ...(shut && { rule: findRule(robots, blockedBots[0], path) ?? undefined, ruleBot: blockedBots[0] }) };
}

export type Doors = Record<Family, Door>;
/** 답한 AI 와 상관없이 같은 경로를 네 계열 모두에 판정한다. */
export const judgeAll = (robots: string | null, path: string): Doors =>
  Object.fromEntries((Object.keys(FAMILIES) as Family[]).map((f) => [f, judgeDoor(robots, f, path).door])) as Doors;
