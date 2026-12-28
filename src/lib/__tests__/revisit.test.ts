import { test } from "node:test";
import assert from "node:assert/strict";
import { checkedBefore, parseHist } from "../history.ts";

test("새 측정보다 먼저 점검한 기록만 고른다", () => {
  const recs = [{ at: "2026-12-10T01:00:00Z" }, { at: "2026-12-23T01:00:00Z" }];
  assert.deepEqual(checkedBefore(recs, "2026-12-20"), [recs[0]]);
  assert.deepEqual(checkedBefore(recs, "2026-12-24T00:00:00Z"), recs);
  assert.deepEqual(checkedBefore(recs, ""), []);
});

test("지난번과 달라진 문과 새 각주만 돌려준다", async () => {
  const { doorChanges } = await import("../history.ts");
  const doors = { claude: "open", gpt: "open", google: "open", naver: "open" } as const;
  const prev = { at: "2026-12-13T00:00:00Z", score: 80, llms: false, sitemap: true, crawlers: {}, doors, cited: ["a"] };
  const r = doorChanges(prev, { ...doors, claude: "shut" }, ["a", "b"]);
  assert.deepEqual(r.fresh, ["b"]);
  assert.deepEqual(r.lines, ["Claude 문이 열림이었는데 지금은 닫힘이에요"]);
  assert.equal(doorChanges({ ...prev, doors: undefined, cited: undefined }, doors, ["b"]).compared, false);
});

test("저장값의 모양이 달라도 점검 이력은 빈 값이나 맞는 기록만 돌려준다", () => {
  for (const raw of [null, "null", "[]", "5", '"x"', "{bad", '{"a.com":5}', '{"a.com":[null]}', '{"a.com":[{}]}']) assert.deepEqual(parseHist(raw), {}, String(raw));
  const ok = { at: "2026-12-28T00:00:00Z", crawlers: {} };
  assert.deepEqual(parseHist(JSON.stringify({ "a.com": [null, ok], "b.com": 1 })), { "a.com": [ok] });
});
