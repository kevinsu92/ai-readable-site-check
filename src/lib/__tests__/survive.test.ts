import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { lastFour, survive } from "../footnotes/survive.ts";

test("각주의 수명: 빠졌다 돌아온 것은 남은 것으로 세지 않는다", () => {
  const s = survive({ w1: ["a", "b", "c", "d"], w2: ["a", "b"], w3: ["a", "c", "x"] }, "w1");
  assert.deepEqual([s.total, s.steps.map((x) => x.left), s.steps.map((x) => x.keep)], [4, [2, 1], [50, 50]]);
});

test("각주의 수명: 네 주를 모두 버틴 수는 개근 각주와 같다", () => {
  const past = JSON.parse(fs.readFileSync("data/derived/forecast-past.json", "utf8")).weeks;
  const kept = JSON.parse(fs.readFileSync("data/derived/kept.json", "utf8"));
  const { main, second } = lastFour(Object.fromEntries(kept.weeks.map((w: string) => [w, past[w]])));
  assert.equal(main.steps.at(-1)!.left, kept.items.length);
  assert.equal(second.steps.length, 2);
});
