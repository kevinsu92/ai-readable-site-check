// AI 답이 맨 앞에 부른 이름(GenRank 가 답에서 뽑아 1위로 적은 것)만 본다. 답의 글은 저장하지 않는다.
// same: 두 AI 넘게 각주로 단 글 하나를 두고 1위가 갈렸는지. firsts: 같은 질문, 같은 AI 의 1위가 주마다 같았는지.
import { urlKey } from "./question-weeks.ts";

export interface PickRaw {
  slug: string;
  data: {
    week_start: string;
    question: { text: string };
    models?: { model_id: string; name: string }[];
    responses: { model_id: string; entities?: { id: string; name: string; rank: number | null }[]; citations?: { url: string; title?: string }[] }[];
  };
}
export interface Pick { ai: string; name: string }
export interface SameItem { slug: string; question: string; url: string; title: string; host: string; picks: Pick[]; split: boolean }
export interface Same { week: string; articles: number; split: number; items: SameItem[] }
/** names 는 그 질문에서 1위에 오른 이름들, cells[AI][주] 는 names 의 번호. 1위가 없던 답은 null. */
export interface FirstQuestion { slug: string; question: string; ais: string[]; names: string[]; cells: (number | null)[][] }
export interface Firsts { weeks: string[]; pairs: number; stayed: number; runs: number; steady: number; questions: FirstQuestion[] }

type Response = PickRaw["data"]["responses"][number];
export function firstOf(r: Response) {
  const ranked = (r.entities ?? []).filter((e) => typeof e.rank === "number");
  return ranked.length ? ranked.reduce((a, b) => (b.rank! < a.rank! ? b : a)) : null;
}
const clean = (t = "") => t.replace(/[\u25A0\u25A1\uFFFD]|\p{Co}/gu, "").replace(/\s+/g, " ").trim();
const hostOf = (u: string) => new URL(u).hostname.replace(/^(www|m)\./, "");
const namesOf = (q: PickRaw) => new Map((q.data.models ?? []).map((m) => [m.model_id, m.name]));

export function same(list: PickRaw[]): Same {
  const out: Same = { week: list[0]?.data.week_start ?? "", articles: 0, split: 0, items: [] };
  for (const q of list) {
    const ai = namesOf(q);
    const pages = new Map<string, { url: string; title: string; picks: Map<string, { id: string; name: string }> }>();
    for (const r of q.data.responses) {
      const first = firstOf(r);
      if (!first) continue;
      for (const c of r.citations ?? []) {
        const key = urlKey(c.url);
        if (!key) continue;
        const e = pages.get(key) ?? { url: c.url, title: "", picks: new Map() };
        e.title ||= clean(c.title);
        e.picks.set(ai.get(r.model_id) ?? r.model_id, first);
        pages.set(key, e);
      }
    }
    for (const e of pages.values()) {
      if (e.picks.size < 2) continue;
      const split = new Set([...e.picks.values()].map((p) => p.id)).size > 1;
      out.articles++;
      if (split) out.split++;
      out.items.push({ slug: q.slug, question: q.data.question.text, url: e.url, title: e.title, host: hostOf(e.url), picks: [...e.picks].map(([a, p]) => ({ ai: a, name: p.name })), split });
    }
  }
  return out;
}

/** 여러 주의 1위. 주는 오래된 것부터 받는다. */
export function firsts(lists: PickRaw[][]): Firsts {
  const last = lists.at(-1) ?? [];
  const out: Firsts = { weeks: lists.map((l) => l[0].data.week_start), pairs: 0, stayed: 0, runs: 0, steady: 0, questions: [] };
  for (const q of last) {
    const weeks = lists.map((l) => l.find((x) => x.slug === q.slug));
    const ids: string[] = [], names: string[] = [];
    const at = (e: { id: string; name: string }) => {
      const i = ids.indexOf(e.id);
      if (i >= 0) return i;
      names.push(e.name);
      return ids.push(e.id) - 1;
    };
    const ai = namesOf(q);
    const cells = q.data.responses.map((r) => weeks.map((w) => {
      const same = w?.data.responses.find((x) => x.model_id === r.model_id);
      const first = same && firstOf(same);
      return first ? at(first) : null;
    }));
    for (const row of cells) {
      for (let i = 1; i < row.length; i++) if (row[i] !== null && row[i - 1] !== null) { out.pairs++; if (row[i] === row[i - 1]) out.stayed++; }
      if (row.every((c) => c !== null)) { out.runs++; if (new Set(row).size === 1) out.steady++; }
    }
    out.questions.push({ slug: q.slug, question: q.data.question.text, ais: q.data.responses.map((r) => ai.get(r.model_id) ?? r.model_id), names, cells });
  }
  return out;
}

/** 질문 하나에서 고른 이름이 1위였던 횟수와 1위가 있던 답의 수 */
export function tally(q: FirstQuestion, name: number) {
  const all = q.cells.flat().filter((c) => c !== null);
  return { hit: all.filter((c) => c === name).length, total: all.length };
}

/** 글 이름으로 내보일 만한 제목인지. 사이트 이름뿐인 제목은 뺀다. */
export const titled = (i: SameItem) => i.title.length >= 8 && !/^[\w.-]+\.[a-z]{2,}$/i.test(i.title);

/** 처음 펴 놓을 글: 질문마다 1위가 갈린 글 하나. 함께 단 AI 가 많은 것, 갈린 이름이 많은 것, 제목이 있는 것 순서. */
export function spread(items: SameItem[]): SameItem[] {
  const kinds = (i: SameItem) => new Set(i.picks.map((p) => p.name)).size;
  const sorted = items.filter((i) => i.split).sort((a, b) => b.picks.length - a.picks.length || kinds(b) - kinds(a) || Number(titled(b)) - Number(titled(a)));
  return [...new Map([...sorted].reverse().map((i) => [i.slug, i])).values()].reverse();
}

/** 주소나 사이트 이름으로 내 글 찾기. 주소로 읽을 수 없으면 null. */
export function sameFor(items: SameItem[], input: string): { host: string; items: SameItem[] } | null {
  const t = input.trim().toLowerCase();
  const u = /^https?:\/\//.test(t) ? t : `https://${t}`;
  if (!t || /\s/.test(t) || !URL.canParse(u)) return null;
  const host = new URL(u).hostname.replace(/^(www|m)\./, "");
  if (!host.includes(".")) return null;
  return { host, items: items.filter((i) => i.host === host || i.host.endsWith(`.${host}`)) };
}
