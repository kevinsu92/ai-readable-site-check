// 주마다 '막았는데 실림' 각주를 견준다. 달라진 것은 각주이고 robots.txt 는 한 번 읽은 것이다.
import type { Doors } from "./doors.ts";

export interface WeekCase { slug: string; text: string; modelId: string; url: string; domain: string; doors: Doors; rule?: string }
export interface Week { week: string; methodology: string; questions: number; answers: number; answersWithShut: number; cases: WeekCase[] }
export interface Page { url: string; domain: string; doors: Doors; modelIds: string[]; slug: string; text: string; streak: number }
export interface Issue { week: Week; pages: number; diff: { fresh: Page[]; kept: Page[]; gone: Page[] } | null }

const major = (v: string) => v.split(".")[0];
const nextWeek = (a: string, b: string) => Date.parse(b) - Date.parse(a) === 7 * 86400000;

function pagesOf(w: Week): Map<string, Page> {
  const m = new Map<string, Page>();
  for (const c of w.cases) {
    const p = m.get(c.url) ?? m.set(c.url, { url: c.url, domain: c.domain, doors: c.doors, modelIds: [], slug: c.slug, text: c.text, streak: 1 }).get(c.url)!;
    if (!p.modelIds.includes(c.modelId)) p.modelIds.push(c.modelId);
  }
  return m;
}

/** 오래된 주부터 받아 호(issue)를 만든다. 주를 건너뛰었거나 측정 방법의 큰 번호가 다르면 견주지 않는다. */
export function issues(weeks: Week[]): Issue[] {
  const sorted = [...weeks].sort((a, b) => a.week.localeCompare(b.week));
  let prev: { week: Week; pages: Map<string, Page> } | null = null;
  return sorted.map((week) => {
    const pages = pagesOf(week);
    let diff: Issue["diff"] = null;
    if (prev && nextWeek(prev.week.week, week.week) && major(prev.week.methodology) === major(week.methodology)) {
      const before = prev.pages;
      for (const p of pages.values()) p.streak = (before.get(p.url)?.streak ?? 0) + 1;
      const all = [...pages.values()];
      diff = { fresh: all.filter((p) => !before.has(p.url)), kept: all.filter((p) => before.has(p.url)).sort((a, b) => b.streak - a.streak), gone: [...before.values()].filter((p) => !pages.has(p.url)) };
    }
    prev = { week, pages };
    return { week, pages: pages.size, diff };
  });
}
