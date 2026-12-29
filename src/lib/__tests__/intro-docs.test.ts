import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const file = (p: string) => new URL(`../../../${p}`, import.meta.url);
const read = (p: string) => readFileSync(file(p), "utf8");

test("소개 자료: 12월 27일 주 수는 저장한 값과 같고 글마다 출처가 있다", () => {
  const week = JSON.parse(read("data/derived/door-weeks.json")).weeks.at(-1);
  // 새 주가 들어오면 지난 주 판정도 새로 읽은 robots.txt 로 다시 세므로, 글을 쓴 때의 값과 견주는 것은 12월 27일 주가 최신일 때만 한다
  if (week.week === "2026-12-27") for (const f of ["docs/INTRO.md", "docs/RELEASE-v0.1.0.md"]) assert.ok(read(f).includes(`${week.answers}개 가운데 ${week.answersWithShut}개`), f);
  const texts = [...read("docs/INTRO.md").matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1]);
  assert.ok(texts.length > 0);
  for (const t of texts) assert.ok(t.includes("GenRank.com API, 출처: GenRank.com"), t);
});

test("소개 자료: 상대 링크가 모두 있는 파일을 가리킨다", () => {
  for (const f of ["docs/INTRO.md", "docs/ROBOTS_TXT.md", "README.md"]) {
    const base = file(f);
    for (const [, to] of read(f).matchAll(/(?:\]\(|src=")((?!https?:|#)[^)"#]+)/g)) assert.ok(existsSync(new URL(to, base)), `${f} → ${to}`);
  }
});
