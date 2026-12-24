import { test } from "node:test";
import assert from "node:assert/strict";
import { bench, MAX_ROBOTS, PRESETS } from "../footnotes/bench.ts";

test("예시 규칙 셋의 네 문", () => {
  assert.deepEqual(PRESETS.map((p) => Object.values(bench(p.text, "/").doors)), [
    ["shut", "shut", "open", "open"],
    ["open", "open", "open", "open"],
    ["open", "open", "open", "open"],
  ]);
});
test("빈 입력은 모두 열림, 걸린 줄을 보이고, 500KiB 를 넘으면 잘랐다고 알린다", () => {
  assert.deepEqual(Object.values(bench("", "a").doors), ["open", "open", "open", "open"]);
  assert.equal(bench(PRESETS[0].text, "/").lines[0].rule, "User-agent: *\nDisallow: /");
  assert.equal(bench(`#${"x".repeat(MAX_ROBOTS)}\nUser-agent: *\nDisallow: /`, "/").cut, true);
});
