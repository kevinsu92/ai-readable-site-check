import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeRobots } from "../robots-merge.ts";
import { parseRobots, pathAllowed } from "../robots-parse.ts";

const can = (text: string, bot: string, path: string) => pathAllowed(parseRobots(text).groups, bot, path);
const open = { "oai-searchbot": true, "claude-searchbot": true };

test("기존 규칙을 지우지 않고, 새로 여는 봇에게도 막아 둔 경로를 남긴다", () => {
  const src = "# 우리 규칙\nUser-agent: *\nDisallow: /\nDisallow: /admin\nDisallow: /cart\n\nUser-agent: Googlebot\nDisallow: /search\nAllow: /\n\nSitemap: https://a.kr/s.xml\n";
  const r = mergeRobots(src, open, { sitemap: "https://a.kr/sitemap.xml" });
  assert.equal(r.mode, "merged");
  for (const line of src.split("\n")) assert.ok(r.text.includes(line), line);
  assert.equal(can(r.text, "OAI-SearchBot", "/"), true);
  assert.equal(can(r.text, "OAI-SearchBot", "/admin"), false);
  assert.equal(can(r.text, "OAI-SearchBot", "/cart"), false);
  assert.equal(can(r.text, "Googlebot", "/search"), false);
  assert.equal(can(r.text, "Bingbot", "/"), false);
  assert.ok(!r.text.includes("sitemap.xml"));
});

test("봇 이름을 적은 묶음만 갈아 끼우고 같이 적힌 다른 봇은 남긴다", () => {
  const src = "User-agent: GPTBot\nUser-agent: OAI-SearchBot\nDisallow: /\nDisallow: /private\n\nUser-agent: *\nDisallow: /admin\n";
  const r = mergeRobots(src, { "oai-searchbot": true });
  assert.equal(can(r.text, "GPTBot", "/"), false);
  assert.equal(can(r.text, "OAI-SearchBot", "/"), true);
  assert.equal(can(r.text, "OAI-SearchBot", "/private"), false);
  assert.equal(can(r.text, "Bingbot", "/admin"), false);
});

test("이미 원하는 상태면 그대로 둔다", () => {
  const src = "User-agent: *\nDisallow: /admin\n";
  assert.deepEqual(mergeRobots(src, open), { text: src, mode: "merged", changed: [] });
});

test("원문을 못 읽으면 '*' 없이 덧붙일 줄만, 파일이 없으면 새 파일", () => {
  const a = mergeRobots(null, open);
  assert.equal(a.mode, "append");
  assert.ok(!a.text.includes("User-agent: *"));
  const n = mergeRobots("", open, { sitemap: "https://a.kr/sitemap.xml" });
  assert.equal(n.mode, "new");
  assert.match(n.text, /User-agent: \*\nAllow: \//);
  assert.match(n.text, /Sitemap: /);
});

test("의도대로 막기, 규칙 없이 끝난 묶음, Content-Signal", () => {
  const r = mergeRobots("User-agent: Foo", { gptbot: false }, { contentSignal: "search=yes, ai-train=no" });
  assert.equal(can(r.text, "GPTBot", "/"), false);
  assert.equal(can(r.text, "Foo", "/"), true);
  assert.match(r.text, /Content-Signal: search=yes, ai-train=no/);
});

test("달라지는 줄만 따로 돌려준다", () => {
  const m = mergeRobots("User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin\n", { gptbot: true });
  assert.deepEqual(m.removed, ["User-agent: GPTBot", "Disallow: /"]);
  assert.match(m.added!, /User-agent: GPTBot\nDisallow: \/admin\nAllow: \//);
  assert.ok(!m.added!.includes("User-agent: *")); // 손대지 않은 묶음은 달라진 줄에 없다
});

test("통째로 막던 봇을 열 때 '*' 가 막던 경로는 이어받는다", () => {
  const m = mergeRobots("User-agent: OAI-SearchBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin\n", { "oai-searchbot": true });
  const groups = parseRobots(m.text).groups;
  assert.equal(pathAllowed(groups, "OAI-SearchBot", "/"), true);
  assert.equal(pathAllowed(groups, "OAI-SearchBot", "/admin"), false);
});
