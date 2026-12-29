import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { firstOf, firsts, same, sameFor, spread, tally, type Firsts, type PickRaw, type Same } from "../footnotes/picks.ts";

const e = (id: string, rank: number | null) => ({ id, name: id.toUpperCase(), rank });
const q = (week: string, rs: [string, string | null, string[]][]): PickRaw => ({ slug: "s", data: { week_start: week, question: { text: "질문" }, models: [{ model_id: "m1", name: "하나" }], responses: rs.map(([model_id, first, urls]) => ({ model_id, entities: first ? [e("z", 2), e(first, 1)] : [], citations: urls.map((url) => ({ url, title: "" })) })) } });

test("맨 앞 이름은 순위가 가장 앞선 것이고 순위가 없으면 고르지 않는다", () => {
  assert.equal(firstOf({ model_id: "m", entities: [e("b", 3), e("a", 1), e("c", null)] })!.id, "a");
  assert.equal(firstOf({ model_id: "m", entities: [e("c", null)] }), null);
  assert.equal(firstOf({ model_id: "m" }), null);
});

test("두 AI 가 함께 단 글만 세고 www, m, 끝 빗금은 같은 글이다", () => {
  const r = same([q("2026-12-20", [["m1", "a", ["https://www.x.com/p/", "https://y.com/1", "https://solo.com/"]], ["m2", "b", ["https://x.com/p"]], ["m3", "a", ["https://m.y.com/1"]], ["m4", null, ["https://solo.com"]]])]);
  assert.deepEqual([r.articles, r.split], [2, 1]);
  assert.deepEqual(r.items[0].picks, [{ ai: "하나", name: "A" }, { ai: "m2", name: "B" }]);
  assert.equal(spread(r.items).length, 1);
});

test("한 주 뒤 1위가 같았는지는 두 주 모두 1위가 있을 때만 센다", () => {
  const r = firsts([[q("w1", [["m1", "a", []], ["m2", "a", []]])], [q("w2", [["m1", "a", []], ["m2", null, []]])], [q("w3", [["m1", "b", []], ["m2", "a", []]])]]);
  assert.deepEqual([r.pairs, r.stayed, r.runs, r.steady], [2, 1, 1, 0]);
  assert.deepEqual(r.questions[0].cells, [[0, 0, 1], [0, null, 0]]);
  assert.deepEqual(tally(r.questions[0], 0), { hit: 4, total: 5 });
});

test("주소로 내 글 찾기", () => {
  const items = [{ slug: "s", question: "", url: "", title: "", host: "blog.a.com", picks: [], split: false }];
  assert.equal(sameFor(items, "https://www.a.com/x")!.items.length, 1);
  assert.equal(sameFor(items, "b.com")!.items.length, 0);
  assert.equal(sameFor(items, "그냥 글"), null);
});

test("저장한 두 표의 수가 서로 맞는다", () => {
  const s: Same = JSON.parse(fs.readFileSync("data/derived/same.json", "utf8"));
  assert.equal(s.items.length, s.articles);
  assert.equal(s.items.filter((i) => i.split).length, s.split);
  assert.ok(s.items.every((i) => i.picks.length >= 2));
  const f: Firsts = JSON.parse(fs.readFileSync("data/derived/firsts.json", "utf8"));
  assert.ok(f.stayed <= f.pairs && f.steady <= f.runs);
  for (const x of f.questions) for (const row of x.cells) {
    assert.equal(row.length, f.weeks.length);
    assert.ok(row.every((c) => c === null || c < x.names.length));
  }
});
