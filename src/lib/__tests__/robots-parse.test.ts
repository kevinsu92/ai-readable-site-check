import test from "node:test";
import assert from "node:assert/strict";
import { allowedPaths, judge, parseRobots } from "../robots-parse.ts";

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
test("길고 별이 많은 규칙에도 처리 시간이 폭주하지 않는다(글롭 매칭, 규칙 길이 상한)", () => {
  const t0 = Date.now();
  assert.equal(j("User-agent: GPTBot\nDisallow: " + "*a".repeat(5000), "gptbot"), "open"); // 4096자 초과 규칙은 무시
  assert.equal(j("User-agent: GPTBot\nDisallow: " + "*a".repeat(1500), "gptbot"), "partial"); // 상한 안: 루트에는 안 맞지만 규칙은 존재
  assert.ok(Date.now() - t0 < 3000, `${Date.now() - t0}ms`); // 부하가 있는 CI 에서도 안정적인 넉넉한 한도
});
test("글롭: 와일드카드·$ 끝 고정·접두 일치", () => {
  assert.equal(j("User-agent: *\nDisallow: /*.pdf$", "GPTBot"), "partial");
  assert.equal(j("User-agent: *\nDisallow: /*", "GPTBot"), "closed");
  assert.equal(j("User-agent: *\nDisallow: /$", "GPTBot"), "closed");
  assert.equal(j("User-agent: *\nDisallow: /private", "GPTBot"), "partial");
});

import { MAX_PARSE_BYTES, robotsOutcome, truncateForParse } from "../robots-parse.ts";
test("RFC 9309: 2xx 는 파싱, 4xx 는 접근 가능(unavailable), 5xx 는 전면 금지(unreachable)", () => {
  assert.equal(robotsOutcome(200), "ok");
  assert.equal(robotsOutcome(404), "unavailable");
  assert.equal(robotsOutcome(403), "unavailable");
  assert.equal(robotsOutcome(410), "unavailable");
  assert.equal(robotsOutcome(500), "unreachable");
  assert.equal(robotsOutcome(503), "unreachable");
  assert.equal(robotsOutcome(null, "timeout"), "unknown"); // 우리 쪽 시간 초과는 사이트 응답이 아니다
  assert.equal(robotsOutcome(null, "redirects"), "unavailable");
});
test("RFC 9309: 500KiB 까지만 파싱하고 그 뒤 규칙은 무시한다", () => {
  const filler = "# " + "x".repeat(100) + "\n";
  const head = "User-agent: *\nAllow: /\n";
  const body = head + filler.repeat(Math.ceil(MAX_PARSE_BYTES / filler.length)) + "User-agent: GPTBot\nDisallow: /\n";
  const p = parseRobots(body);
  assert.equal(p.truncated, true);
  assert.equal(judge(p.groups, "GPTBot"), "open"); // 상한 뒤의 Disallow 는 보지 않는다
  assert.equal(truncateForParse("abc").truncated, false);
});
test("RFC 9309: 같은 길이의 Allow 와 Disallow 는 Allow 우선, 더 긴 규칙이 이긴다", () => {
  assert.equal(j("User-agent: *\nDisallow: /a\nAllow: /a", "GPTBot"), "partial"); // 루트는 열려 있고 일부 경로만 규칙이 있다
  assert.equal(j("User-agent: *\nAllow: /\nDisallow: /", "GPTBot"), "open");
  assert.equal(j("User-agent: GPTBot\nAllow: /public\nDisallow: /", "GPTBot"), "closed"); // '/' 요청은 Disallow: / 가 더 길다
});

const DAANGN_LIKE = `User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: PerplexityBot
Disallow: /
Allow: /kr/local-profile/
Allow: /wv/faqs

User-agent: GPTBot
Disallow: /
`;
test("홈은 막고 일부 경로만 허용: closed 이면서 허용 경로를 따로 돌려준다", () => {
  const g = parseRobots(DAANGN_LIKE).groups;
  assert.equal(judge(g, "OAI-SearchBot"), "closed");
  assert.deepEqual(allowedPaths(g, "OAI-SearchBot"), ["/kr/local-profile/", "/wv/faqs"]);
  assert.equal(judge(g, "GPTBot"), "closed");
  assert.deepEqual(allowedPaths(g, "GPTBot"), []);
});
