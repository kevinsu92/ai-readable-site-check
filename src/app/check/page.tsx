import { OG, pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/genrank";
import { headers } from "next/headers";
import { serverCheck } from "@/lib/check-page";
import { clientIp } from "@/lib/rate-limit";
import { selfHost } from "@/lib/self-host";
import { parseDomain } from "@/lib/safe-fetch";
import DoorBench from "@/components/DoorBench";
import CheckClient from "@/components/CheckClient";
import { JsonLd, Crumbs } from "@/components/ui";
import { Faq, FAQ_BLOCKED, FAQ_GPTBOT, FAQ_PRIVACY } from "@/components/Faq";

const base: Metadata = pageMeta("/check");

// ?domain= 이 있으면 공유 카드(OG)가 그 도메인의 점검 결과를 보여 준다. 이 때문에 /check 는 요청 시 렌더링된다.
export const maxDuration = 40;
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ domain?: string | string[]; probe?: string }> }): Promise<Metadata> {
  const sp0 = await searchParams;
  const d = sp0.domain;
  if (typeof d !== "string" || !d) return base;
  // 주소창의 글을 그대로 제목과 공유 카드에 싣지 않는다. 도메인으로 읽히는 값만 정리해서 쓴다.
  let domain: string;
  try {
    domain = parseDomain(d);
  } catch {
    return { ...base, robots: { index: false } };
  }
  // 시뮬레이션을 끈 링크(probe=0)는 공유 카드를 그릴 때도 AI 봇 요청을 보내지 않는다.
  const img = `/api/og?domain=${encodeURIComponent(domain)}${sp0.probe === "0" ? "" : "&probe=1"}`;
  const title = `${domain} AI 크롤러 점검 결과`;
  const description = `${domain}의 robots.txt와 llms.txt, sitemap을 읽어 AI 크롤러가 들어올 수 있는지 점검한 결과입니다.`;
  return { ...base, title, description, openGraph: { ...OG, url: `/check?domain=${encodeURIComponent(domain)}`, title, description, images: [{ url: img, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image", images: [img] }, robots: { index: false } };
}

export default async function CheckPage({ searchParams }: { searchParams: Promise<{ domain?: string | string[]; probe?: string }> }) {
  const sp = await searchParams;
  const d = sp.domain;
  const ip = clientIp(await headers());
  // ?domain= 이 있으면 서버에서 점검해 결과를 첫 HTML 에 넣는다(JS 없이도 보이고, 공유 링크를 연 사람도 바로 본다).
  const c = typeof d === "string" ? await serverCheck(d, ip, sp.probe !== "0") : { domain: "" };
  const bench = c.result?.robotsText ? { host: c.result.host, robots: c.result.robotsText } : undefined;
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: "AI에게 읽히는 사이트인가", inLanguage: "ko", url: `${SITE_URL}/check`, "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any", "offers": { "@type": "Offer", price: "0", priceCurrency: "KRW" } }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "내 사이트 점검" }]} />
      <h1 className={c.result ? "h1-compact" : undefined}>AI 크롤러 차단 확인: 내 사이트, AI가 읽을 수 있을까?</h1>
      {!c.result && <p className="moment">도메인을 넣으면 AI 크롤러가 읽을 수 있는지 알려 드려요.</p>}
      <h2 className="sr">도메인 점검</h2>
      <CheckClient selfHost={selfHost()} initialDomain={c.domain} initialQuery={typeof d === "string" ? d : ""} initialResult={c.result ?? null} initialError={c.error ?? null} />
      {/* 도메인 결과 아래의 예시 판정이 그 사이트 결과로 읽히지 않게 접어 둔다 */}
      {c.domain ? <details className="benchfold"><summary>robots.txt 붙여 넣어 보기 (위 점검 결과와 별개)</summary><DoorBench checked={bench} /></details> : <DoorBench checked={bench} />}
      <p className="lead">AI 크롤러 차단 확인은 사이트의 robots.txt 가 GPTBot이나 ClaudeBot 같은 AI 크롤러의 접근을 허용하는지 살펴보는 일입니다. 크롤러별 허용 여부와 서버의 실제 응답을 판정하고, 고칠 파일을 바로 복사할 수 있게 만들어 드립니다.</p>
      <Faq items={[FAQ_BLOCKED, FAQ_GPTBOT, FAQ_PRIVACY]} />
    </>
  );
}
