import test from "node:test";
import assert from "node:assert/strict";
import { AI_CRAWLERS, crawlerStateOf, fixes, grade, readiness, robotsState, robotsUnreadable, stamps } from "../readiness.ts";
import type { Reading } from "../types.ts";

const open = Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, "open"])) as NonNullable<Reading["crawlers"]>;
const base: Reading = { robots: "found", status: 200, crawlers: open, sitemap: true, llms_txt: true, https: true };

test("전부 갖추면 100점", () => assert.equal(readiness(base), 100));
test("reading 이 없으면 null", () => assert.equal(readiness(null), null));
test("llms.txt·sitemap 이 없으면 30점 감점", () => assert.equal(readiness({ ...base, llms_txt: false, sitemap: false }), 70));
test("크롤러를 모두 막으면 40점 감점", () => {
  const closed = Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, "closed"])) as NonNullable<Reading["crawlers"]>;
  assert.equal(readiness({ ...base, crawlers: closed }), 60);
});
test("robots.txt 가 없으면(404) 기본 허용: 20점만 감점", () => {
  assert.equal(readiness({ ...base, robots: "none", status: 404, crawlers: null }), 80);
});
test("robots.txt 403 은 판독 불가 — 크롤러 항목 절반", () => {
  const r: Reading = { ...base, robots: "none", status: 403, crawlers: null };
  assert.equal(robotsUnreadable(r), true);
  assert.equal(readiness(r), 100 - 20 - 20);
});
test("boolean robots(구형 데이터)도 허용", () => assert.equal(readiness({ ...base, robots: true }), 100));
test("등급 경계", () => {
  assert.equal(grade(80), "good");
  assert.equal(grade(79), "fair");
  assert.equal(grade(54), "poor");
  assert.equal(grade(null), "none");
});
test("도장: 차단·없음·미확인", () => {
  const closed = Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, "closed"])) as NonNullable<Reading["crawlers"]>;
  assert.deepEqual(stamps({ ...base, crawlers: closed, llms_txt: false }), { robots: "denied", sitemap: "ok", llms: "blank" });
  assert.equal(stamps({ ...base, robots: "none", status: 404, crawlers: null }).robots, "ok"); // robots.txt 없음 = 막지 않음
  assert.equal(stamps({ ...base, robots: "none", status: 403, crawlers: null }).robots, "unknown");
  assert.equal(stamps(null).robots, "unknown");
});
test("fixes 가 차단된 크롤러 이름을 알려 준다", () => {
  const r: Reading = { ...base, crawlers: { ...open, gptbot: "closed" }, llms_txt: false };
  const f = fixes(r).join("\n");
  assert.match(f, /GPTBot/);
  assert.match(f, /llms\.txt/);
  assert.deepEqual(fixes(base), []);
});

test("robots_state: none 은 AI 전부 허용, unreadable 만 미확인", () => {
  const none: Reading = { robots: false, robots_state: "none", crawlers: null, sitemap: false, llms_txt: false, https: true };
  assert.equal(robotsState(none), "none");
  assert.equal(crawlerStateOf(none, "gptbot"), "open");
  assert.equal(stamps(none).robots, "ok");
  assert.equal(readiness(none), 40 + 10);
  const un: Reading = { robots: false, robots_state: "unreadable", crawlers: null, sitemap: true, llms_txt: false, https: true };
  assert.equal(robotsUnreadable(un), true);
  assert.equal(crawlerStateOf(un, "gptbot"), null);
  assert.equal(stamps(un).robots, "unknown");
  assert.equal(readiness(un), 20 + 15 + 10);
});
test("robots_state 가 unreadable 이면 crawlers 값이 있어도 쓰지 않는다", () => {
  const r: Reading = { ...base, robots_state: "unreadable" };
  assert.equal(crawlerStateOf(r, "gptbot"), null);
});
test("robots_state 없는 구형 데이터는 필드로 추정", () => {
  assert.equal(robotsState(base), "found");
  assert.equal(robotsState({ ...base, robots: "none", status: 404, crawlers: null }), "none");
  assert.equal(robotsState({ ...base, robots: "none", status: 403, crawlers: null }), "unreadable");
});

test("읽지 못한 파일은 절반만 세고 추가하라고 하지 않는다", async () => {
  const { readiness: score, fixes: todo, stamps: marks } = await import("../readiness.ts");
  const r = { robots: "found" as const, robots_state: "found" as const, crawlers: null, sitemap: true, llms_txt: false, https: true };
  const unread = { ...r, unread: { llms: true } };
  assert.equal(score(unread)! - score(r)!, 8);
  assert.ok(!todo(unread).some((t) => t.includes("llms.txt")));
  assert.equal(marks(unread).llms, "unknown");
});
