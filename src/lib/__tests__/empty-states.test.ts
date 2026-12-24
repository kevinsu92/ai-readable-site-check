import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { EMPTY } from "../empty-states.ts";

const root = new URL("../../", import.meta.url);
const source = ["app", "components"].flatMap((dir) => fs.readdirSync(new URL(`${dir}/`, root), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => fs.readFileSync(new URL(`${dir}/${f}`, root), "utf8"))).join("\n");

test("빈 결과 안내는 모두 화면에서 쓰이고 말이 비어 있지 않다", () => {
  for (const [id, text] of Object.entries(EMPTY)) {
    assert.match(source, new RegExp(`<EmptyState id=\\{?[^>]*"${id}"`), id);
    assert.ok(text("x").length > 10, id);
  }
});

test("공통 컴포넌트를 거치지 않은 빈 상태 표시는 없다", () => {
  assert.doesNotMatch(source.replace(/data-testid="empty-state" data-empty=\{id\}/, ""), /data-testid="empty-state"/);
});
