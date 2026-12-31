import { test } from "node:test";
import assert from "node:assert/strict";
import { storedCount } from "../footnotes/stored-count.ts";
import type { Footnotes } from "../footnotes/summary.ts";

const foot = (domain: string, url: string) => ({ domain, url, door: "open" });
const d = { weekStart: "2026-12-27", robotsReadOn: "2026-12-28", models: {}, hosts: {}, sheets: [{ slug: "q", text: "질문", categoryKey: "c", categoryName: "분야", answers: [
  { modelId: "anthropic/x", footnotes: [foot("a.com", "https://a.com/1"), foot("b.com", "https://b.com/1")] },
  { modelId: "openai/x", footnotes: [foot("a.com", "https://a.com/1")] },
] }] } as unknown as Footnotes;

test("점검을 기다리기 전에 저장한 자료로 실린 횟수와 창 수를 센다", () => {
  assert.deepEqual(storedCount(d, "a.com"), { week: "2026-12-27", answers: 2, hits: 2, pages: 1 });
  assert.deepEqual(storedCount(d, "none.com"), { week: "2026-12-27", answers: 2, hits: 0, pages: 0 });
});

test("자료가 없거나 사람마다 따로 쓰는 큰 곳이면 숫자를 내지 않는다", () => {
  assert.equal(storedCount({ ...d, sheets: [] }, "a.com"), null);
  assert.equal(storedCount(d, "blog.naver.com"), null);
});
