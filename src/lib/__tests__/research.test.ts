import test from "node:test";
import assert from "node:assert/strict";
import { REFS } from "../research.ts";

test("참고문헌: 고유 id·https URL·날짜·요약·사용처가 모두 있다", () => {
  assert.ok(REFS.length >= 15);
  assert.equal(new Set(REFS.map((r) => r.id)).size, REFS.length);
  assert.equal(new Set(REFS.map((r) => r.url)).size, REFS.length);
  for (const r of REFS) {
    assert.match(r.url, /^https:\/\//, r.id);
    for (const k of ["title", "org", "date", "summary", "uses"] as const) assert.ok(r[k].length >= 3, `${r.id}.${k}`);
  }
});
test("확인하지 못한 표준(noai, ai.txt)은 참고문헌 목록에 없다", () => {
  assert.ok(!REFS.some((r) => /noai|ai\.txt/i.test(r.title)));
});
