// 사용자가 입력한 도메인을 서버가 대신 가져오는 모듈 — SSRF 방어가 핵심이다.
// 방어: http/https 만 · 포트 80/443 만 · 자격증명 URL 금지 · DNS 해석 결과의 모든 IP 를 검사하고
//       검사한 IP 로만 연결(lookup 고정, DNS rebinding 방지) · 리다이렉트 3회·매 홉 재검사 · 8초 · 512KB.
import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import net from "node:net";

export const MAX_BYTES = 512 * 1024;
export const TIMEOUT_MS = 8000; // 소켓 무활동 한도
export const TOTAL_MS = 10_000; // 리다이렉트·본문 읽기를 모두 포함한 한 요청의 총 시간 상한
export const MAX_REDIRECTS = 3;

export class BlockedError extends Error {}

/** IPv6 문자열 → 16바이트 (잘못된 표기는 null). 압축(::)·비압축·IPv4 꼬리(::127.0.0.1)·존 ID 를 모두 처리한다. */
export function ipv6ToBytes(input: string): number[] | null {
  let ip = input.trim().toLowerCase().replace(/%.*$/, "");
  if (!net.isIPv6(ip)) return null;
  const v4 = ip.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const o = v4[1].split(".").map(Number);
    ip = ip.slice(0, -v4[1].length) + ((o[0] << 8) | o[1]).toString(16) + ":" + ((o[2] << 8) | o[3]).toString(16);
  }
  const [head, tail] = ip.split("::");
  const h = head ? head.split(":") : [];
  const t = tail === undefined ? [] : tail ? tail.split(":") : [];
  if (tail === undefined && h.length !== 8) return null;
  const groups = tail === undefined ? h : [...h, ...Array(8 - h.length - t.length).fill("0"), ...t];
  if (groups.length !== 8) return null;
  const out: number[] = [];
  for (const g of groups) {
    const n = parseInt(g, 16);
    if (!/^[0-9a-f]{1,4}$/.test(g) || Number.isNaN(n)) return null;
    out.push(n >> 8, n & 255);
  }
  return out;
}

const v4of = (b: number[]) => b.join(".");

/** 공인 인터넷으로 나가는 주소가 아니면 true (파싱 기반: 표기 방식과 무관하게 판정) */
export function isBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b, c] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || // CGNAT
      (a === 169 && b === 254) || // 링크로컬·메타데이터
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0 && (c === 0 || c === 2)) ||
      (a === 198 && (b === 18 || b === 19)) ||
      (a === 198 && b === 51 && c === 100) ||
      (a === 203 && b === 0 && c === 113)
    );
  }
  const by = ipv6ToBytes(ip);
  if (!by) return true; // 해석 못 하면 차단
  const zero = (from: number, to: number) => by.slice(from, to).every((x) => x === 0);
  // 내장 IPv4 를 꺼내 다시 검사: ::/96(호환), ::ffff:0:0/96(매핑), ::ffff:0:0:0/96(SIIT), 64:ff9b::/96(NAT64)
  if (zero(0, 12)) return isBlockedIp(v4of(by.slice(12)));
  if (zero(0, 10) && by[10] === 0xff && by[11] === 0xff) return isBlockedIp(v4of(by.slice(12)));
  if (zero(0, 8) && by[8] === 0xff && by[9] === 0xff && by[10] === 0 && by[11] === 0) return isBlockedIp(v4of(by.slice(12)));
  if (by[0] === 0 && by[1] === 0x64 && by[2] === 0xff && by[3] === 0x9b && zero(4, 12)) return isBlockedIp(v4of(by.slice(12)));
  if (by[0] === 0x20 && by[1] === 0x02) return isBlockedIp(v4of(by.slice(2, 6))); // 6to4
  return (
    by[0] === 0 || // ::/8 나머지
    (by[0] & 0xfe) === 0xfc || // fc00::/7 ULA
    (by[0] === 0xfe && (by[1] & 0xc0) >= 0x80) || // fe80::/10 링크로컬 + fec0::/10 사이트로컬
    by[0] === 0xff || // 멀티캐스트
    (by[0] === 0x20 && by[1] === 0x01 && (by[2] === 0x0d && by[3] === 0xb8)) || // 2001:db8::/32 문서용
    (by[0] === 0x20 && by[1] === 0x01 && by[2] === 0 && by[3] === 0) || // 2001::/32 Teredo
    (by[0] === 0x01 && by[1] === 0 && zero(2, 8)) // 100::/64 discard
  );
}

