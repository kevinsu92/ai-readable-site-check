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

import { CONTENT_SIGNAL, INTENTS, allowFor } from "../generate.ts";
test("의도 '검색에는 노출·학습에는 반대': 검색·사용자 봇 허용, 학습 봇 차단", () => {
  const a = allowFor("search-only");
  for (const t of ["oai-searchbot", "claude-searchbot", "perplexitybot", "chatgpt-user"]) assert.equal(a[t], true, t);
  for (const t of ["gptbot", "claudebot", "google-extended", "ccbot", "bytespider"]) assert.equal(a[t], false, t);
  const r = buildRobots({ ...base, allow: a, contentSignal: CONTENT_SIGNAL["search-only"] });
  assert.match(r, /User-agent: GPTBot\nDisallow: \//);
  assert.match(r, /User-agent: OAI-SearchBot\nAllow: \//);
  assert.match(r, /Content-Signal: search=yes, ai-train=no/);
  assert.match(r, /법적 강제력이 없습니다/);
});
test("전부 허용·전부 차단", () => {
  assert.ok(Object.values(allowFor("allow-all")).every(Boolean));
  assert.ok(Object.values(allowFor("block-all")).every((v) => !v));
  assert.equal(INTENTS.length, 3);
});
test("Content-Signal 은 고정 값만 허용(줄 주입 방지)", () => {
  const r = buildRobots({ ...base, contentSignal: "search=yes\nUser-agent: Evil\nDisallow: /" });
  assert.doesNotMatch(r, /Evil/);
  assert.doesNotMatch(r, /Content-Signal/);
});
