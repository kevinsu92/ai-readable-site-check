import test from "node:test";
import assert from "node:assert/strict";
import { citedDomains, findCited, naverFree, sampleLine, scopeCounts, wilson } from "../stats.ts";

test("네이버 제외 비율은 구조화된 값에서 읽는다(있을 때)", () => {
  const n = naverFree();
  if (n) {
    assert.ok(n.weighted.share > 0 && n.weighted.share < 1);
    assert.ok(Math.abs(n.weighted.share - n.weighted.answers_closed / n.weighted.answers_total) < 0.002);
    assert.equal(n.unweighted.k <= n.unweighted.n, true);
  }
});
test("인용 도메인 정규화와 범위 집계", () => {
  const { list } = citedDomains();
  const c = scopeCounts(list);
  assert.equal(c.full + c.partial + c.none + c.unknown, list.length);
  for (const d of list) assert.ok(["full", "partial", "none", "unknown"].includes(d.scope));
});
test("wilson 구간은 0~1 안이고 점추정을 포함", () => {
  const [lo, hi] = wilson(34, 92);
  assert.ok(lo < 34 / 92 && 34 / 92 < hi && lo >= 0 && hi <= 1);
  assert.deepEqual(wilson(0, 0), [0, 1]);
});
test("sampleLine 은 조회→저장→확인 관계를 한 줄로(데이터가 있을 때)", () => {
  const l = sampleLine(19);
  if (l) assert.match(l, /브랜드 조회 .* → 사이트 저장 .* → 직접 확인/);
});
test("findCited: 하위 도메인·www 정규화", () => {
  const r = findCited("www.blog.naver.com");
  if (r?.exact) assert.equal(r.exact.host, "blog.naver.com");
  assert.equal(findCited("this-domain-does-not-exist.example")?.exact ?? null, null);
});

import { kstDate, kstDateTime } from "../date.ts";
test("날짜는 KST 로: UTC 12-21 16:02 는 KST 12-22", () => {
  assert.equal(kstDate("2026-12-21T16:02:59.716Z"), "2026-12-22");
  assert.equal(kstDate("2026-12-21T14:59:00Z"), "2026-12-21");
  assert.equal(kstDate("2026-12-20"), "2026-12-20");
  assert.equal(kstDateTime("2026-12-21T16:02:00Z"), "2026-12-22 01:02 KST");
  assert.equal(kstDate(undefined), "");
});
