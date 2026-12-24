import { test } from "node:test";
import assert from "node:assert/strict";
import { checkedBefore } from "../history.ts";

test("새 측정보다 먼저 점검한 기록만 고른다", () => {
  const recs = [{ at: "2026-12-10T01:00:00Z" }, { at: "2026-12-23T01:00:00Z" }];
  assert.deepEqual(checkedBefore(recs, "2026-12-20"), [recs[0]]);
  assert.deepEqual(checkedBefore(recs, "2026-12-24T00:00:00Z"), recs);
  assert.deepEqual(checkedBefore(recs, ""), []);
});
