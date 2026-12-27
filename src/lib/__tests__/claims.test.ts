import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { blogFinding } from "../footnotes/blog-finding.ts";
import type { BlogWeek } from "../footnotes/blog-finding.ts";

// README, 대회 설명, 소개 글에 손으로 적은 말이 저장한 값과 어긋나면 주간 갱신이 여기서 멈춘다(refresh.yml 의 npm test).
// 멈추면 글을 먼저 고치고, 고친 글에 맞게 이 시험의 값을 바꾼다. 시험만 지우지 않는다.
const read = (f: string) => JSON.parse(fs.readFileSync(`data/derived/${f}.json`, "utf8"));
const weeks: BlogWeek[] = read("blog-weeks");

test("손으로 쓴 말: Claude, GPT, Gemini 답의 네이버 블로그 각주는 0개", () => {
  for (const w of weeks) assert.equal(w.chat, 0, `${w.week} 주 채팅형 AI 답에 네이버 블로그 각주 ${w.chat}개. '0개'라고 적은 README, 설명, 소개 글을 고친 뒤 배포한다`);
  const f = blogFinding(read("footnotes"));
  assert.ok(f, "첫 화면의 '0개' 발견이 사라진다. README 의 첫 화면 설명과 사진을 고친 뒤 배포한다");
});

test("손으로 쓴 말: 12월 6일부터 20일 주까지의 답 378개, 검색창 776개, 티스토리 0개와 131개", () => {
  const pinned = weeks.filter((w) => w.week >= "2026-12-06" && w.week <= "2026-12-20");
  const sum = (f: (w: BlogWeek) => number) => pinned.reduce((n, w) => n + f(w), 0);
  const tistory = (model: string) => sum((w) => w.platforms?.tistory?.[model] ?? 0);
  assert.deepEqual({
    weeks: pinned.length,
    chatAnswers: sum((w) => w.chatAnswers),
    search: sum((w) => w.search),
    tistoryClaudeGpt: tistory("anthropic/claude-haiku-5.5") + tistory("openai/gpt-6-luna"),
    tistoryGemini: tistory("google/gemini-3.5-flash-lite"),
  }, { weeks: 3, chatAnswers: 378, search: 776, tistoryClaudeGpt: 0, tistoryGemini: 131 }, "지난 세 주의 값이 손으로 쓴 수와 다르다");
});

test("손으로 쓴 말: 홈 제목 '자기 봇에게 오지 말라고 적은 글을 각주로 달았어요'", () => {
  const w = read("door-weeks").weeks.at(-1);
  assert.ok(w.answersWithShut > 0, `${w.week} 주에는 그런 답이 0개다. 홈 제목(src/lib/home-headline.ts)을 고친 뒤 배포한다`);
});
