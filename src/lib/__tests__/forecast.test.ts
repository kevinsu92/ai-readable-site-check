import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { comparable, forecastKeys, forecastScope, fromRaw, nextRange, scoreForecast, verdict, weekAfter } from "../footnotes/forecast.ts";

const read = (n: string) => JSON.parse(fs.readFileSync(new URL(`../../../data/derived/${n}.json`, import.meta.url), "utf8"));
const sheet = (urls: string[]) => ({ sheets: [{ slug: "q", answers: [{ modelId: "a/b", footnotes: urls.map((url) => ({ url })) }] }] });

test("예보 채점: 같은 질문, 같은 AI의 답에 다시 달린 주소만 센다", () => {
  const base = forecastKeys(sheet(["https://a.kr/1", "https://a.kr/1", "https://a.kr/2", "https://a.kr/3"]));
  assert.equal(base.length, 3);
  assert.deepEqual(scoreForecast(base, sheet(["https://a.kr/2", "https://a.kr/9"])), { kept: 1, total: 3, pct: 33 });
});

test("예보: 적어 둔 주의 각주와 맞고, 예보한 주가 오면 채점이 적혀 있다", () => {
  const f = read("forecast"), k = read("forecast-keys"), notes = read("footnotes");
  assert.equal(k.base, f.base);
  assert.equal(k.keys.length, f.total);
  if (notes.weekStart === f.base) {
    assert.deepEqual(k.keys, forecastKeys(notes));
    assert.equal(f.actual, null);
  }
  if (notes.weekStart === f.base) assert.deepEqual({ models: k.models, slugs: k.slugs }, forecastScope(notes));
  if (notes.weekStart >= f.target) assert.ok(f.actual || f.missed, "scripts/forecast.mjs 를 돌려 채점한다");
});

test("예보 채점: 지난주 원문으로도 같은 값이 나오고, AI 이름이나 질문이 바뀌면 견주지 않는다", () => {
  const raw = fromRaw([{ slug: "q", data: { responses: [{ model_id: "a/b", citations: [{ url: "https://a.kr/1" }] }] } }]);
  assert.deepEqual(forecastKeys(raw), forecastKeys(sheet(["https://a.kr/1"])));
  assert.equal(comparable({ models: ["a/b"], slugs: ["q"] }, raw), true);
  assert.equal(comparable({ models: ["a/c"], slugs: ["q"] }, raw), false);
  assert.equal(comparable({ models: ["a/b"], slugs: ["q", "r"] }, raw), false);
});

test("예보: README 의 지난 세 번은 저장한 짧은 값에서 다시 나온다", () => {
  const { weeks } = read("forecast-past") as { weeks: Record<string, string[]> };
  const w = Object.keys(weeks).sort();
  const pct = w.slice(1).map((x, i) => Math.round((100 * weeks[w[i]].filter((k) => weeks[x].includes(k)).length) / weeks[w[i]].length));
  assert.deepEqual(pct, [30, 29, 31]);
  const k = read("forecast-keys");
  if (weeks[k.base]) assert.deepEqual(weeks[k.base], k.keys);
});

test("예보 장부: 범위 끝은 적중이고, 다음 범위는 마지막으로 잰 값에서 3을 빼고 더한다", () => {
  const r = { base: "2026-12-27", target: "2027-01-03", low: 28, high: 34, total: 10 };
  const scored = (pct: number) => ({ ...r, actual: { kept: 1, pct } });
  const none = { ...r, actual: null, missed: "changed" as const };
  assert.deepEqual([28, 34, 27, 35].map((p) => verdict(scored(p))), ["hit", "hit", "miss", "miss"]);
  assert.equal(verdict(none), "none");
  assert.deepEqual(nextRange([scored(38)]), { low: 35, high: 41 });
  assert.deepEqual(nextRange([scored(38), none]), { low: 35, high: 41 });
  assert.deepEqual(nextRange([none]), { low: 28, high: 34 });
  assert.deepEqual(nextRange([scored(99)]), { low: 96, high: 100 });
  assert.equal(weekAfter("2026-12-27"), "2027-01-03");
});

test("예보 장부: 닫힌 줄만 있고 모두 지금 예보보다 앞선 주다", () => {
  for (const r of read("forecast-ledger")) {
    assert.ok(r.actual || r.missed);
    assert.ok(r.target < read("forecast").target);
  }
});
