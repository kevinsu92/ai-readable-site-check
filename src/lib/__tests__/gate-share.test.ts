import { test } from "node:test";
import assert from "node:assert/strict";
import { gateShare } from "../gate-share.ts";

test("검문 결과 보내기: 개수만 담고, 예시는 예시라고 맨 앞에 적는다", () => {
  const states = ["shut", "shut", "shut", "open", "open", "open", "unknown"] as const;
  const mine = gateShare({ states: [...states], ai: "Claude", origin: "https://x.kr" });
  assert.ok(mine.text.startsWith("AI 답 검문. 출처 7곳 중 3곳은 Claude의 검색 봇에게 오지 말라고 적어 둔 글이었어요. 1곳은 확인하지 못했어요."));
  assert.deepEqual(mine.text.match(/https?:\/\/\S+/g), ["https://x.kr/gate"]);
  assert.equal(mine.text.includes("GenRank"), false);
  assert.equal(mine.card.windows?.length, 7);
  const example = gateShare({ states: ["open"], ai: "GPT", week: "12월 27일", origin: "https://x.kr" });
  assert.ok(example.text.startsWith("예시: 12월 27일 주 AI의 답."));
  assert.ok(example.card.foot.includes("각주 출처 GenRank.com"));
  assert.equal(example.card.sentence, undefined);
});
