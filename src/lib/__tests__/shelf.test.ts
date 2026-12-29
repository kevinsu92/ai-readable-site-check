import { test } from "node:test";
import assert from "node:assert/strict";
import { hostKey, shelfOf } from "../shelf.ts";
import type { Footnotes } from "../footnotes/summary.ts";

test("내 책장: 적은 주소를 호스트로 맞춘다", () => {
  for (const [i, h] of [["https://www.Velog.io/@a?x", "velog.io"], ["m.blog.naver.com/abc", "blog.naver.com"], [" namu.wiki. ", "namu.wiki"]]) assert.equal(hostKey(i), h);
});

test("내 책장: 실린 글이 모두 닫혔으면 덧문, 일부면 일부, 자기 회사 곳은 뺀다", () => {
  const door = (claude: string) => ({ claude, gpt: "open", google: "open", naver: "unknown" });
  const note = (url: string, domain: string, claude: string) => ({ url, domain, doors: door(claude) });
  const d = { sheets: [{ slug: "q", answers: [{ footnotes: [note("u1", "a.kr", "shut"), note("u1", "a.kr", "shut"), note("u2", "www.a.kr", "open"), note("u3", "b.kr", "shut"), note("u4", "blog.naver.com", "shut")] }] }] } as unknown as Footnotes;
  assert.deepEqual(shelfOf(d), [["a.kr", 2, ["part", "open", "open", "unknown"], "q"], ["b.kr", 1, ["shut", "open", "open", "unknown"], "q"], ["blog.naver.com", 1, ["shut", "open", "open", "skip"], "q"]]);
});
