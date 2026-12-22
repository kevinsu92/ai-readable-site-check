import test from "node:test";
import assert from "node:assert/strict";
import { FALLBACK_CATEGORY, categoryLabel, typeLabel } from "../labels.ts";

test("출처 유형은 한글로, 모르는 값은 '기타'", () => {
  assert.equal(typeLabel("portal"), "포털");
  assert.equal(typeLabel("social"), "소셜");
  assert.equal(typeLabel("community"), "커뮤니티");
  assert.equal(typeLabel("media"), "언론");
  assert.equal(typeLabel("brand-new-type"), "기타");
  assert.equal(typeLabel(undefined), "기타");
});
test("카테고리 이름: 한글 이름을 우선하고, 내부 키처럼 생긴 값은 쓰지 않는다", () => {
  assert.equal(categoryLabel("캠핑 및 등산 장비", "x"), "캠핑 및 등산 장비");
  assert.equal(categoryLabel(undefined, "아우터 및 재킷"), "아우터 및 재킷");
  assert.equal(categoryLabel("products-fashion-outerwear"), FALLBACK_CATEGORY);
  assert.equal(categoryLabel("products", undefined), FALLBACK_CATEGORY);
  assert.equal(categoryLabel(), FALLBACK_CATEGORY);
  assert.equal(categoryLabel("organizations", "기관"), "기관");
});
