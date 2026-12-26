import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { blogFinding } from "../footnotes/blog-finding.ts";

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