/** 사용자 입력 → 정규화된 호스트명. 규칙에 어긋나면 BlockedError */
export function parseDomain(input: string): string {
  let s = input.trim().toLowerCase();
  if (!s) throw new BlockedError("도메인을 입력해 주세요.");
  if (s.length > 300) throw new BlockedError("주소가 너무 길어요. 도메인만 입력해 주세요(253자 이하).");
  if (/^[a-z][a-z0-9+.-]*:\/\//.test(s)) {
    if (!/^https?:\/\//.test(s)) throw new BlockedError("http 또는 https 주소만 점검할 수 있어요.");
  } else s = `https://${s}`;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    throw new BlockedError("올바른 도메인이 아니에요. 예: myshop.co.kr");
  }
  if (u.username || u.password) throw new BlockedError("주소에 계정 정보를 넣을 수 없어요.");
  const host = u.hostname.replace(/\.$/, "");
  if (net.isIP(host) || host.startsWith("[")) throw new BlockedError("IP 주소가 아닌 도메인 이름을 입력해 주세요.");
  if (!/^(?=.{1,253}$)([a-z0-9\u00a1-\uffff]([a-z0-9\u00a1-\uffff-]{0,61}[a-z0-9\u00a1-\uffff])?\.)+[a-z\u00a1-\uffff0-9-]{2,63}$/.test(host))
    throw new BlockedError("올바른 도메인이 아니에요. 예: myshop.co.kr");
  if (/\.(local|localhost|internal|lan|home|corp|intranet)$/.test(host)) throw new BlockedError("공개 인터넷의 도메인만 점검할 수 있어요.");
  return host;
}

// 연결 시점에 호출되는 lookup: 해석된 모든 주소가 공인 주소일 때만 허용하고, 그 주소로만 연결한다.
export const safeLookup: net.LookupFunction = (hostname, options, cb) => {
  dns.lookup(hostname, { all: true, verbatim: true }, (err, addrs) => {
    if (err) return cb(err, "", 4);
    if (!addrs.length || addrs.some((a) => isBlockedIp(a.address))) return cb(new BlockedError("내부망 주소로 연결할 수 없어요."), "", 4);
    const want = (options as { family?: number }).family;
    const pick = addrs.find((a) => !want || a.family === want) ?? addrs[0];
    if ((options as { all?: boolean }).all) return (cb as unknown as (e: null, a: dns.LookupAddress[]) => void)(null, addrs);
    cb(null, pick.address, pick.family);
  });
};

/** 기본값은 운영 정책 그대로다. 옵션은 테스트(로컬 서버·짧은 한도)에서만 주입한다. */
export interface SafeGetOptions {
  lookup?: net.LookupFunction; // 테스트용 DNS 주입 (운영은 safeLookup)
  scheme?: "http" | "https";
  port?: number; // 첫 홉 포트(테스트용)
  allowedPorts?: string[];
  maxBytes?: number;
  totalMs?: number;
  userAgent?: string; // 시뮬레이션 UA(정직한 접미 포함). 기본은 점검기 UA
  headersOnly?: boolean; // 응답 헤더(상태 코드)만 읽고 본문은 받지 않고 버린다
  beforeHop?: (url: URL) => Promise<boolean>; // 요청 전에(리다이렉트 포함) 열어도 되는지 묻는다
  anyCharset?: boolean; // 헤더나 meta 의 charset(EUC-KR 등)대로 푼다
}

export interface FetchResult {
  status: number | null;
  text: string;
  finalHost: string;
  truncated: boolean;
  contentType: string;
  error?: "timeout" | "network" | "blocked" | "redirects" | "robots";
}

