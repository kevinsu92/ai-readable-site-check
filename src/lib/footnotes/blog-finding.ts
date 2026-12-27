// 이번 주 각주에서 네이버 블로그가 어느 AI 의 답에 실렸는지 센다.
// 채팅형 AI(Claude, GPT, Gemini)에 하나라도 있으면 "0개"라고 말할 수 없으므로 null 을 돌려준다.
import type { Footnotes } from "./summary.ts";

export interface BlogWeek { week: string; chatAnswers: number; chat: number; search: number; platforms?: Record<string, Partial<Record<string, number>>> }

/** 가장 최근 주부터 거꾸로, 채팅형 AI 가 블로그를 한 번도 달지 않은 주를 이어서 센다. */
export function streak(weeks: BlogWeek[], latest: string): BlogWeek[] {
  const out: BlogWeek[] = [];
  for (const w of [...weeks].filter((w) => w.week <= latest).sort((a, b) => b.week.localeCompare(a.week))) {
    const gap = out.length ? Date.parse(out[0].week) - Date.parse(w.week) : 0;
    if (w.chat || (out.length ? gap !== 7 * 86_400_000 : w.week !== latest)) break;
    out.unshift(w);
  }
  return out;
}

const BLOG = new Set(["blog.naver.com", "m.blog.naver.com"]);
export interface BlogFinding {
  week: string;
  chatAnswers: number;
  /** 검색창 AI(구글 AI 개요, 네이버)가 단 블로그 각주 수 */
  searchCites: number;
  models: { name: string; blog: number; total: number }[];
  questions: { slug: string; text: string }[];
}

export function blogFinding(d: Footnotes): BlogFinding | null {
  const root = d.hosts["blog.naver.com"]?.root;
  if (root?.claude !== "shut" || root?.gpt !== "shut") return null;
  const models = new Map<string, { name: string; blog: number; total: number }>();
  const asked: { slug: string; text: string; n: number }[] = [];
  let chatAnswers = 0, chatCites = 0, searchCites = 0;
  for (const s of d.sheets) {
    let here = 0;
    for (const a of s.answers) {
      const search = a.modelId.startsWith("serpapi/");
      const n = a.footnotes.filter((f) => BLOG.has(f.domain)).length;
      const m = models.get(a.modelId) ?? { name: d.models[a.modelId] ?? a.modelId, blog: 0, total: 0 };
      models.set(a.modelId, { name: m.name, blog: m.blog + n, total: m.total + a.footnotes.length });
      if (search) { searchCites += n; here += n; } else { chatAnswers++; chatCites += n; }
    }
    if (here) asked.push({ slug: s.slug, text: s.text, n: here });
  }
  if (!chatAnswers || chatCites || !searchCites) return null;
  return { week: d.weekStart, chatAnswers, searchCites, models: [...models.values()].sort((a, b) => a.blog - b.blog || a.name.localeCompare(b.name)), questions: asked.sort((a, b) => b.n - a.n).slice(0, 5).map(({ slug, text }) => ({ slug, text })) };
}
