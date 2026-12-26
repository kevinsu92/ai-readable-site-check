import { platformOf } from "../footnotes/platforms.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { blogFinding, streak } from "../footnotes/blog-finding.ts";

const d = JSON.parse(fs.readFileSync("data/derived/footnotes.json", "utf8"));

test("네이버 블로그 발견: 저장본에서 다시 센 값과 같다", () => {
  const f = blogFinding(d);
  if (!f) return; // 새 주에 채팅형 AI 가 블로그를 달면 화면에서 사라진다
  const all = f.models.reduce((n, m) => n + m.blog, 0);
  assert.equal(all, f.searchCites);
  assert.ok(f.questions.length > 0);
});

test("네이버 블로그 발견: 채팅형 AI 가 하나라도 달면 말하지 않는다", () => {
  const copy = structuredClone(d);
  const a = copy.sheets[0].answers.find((x: { modelId: string }) => !x.modelId.startsWith("serpapi/"));
  a.footnotes.push({ domain: "blog.naver.com", url: "https://blog.naver.com/x/1", door: "shut_but_cited" });
  assert.equal(blogFinding(copy), null);
});

test("네이버 블로그 발견: 이어진 주만 합치고 한 번이라도 달린 주에서 끊는다", () => {
  const w = (week: string, chat: number) => ({ week, chat, chatAnswers: 126, search: 10 });
  assert.equal(streak([w("2026-12-06", 0), w("2026-12-13", 0), w("2026-12-20", 0)], "2026-12-20").length, 3);
  assert.equal(streak([w("2026-12-06", 0), w("2026-12-13", 1), w("2026-12-20", 0)], "2026-12-20").length, 1);
  assert.equal(streak([w("2026-12-06", 0), w("2026-12-20", 0)], "2026-12-20").length, 1);
  const saved = JSON.parse(fs.readFileSync("data/derived/blog-weeks.json", "utf8"));
  assert.equal(saved.at(-1).search, blogFinding(d)?.searchCites ?? saved.at(-1).search);
});

test("빌려 쓰는 곳: 주소를 알아보고, 저장한 합계가 AI 별 값과 맞는다", () => {
  assert.equal(platformOf("www.Blog.Naver.com"), "naverblog");
  assert.equal(platformOf("someone.tistory.com"), "tistory");
  assert.equal(platformOf("naver.com"), null);
  assert.equal(platformOf("evil-tistory.com"), null);
  const saved = JSON.parse(fs.readFileSync("data/derived/blog-weeks.json", "utf8"));
  for (const w of saved) assert.equal(Object.values<number>(w.platforms.naverblog).reduce((a, b) => a + b, 0), w.chat + w.search);
});
