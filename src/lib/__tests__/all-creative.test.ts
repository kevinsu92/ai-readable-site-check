import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { citeKey, seenBefore, sharedPages } from "../footnotes/sheet-extra.ts";
import { forecastKeys } from "../footnotes/forecast.ts";
import { seatRows, shutStayed } from "../footnotes/again.ts";
import type { Week } from "../footnotes/weekly.ts";
import type { QuestionSheet } from "../footnotes/summary.ts";

const sheet = { slug: "s", answers: [{ modelId: "a", footnotes: [{ url: "u" }, { url: "v" }] }, { modelId: "b", footnotes: [{ url: "u" }] }] } as unknown as QuestionSheet;

test("지난주 표시는 예보와 같은 키로 앞 주만 본다", () => {
  assert.deepEqual([citeKey("s", "a", "u")], forecastKeys({ sheets: [{ slug: "s", answers: [{ modelId: "a", footnotes: [{ url: "u" }] }] }] }));
  assert.deepEqual([...seenBefore(sheet, "2026-12-27", { week: "2026-12-20", keys: [citeKey("s", "a", "u")] })], ["a|u"]);
  assert.equal(seenBefore(sheet, "2027-01-03", { week: "2026-12-20", keys: [citeKey("s", "a", "u")] }).size, 0);
});

test("두 AI 이상이 함께 단 글", () => assert.deepEqual(sharedPages(sheet), { total: 2, shared: 1 }));

test("자리 표와 다시 달린 수는 저장 자료에서 센다", () => {
  const { weeks } = JSON.parse(fs.readFileSync("data/derived/door-weeks.json", "utf8")) as { weeks: Week[] };
  const { rows } = seatRows(weeks);
  assert.ok(rows.every((r) => r.counts.length === weeks.length && r.n === r.counts.filter(Boolean).length && r.n > 0));
  const s = shutStayed(weeks);
  assert.ok(s.stayed <= s.total);
});
