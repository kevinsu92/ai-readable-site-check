import test from "node:test";
import assert from "node:assert/strict";
import { fakeGenrank, fakeSites, openSite } from "./helpers/fake-net.ts";
import { runCheck, type CheckResult } from "../check.ts";

process.env.GENRANK_API_KEY = "";
fakeGenrank({});

const check = async (host: string, opts: Parameters<typeof runCheck>[1] = { withProbe: false }) => {
  const r = await runCheck(host, opts);
  assert.ok(!("error" in r), "error" in r ? r.message : "");
  return r as CheckResult;
};

test("모두 열린 사이트는 100점이고 도장이 모두 열림이다", async () => {
  fakeSites(openSite("open.test"));
  const r = await check("open.test");
  assert.equal(r.score, 100);
  assert.deepEqual(r.stamps, { robots: "ok", sitemap: "ok", llms: "ok" });
  assert.equal(r.llms.links, 1);
  assert.ok(r.perCrawler.every((c) => c.state === "open"));
  assert.equal(r.botView.state, "skipped");
  assert.equal(r.probe.state, "skipped");
  assert.equal(r.genrankLive.state, "unavailable");
});

test("robots.txt 가 429 면 점수를 매기지 않고 robots.txt 만 요청한다", async () => {
  const { seen } = fakeSites({ "busy.test/robots.txt": { status: 429 } });
  const r = await check("busy.test", { withProbe: true });
  assert.equal(r.score, null);
  assert.deepEqual([...new Set(seen)], ["busy.test/robots.txt"]);
  assert.equal(r.stamps.llms, "unknown");
  assert.equal(r.stamps.sitemap, "unknown");
  assert.ok(r.perCrawler.every((c) => c.state === null));
});

test("robots.txt 가 5xx 면 모두 닫힘으로 보고 다른 경로를 요청하지 않는다", async () => {
  const { seen } = fakeSites({ "down.test/robots.txt": { status: 503 } });
  const r = await check("down.test", { withProbe: true });
  assert.ok(r.perCrawler.every((c) => c.state === "closed"));
  assert.equal(r.score, 30); // robots 20 + https 10
  assert.deepEqual([...new Set(seen)], ["down.test/robots.txt"]);
});

test("robots.txt 가 404 면 크롤러는 모두 열림, robots 20점은 없다", async () => {
  fakeSites({ ...openSite("norobots.test"), "norobots.test/robots.txt": { status: 404 } });
  const r = await check("norobots.test");
  assert.equal(r.robots.missing, true);
  assert.equal(r.score, 80);
  assert.equal(r.robotsText, "");
});

test("llms.txt 가 401, 403, 429, 5xx 면 없음이 아니라 미확인이고 절반만 센다", async () => {
  for (const status of [401, 403, 429, 500]) {
    const host = `half${status}.test`;
    fakeSites({ ...openSite(host), [`${host}/llms.txt`]: { status } });
    const r = await check(host);
    assert.equal(r.stamps.llms, "unknown", String(status));
    assert.equal(r.score, 93, String(status));
  }
});

test("robots.txt 가 막은 경로와 봇 이름으로는 요청하지 않는다", async () => {
  const host = "closed.test";
  const { seen, agents } = fakeSites({ ...openSite(host), [`${host}/robots.txt`]: { body: "User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /llms.txt\n" } });
  const r = await check(host, { withProbe: true });
  assert.ok(!seen.includes(`${host}/llms.txt`));
  assert.ok(!agents.some((a) => a.includes("GPTBot")));
  assert.equal(r.perCrawler.find((c) => c.token === "gptbot")?.state, "closed");
  assert.equal(r.botView.state, "skipped");
  assert.equal(r.probe.rows.find((x) => x.token === "gptbot")?.actual.kind, "not_sent");
  assert.ok(agents.filter((a) => a.includes("ClaudeBot")).every((a) => a.includes("GenRankCheck-Simulation")));
});

test("연결 실패와 시간 초과는 결과 대신 오류를 돌려준다", async () => {
  fakeSites({ "gone.test/robots.txt": { error: "network" }, "slow.test/robots.txt": { error: "timeout" } });
  assert.equal(((await runCheck("gone.test")) as { error: string }).error, "unreachable");
  assert.equal(((await runCheck("slow.test")) as { error: string }).error, "timeout");
});

