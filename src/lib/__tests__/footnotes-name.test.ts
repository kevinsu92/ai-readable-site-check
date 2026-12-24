import { test } from "node:test";
import assert from "node:assert/strict";
import { inFootnotes, nameVariants, normName } from "../footnotes/name-match.ts";

test("별칭, 괄호 표기, 모델 번호, 첫 낱말로 적혀 있어도 있음", () => {
  assert.equal(inFootnotes([normName("에르메스 가방")], nameVariants("Hermès", ["에르메스"])), true);
  assert.equal(inFootnotes([normName("9600X 리뷰")], nameVariants("AMD 라이젠 5 9600X")), true);
  assert.equal(inFootnotes([normName("헤지스 신상")], nameVariants("헤지스 셔츠")), true);
  assert.equal(inFootnotes([normName("루이 비통")], nameVariants("루이 비통(Louis Vuitton)")), true);
});

test("각주 하나라도 못 읽었거나 각주가 없으면 판정하지 않는다", () => {
  assert.equal(inFootnotes([normName("다른 글"), null], nameVariants("코베아")), null);
  assert.equal(inFootnotes([], nameVariants("코베아")), null);
  assert.equal(inFootnotes([normName("다른 글")], nameVariants("코베아")), false);
});
