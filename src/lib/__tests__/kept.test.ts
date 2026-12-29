import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (n: string) => JSON.parse(fs.readFileSync(new URL(`../../../data/derived/${n}.json`, import.meta.url), "utf8"));

test("4주 개근: 모든 기록이 저장한 네 주의 짧은 값에 다 있고, 빠뜨린 것이 없다", () => {
  const k = read("kept"), past = read("forecast-past").weeks as Record<string, string[]>;
  const sets = k.weeks.map((w: string) => new Set(past[w]));
  const all = past[k.weeks[0]].filter((id) => sets.every((s: Set<string>) => s.has(id)));
  assert.deepEqual(k.items.map((i: { id: string }) => i.id).sort(), [...new Set(all)].sort());
  assert.equal(Object.values(read("kept-domains") as Record<string, number>).reduce((a, b) => a + b, 0), k.items.length);
});
