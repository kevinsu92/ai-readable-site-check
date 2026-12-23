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
  if (l) assert.match(l, /브랜드를 .*곳 조회했고 사이트가 저장된 곳은 .*직접 확인한 곳은/);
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

import { addOneDay, addOneMonth } from "../date.ts";
import { mergeSnapshot, type Snap } from "../history.ts";
test("한 달 뒤는 달력 기준(+30일이 아니다)", () => {
  assert.equal(addOneMonth("2026-12-22"), "2027-01-22");
  assert.equal(addOneMonth("2027-01-31"), "2027-02-28");
  assert.equal(addOneMonth("2028-01-31"), "2028-02-29");
  assert.equal(addOneMonth("2026-11-30"), "2026-12-30");
  assert.equal(addOneDay("2026-12-31"), "2027-01-01");
});
const snap = (at: string, score = 40, llms = false): Snap => ({ at, score, llms, sitemap: true, crawlers: { gptbot: "open" } });
test("이력: 같은 분 새로고침은 쌓지 않고 갱신, 지난번은 그 이전 기록", () => {
  const a = snap("2026-12-22T01:00:10Z", 30);
  const r1 = mergeSnapshot([a], snap("2026-12-22T01:00:50Z", 30));
  assert.equal(r1.list.length, 1);
  assert.equal(r1.refreshed, true);
  assert.equal(r1.previous, null);
  const b = snap("2026-12-22T02:00:00Z", 45);
  const r2 = mergeSnapshot([a], b);
  assert.equal(r2.list.length, 2);
  assert.equal(r2.previous, a);
  const r3 = mergeSnapshot([a, b], snap("2026-12-22T02:30:00Z", 45)); // 같은 날 결과 동일 → 갱신
  assert.equal(r3.list.length, 2);
  assert.equal(r3.previous, a);
});
test("이력: 다른 날이면 결과가 같아도 새 기록, 최대 10개", () => {
  const list = Array.from({ length: 10 }, (_, i) => snap(`2026-11-${String(i + 1).padStart(2, "0")}T00:00:00Z`, i));
  const r = mergeSnapshot(list, snap("2026-12-22T00:00:00Z", 9));
  assert.equal(r.list.length, 10);
  assert.equal(r.refreshed, false);
});

import { fmtReadRange } from "../date.ts";
test("reading 날짜 범위: 같은 날이면 하루로, UTC 표기", () => {
  assert.equal(fmtReadRange("2026-12-21 ~ 2026-12-21"), "2026-12-21(UTC)");
  assert.equal(fmtReadRange("2026-12-01 ~ 2026-12-21"), "2026-12-01~2026-12-21(UTC)");
  assert.equal(fmtReadRange(undefined), "");
});
