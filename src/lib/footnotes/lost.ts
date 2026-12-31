// 앞 주에는 각주였고 이번 주 같은 질문의 여섯 AI 답 어디에도 다시 달리지 않은 글. 문 상태는 아는 것만 적는다.
import { excludedReason, FAMILIES, judgeDoor, type Family } from "./doors.ts";
import { urlKey, type RawQuestion } from "./question-weeks.ts";

export interface LostRaw { slug: string; data: { week_start: string; question: { text: string }; models?: { model_id: string; name: string }[]; responses: { model_id?: string; citations?: { url: string; title?: string }[] }[] } }
/** open 은 네 곳 모두 열림, shut 은 닫는 줄이 있는 곳의 이름. 둘 다 없으면 문 상태를 말하지 않는다. */
export interface LostItem { slug: string; question: string; title: string; host: string; models: string[]; open?: true; shut?: string[] }
export interface Lost { prevWeek: string; week: string; robotsReadOn: string; total: number; gone: number; openTotal: number; openGone: number; items: LostItem[] }

export function doorFacts(robots: string | null | undefined, url: URL): { open?: true; shut?: string[] } {
  if (robots === null || robots === undefined) return {};
  const all = (Object.keys(FAMILIES) as Family[]).map((f) => ({ f, door: excludedReason(url.hostname, f) ? "excluded" : judgeDoor(robots, f, url.pathname + url.search).door }));
  const shut = all.filter((x) => x.door === "shut").map((x) => FAMILIES[x.f].label);
  if (shut.length) return { shut };
  return all.every((x) => x.door === "open") ? { open: true } : {};
}

export function lost(prev: LostRaw[], cur: RawQuestion[], robots: Record<string, { text: string | null } | undefined>, robotsReadOn: string): Lost {
  const now = new Map(cur.map((q) => [q.slug, q]));
  const out: Lost = { prevWeek: "", week: "", robotsReadOn, total: 0, gone: 0, openTotal: 0, openGone: 0, items: [] };
  for (const p of prev) {
    const c = now.get(p.slug);
    if (!c) continue;
    out.prevWeek = p.data.week_start;
    out.week = c.data.week_start;
    const kept = new Set(c.data.responses.flatMap((r) => (r.citations ?? []).map((x) => urlKey(x.url))));
    const names = new Map((p.data.models ?? []).map((m) => [m.model_id, m.name]));
    const pages = new Map<string, { url: URL; title: string; models: Set<string> }>();
    for (const r of p.data.responses) for (const x of r.citations ?? []) {
      const key = urlKey(x.url);
      if (!key) continue;
      const e = pages.get(key) ?? { url: new URL(x.url), title: "", models: new Set<string>() };
      e.title ||= (x.title ?? "").replace(/[\u25A0\u25A1\uFFFD]|\p{Co}/gu, "").replace(/\s+/g, " ").trim();
      if (r.model_id) e.models.add(names.get(r.model_id) ?? r.model_id);
      pages.set(key, e);
    }
    const items: LostItem[] = [];
    for (const [key, e] of pages) {
      const facts = doorFacts(robots[e.url.origin]?.text, e.url);
      const gone = !kept.has(key);
      out.total++;
      if (facts.open) out.openTotal++;
      if (!gone) continue;
      out.gone++;
      if (facts.open) out.openGone++;
      items.push({ slug: p.slug, question: p.data.question.text, title: e.title, host: e.url.hostname.replace(/^(www|m)\./, ""), models: [...e.models], ...facts });
    }
    out.items.push(...items.sort((a, b) => b.models.length - a.models.length || a.host.localeCompare(b.host)));
  }
  return out;
}

/** 목록에 내보일 만한 제목인지. 사이트 이름뿐인 제목은 뺀다. */
export const readable = (i: LostItem) => i.title.length >= 8 && !/^[\w.-]+\.[a-z]{2,}$/i.test(i.title);

/** 방문객이 적은 주소(또는 URL)의 글. 하위 도메인을 함께 찾는다. 주소가 아니면 null.
 * exact 는 점검 결과에서 넘어올 때 쓴다. 결과의 꺼진 창(move.ts)과 같이 주소가 똑같은 사이트만 센다. */
export function lostFor(items: LostItem[], input: string, exact = false): { host: string; items: LostItem[] } | null {
  const raw = input.trim().toLowerCase();
  const u = URL.canParse(raw) && /^https?:/.test(raw) ? new URL(raw) : URL.canParse(`https://${raw}`) ? new URL(`https://${raw}`) : null;
  const host = u?.hostname.replace(/^(www|m)\./, "") ?? "";
  if (!host.includes(".")) return null;
  return { host, items: items.filter((i) => i.host === host || (!exact && i.host.endsWith(`.${host}`))) };
}