function decodeBody(buf: Buffer, contentType: string, any?: boolean): string {
  if (any) {
    const cs = (contentType.match(/charset=["']?([\w-]+)/i) ?? buf.subarray(0, 3000).toString("latin1").match(/charset=["']?([\w-]+)/i))?.[1];
    if (cs) try { return new TextDecoder(cs).decode(buf); } catch { /* 모르는 charset 은 utf-8 로 */ }
  }
  return buf.toString("utf8");
}

function once(url: URL, remainingMs: number, o: SafeGetOptions): Promise<{ status: number; location?: string; text: string; truncated: boolean; contentType: string }> {
  return new Promise((resolve, reject) => {
    const lib = url.protocol === "https:" ? https : http;
    const req = lib.request(
      url,
      { method: "GET", lookup: o.lookup ?? safeLookup, headers: { "user-agent": o.userAgent ?? "GenRankCheck/1.0 (+https://ai-readable-site-check.vercel.app/about#collection)", accept: "text/plain,text/xml,*/*;q=0.5", "accept-encoding": "identity" }, timeout: TIMEOUT_MS },
      (res) => {
        if (o.headersOnly) {
          // 본문은 읽지 않는다: 상태 코드와 헤더만 돌려주고 연결을 끊는다.
          const out = { status: res.statusCode ?? 0, location: res.headers.location, text: "", truncated: false, contentType: String(res.headers["content-type"] ?? "") };
          res.destroy();
          resolve(out);
          return;
        }
        const chunks: Buffer[] = [];
        let size = 0;
        let truncated = false;
        res.on("data", (d: Buffer) => {
          size += d.length;
          const max = o.maxBytes ?? MAX_BYTES;
          if (size > max) {
            truncated = true;
            chunks.push(d.subarray(0, d.length - (size - max)));
            res.destroy();
            return;
          }
          chunks.push(d);
        });
        const done = () =>
          resolve({
            status: res.statusCode ?? 0,
            location: res.headers.location,
            text: decodeBody(Buffer.concat(chunks), String(res.headers["content-type"] ?? ""), o.anyCharset),
            truncated,
            contentType: String(res.headers["content-type"] ?? ""),
          });
        res.on("end", done);
        res.on("close", done);
        res.on("error", reject);
      },
    );
    const fail = () => req.destroy(Object.assign(new Error("timeout"), { code: "TIMEOUT" }));
    req.on("timeout", fail);
    // 총 시간 상한: 본문을 아주 천천히 보내는 서버(slowloris)도 여기서 끊긴다.
    const total = setTimeout(fail, Math.max(1, remainingMs));
    req.on("close", () => clearTimeout(total));
    req.on("error", reject);
    req.end();
  });
}

/** 호스트의 경로를 가져온다. 리다이렉트는 3회까지, 각 홉마다 프로토콜·포트·호스트를 다시 검사한다. */
export async function safeGet(host: string, pathname: string, o: SafeGetOptions = {}): Promise<FetchResult> {
  let url = new URL(`${o.scheme ?? "https"}://${host}${o.port ? `:${o.port}` : ""}${pathname}`);
  const ports = o.allowedPorts ?? ["80", "443"];
  const deadline = Date.now() + (o.totalMs ?? TOTAL_MS);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (!/^https?:$/.test(url.protocol)) throw new BlockedError("scheme");
      if (url.port && !ports.includes(url.port)) throw new BlockedError("port");
      if (url.username || url.password) throw new BlockedError("credentials");
      const h = url.hostname.replace(/\.$/, "");
      if (net.isIP(h) || (hop > 0 && parseDomainSafe(h) === null)) throw new BlockedError("host");
      if (o.beforeHop && !(await o.beforeHop(url))) throw new BlockedError("robots");
      if (Date.now() > deadline) return { status: null, text: "", finalHost: h, truncated: false, contentType: "", error: "timeout" };
      const r = await once(url, deadline - Date.now(), o);
      if ([301, 302, 303, 307, 308].includes(r.status) && r.location) {
        if (hop === MAX_REDIRECTS) return { status: r.status, text: "", finalHost: h, truncated: false, contentType: "", error: "redirects" };
        url = new URL(r.location, url);
        continue;
      }
      return { status: r.status, text: r.text, finalHost: h, truncated: r.truncated, contentType: r.contentType };
    }
    return { status: null, text: "", finalHost: host, truncated: false, contentType: "", error: "redirects" };
  } catch (e) {
    const code = (e as { code?: string }).code;
    const error = e instanceof BlockedError ? (e.message === "robots" ? "robots" : "blocked") : code === "TIMEOUT" || code === "ETIMEDOUT" ? "timeout" : "network";
    return { status: null, text: "", finalHost: host, truncated: false, contentType: "", error };
  }
}
function parseDomainSafe(h: string): string | null {
  try {
    return parseDomain(h);
  } catch {
    return null;
  }
}
