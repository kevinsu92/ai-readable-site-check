import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import type net from "node:net";
import { safeGet, safeLookup, type SafeGetOptions } from "../safe-fetch.ts";

// 로컬 서버를 가리키도록 DNS 를 주입한다(운영 코드의 safeLookup 은 루프백을 막으므로 별도 테스트).
const toLoopback: net.LookupFunction = (_h, opts, cb) => {
  if ((opts as { all?: boolean }).all) (cb as unknown as (e: null, a: { address: string; family: number }[]) => void)(null, [{ address: "127.0.0.1", family: 4 }]);
  else cb(null, "127.0.0.1", 4);
};

let server: http.Server;
let port = 0;
const opts = (extra: SafeGetOptions = {}): SafeGetOptions => ({ lookup: toLoopback, scheme: "http", port, allowedPorts: [String(port)], ...extra });

before(async () => {
  server = http.createServer((req, res) => {
    const u = req.url ?? "/";
    if (u === "/ok") return void res.end("User-agent: *\nAllow: /\n");
    if (u === "/to-ip") { res.writeHead(302, { location: `http://127.0.0.1:${port}/ok` }); return void res.end(); }
    if (u === "/to-localhost") { res.writeHead(302, { location: `http://localhost:${port}/ok` }); return void res.end(); }
    if (u === "/to-port") { res.writeHead(302, { location: "http://a.test:22/ok" }); return void res.end(); }
    if (u === "/to-ftp") { res.writeHead(302, { location: "ftp://a.test/ok" }); return void res.end(); }
    if (u === "/loop") { res.writeHead(302, { location: "/loop" }); return void res.end(); }
    if (u === "/hop2") { res.writeHead(302, { location: "/ok" }); return void res.end(); }
    if (u === "/big") { res.writeHead(200); const chunk = Buffer.alloc(64 * 1024, "a"); let n = 0; const t = setInterval(() => { res.write(chunk); if (++n > 40 || res.destroyed) { clearInterval(t); res.end(); } }, 1); return; }
    if (u === "/slow") { res.writeHead(200); const t = setInterval(() => res.write("x"), 50); res.on("close", () => clearInterval(t)); return; }
    if (u === "/hang") return; // 응답 헤더를 보내지 않음
    res.writeHead(404); res.end();
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  port = (server.address() as AddressInfo).port;
});
after(() => server.close());

test("정상 응답을 읽는다 (주입 DNS)", async () => {
  const r = await safeGet("a.test", "/ok", opts());
  assert.equal(r.status, 200);
  assert.match(r.text, /Allow: \//);
});
test("리다이렉트 → IP 리터럴(루프백)은 홉에서 차단", async () => {
  const r = await safeGet("a.test", "/to-ip", opts());
  assert.equal(r.error, "blocked");
  assert.equal(r.status, null);
});
test("리다이렉트 → localhost 는 차단", async () => assert.equal((await safeGet("a.test", "/to-localhost", opts())).error, "blocked"));
test("리다이렉트 → 허용되지 않은 포트(22)는 차단", async () => assert.equal((await safeGet("a.test", "/to-port", opts())).error, "blocked"));
test("리다이렉트 → ftp 스킴은 차단", async () => assert.equal((await safeGet("a.test", "/to-ftp", opts())).error, "blocked"));
test("리다이렉트 루프는 3회에서 중단", async () => assert.equal((await safeGet("a.test", "/loop", opts())).error, "redirects"));
test("리다이렉트 1회는 따라간다", async () => assert.equal((await safeGet("a.test", "/hop2", opts())).status, 200));
test("본문이 상한을 넘으면 잘라 낸다", async () => {
  const r = await safeGet("a.test", "/big", opts({ maxBytes: 100 * 1024 }));
  assert.equal(r.truncated, true);
  assert.ok(r.text.length <= 100 * 1024);
});
test("아주 천천히 보내는 본문(slowloris)은 총 시간 상한에서 끊긴다", async () => {
  const t0 = Date.now();
  const r = await safeGet("a.test", "/slow", opts({ totalMs: 600 }));
  assert.equal(r.error, "timeout");
  assert.ok(Date.now() - t0 < 2500, `${Date.now() - t0}ms`);
});
test("응답이 없는 서버도 총 시간 상한에서 끊긴다", async () => {
  const t0 = Date.now();
  const r = await safeGet("a.test", "/hang", opts({ totalMs: 500 }));
  assert.equal(r.error, "timeout");
  assert.ok(Date.now() - t0 < 2500);
});
test("운영용 safeLookup 은 localhost(루프백)로 해석되는 이름을 거부한다", async () => {
  const err = await new Promise<Error | null>((res) => safeLookup("localhost", { all: true } as never, (e) => res(e as Error | null)));
  assert.ok(err, "차단 오류가 있어야 한다");
});
