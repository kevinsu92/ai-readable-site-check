import test from "node:test";
import assert from "node:assert/strict";
import { buildLlms, buildRobots, normalizeSite, oneLine, siteValid } from "../generate.ts";
import { AI_CRAWLERS } from "../readiness.ts";

const allow = Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, true]));
const base = { siteUrl: "example.com", siteName: "예시", summary: "소개", allow, disallowPaths: "/admin", pages: [{ title: "소개", url: "/about", note: "설명" }] };

test("robots.txt: 허용 크롤러는 Allow, Sitemap 은 절대 주소", () => {
  const r = buildRobots(base);
  assert.match(r, /User-agent: GPTBot\nAllow: \//);
  assert.match(r, /Disallow: \/admin/);
  assert.match(r, /Sitemap: https:\/\/example\.com\/sitemap\.xml/);
});
test("robots.txt: 막은 크롤러는 Disallow", () => {
  const r = buildRobots({ ...base, allow: { ...allow, claudebot: false } });
  assert.match(r, /User-agent: ClaudeBot\nDisallow: \//);
});
test("개행 주입 차단: 입력의 가짜 지시문이 줄로 살아남지 않는다", () => {
  const evil = { ...base, siteUrl: "a.com\nUser-agent: Evil\nDisallow: /", disallowPaths: "/a\nUser-agent: Evil2", siteName: "x\n## 주입", pages: [{ title: "t](http://evil)", url: "x y\n- [z](http://evil)", note: "n\n# h" }] };
  const r = buildRobots(evil);
  const l = buildLlms(evil);
  assert.doesNotMatch(r, /^User-agent: Evil/m);
  assert.doesNotMatch(l, /^## 주입$/m);
  assert.doesNotMatch(l, /^- \[z\]/m);
  assert.doesNotMatch(l, /^# h$/m);
  assert.doesNotMatch(l, /\]\(http:\/\/evil\)/);
});
test("siteUrl 은 http(s) 만, origin 만 사용", () => {
  assert.equal(normalizeSite("https://a.com/path?x=1"), "https://a.com");
  assert.equal(normalizeSite("javascript:alert(1)"), "https://example.com");
  assert.equal(normalizeSite("ftp://a.com"), "https://example.com");
  assert.equal(normalizeSite(""), "https://example.com");
  assert.equal(siteValid("a.com"), true);
  assert.equal(siteValid("not a url"), false);
});
test("oneLine 은 제어문자·U+2028 을 공백으로", () => assert.equal(oneLine("a\r\nb\u2028c\u0000d"), "a b c d"));
test("llms.txt: 제목·인용·링크 구성", () => {
  const l = buildLlms(base);
  assert.match(l, /^# 예시$/m);
  assert.match(l, /^> 소개$/m);
  assert.match(l, /- \[소개\]\(https:\/\/example\.com\/about\): 설명/);
});
