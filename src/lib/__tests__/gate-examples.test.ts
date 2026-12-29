import "./helpers/alias.ts";
import test from "node:test";
import assert from "node:assert/strict";

const { examplesOf } = await import("../gate-examples.ts");
const { getFootnotes } = await import("../footnotes/data.ts");
const { familyOf } = await import("../footnotes/doors.ts");

test("검문 예시: AI 마다 하나, 각주 4~8곳, 닫아 둔 글이 앞에 오고 수는 저장본과 맞는다", () => {
  const list = examplesOf();
  assert.ok(list.length > 0);
  assert.equal(new Set(list.map((x) => x.family)).size, list.length);
  for (const x of list) {
    assert.ok(x.items.length >= 4 && x.items.length <= 8, x.family);
    const shut = x.items.map((v) => v.doors[x.family] === "shut");
    assert.deepEqual(shut, [...shut].sort((a, b) => Number(b) - Number(a)));
    assert.ok(x.shutWeeks <= x.weeks);
    const sheet = getFootnotes().sheets.find((s) => s.text === x.question)!;
    const urls = sheet.answers.filter((a) => familyOf(a.modelId) === x.family).flatMap((a) => a.footnotes.map((f) => f.url));
    for (const v of x.items) assert.ok(urls.includes(v.url), v.url);
  }
});
