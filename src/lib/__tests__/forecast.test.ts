import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { forecastKeys, scoreForecast } from "../footnotes/forecast.ts";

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
  if (notes.weekStart === f.target) assert.ok(f.actual, "scripts/forecast.mjs 를 돌려 채점한다");
});
