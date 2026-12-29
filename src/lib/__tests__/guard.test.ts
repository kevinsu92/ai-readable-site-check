import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { guests } from "../footnotes/guard.ts";
import type { Week } from "../footnotes/weekly.ts";

const weeks: Week[] = JSON.parse(fs.readFileSync("data/derived/door-weeks.json", "utf8")).weeks;

test("하루 문지기: 돌려보낼 손님은 모두 그 주에 각주로 달린 막은 글이다", () => {
  for (const w of weeks) for (const g of guests(w).filter((x) => x.answer === "out")) {
    assert.ok(w.cases.some((c) => c.slug === g.slug && c.rule === g.sign && c.doors[g.family] === "shut"), `${w.week} ${g.slug}`);
  }
});

test("하루 문지기: 들일 손님은 문패에 불리지 않고 그 글이 열려 있다", () => {
  for (const w of weeks) for (const g of guests(w).filter((x) => x.answer === "in")) {
    assert.ok(!g.sign.includes(g.bot) && !/user-agent\s*:\s*\*/i.test(g.sign));
    assert.ok(w.cases.some((c) => c.rule === g.sign && c.doors[g.family] === "open"));
  }
});

test("하루 문지기: 막은 글이 없는 주에는 손님도 없다", () => assert.deepEqual(guests({ ...weeks[0], cases: [] }), []));
