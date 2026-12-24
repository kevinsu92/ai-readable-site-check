import { test } from "node:test";
import assert from "node:assert/strict";
import { mineFor } from "../footnotes/mine.ts";
import type { Footnotes } from "../footnotes/summary.ts";

const f = (domain: string, path = "/a", door: "open_cited" | "shut_but_cited" | "excluded" = "open_cited") => ({ url: `https://${domain}${path}`, domain, door });
const d: Footnotes = {
  weekStart: "2026-12-20", robotsReadOn: "2026-12-24", models: {}, hosts: {},
  sheets: [
    { slug: "q1", text: "질문1", categoryKey: "bags", categoryName: "가방", answers: [
      { modelId: "openai/gpt", footnotes: [f("mine.kr", "/x"), f("other.com")] },
      { modelId: "anthropic/claude", footnotes: [f("mine.kr", "/y", "shut_but_cited"), f("other.com")] },
    ] },
    { slug: "q2", text: "질문2", categoryKey: "bank", categoryName: "은행", answers: [{ modelId: "openai/gpt", footnotes: [f("bank.com")] }] },
  ],
};

test("실린 횟수와 막아 둔 횟수를 센다", () => {
  const m = mineFor(d, "www.mine.kr");
  assert.equal(m.hits.length, 2);
  assert.equal(m.shut, 1);
  assert.equal(m.answers, 3);
  assert.equal(m.instead, null);
});

test("방금 읽은 robots.txt 로 다시 판정한다", () => {
  assert.equal(mineFor(d, "mine.kr", { robots: "" }).shut, 0);
  assert.equal(mineFor(d, "mine.kr", { robots: "User-agent: *\nDisallow: /" }).shut, 2);
});

test("0번이면 같은 분야에서 실린 곳을, 분야가 표본에 없으면 전체에서 알려 준다", () => {
  const same = mineFor(d, "none.kr", { categoryKey: "bank" });
  assert.deepEqual(same.instead, { category: { key: "bank", name: "은행" }, top: [{ domain: "bank.com", answers: 1 }] });
  const all = mineFor(d, "none.kr", { categoryKey: "toys" });
  assert.equal(all.instead?.category, null);
  assert.deepEqual(all.instead?.top[0], { domain: "mine.kr", answers: 2 });
});
