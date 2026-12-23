import test from "node:test";
import assert from "node:assert/strict";
import { badgeSvg } from "../badge.ts";

test("배지는 SVG 이고 등급·점수가 들어가며 폭이 글자에 맞는다", () => {
  const s = badgeSvg("열람 허가 100", "good");
  assert.match(s, /^<svg [^>]*width="(\d+)"/);
  assert.match(s, /AI 열람/);
  assert.match(s, /열람 허가 100/);
  assert.ok(Number(/width="(\d+)"/.exec(badgeSvg("심사 보류", "na"))![1]) < Number(/width="(\d+)"/.exec(s)![1]) + 20);
});
test("배지 글자는 SVG 특수문자를 이스케이프한다", () => {
  const s = badgeSvg('<script>"&', "poor");
  assert.ok(!s.includes("<script>"));
  assert.match(s, /&lt;script&gt;&quot;&amp;/);
});
