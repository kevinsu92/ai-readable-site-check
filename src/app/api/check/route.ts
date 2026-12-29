import { NextResponse, type NextRequest } from "next/server";
import { BlockedError, parseDomain } from "@/lib/safe-fetch";
import { allow, clientIp } from "@/lib/rate-limit";
import { runCheck } from "@/lib/check";
import { allowCheck } from "@/lib/outbound-cap";

// 서버리스(동적) 라우트. 결과는 어디에도 저장하지 않는다.
export const dynamic = "force-dynamic";
export const maxDuration = 40;

const json = (body: object, status = 200, extra: Record<string, string> = {}) =>
  NextResponse.json(body, { status, headers: { "cache-control": "no-store", ...extra } });

export async function GET(req: NextRequest) {
  const ip = clientIp(req.headers);
  let host: string;
  try {
    host = parseDomain(req.nextUrl.searchParams.get("domain") ?? "");
  } catch (e) {
    return json({ error: "bad_domain", message: e instanceof BlockedError ? e.message : "올바른 도메인이 아니에요. 예: myshop.co.kr" }, 400);
  }
  if (!allow(`ip:${ip}`, 10) || !allow(`host:${host}`, 5) || !allowCheck(host)) {
    return json({ error: "rate_limited", message: "요청이 많아요. 1분 뒤에 다시 시도해 주세요." }, 429, { "retry-after": "60" });
  }
  const r = await runCheck(host, { withProbe: req.nextUrl.searchParams.get("probe") !== "0" });
  return "error" in r ? json(r, 502) : json(r);
}
