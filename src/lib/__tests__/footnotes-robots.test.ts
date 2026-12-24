import { test } from "node:test";
import assert from "node:assert/strict";
import { parseRobots, pathAllowed } from "../robots-parse.ts";

test("경로별 허용 판정: 긴 규칙 우선, 전용 그룹 우선", () => {
  const g = parseRobots("User-agent: *\nDisallow: /a/\nAllow: /a/ok\n\nUser-agent: GenRankFootnoteCheck\nDisallow: /\n").groups;
  assert.equal(pathAllowed(g, "Other", "/a/x"), false);
  assert.equal(pathAllowed(g, "Other", "/a/ok/1"), true);
  assert.equal(pathAllowed(g, "Other", "/b"), true);
  assert.equal(pathAllowed(g, "GenRankFootnoteCheck", "/b"), false);
});
