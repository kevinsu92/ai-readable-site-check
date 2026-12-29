import "./helpers/alias.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { fakeGenrank, fakeSites, openSite } from "./helpers/fake-net.ts";

process.env.GENRANK_API_KEY = "";
fakeGenrank({});
const { NextRequest } = await import("next/server.js");
const api = await import("../../app/api/check/route.ts");
const badge = await import("../../app/api/badge/route.ts");
const og = await import("../../app/api/og/route.tsx");
const watch = await import("../../app/watch/[domain]/route.ts");

const req = (path: string, ip = "203.0.113.1") => new NextRequest(`https://site.test${path}`, { headers: { "x-forwarded-for": ip } });

test("/api/check: 잘못된 주소는 400 이고 아무것도 요청하지 않는다", async () => {
  const { seen } = fakeSites({});
  for (const bad of ["", "localhost", "127.0.0.1", "ftp://a.com", "user:pw@a.com"]) {
    const r = await api.GET(req(`/api/check?domain=${encodeURIComponent(bad)}`));
    assert.equal(r.status, 400, bad);
    assert.equal((await r.json()).error, "bad_domain");
  }
  assert.deepEqual(seen, []);
});

test("/api/check: 결과는 저장하지 않게 보내고, 같은 도메인 6번째는 429", async () => {
  fakeSites(openSite("api.test"));
  for (let i = 0; i < 5; i++) {
    const r = await api.GET(req("/api/check?domain=api.test&probe=0", "203.0.113.2"));
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.equal((await r.json()).score, 100);
  }
  const r = await api.GET(req("/api/check?domain=api.test&probe=0", "203.0.113.2"));
  assert.equal(r.status, 429);
  assert.equal(r.headers.get("retry-after"), "60");
});

test("/api/check: 읽지 못한 사이트는 502", async () => {
  fakeSites({ "dead.test/robots.txt": { error: "network" } });
  const r = await api.GET(req("/api/check?domain=dead.test", "203.0.113.3"));
  assert.equal(r.status, 502);
});

test("/api/badge: SVG 를 만들고 6시간 안에는 다시 점검하지 않으며 AI 봇 이름으로 요청하지 않는다", async () => {
  const { seen, agents } = fakeSites(openSite("badge.test"));
  const a = await badge.GET(req("/api/badge?domain=badge.test"));
  assert.equal(a.headers.get("content-type"), "image/svg+xml; charset=utf-8");
  assert.match(a.headers.get("cache-control")!, /s-maxage=21600/);
  assert.match(await a.text(), /100/);
  const n = seen.length;
  await badge.GET(req("/api/badge?domain=badge.test"));
  assert.equal(seen.length, n);
  assert.ok(agents.every((x) => !x.includes("Simulation")));
  assert.equal((await badge.GET(req("/api/badge?domain=localhost"))).status, 400);
});

test("/api/og: 서버가 다시 점검한 값으로 그리고, 잘못된 주소는 기본 그림", async () => {
  fakeSites(openSite("og.test"));
  const card = await (await og.GET(req("/api/og?domain=og.test&big=1", "203.0.113.4"))).json();
  assert.equal(card.title, "og.test");
  assert.equal(card.big, "100");
  const plain = await (await og.GET(req("/api/og?domain=localhost", "203.0.113.4"))).json();
  assert.equal(plain.big, undefined);
});

test("/watch: 도메인이면 달력을, 아니면 404", async () => {
  const get = (domain: string) => watch.GET(new Request("https://site.test/watch"), { params: Promise.resolve({ domain }) });
  const ok = await get("daangn.com");
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get("content-type")!, /text\/calendar/);
  assert.match(await ok.text(), /^BEGIN:VCALENDAR/);
  assert.equal((await get("127.0.0.1")).status, 404);
});

test("/api/badge: robots.txt 를 잠깐 못 읽은 값은 판정처럼 오래 붙들지 않는다", async () => {
  fakeSites({ "busy.test/robots.txt": { status: 503 } });
  const r = await badge.GET(req("/api/badge?domain=busy.test", "203.0.113.9"));
  assert.match(r.headers.get("cache-control")!, /s-maxage=60$/);
  assert.match(await r.text(), /잠시 뒤 확인/);
});
