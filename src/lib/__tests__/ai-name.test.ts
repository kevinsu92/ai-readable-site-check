import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { aiName, subjectParticle } from "../ai-name.ts";

test("네이버와 구글의 AI 는 한국어 이름으로 부르고 조사가 맞는다", () => {
  const say = (n: string) => `${aiName(n)}${subjectParticle(aiName(n))}`;
  assert.equal(say("Naver AI Briefing"), "네이버 AI 브리핑이");
  assert.equal(say("Naver AI Tab"), "네이버 AI 탭이");
  assert.equal(say("Google AI Overviews"), "구글 AI 개요가");
  assert.equal(say("Claude Haiku 5.5"), "Claude Haiku 5.5가");
  assert.equal(say("GPT-6 Luna"), "GPT-6 Luna가");
});

test("저장한 자료의 네이버, 구글 AI 이름에 빠진 한국어 이름이 없다", () => {
  const d = JSON.parse(readFileSync(new URL("../../../data/derived/footnotes.json", import.meta.url), "utf8")) as { models: Record<string, string> };
  for (const [id, name] of Object.entries(d.models)) if (id.startsWith("serpapi/")) assert.doesNotMatch(aiName(name), /Naver|Google/, id);
});
