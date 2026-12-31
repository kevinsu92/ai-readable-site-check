import { test } from "node:test";
import assert from "node:assert/strict";
import { excludedReason, familyOf, findRule, judgeAll, judgeDoor, namedAllowed } from "../footnotes/doors.ts";
import { doorsSay } from "../footnotes/doors-say.ts";

test("모든 봇 금지는 Claude 와 GPT 에게 막힘", () => {
  const r = "User-agent: *\nDisallow: /";
  assert.equal(judgeDoor(r, "claude", "/a").door, "shut");
  assert.equal(judgeDoor(r, "gpt", "/a").door, "shut");
});
test("ClaudeBot 만 금지면 열림이고 학습 거절만 표시", () => {
  const j = judgeDoor("User-agent: ClaudeBot\nDisallow: /", "claude", "/");
  assert.deepEqual([j.door, j.trainingBlocked, j.rule], ["open", true, undefined]);
});
test("검색 봇이 금지면 사용자 요청 봇이 열려 있어도 닫힘", () => {
  assert.equal(judgeDoor("User-agent: Claude-SearchBot\nDisallow: /", "claude", "/").door, "shut");
  assert.equal(judgeDoor("User-agent: Claude-User\nDisallow: /", "claude", "/").door, "open");
});
test("루트는 열려 있고 /pdf 만 금지면 /pdf 각주만 막힘", () => {
  const r = "User-agent: *\nDisallow: /pdf";
  assert.equal(judgeDoor(r, "gpt", "/").door, "open");
  assert.equal(judgeDoor(r, "gpt", "/pdf/1.pdf").door, "shut");
});
test("robots.txt 를 못 읽었으면 unknown, 없으면 open", () => {
  assert.equal(judgeDoor(null, "gpt", "/").door, "unknown");
  assert.equal(judgeDoor("", "gpt", "/").door, "open");
});
test("걸린 줄은 원문 그대로이고 여러 이름을 묶은 그룹에서는 해당 이름 줄", () => {
  const r = "# c\nUser-agent: GPTBot\nUser-agent: OAI-SearchBot\nUser-Agent: ChatGPT-User\nDisallow: / # no\nAllow: /x\n\nUser-agent: *\nAllow: /";
  assert.equal(findRule(r, "OAI-SearchBot", "/a"), "User-agent: OAI-SearchBot\nDisallow: / # no");
  assert.equal(findRule(r, "OAI-SearchBot", "/x/1"), null);
  assert.equal(judgeDoor(r, "gpt", "/a").rule, "User-agent: OAI-SearchBot\nDisallow: / # no");
});
test("회사 자신의 글과 레딧은 명부에서 빠진다", () => {
  assert.equal(excludedReason("blog.naver.com", "naver"), "platform");
  assert.equal(excludedReason("blog.naver.com", "gpt"), null);
  assert.equal(excludedReason("www.youtube.com", "google"), "platform");
  assert.equal(excludedReason("www.reddit.com", "claude"), "reddit");
  assert.equal(familyOf("serpapi/google-ai-overview"), "google");
  assert.equal(familyOf("serpapi/naver-ai-mode"), "naver");
});

test("네 문: 구글만 들이는 robots.txt 는 Claude 와 GPT 가 닫힘", () => {
  const txt = "User-agent: Googlebot\nDisallow:\n\nUser-agent: *\nDisallow: /";
  assert.deepEqual(judgeAll(txt, "/a"), { claude: "shut", gpt: "shut", google: "open", naver: "shut" });
  assert.deepEqual(judgeAll(null, "/a"), { claude: "unknown", gpt: "unknown", google: "unknown", naver: "unknown" });
});

test("이름을 적어 따로 열어 둔 봇은 원문 표기대로 돌려주고 * 는 넣지 않는다", () => {
  const txt = "User-agent: Googlebot\nUser-agent: Yeti\nAllow: /\n\nUser-agent: BadBot\nDisallow: /\n\nUser-agent: *\nDisallow: /";
  assert.deepEqual(namedAllowed(txt, "/products/a"), ["Googlebot", "Yeti"]);
  assert.deepEqual(namedAllowed("User-agent: *\nDisallow: /", "/"), []);
});

test("네 문 위 한 줄은 닫힌 문 이름만 대고, 닫힌 문이 없거나 못 읽었을 때 거짓이 아니다", () => {
  const some = doorsSay({ claude: "shut", gpt: "shut", google: "open", naver: "open" });
  assert.equal(some, "robots.txt에 Claude, GPT의 검색 봇은 첫 화면에 들어오지 말라고 적혀 있다는 뜻이에요.");
  assert.equal(doorsSay({ claude: "open", gpt: "open", google: "open", naver: "open" }), "robots.txt에 네 회사의 검색 봇을 첫 화면에서 막는 줄이 없다는 뜻이에요.");
  assert.equal(doorsSay({ claude: "unknown", gpt: "unknown", google: "unknown", naver: "unknown" }), "robots.txt를 읽지 못해 네 문이 열렸는지는 몰라요.");
});
