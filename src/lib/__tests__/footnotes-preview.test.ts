import { test } from "node:test";
import assert from "node:assert/strict";
import { exampleHost, orderedLines, PREVIEW_LINES, previewFor, stamped } from "../footnotes/preview.ts";
import { bench } from "../footnotes/bench.ts";
import type { Footnotes } from "../footnotes/summary.ts";

const foot = (domain: string, door = "open_cited") => ({ url: `https://${domain}/blog/1`, domain, door }) as never;
const sheet = (slug: string, categoryKey: string, answers: [string, never[]][]) => ({ slug, text: slug, categoryKey, categoryName: categoryKey, answers: answers.map(([modelId, footnotes]) => ({ modelId, footnotes })) });
const d: Footnotes = {
  weekStart: "2026-12-20", robotsReadOn: "2026-12-24", models: {}, hosts: {},
  sheets: [
    sheet("q1", "bags", [["openai/gpt", [foot("a.com"), foot("b.com")]], ["google/gemini", [foot("a.com")]]]),
    sheet("q2", "banks", [["anthropic/claude", [foot("c.com", "shut_but_cited"), foot("x.com", "excluded")]]]),
  ],
};

test("내 사이트가 실렸으면 그 각주를, 켠 계열에만 도장을 더한다", () => {
  const p = previewFor(d, "https://www.a.com/x")!;
  assert.deepEqual([p.host, p.example, p.rows.length], ["a.com", false, 2]);
  assert.deepEqual(p.rows.map((r) => stamped(r, new Set(["gpt"]))), [true, false]);
  assert.deepEqual(p.rows.map((r) => stamped(r, new Set(["train"]))), [false, false]);
});
test("표본에 없으면 같은 분야의 예, 그 분야에 없으면 전체에서 고른다", () => {
  assert.equal(previewFor(d, "mine.kr", { categoryKey: "bags" })!.example, true);
  assert.equal(exampleHost(d, "bags"), "a.com");
  assert.equal(exampleHost(d, "banks"), "a.com");
});
test("점검한 robots.txt 가 있으면 그 파일 기준으로 본다. 예시 사이트에는 적용하지 않는다", () => {
  const all = "User-agent: *\nDisallow: /";
  assert.ok(previewFor(d, "a.com", { robots: all })!.rows.every((r) => r.already));
  assert.ok(previewFor(d, "mine.kr", { robots: all, categoryKey: "bags" })!.rows.every((r) => !r.already));
});
test("화면에 적는 줄은 실제 판정과 같다", () => {
  for (const l of PREVIEW_LINES) {
    const doors = bench(l.text, "/").doors;
    assert.deepEqual(Object.entries(doors).filter(([, v]) => v === "shut").map(([k]) => k), l.id === "train" ? [] : [l.id]);
  }
});
test("도장이 가장 많이 느는 줄이 맨 앞, 0곳인 줄은 뒤", () => {
  const lines = orderedLines(previewFor(d, "a.com")!.rows);
  assert.deepEqual(lines.map((l) => [l.id, l.count]), [["gpt", 1], ["google", 1], ["claude", 0], ["naver", 0], ["train", 0]]);
});
