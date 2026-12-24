import { test } from "node:test";
import assert from "node:assert/strict";
import { issues, type Week } from "../footnotes/weekly.ts";

const doors = { claude: "shut", gpt: "shut", google: "open", naver: "open" } as const;
const week = (w: string, urls: string[], methodology = "7.2"): Week => ({ week: w, methodology, questions: 1, answers: 2, answersWithShut: 1, cases: urls.map((url) => ({ slug: "q", text: "q", modelId: "openai/g", url, domain: "a.kr", doors })) });
const urls = (x: { url: string }[]) => x.map((p) => p.url);

test("새로 실림, 이어짐, 빠짐과 연속 주 수", () => {
  const [a, b, c] = issues([week("2026-12-20", ["x", "n"]), week("2026-12-06", ["x", "g"]), week("2026-12-13", ["x", "g"])]);
  assert.equal(a.diff, null);
  assert.deepEqual([urls(b.diff!.fresh), urls(b.diff!.gone)], [[], []]);
  assert.deepEqual([urls(c.diff!.fresh), urls(c.diff!.kept), urls(c.diff!.gone)], [["n"], ["x"], ["g"]]);
  assert.equal(c.diff!.kept[0].streak, 3);
});
test("주를 건너뛰거나 측정 방법의 큰 번호가 다르면 견주지 않는다", () => {
  assert.equal(issues([week("2026-12-06", ["x"]), week("2026-12-20", ["x"])])[1].diff, null);
  assert.equal(issues([week("2026-12-13", ["x"], "4.3"), week("2026-12-20", ["x"])])[1].diff, null);
});
