import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { questionWeeks, sinceSaved, urlKey, type QuestionWeek, type RawQuestion } from "../footnotes/question-weeks.ts";

const q = (week: string, ...lists: string[][]): RawQuestion => ({ slug: "a", data: { week_start: week, question: { text: "질문" }, responses: lists.map((l) => ({ citations: l.map((url) => ({ url, title: `${url} 의 긴 제목` })) })) } });

test("맡긴 질문: www, m, 끝 빗금만 다른 주소는 같은 글이다", () => {
  assert.equal(urlKey("https://www.x.com/a/"), urlKey("http://m.x.com/a"));
  assert.notEqual(urlKey("https://x.com/a?p=1"), urlKey("https://x.com/a?p=2"));
  assert.equal(urlKey("javascript:alert(1)"), null);
});

test("맡긴 질문: 새로, 빠짐, 남음을 AI 를 합쳐 센다", () => {
  const [w] = questionWeeks([q("2026-12-13", ["https://x.com/old", "https://x.com/stay"])], [q("2026-12-20", ["https://x.com/stay", "https://x.com/new1"], ["https://x.com/new1", "https://x.com/new2"])]);
  assert.deepEqual([w.fresh, w.gone, w.kept], [2, 1, 1]);
  assert.equal(w.freshTop[0].title, "https://x.com/new1 의 긴 제목");
});

test("맡긴 질문: 새 주가 없으면 말하지 않고, 새 주에는 맡긴 때의 주소와 견준다", () => {
  const now = { week: "2026-12-20", urls: ["x.com/b", "x.com/c"] } as QuestionWeek;
  assert.equal(sinceSaved({ slug: "a", week: "2026-12-20", urls: [] }, now), null);
  assert.deepEqual(sinceSaved({ slug: "a", week: "2026-12-06", urls: ["x.com/a", "x.com/b"] }, now), { fresh: 1, gone: 1 });
});

test("맡긴 질문: 저장한 값의 주와 수가 서로 맞는다", () => {
  const list: QuestionWeek[] = JSON.parse(fs.readFileSync("data/derived/question-weeks.json", "utf8"));
  assert.ok(list.length > 0);
  for (const w of list) {
    assert.ok(w.prevWeek < w.week);
    assert.equal(w.fresh + w.kept, w.urls.length);
  }
});
