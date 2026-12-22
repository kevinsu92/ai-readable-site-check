import test from "node:test";
import assert from "node:assert/strict";
import { NEEDS_INPUT_LINE, buildLlmsDraft, parseHome } from "../llms-draft.ts";

const html = `<html><head><title>예쁜가방 &amp; 소품 | 공식몰</title>
<meta name="description" content="수제 가죽 가방과 소품을 만드는 작은 공방입니다.">
<meta property="og:site_name" content="예쁜가방"></head><body>
<a href="/shop">쇼핑하기</a><a href="/about">소개</a><a href="/login">로그인</a><a href="/shop">쇼핑하기</a><a href="https://other.com/x">외부</a><a href="https://www.mybag.kr/blog">블로그</a></body></html>`;

test("홈페이지에서 제목·소개·사이트 이름·내부 링크를 읽는다(중복·로그인·외부 링크 제외)", () => {
  const h = parseHome(html, "mybag.kr");
  assert.equal(h.siteName, "예쁜가방");
  assert.equal(h.title, "예쁜가방 & 소품 | 공식몰");
  assert.match(h.description, /수제 가죽 가방/);
  assert.deepEqual(h.links.map((l) => l.href), ["/shop", "/about", "/blog"]);
});
test("초안은 실제로 읽은 문장으로 채워지고 예시 문구가 없다", () => {
  const d = buildLlmsDraft("mybag.kr", parseHome(html, "mybag.kr"), true);
  assert.equal(d.needsInput, false);
  assert.match(d.text, /^# 예쁜가방\n\n> 수제 가죽 가방과 소품을 만드는 작은 공방입니다\./);
  assert.match(d.text, /- \[홈\]\(https:\/\/mybag\.kr\/\): 예쁜가방 & 소품 \| 공식몰/);
  assert.match(d.text, /- \[쇼핑하기\]\(https:\/\/mybag\.kr\/shop\)/);
  assert.match(d.text, /sitemap\.xml/);
  assert.doesNotMatch(d.text, /한두 문장으로 적어 주세요/);
});
test("소개 문장을 못 찾으면 비워 두지 않고 안내 줄을 넣고 needsInput", () => {
  const d = buildLlmsDraft("x.kr", { title: "", description: "", siteName: "", links: [] }, false);
  assert.equal(d.needsInput, true);
  assert.ok(d.text.includes(NEEDS_INPUT_LINE));
  assert.match(d.text, /^# x\.kr\n/);
});
test("남의 사이트 HTML 에서 온 값은 한 줄·마크다운 안전(주입 방지)", () => {
  const h = parseHome('<title>a\n# 주입</title><meta name="description" content="설명입니다 [링크](http://evil) 끝\n## 헤더">', "x.kr");
  const d = buildLlmsDraft("x.kr", h, false);
  assert.doesNotMatch(d.text, /^## 헤더/m);
  assert.doesNotMatch(d.text, /\]\(http:\/\/evil\)/);
});
