import test from "node:test";
import assert from "node:assert/strict";
import { fakeGenrank } from "./helpers/fake-net.ts";
import { topTen } from "../compare.ts";

process.env.GENRANK_API_KEY = ["grk", "test", "only", "value"].join("_");
const rankings = Array.from({ length: 12 }, (_, i) => ({ id: `none-${i}`, slug: `s${i}`, name: `곳${i}`, rank: i + 1, score: 1, previous_rank: null }));

test("상위 10곳만 쓰고 브랜드 조회는 5곳까지, 성공한 결과는 다시 부르지 않는다", async () => {
  const { calls } = fakeGenrank({ "/categories/a/rankings": { week_start: "2026-12-27", total: 12, rankings } });
  const t = await topTen("a");
  assert.ok(!("error" in t));
  assert.equal(t.rows.length, 10);
  assert.equal(calls.filter((c) => c.endsWith("/overview")).length, 5);
  const before = calls.length;
  await topTen("a");
  assert.equal(calls.length, before);
});

test("실패는 저장해 두지 않아 다음에 다시 부른다", async () => {
  const { calls } = fakeGenrank({});
  assert.ok("error" in (await topTen("b")));
  assert.ok("error" in (await topTen("b")));
  assert.equal(calls.length, 2);
});

test("topTen: 200 인데 순위 칸이 없으면 던지지 않고 이유를 돌려준다", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("{}", { status: 200, headers: { "content-type": "application/json" } }));
  const key = process.env.GENRANK_API_KEY;
  process.env.GENRANK_API_KEY = ["grk", "test", "only"].join("_");
  try {
    assert.ok("error" in (await topTen("odd-shape")));
  } finally {
    if (key === undefined) delete process.env.GENRANK_API_KEY; else process.env.GENRANK_API_KEY = key;
  }
});
