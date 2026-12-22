import test from "node:test";
import assert from "node:assert/strict";
import { buildSentence, type CompareRow } from "../compare-text.ts";

const r = (name: string, ready: number | null, you = false): CompareRow => ({ id: name, name, rank: null, ready, you });

test("비교 문장: 높은 곳·낮은 곳 수와 평균, 단서가 들어간다", () => {
  const s = buildSentence(70, [r("a", 80), r("b", 60), r("c", 50), r("d", 90), r("나", 70, true)], "핸드백");
  assert.match(s ?? "", /70점/);
  assert.match(s ?? "", /핸드백/);
  assert.match(s ?? "", /2곳보다 높고 2곳보다 낮습니다/);
  assert.match(s ?? "", /평균 70점/);
  assert.match(s ?? "", /브랜드를 평가하는 것이 아닙니다/);
});
test("모두 높거나 모두 낮은 경우", () => {
  assert.match(buildSentence(100, [r("a", 80), r("b", 60), r("c", 50)], "x") ?? "", /모든 곳보다 높습니다/);
  assert.match(buildSentence(10, [r("a", 80), r("b", 60), r("c", 50)], "x") ?? "", /모든 곳보다 낮습니다/);
});
test("측정된 곳이 3곳 미만이면 문장을 만들지 않는다(과장 방지)", () => {
  assert.equal(buildSentence(70, [r("a", 80), r("b", null), r("c", null)], "x"), undefined);
});
test("내 사이트 행과 점수 없는 행은 비교에서 제외", () => {
  const s = buildSentence(60, [r("a", 50), r("b", 40), r("c", 30), r("d", null), r("나", 60, true)], "x");
  assert.match(s ?? "", /3곳\(평균 40점\)/);
});
