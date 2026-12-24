import { test } from "node:test";
import assert from "node:assert/strict";
import { findDisclosure, visibleText } from "../footnotes/disclosure.ts";

test("수수료, 원고료, 제품 제공 문장은 잡고 문장 조각을 돌려준다", () => {
  for (const s of [
    "이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.",
    "업체로부터 소정의 원고료를 지급받아 작성했습니다.",
    "본 후기는 제품을 제공받아 솔직하게 썼어요.",
    "이 영상은 유료 광고 포함입니다.",
  ]) assert.ok(findDisclosure(s), s);
  assert.match(findDisclosure("첫 문장입니다. 원고료를 제공받아 썼습니다. 끝.")!, /^원고료를 제공받아/);
});

test("부정문과 일반 안내문은 잡지 않는다", () => {
  for (const s of ["어떤 제품도 제공받지 않았습니다.", "수수료를 받지 않습니다.", "의료 서비스를 제공받고 있다.", "원고료를 받고 쓴 글이 아닙니다.", "협찬 없이 내돈내산 후기예요."])
    assert.equal(findDisclosure(s), null, s);
});

test("스크립트나 주석 안에만 있는 문구는 잡지 않는다", () => {
  const html = `<p>본문</p><script>var a="파트너스 활동의 일환";</script><!-- 원고료를 제공받아 -->`;
  assert.equal(findDisclosure(visibleText(html)), null);
});

test("조각은 15어절을 넘지 않는다", () => {
  const long = "원고료를 제공받아 " + "아주 ".repeat(40) + "긴 문장";
  assert.ok(findDisclosure(long)!.split(" ").length <= 15);
});
