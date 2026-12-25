// 각주 건물: 한 주의 모든 각주 주소를 창 하나씩으로 놓고, 어느 AI 가 실었든 네 검색 봇의 규칙에 똑같이 대 본다.
// 'AI 가 막힌 글을 읽었다'를 세는 값이 아니다. 그 값(답한 AI 에게 닫힌 각주)은 summary.ts 가 센다.
import { familyOf, FAMILIES, findRule, judgeAll, type Door, type Family } from "./doors.ts";
import { parseRobots, pathAllowed } from "../robots-parse.ts";

export const VISITORS: Family[] = ["google", "naver", "gpt", "claude"];
/** 방문객마다 같은 창을 견주려고, 방문객을 만든 회사의 글과 레딧은 모두에게서 뺀다. */
const LEFT_OUT = ["google.com", "youtube.com", "youtu.be", "naver.com", "reddit.com"];
export const leftOut = (host: string) => LEFT_OUT.some((d) => host === d || host.endsWith(`.${d}`));

export interface RawQuestion { category: string; slug: string; data: { week_start: string; question: { text: string }; responses: { model_id: string; citations?: { url: string }[] }[] } }
export type Robots = Record<string, { text: string | null }>;

export const citeUrls = (r: { citations?: { url: string }[] }) => [...new Set((r.citations ?? []).map((c) => c.url))].filter((u) => URL.canParse(u) && /^https?:$/.test(new URL(u).protocol));

export interface CardWeek { week: string; who: Family[] }
export interface Shut { rules: Partial<Record<Family, string>>; slug: string; question: string; weeks: CardWeek[] }
export interface Win { domain: string; doors: Record<Family, Door>; shut?: Shut; /** 앞 주에도 각주였던 주소 */ prev?: true }
export interface Floor { key: string; name: string; windows: Win[] }
export interface Building {
  week: string; readOn: string; total: number;
  shut: Record<Family, number>; unknown: number; openAll: number; shutAll: number;
  /** 닫힌 창(누구에게든) 가운데 많이 몰린 세 사이트가 차지하는 수 */
  anyShut: number; topThree: number;
  floors: Floor[];
}

const bare = (h: string) => h.replace(/^www\./, "");

/** weeks 는 오래된 주부터. 마지막 주로 건물을 짓고 앞 주들은 대출 카드에만 쓴다. */
export function building(weeks: RawQuestion[][], robots: Robots, names: Map<string, string>, readOn: string): Building {
  const last = weeks[weeks.length - 1];
  const history = new Map<string, Map<string, Set<Family>>>();
  for (const list of weeks) for (const q of list) for (const r of q.data.responses) {
    const family = familyOf(r.model_id);
    if (!family) continue;
    for (const url of citeUrls(r)) {
      const w = history.get(url) ?? history.set(url, new Map()).get(url)!;
      (w.get(q.data.week_start) ?? w.set(q.data.week_start, new Set()).get(q.data.week_start)!).add(family);
    }
  }
  const before = new Set((weeks.at(-2) ?? []).flatMap((q) => q.data.responses.flatMap((r) => citeUrls(r).map(sameUrl))));
  const floors = new Map<string, Floor>();
  const seen = new Set<string>();
  for (const q of last) {
    const floor = floors.get(q.category) ?? floors.set(q.category, { key: q.category, name: names.get(q.category) ?? q.category, windows: [] }).get(q.category)!;
    for (const r of q.data.responses) for (const url of citeUrls(r)) {
      const u = new URL(url);
      if (seen.has(url) || leftOut(u.hostname)) continue;
      seen.add(url);
      const text = robots[u.origin]?.text ?? null;
      const path = u.pathname + u.search;
      const doors = judgeAll(text, path);
      const win: Win = { domain: bare(u.hostname), doors };
      const closed = VISITORS.filter((f) => doors[f] === "shut");
      if (closed.length && text !== null) {
        const { groups } = parseRobots(text);
        const rules = Object.fromEntries(closed.map((f) => [f, findRule(text, FAMILIES[f].search.find((b) => !pathAllowed(groups, b, path))!, path) ?? ""]));
        win.shut = { rules, slug: q.slug, question: q.data.question.text, weeks: weeks.map((list) => list[0].data.week_start).map((week) => ({ week, who: VISITORS.filter((f) => history.get(url)?.get(week)?.has(f)) })) };
      }
      if (before.has(sameUrl(url))) win.prev = true;
      floor.windows.push(win);
    }
  }
  const all = [...floors.values()].flatMap((f) => f.windows);
  const byDomain = new Map<string, number>();
  for (const w of all) if (w.shut) byDomain.set(w.domain, (byDomain.get(w.domain) ?? 0) + 1);
  return {
    week: last[0].data.week_start, readOn, total: all.length,
    shut: Object.fromEntries(VISITORS.map((f) => [f, all.filter((w) => w.doors[f] === "shut").length])) as Record<Family, number>,
    unknown: all.filter((w) => VISITORS.some((f) => w.doors[f] === "unknown")).length,
    openAll: all.filter((w) => VISITORS.every((f) => w.doors[f] === "open")).length,
    shutAll: all.filter((w) => VISITORS.every((f) => w.doors[f] === "shut")).length,
    anyShut: all.filter((w) => w.shut).length,
    topThree: [...byDomain.values()].sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0),
    floors: [...floors.values()],
  };
}

/** 견줄 때만 쓰는 주소 정리: www, 추적 매개변수, 끝의 빗금을 뗀다. */
export function sameUrl(url: string): string {
  const u = new URL(url);
  for (const k of [...u.searchParams.keys()]) if (/^(utm_.*|t|tr)$/.test(k)) u.searchParams.delete(k);
  return `${bare(u.hostname)}${u.pathname.replace(/\/+$/, "")}${u.search}`;
}

/** 같은 질문, 같은 AI 에서 이번 주 각주 가운데 지난주에도 있던 주소. 두 주 모두 각주가 있는 답만 센다. */
export function retention(before: RawQuestion[], after: RawQuestion[]) {
  const key = (slug: string, model: string) => `${slug}|${model.split("/")[0]}|${model.replace(/[-.\d]+$/, "")}`;
  const old = new Map(before.flatMap((q) => q.data.responses.map((r) => [key(q.slug, r.model_id), new Set(citeUrls(r).map(sameUrl))] as const)));
  let kept = 0, total = 0;
  for (const q of after) for (const r of q.data.responses) {
    const prev = old.get(key(q.slug, r.model_id));
    const now = new Set(citeUrls(r).map(sameUrl));
    if (!prev?.size || !now.size) continue;
    total += now.size;
    for (const u of now) if (prev.has(u)) kept++;
  }
  return { from: before[0].data.week_start, to: after[0].data.week_start, kept, total };
}
