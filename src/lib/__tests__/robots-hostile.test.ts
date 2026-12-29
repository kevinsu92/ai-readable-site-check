import test from "node:test";
import assert from "node:assert/strict";
import { judge, parseRobots } from "../robots-parse.ts";
import { findRule } from "../footnotes/doors.ts";
import { mergeRobots } from "../robots-merge.ts";

// 남의 서버가 보낸 robots.txt 를 그대로 읽는다. 시간은 벽시계가 아니라 쓴 CPU 로 잰다(바쁜 CI 에서 흔들리지 않게).
const cpuMs = (run: () => void) => {
  const before = process.cpuUsage();
  run();
  return process.cpuUsage(before).user / 1000;
};

test("CR 만으로 줄을 나눈 파일도 막은 줄을 읽는다", () => {
  const text = "User-agent: GPTBot\rDisallow: /\r";
  assert.equal(judge(parseRobots(text).groups, "GPTBot"), "closed");
  assert.equal(findRule(text, "GPTBot", "/"), "User-agent: GPTBot\nDisallow: /");
});

test("공백이나 # 이 길게 이어진 줄에도 멈추지 않는다", () => {
  const spaces = "a:" + " ".repeat(60_000) + "x\u2028x";
  const hashes = "#".repeat(60_000) + "\u2028x";
  for (const text of [spaces, hashes]) {
    assert.ok(cpuMs(() => parseRobots(text)) < 500, "parseRobots");
    assert.ok(cpuMs(() => findRule(text, "GPTBot", "/")) < 500, "findRule");
    assert.ok(cpuMs(() => mergeRobots(text, { GPTBot: true })) < 500, "mergeRobots");
  }
});
