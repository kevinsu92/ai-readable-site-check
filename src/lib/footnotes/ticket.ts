// 출입 명부의 '검표'에 쓰는 값. 실제 질문 하나와 한 AI 의 답에 달린 각주, 그리고 AI 별 '막았는데 실림' 집계다.
import { familyOf, FAMILIES, type Family } from "./doors.ts";
import type { Footnote, Footnotes } from "./summary.ts";

export interface Stub {
  n: number;
  shut: boolean;
  /** 막힌 각주에만: robots.txt 의 근거 줄 */
  rule?: string;
  /** 사이트 이름 대신 적는 말. 맞히기 전에 도메인이 보이지 않게 한다 */
  label: string;
}
export interface Ticket { slug: string; question: string; family: Family; who: string; categoryKey: string; categoryName: string; week: string; readOn: string; stubs: Stub[] }

// 먼저 맞히는 문제로 낼 답 하나. 각주마다 출처 종류가 달라야 고를 수 있어서 손으로 골랐고, 종류는 각 주소를 보고 적었다.
export const CASE = {
  slug: "beauty-moisturizer-best-general-4",
  family: "claude" as Family,
  labels: {
    "unpa.me": "커뮤니티 글",
    "glowpick.com": "화장품 순위 페이지",
    "kr.poizon.com": "쇼핑 앱의 안내 글",
    "thehyundaiblog.com": "회사 블로그 글",
  } as Record<string, string>,
};

/** 정해 둔 답의 각주를 그대로 가져온다. 자료가 바뀌어 종류를 모르는 각주가 있거나 막힌 것이 하나가 아니면 문제를 내지 않는다. */
export function ticket(d: Footnotes): Ticket | null {
  const sheet = d.sheets.find((s) => s.slug === CASE.slug);
  const answer = sheet?.answers.find((a) => familyOf(a.modelId) === CASE.family);
  if (!sheet || !answer) return null;
  const judged = answer.footnotes.filter((f: Footnote) => f.door === "open_cited" || f.door === "shut_but_cited");
  const shut = judged.filter((f) => f.door === "shut_but_cited");
  if (shut.length !== 1 || !shut[0].rule || judged.some((f) => !CASE.labels[f.domain])) return null;
  return {
    slug: sheet.slug, question: sheet.text, family: CASE.family, who: FAMILIES[CASE.family].label, categoryKey: sheet.categoryKey, categoryName: sheet.categoryName, week: d.weekStart, readOn: d.robotsReadOn,
    stubs: judged.map((f, i) => ({ n: i + 1, shut: f.door === "shut_but_cited", ...(f.door === "shut_but_cited" ? { rule: f.rule } : {}), label: CASE.labels[f.domain] })),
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
