// 채점받는 각주 예보: 이번 주 각주 가운데 다음 주에도 같은 질문, 같은 AI의 답에 다시 달리는 비율을 먼저 적고,
// 새 주 자료가 들어오면 scripts/forecast.mjs 가 실제 값을 적는다. 적은 때는 이 저장소의 커밋 날짜로 확인한다.
import { createHash } from "node:crypto";

type Sheets = { sheets: { slug: string; answers: { modelId: string; footnotes: { url: string }[] }[] }[] };

/** 질문, AI, 주소 하나를 짧은 값으로. 같은 답 안의 같은 주소는 한 번만 센다. */
export function forecastKeys(d: Sheets): string[] {
  const keys = d.sheets.flatMap((s) => s.answers.flatMap((a) => a.footnotes.map((f) =>
    createHash("sha1").update(`${s.slug}|${a.modelId}|${f.url}`).digest("hex").slice(0, 12))));
  return [...new Set(keys)].sort();
}

/** 적어 둔 주의 각주 가운데 새 주에도 달린 수와 비율(%) */
export function scoreForecast(baseKeys: string[], next: Sheets): { kept: number; total: number; pct: number } {
  const now = new Set(forecastKeys(next));
  const kept = baseKeys.filter((k) => now.has(k)).length;
  return { kept, total: baseKeys.length, pct: Math.round((100 * kept) / baseKeys.length) };
}

type RawWeek = { slug: string; data: { responses: { model_id: string; citations?: { url: string }[] }[] } }[];

/** 저장해 둔 그 주 원문(data/raw)을 채점할 수 있는 모양으로 바꾼다. 갱신이 늦어 그 주를 지난주로만 받은 때 쓴다. */
export const fromRaw = (list: RawWeek): Sheets => ({
  sheets: list.map((q) => ({ slug: q.slug, answers: q.data.responses.map((r) => ({ modelId: r.model_id, footnotes: (r.citations ?? []).map((c) => ({ url: c.url })) })) })),
});

/** 적어 둔 주의 AI 가 모두 있고 질문이 열에 아홉 넘게 남아 있어야 같은 잣대로 견줄 수 있다. */
export function comparable(base: { models: string[]; slugs: string[] }, next: Sheets): boolean {
  const models = new Set(next.sheets.flatMap((s) => s.answers.map((a) => a.modelId)));
  const slugs = new Set(next.sheets.map((s) => s.slug));
  return base.models.every((m) => models.has(m)) && base.slugs.filter((s) => slugs.has(s)).length >= base.slugs.length * 0.9;
}

/** 적어 둔 주의 AI 이름과 질문 */
export const forecastScope = (d: Sheets) => ({
  models: [...new Set(d.sheets.flatMap((s) => s.answers.map((a) => a.modelId)))].sort(),
  slugs: d.sheets.map((s) => s.slug).sort(),
});
