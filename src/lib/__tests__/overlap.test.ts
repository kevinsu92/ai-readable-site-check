import { test } from "node:test";
import assert from "node:assert/strict";
import { overlap } from "../footnotes/overlap.ts";
import type { Footnotes } from "../footnotes/summary.ts";

test("같은 질문에서 AI 한 곳만 단 주소를 센다", () => {
  const d = { sheets: [{ answers: [
    { modelId: "a", footnotes: [{ url: "x" }, { url: "y" }, { url: "y" }] },
    { modelId: "b", footnotes: [{ url: "x" }] },
  ] }] } as unknown as Footnotes;
  assert.deepEqual(overlap(d), { pages: 2, single: 1 });
});
