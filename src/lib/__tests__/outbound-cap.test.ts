import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type net from "node:net";
import { PER_CALL, siteCap, siteOf } from "../outbound-cap.ts";
import { safeGet } from "../safe-fetch.ts";

test("상한: 등록 도메인으로 묶는다", () => {
  for (const [host, site] of [["blog.naver.com", "naver.com"], ["a.b.example.co.kr", "example.co.kr"], ["example.co.kr", "example.co.kr"], ["x.seoul.kr", "x.seoul.kr"],
    ["news.bbc.co.uk", "bbc.co.uk"], ["A.GitHub.io.", "github.io"], ["naver.com", "naver.com"], ["m.go.io", "go.io"]]) assert.equal(siteOf(host), site, host);
});

test("상한: 하위 도메인 스무 개는 여덟 번까지만 나가고, 1분 상한은 요청을 새로 만들어도 남는다", async () => {
  const cap = siteCap();
  const got = await Promise.all(Array.from({ length: 20 }, (_, i) => cap(new URL(`https://s${i}.many.example/`))));
  assert.equal(got.filter(Boolean).length, PER_CALL);
  assert.equal(await cap(new URL("https://other.example/")), true);
  let ok = 0;
  for (let n = 0; n < 6; n++) { const c = siteCap(); for (let i = 0; i < 8; i++) if (await c(new URL("https://busy.example/"))) ok++; }
  assert.equal(ok, 30);
});

test("상한: 남의 도메인 스무 곳이 리다이렉트로 한 곳을 가리켜도 그곳에는 여덟 번까지만 간다", async (t) => {
  let victim = 0;
  const srv = http.createServer((q, r) => {
    if (q.headers.host?.startsWith("v")) { victim++; r.writeHead(302, { location: `/again${victim}` }); }
    else r.writeHead(302, { location: `http://v${q.headers.host!.match(/\d+/)![0]}.victim.test:${port}/robots.txt` });
    r.end();
  });
  await new Promise<void>((ok) => srv.listen(0, "127.0.0.1", ok));
  t.after(() => srv.close());
  const port = (srv.address() as net.AddressInfo).port;
  const lookup: net.LookupFunction = (_h, o, cb) => (o.all ? (cb as unknown as (e: null, a: object[]) => void)(null, [{ address: "127.0.0.1", family: 4 }]) : cb(null, "127.0.0.1", 4));
  const beforeHop = siteCap();
  await Promise.all(Array.from({ length: 20 }, (_, i) => safeGet(`attacker${i}.test`, "/robots.txt", { scheme: "http", port, lookup, allowedPorts: [String(port)], beforeHop })));
  assert.equal(victim, PER_CALL);
});
