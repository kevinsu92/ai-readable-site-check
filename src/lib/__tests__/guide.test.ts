import test from "node:test";
import assert from "node:assert/strict";
import { GUIDE, buildAgentPrompt } from "../guide.ts";

test("점검 항목 6개 모두 왜 중요한지와 고치는 법이 있다", () => {
  for (const k of ["robots", "crawlers", "sitemap", "llms", "server", "https"]) {
    assert.ok(GUIDE[k].why.length > 10 && GUIDE[k].how.length > 10, k);
  }
});
test("에이전트 프롬프트에 도메인·점수·문제 항목·파일 전문이 들어간다", () => {
  const p = buildAgentPrompt({ host: "shop.example", score: 30, label: "막혀 있어요", items: [{ text: "AI 크롤러 9종 중 9종은 홈(/)이 막혀 있어요", tone: "bad" }, { text: "https로 접속돼요", tone: "ok" }], todo: "AI 크롤러를 허용하는 robots.txt로 바꾸기", robotsFix: "User-agent: GPTBot\nAllow: /", llmsFix: "# 상점", needsLlmsInput: true });
  assert.match(p, /shop\.example/);
  assert.match(p, /30점/);
  assert.match(p, /홈\(\/\)이 막혀/);
  assert.ok(!p.includes("https로 접속돼요"));
  assert.match(p, /User-agent: GPTBot\nAllow: \//);
  assert.match(p, /# 상점/);
});

test("robots.txt 가 서버 오류면 빈 파일을 건네지 않는다", () => {
  const p = buildAgentPrompt({ host: "shop.example", score: 30, label: "막혀 있어요", items: [], todo: "서버 오류를 먼저 고치기", robotsFix: "", llmsFix: "# 상점", needsLlmsInput: false });
  assert.ok(!p.includes("----- robots.txt -----"));
  assert.match(p, /비우거나 바꾸지 마/);
});
