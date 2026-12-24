import test from "node:test";
import assert from "node:assert/strict";
import { brandTitle } from "../brand-meta.ts";
import { brokenMeta } from "../meta-guard.ts";

test("저장 데이터에 없는 카테고리여도 제목에 undefined 가 들어가지 않는다", () => {
  assert.equal(brandTitle("Patagonia", { rank: 3 }, [undefined, undefined]), "Patagonia AI 추천 3위, 사이트는 AI에 열려 있을까");
  assert.equal(brandTitle("Patagonia", { rank: 3 }, ["아우터 및 재킷", undefined]), "Patagonia AI 추천 아우터 및 재킷 3위, 사이트는 AI에 열려 있을까");
  assert.equal(brandTitle("A", { rank: 1 }, ["outer-jackets", "아우터"]), "A AI 추천 아우터 1위, 사이트는 AI에 열려 있을까");
  assert.equal(brandTitle("A", undefined, []), "A AI 추천 순위, 사이트는 AI에 열려 있을까");
});

test("머리 값에 샌 undefined, null, NaN 을 찾는다", () => {
  assert.equal(brokenMeta('<title>x undefined 3위</title><meta name="description" content="평균 NaN점"/><meta property="og:title" content="null 순위"/>').length, 3);
  assert.deepEqual(brokenMeta('<title>Nullable 안내</title><meta name="description" content="정상"/>'), []);
});
