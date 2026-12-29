import type { NextRequest } from "next/server";
import { ogImage } from "@/lib/og";
import { parseDomain } from "@/lib/safe-fetch";
import { runCheck } from "@/lib/check";
import { allow, clientIp } from "@/lib/rate-limit";
import { allowCheck } from "@/lib/outbound-cap";
import { sampleStanding } from "@/lib/compare";
import { permitName } from "@/lib/report";

// 공유 카드: 도메인을 서버가 직접 다시 점검해 그린다(값을 URL 에 싣지 않으므로 위조할 수 없다). 저장 없음, CDN 1시간 캐시.
export const dynamic = "force-dynamic";
const L = { ok: "열림", partial: "일부", denied: "차단", blank: "없음", unknown: "미확인" } as const;

export async function GET(req: NextRequest) {
  const fallback = () => ogImage({ kicker: "내 사이트 AI 크롤러 점검", title: "AI에게 읽히는 사이트인가", note: "도메인을 넣고 1분 만에 확인하세요" });
  try {
    const host = parseDomain(req.nextUrl.searchParams.get("domain") ?? "");
    const ip = clientIp(req.headers);
    if (!allow(`og-ip:${ip}`, 20) || !allow(`host:${host}`, 5) || !allowCheck(host)) return fallback();
    const r = await runCheck(host, { withGenrank: false, withProbe: false, withBotView: req.nextUrl.searchParams.get("probe") === "1" });
    if ("error" in r) return fallback();
    const img = ogImage({
      kicker: (() => { const st = sampleStanding(r.score); const g = permitName(r.report.grade, r.report.blocked); return st ? `열람 허가증: ${g} (저장 표본 ${st.n}곳 중 ${st.lowerPct}%보다 높음)` : `열람 허가증: ${g}`; })(),
      title: r.host,
      note: `robots ${L[r.stamps.robots]}, sitemap ${L[r.stamps.sitemap]}, llms.txt ${L[r.stamps.llms]}${r.botView.state === "done" ? `, AI 봇이 읽는 글자 ${r.botView.view.textChars.toLocaleString("ko-KR")}자` : ""}`,
      big: r.score === null ? undefined : String(r.score),
      stamps: "준비도 / 100",
    });
    img.headers.set("cache-control", "public, s-maxage=3600, stale-while-revalidate=86400");
    return img;
  } catch {
    return fallback();
  }
}
