// 점검한 도메인이 이번 주 표본의 각주에 몇 번 실렸고, 그중 그 AI 에게 막아 둔 글이 몇 번인지 센다.
// 한 번도 실리지 않았으면 같은 분야(표본에 없으면 전체)에서 많이 실린 곳을 돌려준다.
import { excludedReason, familyOf, judgeDoor, type Family } from "./doors.ts";
import type { Footnotes } from "./summary.ts";

export interface MineHit { key: string; slug: string; question: string; categoryKey: string; categoryName: string; family: Family; url: string; shut: boolean }
export interface Mine {
  week: string;
  /** 표본의 AI 답 수 */
  answers: number;
  questions: number;
  hits: MineHit[];
  shut: number;
  /** 0번일 때만. answers 는 그곳의 글을 각주로 단 답의 수 */
  instead: { category: { key: string; name: string } | null; top: { domain: string; answers: number }[] } | null;
}

export const bareHost = (h: string) => h.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#].*$/, "").replace(/^www\./, "");
/** 네이버 블로그의 휴대폰 주소는 같은 곳으로 센다. */
const canon = (domain: string) => (domain === "m.blog.naver.com" ? "blog.naver.com" : domain);
export const pathOf = (url: string) => { const u = new URL(url); return u.pathname + u.search; };

/** robots: 방금 읽은 원문(없으면 ""), 읽지 못했으면 null 이고 이때는 명부를 만들 때의 판정을 쓴다. */
export function mineFor(d: Footnotes, host: string, opts: { categoryKey?: string; robots?: string | null } = {}): Mine {
  const bare = canon(bareHost(host));
  const hits: MineHit[] = [];
  let answers = 0;
  for (const s of d.sheets) for (const a of s.answers) {
    answers++;
    const family = familyOf(a.modelId);
    if (!family) continue;
    for (const f of a.footnotes) {
      if (canon(f.domain) !== bare) continue;
      const shut = f.door === "excluded" ? false : typeof opts.robots === "string" ? judgeDoor(opts.robots, family, pathOf(f.url)).door === "shut" : f.door === "shut_but_cited";
      hits.push({ key: `${s.slug}|${a.modelId}|${f.url}`, slug: s.slug, question: s.text, categoryKey: s.categoryKey, categoryName: s.categoryName, family, url: f.url, shut });
    }
  }
  return { week: d.weekStart, answers, questions: d.sheets.length, hits, shut: hits.filter((h) => h.shut).length, instead: hits.length ? null : instead(d, bare, opts.categoryKey) };
}

function instead(d: Footnotes, bare: string, categoryKey?: string): Mine["instead"] {
  const inCategory = d.sheets.filter((s) => s.categoryKey === categoryKey);
  const sheets = inCategory.length ? inCategory : d.sheets;
  const count = new Map<string, number>();
  for (const s of sheets) for (const a of s.answers) {
    const family = familyOf(a.modelId);
    if (!family) continue;
    for (const domain of new Set(a.footnotes.filter((f) => canon(f.domain) !== bare && f.door !== "excluded" && !excludedReason(f.domain, family)).map((f) => canon(f.domain)))) count.set(domain, (count.get(domain) ?? 0) + 1);
  }
  const top = [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([domain, n]) => ({ domain, answers: n }));
  return { category: inCategory.length ? { key: inCategory[0].categoryKey, name: inCategory[0].categoryName } : null, top };
}
