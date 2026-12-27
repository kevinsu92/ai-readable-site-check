import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PAGES } from "../page-meta.ts";

const app = new URL("../../app/", import.meta.url);
const pages = fs.readdirSync(app, { recursive: true, encoding: "utf8" }).filter((f) => /(^|\/)page\.tsx$/.test(f));

test("주소별 title, description, 공유 그림이 서로 겹치지 않는다", () => {
  for (const key of ["title", "description", "image"] as const) {
    const values = Object.values(PAGES).map((p) => p[key]);
    assert.equal(new Set(values).size, values.length, key);
  }
});

test("주소가 고정된 화면은 모두 표에 있고 그 값을 쓴다", () => {
  const fixed = pages.filter((f) => !f.includes("["));
  assert.deepEqual(fixed.map((f) => `/${f.replace(/\/?page\.tsx$/, "")}`).sort(), Object.keys(PAGES).sort());
  for (const f of fixed) {
    const path = `/${f.replace(/\/?page\.tsx$/, "")}`;
    assert.ok(fs.readFileSync(new URL(f, app), "utf8").includes(`pageMeta("${path}"`), path);
  }
});

test("값에 따라 늘어나는 화면은 generateMetadata 로 따로 만든다", () => {
  for (const f of pages.filter((p) => p.includes("["))) assert.match(fs.readFileSync(new URL(f, app), "utf8"), /generateMetadata/, f);
});

test("홈의 제목과 설명은 저장한 건물 자료의 수를 쓴다", () => {
  const b = JSON.parse(fs.readFileSync("data/derived/building.json", "utf8"));
  for (const text of [PAGES["/"].title, PAGES["/"].description]) assert.ok(text.includes(`${b.total}쪽`) && text.includes(`${b.anyShut}쪽`), text);
});
