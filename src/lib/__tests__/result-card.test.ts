import test from "node:test";
import assert from "node:assert/strict";
import { resultCard } from "../result-card.ts";
import type { Doors } from "../footnotes/doors.ts";

const all = (state: "open" | "shut" | "unknown") => ({ claude: state, gpt: state, google: state, naver: state }) as Doors;

test("닫힌 문이 있으면 몇 곳인지, 모두 열리면 열렸다고, 모르면 모른다고 적는다", () => {
  assert.match(resultCard("a.test", { ...all("open"), claude: "shut" } as Doors).sentence ?? "", /네 곳 중 1곳에는 문이 닫혀/);
  assert.match(resultCard("a.test", all("open")).sentence ?? "", /모두 열려/);
  assert.match(resultCard("a.test", all("unknown")).sentence ?? "", /확인하지 못했어요/);
});

test("각주 표본에 실린 적이 있으면 횟수와 측정 주를 덧붙인다", () => {
  const card = resultCard("a.test", all("open"), { answers: 252, hits: [{}, {}], week: "2026-12-27" } as never);
  assert.match(card.sentence ?? "", /2번 실렸어요/);
  assert.equal(card.foot[1], "2026-12-27 주 표본, 출처 GenRank.com");
});
