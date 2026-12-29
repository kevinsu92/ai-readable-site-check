import { test } from "node:test";
import assert from "node:assert/strict";
import { isMine, typedHost, whyDark } from "../footnotes/typed.ts";

test("적는 중인 글은 주소 모양일 때만 이름으로 본다", () => {
  assert.equal(typedHost("https://www.GenRank.com/ko-kr?x=1"), "genrank.com");
  for (const x of ["", "genrank", "genrank.", "genrank.c", "co.kr", "www."]) assert.equal(typedHost(x), "", x);
});
test("내 창은 같은 이름과 그 아래 이름만이다", () => {
  assert.ok(isMine("a.tistory.com", "a.tistory.com"));
  assert.ok(isMine("m.shop.co.kr", "shop.co.kr"));
  assert.ok(!isMine("nottistory.com", "tistory.com"));
  assert.ok(!isMine("genrank.com", ""));
});
test("함께 쓰는 곳과 건물에서 뺀 곳은 남의 창을 켜지 않는다", () => {
  for (const h of ["tistory.com", "brunch.co.kr", "v.daum.net", "daum.net", "instagram.com"]) assert.ok(whyDark(h) === "shared" && !isMine(`a.${h}`, h) && !isMine(h, h), h);
  assert.equal(whyDark("blog.naver.com"), "left");
});
test("붙여 넣은 주소의 군더더기를 뗀다", () => {
  for (const x of ["genrank.com.", "genrank.com,", "@genrank.com", "https://user:pw@genrank.com:443/a", "//genrank.com", "brunch.genrank.com/@me"]) assert.ok(typedHost(x).endsWith("genrank.com"), x);
  for (const x of ["co.jp", "com.au", "내 사이트 genrank.com", `${"a".repeat(300)}.com`]) assert.equal(typedHost(x), "", x);
});
