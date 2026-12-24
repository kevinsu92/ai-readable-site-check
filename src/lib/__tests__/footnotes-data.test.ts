import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize, type Footnotes, type QuestionSheet } from "../footnotes/summary.ts";
import { cases, roster } from "../footnotes/roster.ts";

const shut = { url: "https://a.kr/x", domain: "a.kr", door: "shut_but_cited" as const, rule: "User-agent: *\nDisallow: /" };
const red = { url: "https://reddit.com/r", domain: "reddit.com", door: "excluded" as const, excluded: "reddit" as const };
const sheet: QuestionSheet = { slug: "q", text: "q", categoryKey: "c", categoryName: "c", answers: [
  { modelId: "openai/g", footnotes: [shut, red] },
  { modelId: "anthropic/c", footnotes: [] },
] };
const root = { claude: "shut", gpt: "open", google: "open", naver: "unknown" } as const;
const d: Footnotes = { weekStart: "w", robotsReadOn: "r", models: { "openai/g": "G", "anthropic/c": "C" }, sheets: [sheet],
  hosts: { "a.kr": { robotsUrl: "u", readAt: "t", root }, "reddit.com": { robotsUrl: "u", readAt: "t", root } } };

test("주소 기준으로 세고 뺀 곳은 따로 센다", () => {
  const s = summarize([sheet]);
  assert.deepEqual([s.answers, s.answersWithShut, s.pages, s.shutPages, s.redditPages], [2, 1, 2, 1, 1]);
  assert.equal(summarize([]).answers, 0);
});
test("명부: 인용한 AI는 각주 판정, 아닌 AI는 첫 화면 판정, 레딧은 뺌", () => {
  const [a, r] = roster(d);
  assert.deepEqual(a.marks.map((m) => m.state), ["shut", "closed"]);
  assert.deepEqual(r.marks.map((m) => m.state), ["excluded", "excluded"]);
  assert.equal(cases(d).length, 1);
});
