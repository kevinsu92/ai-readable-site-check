import test, { afterEach, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { resetApiState } from "../genrank-api.ts";
import { liveCitedHook, liveOverview, liveRanks, lookupDomain } from "../live.ts";
import { citedDomains } from "../stats.ts";

const real = globalThis.fetch;
const env0 = process.env.GENRANK_API_KEY;
const body = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
beforeEach(() => { resetApiState(); process.env.GENRANK_API_KEY = ["grk", "unit", "test", "only"].join("_"); });
afterEach(() => { globalThis.fetch = real; if (env0 === undefined) delete process.env.GENRANK_API_KEY; else process.env.GENRANK_API_KEY = env0; });

test("키가 없으면 liveRanks 는 저장본 상태(이유: 키 없음)", async () => {
  delete process.env.GENRANK_API_KEY;
  const r = await liveRanks("cat-a", "2026-12-20");
  assert.equal(r.ranks, null);
  assert.equal(r.status.source, "saved");
  assert.match(r.status.why ?? "", /GenRank에 연결하지 않고/);
});
test("liveRanks 성공: 측정 주와 순위를 돌려준다", async () => {
  globalThis.fetch = (async () => body({ week_start: "2026-12-27", total: 500, rankings: [{ id: "a", slug: "a", name: "A", rank: 3, score: 1, previous_rank: 4 }] })) as typeof fetch;
  const r = await liveRanks("cat-a", "2026-12-20");
  assert.equal(r.status.source, "live");
  assert.equal(r.status.week, "2026-12-27");
  assert.equal(r.ranks?.get("a")?.rank, 3);
  assert.equal(r.total, 500);
});
test("liveOverview 실패(타임아웃)는 저장본 + 사람 말 이유", async () => {
  globalThis.fetch = (async () => { throw Object.assign(new Error("t"), { name: "TimeoutError" }); }) as typeof fetch;
  const r = await liveOverview("x", "2026-12-20");
  assert.equal(r.data, null);
  assert.equal(r.status.source, "saved");
  assert.match(r.status.why ?? "", /응답이 늦어/);
});
test("lookupDomain: 도메인으로 검색 → overview → 인용 출처·순위·함께 언급", async () => {
  const urls: string[] = [];
  globalThis.fetch = (async (u: string | URL | Request) => {
    const url = String(u); urls.push(url);
    if (url.includes("/entities/search")) return body({ entities: [{ id: "e1", slug: "brand-1", name: "브랜드1" }] });
    return body({
      entity: { id: "e1", slug: "brand-1", name: "브랜드1", site: { host: "ex.test", cited_answers: 12, reading: null } },
      categories: [{ key: "c", name_ko: "카테고리", rank: 2, total: 100, score: 1, mentions_4w: 5, questions: 3 }],
      co_mentions: [{ id: "e2", slug: "b2", name: "브랜드2", answers: 7 }],
      sources: [{ domain: "blog.example", type: "portal", answers: 9, questions: 2, surfaces: 3 }],
      trend: [{ category: { key: "c", name_ko: "카테고리" }, points: [{ week_start: "2026-12-13", rank: 3, total: 100 }, { week_start: "2026-12-20", rank: 2, total: 100 }] }],
      runs: [],
    });
  }) as typeof fetch;
  const v = await lookupDomain("ex.test");
  assert.equal(v.state, "found");
  assert.equal(v.entity?.citedAnswers, 12);
  assert.equal(v.categories?.[0].rank, 2);
  assert.equal(v.sources?.[0].domain, "blog.example");
  assert.equal(v.week, "2026-12-20");
  assert.match(urls[0], /domain=ex\.test/);
  const n = urls.length;
  await lookupDomain("ex.test"); // 24시간 캐시: 추가 호출 없음
  assert.equal(urls.length, n);
});
test("lookupDomain: 결과 없음 → not_found, 키 없음 → unavailable(캐시하지 않음)", async () => {
  globalThis.fetch = (async () => body({ entities: [] })) as typeof fetch;
  assert.equal((await lookupDomain("none.test")).state, "not_found");
  delete process.env.GENRANK_API_KEY;
  const u = await lookupDomain("nokey.test");
  assert.equal(u.state, "unavailable");
  assert.match(u.message ?? "", /GenRank에 연결하지 않고/);
});

test("liveCitedHook: /sources 상위 도메인을 저장된 robots 확인 결과와 맞춰 다시 센다", async () => {
  const saved = citedDomains().list;
  if (saved.length < 50) return; // 저장본에 인용 도메인 목록이 없으면 건너뜀
  globalThis.fetch = (async () => body({ week_start: "2026-12-27", domains: saved.map((d) => ({ domain: d.host, type: d.type, responses: d.responses, questions: 1 })) })) as typeof fetch;
  const r = await liveCitedHook("2026-12-20");
  assert.equal(r.status.source, "live");
  assert.equal(r.status.week, "2026-12-27");
  assert.ok(r.hook);
  const found = saved.filter((d) => d.robots_state === "found");
  assert.equal(r.hook?.robotsN, found.length);
  assert.equal(r.hook?.closed, found.filter((d) => d.scope === "full").length);
  assert.ok((r.hook?.topBlockers.length ?? 0) <= 3);
});
test("liveCitedHook: 저장본과 맞는 도메인이 너무 적으면 새 값을 내세우지 않는다", async () => {
  globalThis.fetch = (async () => body({ week_start: "2026-12-27", domains: [{ domain: "unknown-1.test", type: "other", responses: 5, questions: 1 }] })) as typeof fetch;
  const r = await liveCitedHook("2026-12-20");
  assert.equal(r.hook, null);
  assert.equal(r.status.source, "live");
});
test("liveCitedHook: 키가 없으면 저장본 상태", async () => {
  delete process.env.GENRANK_API_KEY;
  const r = await liveCitedHook("2026-12-20");
  assert.equal(r.hook, null);
  assert.equal(r.status.source, "saved");
});
