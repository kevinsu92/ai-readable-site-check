// 홈의 '검표'에 쓰는 값. 실제 질문 하나와 한 AI 의 답에 달린 각주, 그리고 AI 별 '막았는데 실림' 집계다.
import { familyOf, FAMILIES, type Family } from "./doors.ts";
import { homeCase } from "./ledger.ts";
import type { Footnote, Footnotes } from "./summary.ts";

export interface Stub {
  n: number;
  shut: boolean;
  /** 막힌 각주에만: robots.txt 의 근거 줄 */
  rule?: string;
  /** 사이트 이름 대신 적는 말. 홈에는 도메인을 쓰지 않는다 */
  label: string;
}
export interface Ticket { slug: string; question: string; family: Family; who: string; categoryKey: string; categoryName: string; week: string; readOn: string; stubs: Stub[] }

/** 홈 쪽지 사례가 들어 있는 답 하나를 그대로 가져온다. 회사 자신의 글처럼 명부에서 뺀 각주와 읽지 못한 곳은 싣지 않는다. */
export function ticket(d: Footnotes): Ticket | null {
  const c = homeCase(d);
  if (!c) return null;
  const sheet = d.sheets.find((s) => s.slug === c.slug)!;
  const answer = sheet.answers.find((a) => FAMILIES[familyOf(a.modelId)!]?.label === c.who && a.footnotes.some((f) => f.rule === c.rule && f.door === "shut_but_cited"))!;
  const judged = answer.footnotes.filter((f: Footnote) => f.door === "open_cited" || f.door === "shut_but_cited");
  return {
    slug: sheet.slug, question: sheet.text, family: familyOf(answer.modelId)!, who: c.who, categoryKey: sheet.categoryKey, categoryName: sheet.categoryName, week: d.weekStart, readOn: d.robotsReadOn,
    stubs: judged.map((f, i) => ({ n: i + 1, shut: f.door === "shut_but_cited", ...(f.door === "shut_but_cited" ? { rule: f.rule, label: c.label } : { label: "다른 사이트의 글" }) })),
  };
}

export interface FamilyCount { family: Family; label: string; answers: number; withShut: number }

/** AI 별로 답 몇 개 중 몇 개가 '막았는데 실림' 각주를 달았는지. */
export function byFamily(d: Footnotes): FamilyCount[] {
  const out = (Object.keys(FAMILIES) as Family[]).map((family) => ({ family, label: FAMILIES[family].label, answers: 0, withShut: 0 }));
  for (const s of d.sheets) for (const a of s.answers) {
    const row = out.find((r) => r.family === familyOf(a.modelId));
    if (!row) continue;
    row.answers++;
    if (a.footnotes.some((f) => f.door === "shut_but_cited")) row.withShut++;
  }
  return out;
}
