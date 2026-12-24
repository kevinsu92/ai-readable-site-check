import type { Metadata } from "next";
import { SITE_URL } from "@/lib/genrank";
import { headers } from "next/headers";
import { citedFact, factPeers } from "@/lib/cited-fact";
import { serverCheck } from "@/lib/check-page";
import { selfHost } from "@/lib/self-host";
import { uaProbeView } from "@/lib/stats";
import { genrankSourcesUrl } from "@/lib/genrank";
import CheckClient from "@/components/CheckClient";
import { JsonLd, Crumbs } from "@/components/ui";
import { Faq, FAQ_BLOCKED, FAQ_GPTBOT, FAQ_PRIVACY } from "@/components/Faq";

const base: Metadata = {
  title: "AI 크롤러 차단 확인: 내 사이트의 GPTBot과 ClaudeBot 점검",
  description: "도메인만 넣으면 GPTBot, ClaudeBot, Google-Extended 같은 AI 크롤러가 내 사이트를 읽을 수 있는지 robots.txt와 llms.txt, sitemap으로 점검하고, 바로 복사할 수정안을 드립니다.",
  alternates: { canonical: "/check" },
  openGraph: { url: "/check", title: "AI 크롤러 차단 확인: 내 사이트의 GPTBot과 ClaudeBot 점검", images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AI에게 읽히는 사이트인가" }] },
};

// ?domain= 이 있으면 공유 카드(OG)가 그 도메인의 점검 결과를 보여 준다. 이 때문에 /check 는 요청 시 렌더링된다.
export async function generateMetadata({ searchParams }: { searchParams: Promise<{ domain?: string | string[]; probe?: string }> }): Promise<Metadata> {
  const sp0 = await searchParams;
  const d = sp0.domain;
  const domain = typeof d === "string" ? d.slice(0, 253) : "";
  if (!domain) return base;
  // 시뮬레이션을 끈 링크(probe=0)는 공유 카드를 그릴 때도 AI 봇 요청을 보내지 않는다.
  const img = `/api/og?domain=${encodeURIComponent(domain)}${sp0.probe === "0" ? "" : "&probe=1"}`;
  const title = `${domain} AI 크롤러 점검 결과`;
  return { ...base, title, openGraph: { title, description: base.description ?? "", images: [{ url: img, width: 1200, height: 630 }] }, twitter: { card: "summary_large_image", images: [img] }, robots: { index: false } };
}

export default async function CheckPage({ searchParams }: { searchParams: Promise<{ domain?: string | string[]; probe?: string }> }) {
  const sp = await searchParams;
  const d = sp.domain;
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  // ?domain= 이 있으면 서버에서 점검해 결과를 첫 HTML 에 넣는다(JS 없이도 보이고, 공유 링크를 연 사람도 바로 본다).
  const c = typeof d === "string" ? await serverCheck(d, ip, sp.probe !== "0") : { domain: "" };
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: "AI에게 읽히는 사이트인가", inLanguage: "ko", url: `${SITE_URL}/check`, "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any", "offers": { "@type": "Offer", price: "0", priceCurrency: "KRW" } }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "내 사이트 점검" }]} />
      <h1 className={c.result ? "h1-compact" : undefined}>AI 크롤러 차단 확인: 내 사이트, AI가 읽을 수 있을까?</h1>
      {!c.result && <p className="moment">도메인을 넣으면 AI 크롤러가 읽을 수 있는지 알려 드려요.</p>}
      <h2 className="sr">도메인 점검</h2>
      <CheckClient selfHost={selfHost()} gap={gapFact()} peers={peers()} initialDomain={c.domain} initialResult={(c.result as never) ?? null} initialError={c.error ?? null} />
      <p className="lead">AI 크롤러 차단 확인은 사이트의 robots.txt 가 GPTBot이나 ClaudeBot 같은 AI 크롤러의 접근을 허용하는지 살펴보는 일입니다. 크롤러별 허용 여부와 서버의 실제 응답을 판정하고, 고칠 파일을 바로 복사할 수 있게 만들어 드립니다.</p>
      <Faq items={[FAQ_BLOCKED, FAQ_GPTBOT, FAQ_PRIVACY]} />
    </>
  );
}

function peers() {
  const f = citedFact();
  return f ? factPeers(f) : "";
}

function gapFact() {
  const t = uaProbeView()?.differs.top100;
  return t ? { n: t.n, k: t.k, rate: t.rate, measuredOn: uaProbeView()?.measuredOn ?? "", sourcesUrl: genrankSourcesUrl() } : null;
}
