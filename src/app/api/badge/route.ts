import type { NextRequest } from "next/server";
import { badgeSvg, type BadgeGrade } from "@/lib/badge";
import { parseDomain } from "@/lib/safe-fetch";
import { runCheck } from "@/lib/check";
import { allow } from "@/lib/rate-limit";

// 블로그·README 에 붙이는 배지. 서버가 직접 다시 점검해 그리며(AI 봇 흉내 요청 없음: robots·llms·sitemap 만),
// 도메인당 6시간 메모리 캐시 + CDN 6시간(이후 최대 24시간은 이전 그림을 보이며 갱신) 이다. 결과는 저장하지 않는다.
export const dynamic = "force-dynamic";
const TTL = 6 * 3600_000;
const GRADE: Record<BadgeGrade, string> = { good: "열람 허가", fair: "조건부 허가", poor: "열람 불허", na: "심사 보류" };
const memo = new Map<string, { at: number; svg: string }>();

const svg = (body: string, cache: string) =>
  new Response(body, { headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": cache, "x-content-type-options": "nosniff" } });
const pending = (value: string, status = 200) => {
  const r = svg(badgeSvg(value, "na"), "public, max-age=60, s-maxage=60");
  return status === 200 ? r : new Response(r.body, { status, headers: r.headers });
};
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
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (!allow(`badge-ip:${ip}`, 30) || !allow(`host:${host}`, 5)) return pending("잠시 뒤 확인");
  try {
    const r = await runCheck(host, { withGenrank: false, withProbe: false });
    if ("error" in r) return pending("점검 못 함");
    const out = badgeSvg(`${GRADE[r.report.grade]}${r.score === null ? "" : ` ${r.score}`}`, r.report.grade);
    memo.set(host, { at: Date.now(), svg: out });
    if (memo.size > 500) memo.delete(memo.keys().next().value as string);
    return svg(out, OK_CACHE);
  } catch {
    return pending("점검 못 함");
  }
}
