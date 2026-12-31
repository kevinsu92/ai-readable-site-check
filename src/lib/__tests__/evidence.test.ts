// 코드만 읽어도 두 가지를 확인할 수 있게 한곳에 모은 시험이다.
// 1) 화면마다 title, description, canonical, openGraph 가 있다(만드는 함수: src/lib/page-meta.ts).
// 2) GenRank 자료를 보여 주는 화면은 그 곁에 GenRank.com 원문 링크를 건다(만드는 함수: src/lib/genrank.ts).
// 실제 응답의 <head> 는 meta.check.mjs(npm run test:meta)가 서버를 띄워 다시 본다.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PAGES, pageMeta, articleMeta, brandMeta, categoryMeta, questionMeta, questionText, weekMeta, keptMeta, checkMeta } from "../page-meta.ts";
import { GENRANK_ORIGIN, genrankBrandUrl, genrankCategoryUrl, genrankQuestionUrl, genrankSourcesUrl } from "../genrank.ts";

const src = new URL("../../", import.meta.url);
const read = (file: string) => fs.readFileSync(new URL(file, src), "utf8");
const pages = fs.readdirSync(new URL("app/", src), { recursive: true, encoding: "utf8" }).filter((f) => /(^|\/)page\.tsx$/.test(f)).map((f) => `app/${f}`);

test("주소가 고정된 화면: canonical 과 og:url 이 그 주소이고 글과 그림이 채워져 있다", () => {
  for (const path of Object.keys(PAGES) as (keyof typeof PAGES)[]) {
    const m = pageMeta(path);
    assert.equal(m.alternates?.canonical, path);
    assert.equal(m.openGraph?.url, path);
    for (const value of [m.openGraph?.title, m.description, m.openGraph?.images]) assert.ok(value, path);
  }
});

test("값에 따라 늘어나는 화면: articleMeta 가 canonical 과 openGraph 를 채운다", () => {
  const m = articleMeta("/brand/sample", "제목", "설명");
  assert.equal(m.alternates?.canonical, "/brand/sample");
  assert.deepEqual([m.openGraph?.url, m.openGraph?.title, m.openGraph?.description], ["/brand/sample", "제목", "설명"]);
});

test("모든 화면이 page-meta.ts 의 함수로 메타를 만든다", () => {
  for (const file of pages) assert.match(read(file), file.includes("[") ? /generateMetadata[\s\S]*(brand|category|question|week|kept)Meta\(/ : /pageMeta\("/, file);
});

test("값에 따라 늘어나는 주소는 종류마다 title, description, canonical 이 다르다", () => {
  const all = [
    brandMeta({ name: "가", slug: "a", top: { rank: 3 }, names: ["아우터"], measured: true, score: 70 }),
    categoryMeta({ key: "k", name: "패션 잡화", thin: false, rows: 3, measured: 3, topAvg: 80, bottomAvg: 40 }),
    questionMeta("q", questionText({ question: "추천해 줘", week: "12월 27일", answers: 6, footnotes: 30, shut: 2 })),
    weekMeta({ week: "2026-12-27", label: "12월 27일 주", answers: 252, shutAnswers: 12, hasDiff: true }),
    keptMeta({ id: "abc", domain: "example.com", question: "추천해 줘", ai: "Claude" }),
    checkMeta("example.com", true),
  ];
  for (const key of [(m: (typeof all)[number]) => JSON.stringify(m.title), (m: (typeof all)[number]) => m.description, (m: (typeof all)[number]) => String(m.openGraph?.url)])
    assert.equal(new Set(all.map(key)).size, all.length);
  assert.deepEqual(all.slice(0, 5).map((m) => m.alternates?.canonical), ["/brand/a", "/category/k", "/footnotes/q", "/footnotes/week/2026-12-27", "/kept/abc"]);
});

test("GenRank.com 원문 주소", () => {
  assert.equal(genrankBrandUrl("a b"), `${GENRANK_ORIGIN}/ko-kr/e/a%20b`);
  assert.equal(genrankCategoryUrl("k"), `${GENRANK_ORIGIN}/ko-kr/c/k`);
  assert.equal(genrankQuestionUrl("q"), `${GENRANK_ORIGIN}/ko-kr/q/q`);
  assert.equal(genrankSourcesUrl(), `${GENRANK_ORIGIN}/ko-kr/sources`);
});

/** 화면 파일과 그 화면이 불러 쓰는 컴포넌트. ui.tsx 는 링크를 정의하는 곳이라 세지 않는다 */
function screen(file: string, seen = new Set<string>()): string {
  if (seen.has(file)) return "";
  seen.add(file);
  const code = read(file);
  const imports = [...code.matchAll(/from "(?:@\/components\/|\.\/)(\w+)"/g)].map((m) => `components/${m[1]}.tsx`);
  return code + imports.filter((f) => f !== "components/ui.tsx" && fs.existsSync(new URL(f, src))).map((f) => screen(f, seen)).join("");
}

// /generate 는 입력한 값으로 파일을 만드는 화면이라 GenRank 자료를 보여 주지 않는다.
test("자료를 보여 주는 화면마다 GenRank.com 원문 링크가 있다", () => {
  for (const file of pages.filter((f) => f !== "app/generate/page.tsx"))
    assert.match(screen(file), /<SourceNote\b|href=\{genrank\w+Url\(|href=\{GENRANK_ORIGIN\}/, file);
});

test("원문 주소는 손으로 적지 않고 genrank.ts 의 함수로 만든다", () => {
  const files = ["app", "components"].flatMap((dir) => fs.readdirSync(new URL(`${dir}/`, src), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => `${dir}/${f}`));
  for (const file of files) assert.doesNotMatch(read(file), /https:\/\/www\.genrank\.com/, file);
});
