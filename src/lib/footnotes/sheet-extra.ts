// 명부 한 장에 덧붙이는 두 값: 지난주에도 같은 질문, 같은 AI의 답에 달렸던 글과, 두 AI 이상이 함께 단 글의 수.
import { createHash } from "node:crypto";
import prev from "../../../data/derived/prev-week.json" with { type: "json" };
import type { QuestionSheet } from "./summary.ts";

/** forecast.ts 의 forecastKeys 와 같은 짧은 값 */
export const citeKey = (slug: string, modelId: string, url: string) => createHash("sha1").update(`${slug}|${modelId}|${url}`).digest("hex").slice(0, 12);

/** 앞 주에도 달렸던 `AI|주소`. 저장한 앞 주 자료가 바로 7일 전 것이 아니면 아무것도 말하지 않는다. */
export function seenBefore(sheet: QuestionSheet, week: string, last: { week: string; keys: string[] } = prev): Set<string> {
  if (Date.parse(week) - Date.parse(last.week) !== 7 * 86_400_000) return new Set();
  const keys = new Set(last.keys);
  return new Set(sheet.answers.flatMap((a) => a.footnotes.filter((f) => keys.has(citeKey(sheet.slug, a.modelId, f.url))).map((f) => `${a.modelId}|${f.url}`)));
}

export function sharedPages(sheet: QuestionSheet): { total: number; shared: number } {
  const by = new Map<string, Set<string>>();
  for (const a of sheet.answers) for (const f of a.footnotes) by.set(f.url, (by.get(f.url) ?? new Set<string>()).add(a.modelId));
  return { total: by.size, shared: [...by.values()].filter((s) => s.size > 1).length };
}
