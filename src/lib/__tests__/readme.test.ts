import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// 처음 온 사람이 README 앞부분에서 실행 방법과 GenRank API 경로를 바로 찾게 한다.
test("README 앞부분에 실행 방법과 GenRank API 경로가 있다", () => {
  const head = readFileSync(new URL("../../../README.md", import.meta.url), "utf8").slice(0, 2500);
  for (const s of ["## 실행", "## 쓴 GenRank API 경로", "/entities/search?domain=", "/categories/{key}/rankings", "/questions/{slug}/results"]) {
    assert.ok(head.includes(s), `앞부분에 없음: ${s}`);
  }
});