test("GenRank 에 있는 브랜드면 순위와 비교를 붙이고 키는 결과에 담지 않는다", async () => {
  const key = ["grk", "test", "only", "value"].join("_");
  process.env.GENRANK_API_KEY = key;
  const { calls, auth } = fakeGenrank({
    "/entities/search": { entities: [{ id: "e1", slug: "gage", name: "가게" }] },
    "/entities/e1/overview": { entity: { id: "e1", slug: "gage", name: "가게", site: { host: "brand.test", cited_answers: 3, reading: null } }, categories: [{ key: "cat-x", name_ko: "시험 분야", rank: 2, total: 9 }], trend: [], sources: [], co_mentions: [], runs: [{ week_start: "2026-12-27" }] },
    "/categories/cat-x/rankings": { week_start: "2026-12-27", total: 9, rankings: [{ id: "e2", slug: "o", name: "다른 곳", rank: 1, score: 1, previous_rank: null }, { id: "e1", slug: "gage", name: "가게", rank: 2, score: 1, previous_rank: null }] },
  });
  fakeSites(openSite("brand.test"));
  const r = await check("brand.test");
  assert.equal(r.verdict.state, "found");
  assert.equal(r.genrankLive.week, "2026-12-27");
  assert.equal(r.compare.state, "ok");
  assert.deepEqual(r.compare.rows.map((x) => x.name), ["다른 곳", "내 사이트"]);
  assert.ok(calls.includes("/entities/search") && auth.every((a) => a === `Bearer ${key}`));
  assert.ok(!JSON.stringify(r).includes(key));
  process.env.GENRANK_API_KEY = "";
});

test("robots.txt 를 403 이나 넘어가기 반복으로 못 읽으면 도장을 열림으로 찍지 않는다", async () => {
  for (const status of [403, 302]) {
    fakeSites({ [`no${status}.test/robots.txt`]: { status, headers: { location: `https://no${status}.test/robots.txt` } } });
    const r = await check(`no${status}.test`);
    assert.equal(r.robots.unread, true, String(status));
    assert.equal(r.robotsText, null);
    assert.ok(Object.values(r.doors!.doors).every((d) => d !== "open"), String(status));
    assert.equal(r.stamps.robots, "unknown", String(status));
    assert.deepEqual(r.portalBots.map((b) => b.state), [null, null, null], String(status));
  }
  fakeSites({ "none.test/robots.txt": { status: 404 } });
  assert.equal((await check("none.test")).robots.unread, false);
});

test("첫 화면이 500, 404, 무응답이면 읽힌다고 하지 않고 점수도 매기지 않는다", async () => {
  for (const [host, home] of [["h500.test", { status: 500 }], ["h404.test", { status: 404 }], ["hslow.test", { error: "timeout" }]] as const) {
    for (const withProbe of [false, true]) {
      fakeSites({ ...openSite(host), [`${host}/`]: home });
      const r = await check(host, { withProbe });
      assert.equal(r.score, null, host);
      assert.equal(r.report.grade, "na", host);
      assert.equal(r.report.label, "첫 화면을 읽지 못해 일부만 확인했어요", host);
      assert.equal(r.report.todo.text, "첫 화면이 정상으로 열리는지 확인하기", host);
    }
  }
});

test("첫 화면을 거절해도 점수 대신 거절이라고 말한다", async () => {
  fakeSites({ ...openSite("h403.test"), "h403.test/": { status: 403 } });
  const r = await check("h403.test");
  assert.equal(r.score, null);
  assert.equal(r.report.label, "서버가 거절해 일부만 확인했어요");
});

test("robots.txt 가 계속 넘어가 다른 것을 요청하지 못하면 점수를 매기지 않는다", async () => {
  fakeSites({ "loop.test/robots.txt": { status: 302, headers: { location: "https://loop.test/robots.txt" } } });
  const r = await check("loop.test", { withProbe: true });
  assert.equal(r.score, null);
  assert.equal(r.report.grade, "na");
  assert.equal(r.report.label, "robots.txt를 읽지 못해 판정하지 못했어요");
});

test("JavaScript 없이 본문이 빈 첫 화면은 '읽혀요'라고 하지 않는다", async () => {
  for (const withProbe of [false, true]) {
    fakeSites({ ...openSite("spa.test"), "spa.test/": { body: '<!doctype html><html><head><title>앱</title></head><body><div id="root"></div><script src="/a.js"></script></body></html>', headers: { "content-type": "text/html" } } });
    const r = await check("spa.test", { withProbe });
    assert.equal(r.report.label, "AI 봇에게 비어 보일 수 있어요");
    assert.notEqual(r.report.grade, "good");
    assert.equal(r.report.todo.text, "첫 화면 본문이 JavaScript 없이도 보이게 하기");
  }
});

test("429 는 사이트가 고칠 일이 아니라 나중에 다시 볼 일이라고 말한다", async () => {
  for (const path of ["/", "/robots.txt"]) {
    for (const withProbe of [false, true]) {
      fakeSites({ ...openSite("h429.test"), [`h429.test${path}`]: { status: 429 } });
      const r = await check("h429.test", { withProbe });
      assert.equal(r.score, null);
      assert.equal(r.report.label, "요청이 많다고 거절해 못 봤어요");
      assert.equal(r.report.todo.text, "나중에 다시 점검하기");
      assert.equal(r.report.fixesNeeded, false);
    }
  }
});
