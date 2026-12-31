// 한 주 사이에 이 사이트의 창이 몇 개 꺼지고 새로 켜졌는지. 질문 하나에 달린 글 하나를 창 하나로 센다(여섯 AI 를 합친다).
// 앞 주 원문은 저장하지 않으므로, 꺼진 글은 lost.json 에서, 남은 글은 prev-week.json 의 짧은 값으로 찾는다.
import { bareHost, type Move } from "./mine.ts";
import { urlKey } from "./question-weeks.ts";
import { citeKey } from "./sheet-extra.ts";
import type { Footnotes } from "./summary.ts";

type Before = { week: string; keys: string[] };
type Gone = { prevWeek: string; week: string; items: { host: string }[] };

const siteOf = (key: string) => key.split(/[/?]/)[0];
/** urlKey 가 같은 글로 보는 주소의 모양들. 앞 주에 www 나 끝 빗금만 다르게 달렸던 글도 같은 글로 찾는다 */
function shapes(url: string): string[] {
  const u = new URL(url), host = u.hostname.replace(/^(www|m)\./, ""), path = u.pathname.replace(/\/+$/, "");
  return [url, ...["https:", "http:"].flatMap((p) => ["", "www.", "m."].flatMap((w) => [path, `${path}/`].map((x) => `${p}//${w}${host}${x}${u.search}`)))];
}

/** 사이트마다 이번 주 창과 그중 앞 주에도 켜져 있던 창 */
function count(d: Footnotes, before: Before, only?: string) {
  const had = new Set(before.keys);
  const models = Object.keys(d.models);
  const out = new Map<string, { now: number; kept: number }>();
  for (const s of d.sheets) {
    const pages = new Map<string, string[]>();
    for (const a of s.answers) for (const f of a.footnotes) {
      const key = urlKey(f.url);
      if (key && (!only || siteOf(key) === only)) pages.set(key, [...(pages.get(key) ?? []), f.url]);
    }
    for (const [key, urls] of pages) {
      const e = out.get(siteOf(key)) ?? { now: 0, kept: 0 };
      const kept = urls.some((u) => shapes(u).some((x) => models.some((m) => had.has(citeKey(s.slug, m, x)))));
      out.set(siteOf(key), { now: e.now + 1, kept: e.kept + Number(kept) });
    }
  }
  return out;
}

/** 두 자료가 바로 이어진 두 주의 것일 때만 견준다. 아니면 null */
const joined = (d: Footnotes, before: Before, gone: Gone) =>
  gone.week === d.weekStart && gone.prevWeek === before.week && Date.parse(d.weekStart) - Date.parse(before.week) === 7 * 86_400_000;

export function moveFor(d: Footnotes, host: string, before: Before, gone: Gone): Move | null {
  if (!joined(d, before, gone)) return null;
  const site = bareHost(host).replace(/^m\./, "");
  const { now, kept } = count(d, before, site).get(site) ?? { now: 0, kept: 0 };
  return { from: before.week, now, fresh: now - kept, gone: gone.items.filter((i) => i.host === site).length };
}

/** 앞 주 각주에 있던 사이트 수와, 그중 이번 주에는 창이 하나도 없는 사이트 수 */
export function wentDark(d: Footnotes, before: Before, gone: Gone): { sites: number; dark: number } | null {
  if (!joined(d, before, gone)) return null;
  const now = count(d, before);
  const lost = new Set(gone.items.map((i) => i.host));
  const sites = new Set([...lost, ...[...now].filter(([, c]) => c.kept).map(([h]) => h)]);
  return { sites: sites.size, dark: [...lost].filter((h) => !now.has(h)).length };
}
