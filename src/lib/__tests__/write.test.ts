import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildPage, pageUrl, ROBOTS_LINES, sitemapLine } from "../write-page.ts";
import { FAMILIES } from "../footnotes/doors.ts";

test("붙여 넣은 글의 태그와 따옴표는 글자로만 남는다", () => {
  const html = buildPage({ title: `"><script>alert(1)</script>`, body: `<img src=x onerror=alert(1)>\n줄 바꿈\n\n둘째 문단 & 끝`, date: "2026-12-27" });
  // 허용하는 script 는 글 정보(JSON-LD) 하나뿐이고 그 안의 < 는 이스케이프한다
  assert.doesNotMatch(html, /<img|<script(?! type="application\/ld\+json">)/);
  assert.equal(html.match(/<\/script>/g)!.length, 1);
  assert.doesNotMatch(html.split('ld+json">')[1].split("</script>")[0], /</);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;<br>\n줄 바꿈<\/p>\n<p>둘째 문단 &amp; 끝<\/p>/);
  assert.doesNotMatch(html, /canonical/);
});

test("긴 글의 설명은 150자에서 자르고 글자를 반으로 가르지 않는다", () => {
  const html = buildPage({ title: "긴 글", body: "😀".repeat(20000), date: "2026-12-27" });
  assert.equal(/name="description" content="([^"]*)"/.exec(html)![1], "😀".repeat(150));
});

test("제어 글자와 짝 없는 대리 코드는 지우고 이모지 연결은 남긴다", () => {
  assert.match(buildPage({ title: "t", body: "a\u0000b\u202Ec\uD800d\u200De", date: "2026-12-27" }), /<p>abcd\u200De<\/p>/);
});

test("내 답을 적었을 때만 고른 질문이 파일에 들어간다", () => {
  const o = { title: "t", body: "본문", date: "2026-12-27", question: "의자 추천해 줘" };
  assert.doesNotMatch(buildPage(o), /의자 추천해 줘/);
  assert.doesNotMatch(buildPage({ ...o, answer: "\u200B " }), /의자 추천해 줘/);
  const html = buildPage({ ...o, answer: "<b>발이 닿는 의자</b>" });
  assert.match(html, /<h2>의자 추천해 줘<\/h2>\n<p>&lt;b&gt;발이 닿는 의자/);
  assert.match(html, /name="description" content="&lt;b&gt;/);
  assert.match(buildPage({ ...o, answer: "네", source: "https://www.genrank.com/ko-kr/q/a" }), /질문 출처: <a href="https:\/\/www\.genrank\.com\/ko-kr\/q\/a">GenRank\.com/);
});

test("주소는 http(s) 만 받는다", () => {
  assert.equal(pageUrl("myshop.co.kr/menu")?.href, "https://myshop.co.kr/menu");
  assert.equal(pageUrl("myshop.co.kr:8080/a")?.port, "8080");
  for (const bad of ["https://a:b@example.com", "123", "", "javascript:alert(1)", "data:text/html,a", "ftp://a.co", "localhost", "my shop.kr"]) assert.equal(pageUrl(bad), null, bad);
});

test("robots.txt 줄은 앱이 검색용 봇으로 보는 이름이고 sitemap 줄은 이스케이프한다", () => {
  const names = Object.values(FAMILIES).flatMap((f) => f.search);
  for (const bot of ROBOTS_LINES.match(/(?<=User-agent: ).+/g)!) assert.ok(names.includes(bot), bot);
  assert.match(sitemapLine(new URL("https://a.co/?x=1&y=2"), "2026-12-27"), /x=1&amp;y=2/);
});

test("저장한 제목 자료: 질문마다 제목과 주소가 있고 첫 화면의 수와 맞는다", () => {
  const d = JSON.parse(fs.readFileSync(new URL("../../../data/derived/write.json", import.meta.url), "utf8"));
  assert.ok(d.rented > 0 && d.rented < d.footnotes);
  for (const q of d.questions) assert.ok(q.titles.length > 0 && q.titles.every((t: { url: string }) => /^https?:\/\//.test(t.url)), q.slug);
});
