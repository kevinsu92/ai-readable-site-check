import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize, type Footnotes, type QuestionSheet } from "../footnotes/summary.ts";
import { cases } from "../footnotes/roster.ts";
import { ledger } from "../footnotes/ledger.ts";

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
test("장부: 막힌 채 실은 AI 칸만 도장, 레딧은 뺀다", () => {
  const doors = { claude: "shut", gpt: "shut", google: "open", naver: "unknown" } as const;
  const bank = { ...shut, url: "https://kakaobank.com/products/moim", domain: "kakaobank.com", doors };
  const x: Footnotes = { ...d, hosts: { "kakaobank.com": d.hosts["a.kr"] }, sheets: [{ ...sheet, answers: [{ modelId: "openai/g", footnotes: [bank, red] }] }] };
  const rows = ledger(x);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0].cells, { claude: "shut", gpt: "shut_cited", google: "open", naver: "unknown" });
  assert.deepEqual(rows[0].cited, ["GPT"]);
  assert.equal(cases(d).length, 1);
});

test("답한 AI의 검색 봇을 이름으로 적어 막은 답과 모든 봇(*) 줄에만 걸린 답을 나눠 센다", () => {
  const note = (rule: string) => ({ url: "https://a.example/x", domain: "a.example", door: "shut_but_cited" as const, rule });
  const sheet = { slug: "q", text: "q", categoryKey: "c", categoryName: "c", answers: [
    { modelId: "anthropic/x", footnotes: [note("User-agent: Claude-SearchBot\nDisallow: /"), note("User-agent: *\nDisallow: /")] },
    { modelId: "openai/x", footnotes: [note("User-agent: *\nDisallow: /")] },
  ] };
  const s = summarize([sheet]);
  assert.deepEqual([s.answersWithShut, s.answersNamed], [2, 1]);
});
