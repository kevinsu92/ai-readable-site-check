import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { describeFailure, getOverview, getRankings, getRuns, latestCompletedWeek, resetApiState, searchEntities, type Deps } from "../genrank-api.ts";
import { toReading } from "../live.ts";

// 실제 키가 아닌 시험용 값. 저장소 검사에서 키로 오인하지 않도록 조립한다.
const KEY = ["grk", "UNITTEST", "ONLY"].join("_");
const json = (body: unknown, init: ResponseInit & { headers?: Record<string, string> } = {}) =>
  new Response(JSON.stringify(body), { status: 200, ...init, headers: { "content-type": "application/json", ...(init.headers ?? {}) } });
const mk = (handler: (url: string, init: RequestInit) => Response | Promise<Response>, env: Deps["env"] = { GENRANK_API_KEY: KEY }): { deps: Deps; calls: { url: string; init: RequestInit }[] } => {
  const calls: { url: string; init: RequestInit }[] = [];
  return { calls, deps: { env, sleep: async () => {}, fetch: (async (u: string | URL | Request, init?: RequestInit) => { calls.push({ url: String(u), init: init ?? {} }); return handler(String(u), init ?? {}); }) as typeof fetch } };
};
beforeEach(() => resetApiState());

test("키가 없으면 호출하지 않고 no_key", async () => {
  const { deps, calls } = mk(() => json({}), {});
  const r = await getRankings("a", deps);
  assert.equal(r.ok, false);
  assert.equal(!r.ok && r.reason, "no_key");
  assert.equal(calls.length, 0);
});
test("빌드 중: 브랜드 overview 는 호출하지 않고(쿼터 보호), 순위·runs 는 읽는다", async () => {
  const env = { GENRANK_API_KEY: KEY, NEXT_PHASE: "phase-production-build" };
  const a = mk(() => json({ entity: {} }), env);
  assert.equal((await getOverview("x", a.deps) as { reason?: string }).reason, "build_phase");
  assert.equal(a.calls.length, 0);
  const b = mk(() => json({ week_start: "2026-12-20", total: 1, rankings: [] }), env);
  assert.equal((await getRankings("a", b.deps)).ok, true);
  const c = mk(() => json({ entity: {} }), { ...env, GENRANK_FETCH_AT_BUILD: "1" });
  assert.equal((await getOverview("x", c.deps)).ok, true);
});
test("요청: Bearer 헤더·language=ko·경로 인코딩, 키는 URL 에 없다", async () => {
  const { deps, calls } = mk(() => json({ week_start: "2026-12-20", total: 1, rankings: [] }));
  await getRankings("products-fashion-bags", deps);
  assert.match(calls[0].url, /^https:\/\/www\.genrank\.com\/api\/v2\/categories\/products-fashion-bags\/rankings\?/);
  assert.match(calls[0].url, /language=ko/);
  assert.equal((calls[0].init.headers as Record<string, string>).authorization, `Bearer ${KEY}`);
  assert.ok(!calls[0].url.includes(KEY));
});
test("도메인 검색은 domain 파라미터를 쓴다", async () => {
  const { deps, calls } = mk(() => json({ entities: [] }));
  await searchEntities({ domain: "example.com" }, deps);
  assert.match(calls[0].url, /entities\/search\?.*domain=example\.com/);
});
test("ETag: 두 번째 호출은 If-None-Match 를 보내고 304 면 저장한 본문을 쓴다", async () => {
  let n = 0;
  const { deps, calls } = mk(() => (n++ === 0 ? json({ runs: [] }, { headers: { etag: '"v1"' } }) : new Response(null, { status: 304 })));
  const a = await getRuns(deps);
  const b = await getRuns(deps);
  assert.equal(a.ok && !a.notModified, true);
  assert.equal(b.ok && b.notModified, true);
  assert.equal((calls[1].init.headers as Record<string, string>)["if-none-match"], '"v1"');
});
test("429 Retry-After 가 길면 재시도하지 않고 rate_limited", async () => {
  const { deps, calls } = mk(() => new Response("{}", { status: 429, headers: { "retry-after": "45" } }));
  const r = await getRuns(deps);
  assert.equal(!r.ok && r.reason, "rate_limited");
  assert.equal(!r.ok && r.retryAfter, 45);
  assert.equal(calls.length, 1);
  assert.match(describeFailure(r as never), /45초/);
});
test("429 Retry-After 가 1~2초면 한 번 재시도", async () => {
  let n = 0;
  const { deps, calls } = mk(() => (n++ === 0 ? new Response("{}", { status: 429, headers: { "retry-after": "1" } }) : json({ runs: [] })));
  assert.equal((await getRuns(deps)).ok, true);
  assert.equal(calls.length, 2);
});
test("타임아웃·네트워크 오류·401·404·503 은 각각의 사유로", async () => {
  const t = mk(() => { throw Object.assign(new Error("x"), { name: "TimeoutError" }); });
  assert.equal((await getRuns(t.deps) as { reason?: string }).reason, "timeout");
  const nw = mk(() => { throw new TypeError("fetch failed"); });
  assert.equal((await getRuns(nw.deps) as { reason?: string }).reason, "network");
  assert.equal((await getRuns(mk(() => new Response("{}", { status: 401 })).deps) as { reason?: string }).reason, "unauthorized");
  assert.equal((await getRuns(mk(() => new Response("{}", { status: 404 })).deps) as { reason?: string }).reason, "not_found");
  assert.equal((await getRuns(mk(() => new Response("{}", { status: 503 })).deps) as { reason?: string }).reason, "unavailable");
});
test("일 잔여(X-Quota-Remaining)가 기준 아래면 다음 호출을 멈춘다", async () => {
  const { deps, calls } = mk(() => json({ runs: [] }, { headers: { "x-quota-remaining": "20", "x-quota-limit": "1000" } }));
  assert.equal((await getRuns(deps)).ok, true); // 첫 응답에서 잔여를 알게 된다
  const r = await getRuns(deps);
  assert.equal(!r.ok && r.reason, "quota_low");
  assert.equal(calls.length, 1);
});
test("호출 여유가 바닥난 뒤 한 시간이 지나면 다시 물어본다", async () => {
  resetApiState();
  const { deps, calls } = mk(() => json({ runs: [] }, { headers: { "x-quota-remaining": "3" } }));
  await getRuns({ ...deps, now: () => 0 });
  await getRuns({ ...deps, now: () => 60_000 });
  assert.equal(calls.length, 1);
  await getRuns({ ...deps, now: () => 3_700_000 });
  assert.equal(calls.length, 2);
});
test("일 한도가 작은 키(100)는 15%(=15) 아래에서만 멈춘다", async () => {
  const { deps } = mk(() => json({ runs: [] }, { headers: { "x-quota-remaining": "60", "x-quota-limit": "100" } }));
  await getRuns(deps);
  assert.equal((await getRuns(deps)).ok, true);
});
test("분당 20회 로컬 상한", async () => {
  const { deps } = mk(() => json({ runs: [] }));
  let limited = 0;
  for (let i = 0; i < 22; i++) { const r = await getRuns({ ...deps, now: () => 1_000_000 }); if (!r.ok && r.reason === "rate_limited") limited++; }
  assert.equal(limited, 2);
});
test("오류 메시지·사람 말에 키가 들어가지 않는다", async () => {
  for (const status of [401, 403, 404, 429, 500, 503]) {
    resetApiState();
    const r = await getRuns(mk(() => new Response("{}", { status, headers: { "retry-after": "60" } })).deps);
    assert.ok(!r.ok);
    assert.ok(!JSON.stringify(r).includes(KEY) && !describeFailure(r).includes(KEY));
  }
});
test("latestCompletedWeek: 완료된 국내 실행 중 가장 늦은 주", () => {
  assert.equal(latestCompletedWeek({ runs: [
    { id: "1", week_start: "2026-12-13", scope: "national", language: "ko", status: "completed" },
    { id: "2", week_start: "2026-12-20", scope: "national", language: "ko", status: "running" },
    { id: "3", week_start: "2026-12-20", scope: "regional", language: "ko", status: "completed" },
    { id: "4", week_start: "2026-12-06", scope: "national", language: "ko", status: "completed" },
  ] }), "2026-12-13");
});
test("toReading: GenRank reading → 앱 Reading", () => {
  const r = toReading({ robots: "found", status: 200, crawlers: { gptbot: "closed" }, sitemap: true, llms_txt: false, https: true });
  assert.equal(r?.robots_state, "found");
  assert.equal(r?.crawlers?.gptbot, "closed");
  assert.equal(toReading({ robots: "unreadable", crawlers: {}, sitemap: false, llms_txt: false })?.crawlers, null);
  assert.equal(toReading(null), null);
});

test("형식이 다른 키(한글·공백)는 호출하지 않고 unauthorized 로 끝낸다", async () => {
  resetApiState();
  for (const bad of ["빌드 키", ["grk_", "bad key"].join(" "), `Bearer ${KEY}`, `'${KEY}'`]) {
    const { deps, calls } = mk(() => new Response("{}"), { GENRANK_API_KEY: bad });
    const r = await getRuns(deps);
    assert.equal(r.ok, false);
    assert.equal((r as { reason: string }).reason, "unauthorized");
    assert.equal(calls.length, 0);
    assert.ok(!JSON.stringify(r).includes(bad));
  }
});
