import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { moveFor, wentDark } from "../footnotes/move.ts";
import { citeKey } from "../footnotes/sheet-extra.ts";
import { lostFor } from "../footnotes/lost.ts";
import type { Footnotes } from "../footnotes/summary.ts";

const read = (f: string) => JSON.parse(fs.readFileSync(`data/derived/${f}`, "utf8"));
const f = (url: string) => ({ url, domain: new URL(url).hostname.replace(/^www\./, ""), door: "open_cited" as const });
const d: Footnotes = {
  weekStart: "2026-12-27", robotsReadOn: "2026-12-28", models: { "openai/gpt": "GPT", "anthropic/claude": "Claude" }, hosts: {},
  sheets: [{ slug: "q1", text: "질문1", categoryKey: "bags", categoryName: "가방", answers: [
    { modelId: "openai/gpt", footnotes: [f("https://www.mine.kr/x"), f("https://mine.kr/new")] },
    { modelId: "anthropic/claude", footnotes: [f("https://mine.kr/x")] },
  ] }],
};
// 앞 주에는 다른 AI 가 끝 빗금을 붙여 달았다. 같은 글이다
const before = { week: "2026-12-20", keys: [citeKey("q1", "anthropic/claude", "https://mine.kr/x/")] };
const gone = { prevWeek: "2026-12-20", week: "2026-12-27", items: [{ host: "mine.kr" }, { host: "gone.kr" }] };

test("남은 창, 새 창, 꺼진 창을 센다. 두 AI 가 단 같은 글은 창 하나다", () => {
  assert.deepEqual(moveFor(d, "www.mine.kr", before, gone), { from: "2026-12-20", now: 2, fresh: 1, gone: 1 });
  assert.deepEqual(moveFor(d, "gone.kr", before, gone), { from: "2026-12-20", now: 0, fresh: 0, gone: 1 });
  assert.deepEqual(wentDark(d, before, gone), { sites: 2, dark: 1 });
});

test("바로 이어진 두 주가 아니면 견주지 않는다", () => {
  assert.equal(moveFor({ ...d, weekStart: "2027-01-03" }, "mine.kr", before, gone), null);
  assert.equal(wentDark(d, { ...before, week: "2026-12-13" }, gone), null);
});

test("저장본: 사이트별로 센 창을 모두 더하면 질문별로 따로 세어 둔 수와 같다", () => {
  const now = read("footnotes.json") as Footnotes, prev = read("prev-week.json"), lost = read("lost.json");
  const weeks = read("question-weeks.json") as { fresh: number; kept: number; gone: number }[];
  if (!wentDark(now, prev, lost)) return;
  const hosts = new Set([...now.sheets.flatMap((s) => s.answers.flatMap((a) => a.footnotes.map((x) => new URL(x.url).hostname.replace(/^(www|m)\./, "")))), ...lost.items.map((i: { host: string }) => i.host)]);
  const sum = { now: 0, fresh: 0, gone: 0 };
  for (const h of hosts) { const m = moveFor(now, h as string, prev, lost)!; sum.now += m.now; sum.fresh += m.fresh; sum.gone += m.gone; }
  const want = (k: "fresh" | "kept" | "gone") => weeks.reduce((n, w) => n + w[k], 0);
  assert.deepEqual(sum, { now: want("fresh") + want("kept"), fresh: want("fresh"), gone: want("gone") });
});

test("저장본: 꺼진 창 수는 '꺼진 글 보기'에 나오는 글 수와 같다", () => {
  const now = read("footnotes.json") as Footnotes, prev = read("prev-week.json"), lost = read("lost.json");
  if (!wentDark(now, prev, lost)) return;
  for (const host of new Set<string>(lost.items.map((i: { host: string }) => i.host))) {
    assert.equal(lostFor(lost.items, host, true)?.items.length ?? 0, moveFor(now, host, prev, lost)!.gone, host);
  }
});
