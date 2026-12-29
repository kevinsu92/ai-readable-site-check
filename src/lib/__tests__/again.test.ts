import { test } from "node:test";
import assert from "node:assert/strict";
import { again } from "../footnotes/again.ts";
import type { Week, WeekCase } from "../footnotes/weekly.ts";

const c = (slug: string, url: string, door = "shut"): WeekCase => ({ slug, text: slug, modelId: "anthropic/x", url, domain: "a.kr", doors: { claude: door, gpt: "open", google: "open", naver: "open" } as WeekCase["doors"] });
const week = (w: string, cases: WeekCase[]): Week => ({ week: w, methodology: "7.0", questions: 1, answers: 1, answersWithShut: 1, cases });
const W = ["2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27"];

test("또 그 자리: 글이 달라도 네 주 이어진 자리만, 그 AI에게 막힌 글만 센다", () => {
  const got = again(W.map((w, i) => week(w, [c("q", `https://a.kr/${i}`), ...(i === 2 ? [] : [c("r", "https://a.kr/r")]), c("s", "https://a.kr/s", "open")])));
  assert.deepEqual(got.seats.map((s) => [s.slug, s.weeks.length]), [["q", 4]]);
  assert.equal(got.ever, 2);
});

test("또 그 자리: 최근 주에 끊기면 세지 않는다", () => {
  const got = again([...W.map((w) => week(w, [c("q", "https://a.kr/1")])), week("2027-01-03", [])]);
  assert.equal(got.seats.length, 0);
});
