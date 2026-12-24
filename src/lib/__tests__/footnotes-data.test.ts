import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize, type QuestionSheet } from "../footnotes/summary.ts";

test("같은 주소는 한 쪽으로 세고 읽은 쪽만 분모에 든다", () => {
  const f = (url: string, verdict: "paid" | "unreadable") => ({ url, domain: "a", verdict, reason: verdict === "unreadable" ? ("robots" as const) : undefined });
  const sheet: QuestionSheet = { slug: "q", text: "q", categoryKey: "c", categoryName: "c", answers: [
    { modelId: "m1", names: [], footnotes: [f("u1", "paid"), f("u2", "unreadable")] },
    { modelId: "m2", names: [], footnotes: [f("u1", "paid")] },
  ] };
  assert.deepEqual(summarize([sheet]), { questions: 1, answers: 2, answersWithPaid: 2, pages: 2, readable: 1, paid: 1, robots: 1 });
  assert.equal(summarize([]).answers, 0);
});
