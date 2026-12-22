import test from "node:test";
import assert from "node:assert/strict";
import { judge, parseRobots } from "../robots-parse.ts";

const j = (txt: string, ua: string) => judge(parseRobots(txt).groups, ua);

test("규칙이 없으면 허용", () => assert.equal(j("", "GPTBot"), "open"));
test("전체 차단", () => assert.equal(j("User-agent: GPTBot\nDisallow: /", "GPTBot"), "closed"));
test("대소문자 무시, 다른 봇에는 영향 없음", () => {
  const t = "user-agent: gptbot\ndisallow: /";
  assert.equal(j(t, "GPTBot"), "closed");
  assert.equal(j(t, "ClaudeBot"), "open");
});
test("* 그룹으로 폴백", () => assert.equal(j("User-agent: *\nDisallow: /", "ClaudeBot"), "closed"));
test("전용 그룹이 * 보다 우선", () => assert.equal(j("User-agent: *\nDisallow: /\n\nUser-agent: ClaudeBot\nAllow: /", "ClaudeBot"), "open"));
test("일부 경로만 차단하면 partial", () => assert.equal(j("User-agent: *\nDisallow: /admin\nDisallow: /cart", "GPTBot"), "partial"));
test("Allow 가 더 길면 우선(최장 일치)", () => assert.equal(j("User-agent: *\nDisallow: /\nAllow: /", "GPTBot"), "open"));
test("빈 Disallow 는 허용", () => assert.equal(j("User-agent: *\nDisallow:", "GPTBot"), "open"));
test("여러 User-agent 가 한 그룹을 공유", () => assert.equal(j("User-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /", "ClaudeBot"), "closed"));
test("주석과 CRLF 처리", () => assert.equal(j("User-agent: GPTBot # 학습\r\nDisallow: / # 전체\r\n", "GPTBot"), "closed"));
test("Sitemap 줄을 모은다", () => assert.deepEqual(parseRobots("Sitemap: https://a.com/s.xml\nUser-agent: *\nAllow: /").sitemaps, ["https://a.com/s.xml"]));
test("패턴 정규식이 폭주하지 않는다", () => {
  const t0 = Date.now();
  j("User-agent: GPTBot\nDisallow: " + "*a".repeat(5000), "gptbot");
  assert.ok(Date.now() - t0 < 500);
});
