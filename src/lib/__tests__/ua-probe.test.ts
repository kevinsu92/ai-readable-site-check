import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { classifyStatus, compareDeclared, PROBE_AGENTS, probeAgents, resetProbeMemo, simUa } from "../ua-probe.ts";
import type { FetchResult } from "../safe-fetch.ts";

beforeEach(() => resetProbeMemo());
const res = (status: number | null, error?: string): FetchResult => ({ status, text: "", finalHost: "x", truncated: false, contentType: "", error: error as never });

test("응답 코드 분류: 2xx·3xx 허용, 401·403·451 차단, 429·5xx·시간 초과·404 판정 불가", () => {
  for (const s of [200, 204, 301, 302]) assert.equal(classifyStatus(s), "allowed", String(s));
  for (const s of [401, 403, 451]) assert.equal(classifyStatus(s), "blocked", String(s));
  for (const s of [404, 429, 500, 502, 503]) assert.equal(classifyStatus(s), "unknown", String(s));
  assert.equal(classifyStatus(null), "unknown");
});
test("UA 에 정직한 시뮬레이션 표기가 붙는다", () => {
  const ua = simUa(PROBE_AGENTS[1], "https://site.example");
  assert.match(ua, /GPTBot/);
  assert.match(ua, / GenRankCheck-Simulation \(\+https:\/\/site\.example\/about#ua-simulation\)$/);
});
test("선언과 다른 응답: 허용인데 403", () => {
  const ok = { status: 200, kind: "allowed" as const }, no = { status: 403, kind: "blocked" as const };
  assert.match(compareDeclared("open", no, ok) ?? "", /허용인데 서버는 403/);
  assert.equal(compareDeclared("closed", ok, ok), null); // 금지면 애초에 요청하지 않는다
  assert.equal(compareDeclared("open", ok, ok), null);
  assert.equal(compareDeclared("closed", no, ok), null); // 선언도 금지, 실제도 차단: 일치
  assert.equal(compareDeclared(null, no, ok), null);
});
test("기준(브라우저) 응답이 허용이 아니면 불일치를 판정하지 않는다", () => {
  const no = { status: 403, kind: "blocked" as const };
  assert.equal(compareDeclared("open", no, no), null);
});
test("robots.txt 때문에 보내지 않은 봇은 not_sent 로 남는다", async () => {
  const get = async (_h: string, _p: string, _o: unknown, bots: string[]) => (bots.includes("gptbot") ? res(null, "robots") : res(200));
  const s = await probeAgents("b.test", "https://s.example", { gptbot: "closed" }, get as never, 1_000);
  const g = s.rows.find((r) => r.token === "gptbot")!;
  assert.equal(g.actual.kind, "not_sent");
  assert.equal(g.mismatch, null);
});
test("probeAgents: 5회 요청(헤더만), 봇별 선언과 비교, 24시간 캐시", async () => {
  const calls: { ua?: string; headersOnly?: boolean }[] = [];
  const get = async (_h: string, path: string, o: { userAgent?: string; headersOnly?: boolean; totalMs?: number }) => {
    calls.push({ ua: o.userAgent, headersOnly: o.headersOnly });
    assert.equal(path, "/");
    assert.equal(o.totalMs, 6000);
    return /GPTBot/.test(o.userAgent ?? "") ? res(403) : res(200);
  };
  const s = await probeAgents("a.test", "https://s.example", { gptbot: "open", claudebot: "closed", "oai-searchbot": "open", perplexitybot: null }, get as never, 1_000);
  assert.equal(calls.length, 5);
  assert.ok(calls.every((c) => c.headersOnly === true && /GenRankCheck-Simulation/.test(c.ua ?? "")));
  const byToken = Object.fromEntries(s.rows.map((r) => [r.token, r]));
  assert.match(byToken["gptbot"].mismatch ?? "", /허용인데 서버는 403/);
  assert.equal(byToken["claudebot"].mismatch, null);
  assert.equal(byToken["oai-searchbot"].mismatch, null);
  assert.equal(byToken["perplexitybot"].mismatch, null);
  await probeAgents("a.test", "https://s.example", {}, get as never, 2_000);
  assert.equal(calls.length, 5, "24시간 캐시: 두 번째는 요청하지 않는다");
});
test("probeAgents: 도메인당 속도 제한(분당 3회)", async () => {
  const get = async () => res(200);
  let limited = 0;
  for (let i = 0; i < 5; i++) {
    resetProbeMemo();
    const s = await probeAgents("rate.test", "https://s", {}, get as never, 5_000_000 + i);
    if (s.state === "rate_limited") limited++;
  }
  assert.ok(limited >= 1);
});

test("probeAgents: 일시 장애 결과는 1분만, 정상 결과는 하루 기억한다", async () => {
  let status = 503, calls = 0;
  const get = async () => { calls++; return { status, text: "", contentType: "", finalHost: "", truncated: false }; };
  const first = await probeAgents("retry.test", "https://s.example", {}, get as never, 0);
  assert.equal(first.baseline?.kind, "unknown");
  status = 200;
  const later = await probeAgents("retry.test", "https://s.example", {}, get as never, 61_000);
  assert.equal(later.baseline?.kind, "allowed");
  const before = calls;
  await probeAgents("retry.test", "https://s.example", {}, get as never, 3_600_000);
  assert.equal(calls, before);
});
