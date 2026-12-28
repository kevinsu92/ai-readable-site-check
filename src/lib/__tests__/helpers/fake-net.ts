// 시험용 가짜 네트워크. 실제 요청은 하나도 나가지 않는다.
// safeGet 이 쓰는 http(s).request 와 GenRank API 가 쓰는 fetch 를 바꿔 끼운다.
import { EventEmitter } from "node:events";
import http from "node:http";
import https from "node:https";

export interface Fake { status?: number; body?: string; headers?: Record<string, string>; error?: "network" | "timeout" }
/** 사이트 요청. 적지 않은 경로는 404 다. seen 에 요청한 "호스트+경로" 가 쌓인다. */
export function fakeSites(pages: Record<string, Fake>) {
  const seen: string[] = [];
  const agents: string[] = [];
  const request = (url: URL, opts: { headers: Record<string, string> }, onResponse: (res: unknown) => void) => {
    const req = new EventEmitter() as EventEmitter & { end(): void; destroy(e?: Error): void };
    req.destroy = (e) => { if (e) req.emit("error", e); req.emit("close"); };
    req.end = () => queueMicrotask(() => {
      const at = `${url.hostname}${url.pathname}`;
      seen.push(at);
      agents.push(opts.headers["user-agent"]);
      const f = pages[at] ?? { status: 404 };
      if (f.error) return req.destroy(Object.assign(new Error(f.error), { code: f.error === "timeout" ? "TIMEOUT" : "ECONNREFUSED" }));
      const res = Object.assign(new EventEmitter(), { statusCode: f.status ?? 200, headers: f.headers ?? {}, destroy: () => {} });
      onResponse(res);
      if (f.body) res.emit("data", Buffer.from(f.body));
      res.emit("end");
      req.emit("close");
    });
    return req;
  };
  http.request = https.request = request as unknown as typeof https.request;
  return { seen, agents };
}

/** GenRank API 요청. 경로(/api/v2 뒤)가 적혀 있지 않으면 404. calls 에 부른 경로가 쌓인다. */
export function fakeGenrank(routes: Record<string, unknown>, status = 200) {
  const calls: string[] = [];
  const auth: string[] = [];
  globalThis.fetch = (async (input: string | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    if (url.hostname !== "www.genrank.com") throw new Error(`시험에서 막은 요청: ${url.hostname}`);
    const path = url.pathname.replace("/api/v2", "");
    calls.push(path);
    auth.push(new Headers(init?.headers).get("authorization") ?? "");
    const body = routes[path];
    return new Response(JSON.stringify(body ?? {}), { status: body === undefined ? 404 : status });
  }) as typeof fetch;
  return { calls, auth };
}

/** robots.txt, llms.txt, sitemap, 첫 화면이 모두 열려 있는 사이트 */
export const openSite = (host: string): Record<string, Fake> => ({
  [`${host}/robots.txt`]: { body: "User-agent: *\nAllow: /\n" },
  [`${host}/llms.txt`]: { body: "# 가게\n\n> 시험용\n\n## 문서\n\n- [소개](/about)\n" },
  [`${host}/sitemap.xml`]: { body: '<?xml version="1.0"?><urlset><url><loc>https://example.test/</loc></url></urlset>' },
  [`${host}/`]: { body: "<html><head><title>가게</title></head><body><h1>가게</h1><p>소개 글</p></body></html>", headers: { "content-type": "text/html; charset=utf-8" } },
});
