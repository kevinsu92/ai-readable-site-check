// 블로그 칸에 덧붙이는 값: 이번 주에 블로그 각주를 단 블로그가 몇 곳이고 그중 한 번만 달린 곳이 몇 곳인지, 유튜브가 채팅형 AI 에 몇 번 달렸는지.
import type { Footnotes } from "./summary.ts";
import type { BlogWeek } from "./blog-finding.ts";

export function blogAuthors(d: Footnotes): { authors: number; once: number } {
  const n = new Map<string, number>();
  for (const s of d.sheets) for (const a of s.answers) for (const f of a.footnotes) {
    if (!/(^|\.)blog\.naver\.com$/.test(f.domain) || !URL.canParse(f.url)) continue;
    const u = new URL(f.url);
    const id = u.searchParams.get("blogId") ?? u.pathname.split("/")[1];
    if (id && !id.includes(".")) n.set(id, (n.get(id) ?? 0) + 1);
  }
  return { authors: n.size, once: [...n.values()].filter((v) => v === 1).length };
}

const CHAT = [["anthropic/claude-haiku-5.5", "Claude"], ["openai/gpt-6-luna", "GPT"], ["google/gemini-3.5-flash-lite", "Gemini"]] as const;
export const youtubeChat = (weeks: BlogWeek[]) => CHAT.map(([id, name]) => ({ name, n: weeks.reduce((s, w) => s + (w.platforms?.youtube?.[id] ?? 0), 0) }));
