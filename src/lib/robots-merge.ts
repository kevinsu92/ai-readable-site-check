// 지금 쓰는 robots.txt 를 살리고 바꿔야 하는 AI 봇의 묶음만 갈아 끼운다.
// 자기 묶음이 생긴 봇은 '*' 묶음을 더는 따르지 않으므로, 막아 두었던 경로를 새 묶음에 옮겨 적는다.
import { matches, parseRobots, pathAllowed } from "./robots-parse.ts";
import { AI_CRAWLERS } from "./readiness.ts";

export type MergeMode = "merged" | "new" | "append";
export interface Merged { text: string; mode: MergeMode; changed: string[]; added?: string; removed?: string[] }
export interface MergeOptions { sitemap?: string; contentSignal?: string }

interface Group { agents: { name: string; line: number }[]; rules: { line: number; allow: boolean; path: string }[]; delays: number[] }

const field = (line: string) => line.replace(/#.*$/, "").trim().match(/^([A-Za-z-]+)\s*:\s*(.*)$/);

function parseLines(lines: string[]): Group[] {
  const groups: Group[] = [];
  let cur: Group | null = null;
  let lastWasAgent = false;
  lines.forEach((line, i) => {
    const m = field(line);
    if (!m) return;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === "user-agent") {
      if (!cur || !lastWasAgent) groups.push((cur = { agents: [], rules: [], delays: [] }));
      cur.agents.push({ name: v.toLowerCase(), line: i });
      lastWasAgent = true;
      return;
    }
    lastWasAgent = false;
    if (cur && (k === "allow" || k === "disallow")) cur.rules.push({ line: i, allow: k === "allow", path: v });
    if (cur && k === "crawl-delay") cur.delays.push(i);
  });
  return groups;
}

/**
 * original: 지금 파일의 원문. 파일이 없으면 "", 읽지 못했으면 null(덧붙일 줄만 만든다).
 * desired: 크롤러 token → 홈(/)을 열지 여부. 여기 없는 봇은 건드리지 않는다.
 */
export function mergeRobots(original: string | null, desired: Record<string, boolean>, opts: MergeOptions = {}): Merged {
  const bots = AI_CRAWLERS.filter((c) => c.token in desired);
  if (original === null) {
    const text = bots.map((c) => `User-agent: ${c.ua}\n${desired[c.token] ? "Allow" : "Disallow"}: /\n`).join("\n");
    return { text, mode: "append", changed: bots.map((c) => c.ua) };
  }

  const lines = original.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const parsed = parseRobots(original).groups;
  const change = bots.filter((c) => pathAllowed(parsed, c.ua, "/") !== desired[c.token]);
  const groups = parseLines(lines);
  const drop = new Set<number>();
  const blocks: string[] = [];
  const targets = new Set(change.map((c) => c.ua.toLowerCase()));

  for (const c of change) {
    const name = c.ua.toLowerCase();
    let mine = groups.filter((g) => g.agents.some((a) => a.name === name));
    if (!mine.length) mine = groups.filter((g) => g.agents.some((a) => a.name === "*"));
    const block = [`User-agent: ${c.ua}`];
    if (desired[c.token]) {
      // 홈을 막는 줄만 빼고 나머지 경로 규칙은 그대로 옮긴다.
      const keep = (r: Group["rules"][number]) => r.path !== "" && (r.allow || matches(r.path, "/") < 0);
      let rules = mine.flatMap((g) => g.rules);
      // 통째로 막던 봇은 남길 금지 줄이 없다. 그대로 열면 '*' 가 막던 경로(/admin 등)까지 열리므로 이어받는다.
      if (!rules.some((r) => !r.allow && keep(r))) rules = [...rules, ...groups.filter((g) => g.agents.some((a) => a.name === "*")).flatMap((g) => g.rules)];
      for (const r of rules.filter(keep)) block.push(`${r.allow ? "Allow" : "Disallow"}: ${r.path}`);
      block.push("Allow: /");
    } else block.push("Disallow: /");
    for (const g of mine) for (const i of g.delays) block.push(lines[i].trim());
    blocks.push([...new Set(block)].join("\n"));
  }

  for (const g of groups) {
    const gone = g.agents.filter((a) => targets.has(a.name));
    gone.forEach((a) => drop.add(a.line));
    if (gone.length === g.agents.length) [...g.rules.map((r) => r.line), ...g.delays].forEach((i) => drop.add(i));
  }

  const insert = new Map<number, string>();
  if (opts.contentSignal && !/^\s*content-signal\s*:/im.test(original)) {
    const star = groups.find((g) => g.agents.some((a) => a.name === "*"));
    const line = `Content-Signal: ${opts.contentSignal}`;
    if (star) insert.set(star.agents[star.agents.length - 1].line, line);
    else blocks.push(`User-agent: *\n${line}\nAllow: /`);
  }

  const kept = lines.flatMap((l, i) => [...(drop.has(i) ? [] : [l]), ...(insert.has(i) ? [insert.get(i)!] : [])]);
  // 규칙 없이 끝나는 묶음 뒤에 새 User-agent 를 붙이면 한 묶음으로 읽히므로 빈 Disallow 로 닫는다.
  const last = groups[groups.length - 1];
  if (blocks.length && last && !last.rules.length && !last.agents.some((a) => drop.has(a.line))) kept.push("Disallow:");
  if (!original.trim() && !opts.contentSignal) blocks.push("User-agent: *\nAllow: /");
  if (opts.sitemap && !/^\s*sitemap\s*:/im.test(original)) blocks.push(`Sitemap: ${opts.sitemap}`);

  const text = [kept.join("\n").trim(), ...blocks].filter(Boolean).join("\n\n") + "\n";
  if (!original.trim()) return { text, mode: "new", changed: change.map((c) => c.ua) };
  const removed = lines.filter((l, i) => drop.has(i) && l.trim()).map((l) => l.trim());
  const added = [...insert.values(), ...blocks].join("\n\n");
  return { text, mode: "merged", changed: change.map((c) => c.ua), ...(added || removed.length ? { added, removed } : {}) };
}
