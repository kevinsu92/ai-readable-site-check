import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fold, watchCalendar, watchHost } from "../footnotes/calendar.ts";
import { reflectDay } from "../date.ts";

const d = JSON.parse(fs.readFileSync("data/derived/footnotes.json", "utf8"));
const weeks = JSON.parse(fs.readFileSync("data/derived/door-weeks.json", "utf8")).weeks;

test("달력 구독: 도메인만 받는다", () => {
  assert.equal(watchHost("https://www.Daangn.com/path"), "daangn.com");
  for (const bad of ["localhost", "a b.com", "daangn.com\r\nBEGIN:VEVENT", "127.0.0.1", ""]) assert.equal(watchHost(bad), null, bad);
});

test("달력 구독: 이번 주 값과 다음 확인일을 담고 줄은 75바이트를 넘지 않는다", () => {
  const ics = watchCalendar(d, weeks, "daangn.com", "https://example.test");
  assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
  assert.ok(ics.includes(`UID:daangn.com-${d.weekStart}@`));
  assert.ok(ics.includes("UID:daangn.com-next@"));
  for (const l of ics.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 75, l);
  assert.equal(fold("가".repeat(60)).replace(/\r\n /g, ""), "가".repeat(60));
});

test("달력 구독: 지난 주에 막아 둔 글이 실렸던 사이트는 그 주 일정도 남는다", () => {
  const old = weeks.find((w: { week: string }) => w.week < d.weekStart);
  const hit = old.cases.find((c: { modelId: string; doors: Record<string, string> }) => c.modelId.startsWith("anthropic/") && c.doors.claude === "shut");
  const host = watchHost(hit.domain)!;
  assert.ok(watchCalendar(d, weeks, host, "https://example.test").includes(`UID:${host}-${old.week}@`));
});

test("다음 반영일은 마감 뒤 휴지 기간을 건너뛴다", () => {
  assert.equal(reflectDay("2026-12-27"), "2027-01-05");
  assert.equal(reflectDay("2027-01-03"), "2027-01-26");
  assert.equal(reflectDay("2027-01-10"), "2027-01-26");
  assert.equal(reflectDay("2027-01-24"), "2027-02-02");
});
