import { test } from "node:test";
import assert from "node:assert/strict";
import { brief } from "../footnotes/brief.ts";

test("열두 어절까지는 그대로, 넘으면 줄이고 줄였다는 표시를 남긴다", () => {
  const twelve = Array.from({ length: 12 }, (_, i) => `말${i}`).join(" ");
  assert.equal(brief(twelve), twelve);
  assert.equal(brief(`${twelve} 더`), `${twelve}…`);
});
