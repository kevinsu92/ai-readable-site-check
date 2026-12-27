// 질문 하나의 각주가 앞 주와 견주어 무엇이 새로 달리고 빠졌는지. 여섯 AI 의 각주를 합치고 주소의 www, m, 끝 빗금은 뗀다.
export interface RawQuestion { slug: string; data: { week_start: string; question: { text: string }; responses: { citations?: { url: string; title?: string }[] }[] } }
export interface Cite { title: string; host: string }
export interface QuestionWeek { slug: string; text: string; prevWeek: string; week: string; fresh: number; gone: number; kept: number; freshTop: Cite[]; goneTop: Cite[]; urls: string[] }
/** 이 브라우저에 맡겨 둔 질문. 서버로 보내지 않는다. */
export interface Saved { slug: string; week: string; urls: string[] }

export function urlKey(url: string): string | null {
  if (!URL.canParse(url)) return null;
  const u = new URL(url);
  if (!/^https?:$/.test(u.protocol)) return null;
  return `${u.hostname.replace(/^(www|m)\./, "")}${u.pathname.replace(/\/+$/, "")}${u.search}`;
}

function cites(q: RawQuestion) {
  const out = new Map<string, Cite & { n: number }>();
  for (const r of q.data.responses) {
    for (const [key, c] of new Map((r.citations ?? []).map((c) => [urlKey(c.url), c]))) {
      if (!key) continue;
      const e = out.get(key) ?? { title: "", host: new URL(c.url).hostname.replace(/^(www|m)\./, ""), n: 0 };
      e.title ||= (c.title ?? "").replace(/[\u25A0\u25A1\uFFFD]|\p{Co}/gu, "").replace(/\s+/g, " ").trim();
      e.n++;
      out.set(key, e);
    }
  }
  return out;
}

/** 여러 AI 가 함께 단 글부터 셋. 제목이 여덟 글자가 안 되면 고르지 않고 같은 제목은 하나만 쓴다. */
function top(map: ReturnType<typeof cites>, keys: string[]): Cite[] {
  const seen = new Set<string>();
  return keys.map((k) => [k, map.get(k)!] as const).sort(([a, x], [b, y]) => y.n - x.n || a.localeCompare(b))
    .filter(([, c]) => c.title.length >= 8 && !seen.has(c.title) && seen.add(c.title)).slice(0, 3).map(([, c]) => ({ title: c.title, host: c.host }));
}

export function questionWeeks(prev: RawQuestion[], cur: RawQuestion[]): QuestionWeek[] {
  const before = new Map(prev.map((q) => [q.slug, q]));
  return cur.flatMap((q) => {
    const p = before.get(q.slug);
    if (!p) return [];
    const a = cites(p), b = cites(q);
    const fresh = [...b.keys()].filter((k) => !a.has(k)), gone = [...a.keys()].filter((k) => !b.has(k));
    return [{ slug: q.slug, text: q.data.question.text, prevWeek: p.data.week_start, week: q.data.week_start, fresh: fresh.length, gone: gone.length, kept: b.size - fresh.length, freshTop: top(b, fresh), goneTop: top(a, gone), urls: [...b.keys()].sort() }];
  });
}

/** 맡긴 때 본 각주와 지금을 견준다. 새 주가 아직 없으면 null. */
export function sinceSaved(saved: Saved, now: QuestionWeek): { fresh: number; gone: number } | null {
  if (now.week <= saved.week) return null;
  const a = new Set(saved.urls), b = new Set(now.urls);
  return { fresh: now.urls.filter((k) => !a.has(k)).length, gone: saved.urls.filter((k) => !b.has(k)).length };
}
