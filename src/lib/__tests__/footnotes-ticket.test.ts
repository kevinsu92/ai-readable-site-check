import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { byFamily, type Ticket } from "../footnotes/ticket.ts";
import { summarize, type Footnotes } from "../footnotes/summary.ts";

const d = JSON.parse(fs.readFileSync(new URL("../../../data/derived/footnotes.json", import.meta.url), "utf8")) as Footnotes;

test("검표 문제는 각주마다 출처 종류가 달라 답이 하나로 갈리고 사이트 이름을 싣지 않는다", () => {
  const t = JSON.parse(fs.readFileSync(new URL("../../../data/derived/ticket.json", import.meta.url), "utf8")) as Ticket;
  assert.equal(t.stubs.filter((s) => s.shut && s.rule).length, 1);
  assert.equal(new Set(t.stubs.map((s) => s.label)).size, t.stubs.length);
  assert.ok(t.stubs.length >= 3);
  for (const s of t.stubs) assert.doesNotMatch(s.label, /\.(com|kr|net|org|me)\b/);
});

test("AI별 집계를 더하면 전체 집계와 같다", () => {
  const rows = byFamily(d);
  const all = summarize(d.sheets);
  assert.equal(rows.reduce((n, r) => n + r.answers, 0), all.answers);
  assert.equal(rows.reduce((n, r) => n + r.withShut, 0), all.answersWithShut);
});
