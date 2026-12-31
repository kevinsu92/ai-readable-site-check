import test from "node:test";
import assert from "node:assert/strict";
import { buildHeadline, type HeadlineInput } from "../headline.ts";

const base: HeadlineInput = { closed: 0, total: 9, judged: true, serverBlocked: false, partial: 0, state: "found", live: true, liveAnswers: 13 };

test("인용 기록이 있는데 홈이 막히면 건수와 막힌 종 수를 함께 말한다", () => {
  const h = buildHeadline({ ...base, closed: 4 });
  assert.match(h.text, /13건\(브랜드 기록, 최근 4주\) 인용한 사이트인데 홈이 AI 크롤러 9종 중 4종에 막혀/);
  assert.ok(h.note?.includes("시점이 달라요"));
});
test("열려 있고 인용이 있으면 건수와 열림", () => {
  assert.match(buildHeadline(base).text, /13건\(브랜드 기록, 최근 4주\) 인용한 사이트이고, AI 크롤러에 열려/);
});
test("저장해 둔 인용 상위 목록의 건수도 주 표기와 함께 쓴다", () => {
  assert.match(buildHeadline({ ...base, state: "unknown", live: false, liveAnswers: null, saved: { responses: 1200, week: "2026-12-14" } }).text, /1,200건\(2026-12-14 주 인용 출처 집계\)/);
});
test("서버가 거절하면 robots 는 열려 있어도 그렇게 말한다", () => {
  assert.match(buildHeadline({ ...base, serverBlocked: true }).text, /서버가 AI 봇 요청을 거절/);
});
test("기록 없음과 조회 실패를 구분하고, 인과 표현을 쓰지 않는다", () => {
  assert.match(buildHeadline({ ...base, state: "not_found", liveAnswers: null }).text, /^GenRank 인용 기록이 없어요/);
  assert.match(buildHeadline({ ...base, liveAnswers: 0 }).text, /^GenRank 인용 기록이 없어요/);
  const u = buildHeadline({ ...base, state: "unknown", live: false, liveAnswers: null });
  assert.match(u.text, /확인하지 못했어요/);
  assert.equal(u.note, null);
  for (const c of [buildHeadline({ ...base, closed: 9 }).text, u.text]) assert.ok(!/막아서|때문에|덜 인용/.test(c));
});

test("robots.txt 를 읽지 못했으면 열려 있다고 하지 않는다", () => {
  const h = buildHeadline({ ...base, robotsUnread: true, homeUnread: true });
  assert.match(h.text, /robots\.txt 를 읽지 못해 막는 줄은 확인하지 못했어요/);
  assert.doesNotMatch(h.text, /열려 있어요/);
});
