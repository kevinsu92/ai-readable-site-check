import { NextResponse, type NextRequest } from "next/server";
import { parseDomain } from "@/lib/safe-fetch";
import { allow, clientIp } from "@/lib/rate-limit";
import { getFootnotes } from "@/lib/footnotes/data";
import { storedCount } from "@/lib/footnotes/stored-count";

/** 점검을 기다리는 동안 먼저 보일 각주 횟수. 저장한 자료만 읽고 남의 사이트도 GenRank 도 부르지 않는다. */
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!allow(`mine:${clientIp(req.headers)}`, 30)) return NextResponse.json(null, { status: 429 });
  let host: string;
  try { host = parseDomain(req.nextUrl.searchParams.get("domain") ?? ""); } catch { return NextResponse.json(null, { status: 400 }); }
  return NextResponse.json(storedCount(getFootnotes(), host), { headers: { "cache-control": "public, max-age=3600" } });
}
