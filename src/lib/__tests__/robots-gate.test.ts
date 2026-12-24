import { test } from "node:test";
import assert from "node:assert/strict";
import { accessOf, createGate, robotsGroups } from "../robots-gate.ts";
import type { FetchResult, SafeGetOptions } from "../safe-fetch.ts";

const res = (status: number | null, text = ""): FetchResult => ({ status, text, finalHost: "x", truncated: false, contentType: "" });
const G = (t: string) => robotsGroups(200, t);

test("우리 이름 또는 * 그룹이 막으면 요청하지 않고, 봇 이름을 붙이면 그 봇도 허용돼야 한다", () => {
  assert.equal(accessOf(G("User-agent: *\nDisallow: /"), "/"), "denied");
  assert.equal(accessOf(G("User-agent: GenRankCheck\nDisallow: /llms.txt"), "/llms.txt"), "denied");
  assert.equal(accessOf(G("User-agent: GPTBot\nDisallow: /"), "/"), "ok");
  assert.equal(accessOf(G("User-agent: GPTBot\nDisallow: /"), "/", ["GPTBot"]), "denied");
});
test("robots.txt 가 5xx, 429, 연결 실패면 모르는 것으로 보고 4xx 는 규칙 없음", () => {
  for (const s of [500, 503, 429, null]) assert.equal(accessOf(robotsGroups(s, ""), "/"), "unknown", String(s));
  assert.equal(accessOf(robotsGroups(404, ""), "/"), "ok");
});
test("gate.get 은 리다이렉트 대상의 robots.txt 도 확인한다", async () => {
  const asked: string[] = [];
  const get = async (host: string, path: string, o: SafeGetOptions) => {
    if (path === "/robots.txt") return res(200, host === "b.test" ? "User-agent: *\nDisallow: /" : "");
    asked.push(host);
    assert.equal(await o.beforeHop!(new URL(`https://${host}${path}`)), true);
    assert.equal(await o.beforeHop!(new URL("https://b.test/x")), false);
    return res(200);
  };
  await createGate(get).get("a.test", "/x");
  assert.deepEqual(asked, ["a.test"]);
});
