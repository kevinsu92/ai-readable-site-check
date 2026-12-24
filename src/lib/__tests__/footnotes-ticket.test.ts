import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { byFamily, ticket } from "../footnotes/ticket.ts";
import { summarize, type Footnotes } from "../footnotes/summary.ts";

const d = JSON.parse(fs.readFileSync(new URL("../../../data/derived/footnotes.json", import.meta.url), "utf8")) as Footnotes;

test("검표는 막았는데 실린 각주가 있는 답 하나를 보여 주고 사이트 이름을 싣지 않는다", () => {
  const t = ticket(d)!;
  assert.ok(t.stubs.some((s) => s.shut && s.rule));
  assert.ok(t.stubs.some((s) => !s.shut));
  for (const s of t.stubs) assert.doesNotMatch(s.label, /\.(com|kr|net|org)\b/);
});

test("AI별 집계를 더하면 전체 집계와 같다", () => {
  const rows = byFamily(d);
  const all = summarize(d.sheets);
  assert.equal(rows.reduce((n, r) => n + r.answers, 0), all.answers);
  assert.equal(rows.reduce((n, r) => n + r.withShut, 0), all.answersWithShut);
});
