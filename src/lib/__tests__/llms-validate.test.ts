import test from "node:test";
import assert from "node:assert/strict";
import { validateLlms } from "../llms-validate.ts";

test("정상: H1 + 인용 요약 + 링크 목록", () => {
  const v = validateLlms(200, "# 내 사이트\n\n> 설명\n\n## 문서\n\n- [소개](https://a.com/about): 설명\n");
  assert.deepEqual([v.exists, v.valid, v.hasH1, v.links], [true, true, true, 1]);
});
test("200 이지만 HTML 이면 없음(soft-404)", () => {
  const v = validateLlms(200, "<!DOCTYPE html><html><body>Not found</body></html>");
  assert.equal(v.exists, false);
  assert.match(v.note ?? "", /HTML/);
});
test("파일은 있으나 H1·링크가 없으면 형식 미흡", () => {
  const v = validateLlms(200, "그냥 텍스트\n안내문");
  assert.equal(v.exists, true);
  assert.equal(v.valid, false);
  assert.match(v.note ?? "", /H1/);
  assert.match(v.note ?? "", /링크/);
});
test("404·빈 응답은 없음", () => {
  assert.equal(validateLlms(404, "x").exists, false);
  assert.equal(validateLlms(200, "  \n").exists, false);
});
