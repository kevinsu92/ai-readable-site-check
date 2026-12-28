import { test } from "node:test";
import assert from "node:assert/strict";
import { isMine, typedHost } from "../footnotes/typed.ts";

test("적는 중인 글은 주소 모양일 때만 이름으로 본다", () => {
  assert.equal(typedHost("https://www.GenRank.com/ko-kr?x=1"), "genrank.com");
  for (const x of ["", "genrank", "genrank.", "genrank.c", "co.kr", "www."]) assert.equal(typedHost(x), "", x);
});
test("내 창은 같은 이름과 그 아래 이름만이다", () => {
  assert.ok(isMine("a.tistory.com", "tistory.com"));
  assert.ok(!isMine("nottistory.com", "tistory.com"));
  assert.ok(!isMine("genrank.com", ""));
});
