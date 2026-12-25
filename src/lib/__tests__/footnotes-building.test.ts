import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { building, leftOut, retention, sameUrl, VISITORS, type Building, type RawQuestion } from "../footnotes/building.ts";
import { view, layout, PREV_BIT, UNKNOWN_BIT } from "../footnotes/building-view.ts";
import { judgeAll } from "../footnotes/doors.ts";
import type { Footnotes } from "../footnotes/summary.ts";

const q = (week: string, model: string, urls: string[]): RawQuestion => ({ category: "c", slug: "s", data: { week_start: week, question: { text: "질문" }, responses: [{ model_id: model, citations: urls.map((url) => ({ url })) }] } });

test("어느 AI가 실었든 네 검색 봇의 규칙에 대 보고 플랫폼 글은 뺀다", () => {
  const robots = { "https://a.kr": { text: "User-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nDisallow: /\n" }, "https://b.kr": { text: null } };
  const list = [q("2026-12-20", "anthropic/claude-x", ["https://a.kr/1", "https://b.kr/1", "https://blog.naver.com/x", "https://www.youtube.com/watch?v=1"])];
  const b = building([list], robots, new Map(), "2026-12-24");
  assert.equal(b.total, 2);
  assert.deepEqual(b.shut, { google: 0, naver: 0, gpt: 1, claude: 0 });
  assert.equal(b.unknown, 1);
  assert.equal(b.openAll, 0); // 읽지 못한 곳은 열림으로 세지 않는다
  assert.match(b.floors[0].windows[0].shut!.rules.gpt!, /Disallow: \//);
  assert.deepEqual(b.floors[0].windows[0].shut!.weeks, [{ week: "2026-12-20", who: ["claude"] }]);
  assert.equal(view(b).floors[0].windows[1][1], UNKNOWN_BIT);
  assert.ok(leftOut("m.blog.naver.com") && leftOut("old.reddit.com") && !leftOut("v.daum.net"));
});

test("앞 주에도 각주였던 주소만 표시해 화면에 비트로 넘긴다", () => {
  const b = building([[q("2026-12-13", "openai/gpt-6-luna", ["https://www.a.kr/1/"])], [q("2026-12-20", "anthropic/claude-x", ["https://a.kr/1", "https://a.kr/2"])]], {}, new Map(), "2026-12-24");
  assert.deepEqual(b.floors[0].windows.map((w) => !!w.prev), [true, false]);
  assert.deepEqual(view(b).floors[0].windows.map((w) => !!(w[1] & PREV_BIT)), [true, false]);
});

test("유지율은 같은 질문, 같은 AI의 앞 주 각주와 견준다", () => {
  assert.equal(sameUrl("https://www.a.kr/p/?utm_source=x&id=2"), "a.kr/p?id=2");
  const r = retention([q("w1", "openai/gpt-6-luna", ["https://a.kr/1", "https://a.kr/2"])], [q("w2", "openai/gpt-6-luna", ["https://www.a.kr/1/", "https://a.kr/3"])]);
  assert.deepEqual([r.kept, r.total], [1, 2]);
});

// 원문(data/raw)은 저장소에 없으므로, 커밋한 건물 값이 커밋한 명부 자료의 판정과 같은지 본다.
const read = <T>(f: string) => JSON.parse(fs.readFileSync(new URL(`../../../data/derived/${f}`, import.meta.url), "utf8")) as T;

test("커밋한 건물 값은 명부 자료에서 다시 센 값과 같다", () => {
  const b = read<Building>("building.json");
  const d = read<Footnotes>("footnotes.json");
  const pages = new Map(d.sheets.flatMap((s) => s.answers).flatMap((a) => a.footnotes).filter((f) => !leftOut(new URL(f.url).hostname)).map((f) => [f.url, f]));
  assert.equal(b.total, pages.size);
  const windows = b.floors.flatMap((f) => f.windows);
  assert.equal(windows.length, b.total);
  // 명부 자료는 답한 AI 에게 뺀 각주의 문을 적지 않으므로 그런 주소는 건물에 없다
  for (const v of VISITORS) assert.equal(b.shut[v], [...pages.values()].filter((f) => f.doors?.[v] === "shut").length, v);
  for (const v of VISITORS) assert.equal(b.shut[v], windows.filter((w) => w.doors[v] === "shut").length, v);
  assert.equal(b.anyShut, windows.filter((w) => w.shut).length);
});

test("원문 robots.txt 가 있으면 명부에 적힌 줄과 판정이 같다", { skip: !fs.existsSync(new URL("../../../data/raw/footnotes/robots.json", import.meta.url)) }, () => {
  const robots = JSON.parse(fs.readFileSync(new URL("../../../data/raw/footnotes/robots.json", import.meta.url), "utf8"));
  for (const f of read<Footnotes>("footnotes.json").sheets.flatMap((s) => s.answers).flatMap((a) => a.footnotes)) {
    if (!f.doors) continue;
    const u = new URL(f.url);
    assert.deepEqual(judgeAll(robots[u.origin].text, u.pathname + u.search), f.doors, f.url);
  }
});

test("건물의 창은 화면 너비 안에 놓인다", () => {
  const v = view(read<Building>("building.json"));
  const g = layout(v);
  for (const f of g.floors) for (const [x, y] of f.at) assert.ok(x >= 0 && x + 7 <= 360 && y + 8 <= g.door);
});
