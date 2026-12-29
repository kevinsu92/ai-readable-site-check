import type { NextRequest } from "next/server";
import { badgeSvg } from "@/lib/badge";
import { permitName } from "@/lib/report";
import { parseDomain } from "@/lib/safe-fetch";
import { runCheck } from "@/lib/check";
import { allow, clientIp } from "@/lib/rate-limit";
import { allowCheck } from "@/lib/outbound-cap";

// 블로그·README 에 붙이는 배지. 서버가 직접 다시 점검해 그리며(AI 봇 흉내 요청 없음: robots·llms·sitemap 만),
// 도메인당 6시간 메모리 캐시 + CDN 6시간(이후 최대 24시간은 이전 그림을 보이며 갱신) 이다. 결과는 저장하지 않는다.
export const dynamic = "force-dynamic";
const TTL = 6 * 3600_000;
const memo = new Map<string, { at: number; svg: string }>();

const svg = (body: string, cache: string) =>
  new Response(body, { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": cache, "x-content-type-options": "nosniff" } });
const pending = (value: string, status = 200) => {
  const r = svg(badgeSvg(value, "na"), "public, max-age=60, s-maxage=60");
  return status === 200 ? r : new Response(r.body, { status, headers: r.headers });
};
const isTransient = (status: number | null) => status === null || status === 429 || status >= 500;
const OK_CACHE = "public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400";

export async function GET(req: NextRequest) {
  let host: string;
  try {
    host = parseDomain(req.nextUrl.searchParams.get("domain") ?? "");
  } catch {
    return pending("주소를 확인해 주세요", 400);
  }
  const hit = memo.get(host);
  if (hit && Date.now() - hit.at < TTL) return svg(hit.svg, OK_CACHE);
  const ip = clientIp(req.headers);
  if (!allow(`badge-ip:${ip}`, 30) || !allowCheck(host)) return pending("잠시 뒤 확인");
  try {
    const r = await runCheck(host, { withGenrank: false, withProbe: false });
    if ("error" in r) return pending("점검 못 함");
    // robots.txt 를 잠깐 못 읽은 값(5xx, 429)을 판정처럼 몇 시간 붙들지 않는다.
    if (isTransient(r.robots.status)) return pending("잠시 뒤 확인");
    const out = badgeSvg(`${permitName(r.report.grade, r.report.blocked)}${r.score === null ? "" : ` ${r.score}`}`, r.report.grade);
    memo.set(host, { at: Date.now(), svg: out });
    if (memo.size > 500) memo.delete(memo.keys().next().value as string);
    return svg(out, OK_CACHE);
  } catch {
    return pending("점검 못 함");
  }
}
