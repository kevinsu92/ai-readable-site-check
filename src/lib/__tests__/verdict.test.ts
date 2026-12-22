import test from "node:test";
import assert from "node:assert/strict";
import { decideVerdict, type LiveLike, type SavedBrandLike } from "../verdict.ts";

const url = (s: string) => `https://g/e/${s}`;
const cat = (key: string, total: number, rank = 5) => ({ key, name: key, rank, total });
const saved: SavedBrandLike = { id: "p", slug: "patagonia-2", name: "Patagonia", categories: [cat("sports", 3974, 15), cat("camping", 496, 22)] };
const live = (o: Partial<LiveLike>): LiveLike => ({ state: "unavailable", ...o });

test("실시간 조회가 찾으면 live 결과(가장 좁은 카테고리 먼저)", () => {
  const v = decideVerdict(live({ state: "found", entity: { id: "p", slug: "patagonia-2", name: "Patagonia", citedAnswers: 5 }, categories: [cat("a", 3000), cat("b", 400)] }), saved, url);
  assert.equal(v.state, "found");
  assert.equal(v.source, "live");
  assert.equal(v.categories[0].key, "b");
  assert.equal(v.citedAnswers, 5);
});
test("실시간 조회가 안 되면(키 없음 등) 저장본에 있는 브랜드는 브랜드로 판정 — '브랜드가 아니다'가 나오지 않는다", () => {
  const v = decideVerdict(live({ state: "unavailable", message: "키 없음" }), saved, url);
  assert.equal(v.state, "found");
  assert.equal(v.source, "saved");
  assert.equal(v.categories[0].key, "camping");
  assert.equal(v.categories[0].rank, 22);
});
test("저장본에 없고 조회도 안 되면 '판단 불가'(브랜드가 아니라고 단정하지 않는다)", () => {
  const v = decideVerdict(live({ state: "unavailable", message: "키 없음" }), null, url);
  assert.equal(v.state, "unknown");
  assert.equal(v.message, "키 없음");
});
test("조회가 결과 없음이고 저장본에도 없을 때만 not_found", () => {
  assert.equal(decideVerdict(live({ state: "not_found" }), null, url).state, "not_found");
  assert.equal(decideVerdict(live({ state: "not_found" }), saved, url).state, "found");
});
