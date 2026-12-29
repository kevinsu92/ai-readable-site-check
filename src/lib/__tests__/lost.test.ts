import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { doorFacts, lost, lostFor, readable, type Lost, type LostRaw } from "../footnotes/lost.ts";

const q = (week: string, urls: string[]): LostRaw => ({ slug: "s", data: { week_start: week, question: { text: "질문" }, models: [{ model_id: "m", name: "AI" }], responses: [{ model_id: "m", citations: urls.map((url) => ({ url, title: "제목이 여덟 글자 넘음" })) }] } });

test("다시 달리지 않은 글만 빠진 글이고 www, m, 끝 빗금은 같은 글이다", () => {
  const r = lost([q("2026-12-20", ["https://www.a.com/x/", "https://b.com/y"])], [q("2026-12-27", ["https://a.com/x"])], { "https://b.com": { text: "" } }, "2026-12-24");
  assert.equal(r.total, 2);
  assert.equal(r.gone, 1);
  assert.deepEqual(r.items.map((i) => [i.host, i.models, i.open]), [["b.com", ["AI"], true]]);
  assert.deepEqual([r.openTotal, r.openGone], [1, 1]);
});

test("robots.txt 를 읽지 못했으면 문 상태를 적지 않는다", () => {
  assert.deepEqual(doorFacts(null, new URL("https://a.com/")), {});
  assert.deepEqual(doorFacts(undefined, new URL("https://a.com/")), {});
});

test("닫는 줄은 이름으로 적고, 명부에서 빼는 곳이 있으면 '모두 열림'이라고 하지 않는다", () => {
  assert.ok(doorFacts("User-agent: *\nDisallow: /", new URL("https://a.com/")).shut!.length === 4);
  assert.deepEqual(doorFacts("", new URL("https://blog.naver.com/x")), {});
});

test("주소로 내 글 찾기", () => {
  const items = [{ slug: "s", question: "", title: "", host: "blog.a.com", models: [] }];
  assert.equal(lostFor(items, "https://www.a.com/path")!.items.length, 1);
  assert.equal(lostFor(items, "b.com")!.items.length, 0);
  assert.equal(lostFor(items, "그냥 글"), null);
  assert.equal(readable({ ...items[0], title: "tistory.com" }), false);
});

test("저장한 자료의 빠진 수는 질문별 새로, 빠짐 자료와 같다", () => {
  const read = (f: string) => JSON.parse(fs.readFileSync(`data/derived/${f}`, "utf8"));
  const l = read("lost.json") as Lost;
  const weeks = read("question-weeks.json") as { week: string; gone: number; kept: number }[];
  assert.equal(l.week, weeks[0].week);
  assert.equal(l.gone, weeks.reduce((n, w) => n + w.gone, 0));
  assert.equal(l.total, weeks.reduce((n, w) => n + w.gone + w.kept, 0));
  assert.equal(l.items.length, l.gone);
});
