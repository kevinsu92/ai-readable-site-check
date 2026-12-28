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
