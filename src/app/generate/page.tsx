import type { Metadata } from "next";
import { SITE_URL } from "@/lib/genrank";
import { Suspense } from "react";
import Generator from "@/components/Generator";
import { JsonLd, Crumbs } from "@/components/ui";
import { Faq, FAQ_GPTBOT, FAQ_LLMS, FAQ_WHERE } from "@/components/Faq";

export const metadata: Metadata = {
  title: "llms.txt 만드는 법과 robots.txt GPTBot 허용 설정 생성기",
  description: "AI 크롤러(GPTBot, ClaudeBot, Google-Extended 등)를 허용하는 robots.txt와 AI가 읽을 페이지를 안내하는 llms.txt를 브라우저에서 바로 만들어 복사하세요.",
  alternates: { canonical: "/generate" },
  openGraph: { url: "/generate", title: "llms.txt 만드는 법과 robots.txt GPTBot 허용 설정 생성기", images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AI에게 읽히는 사이트인가" }] },
};

export default function ToolPage() {
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: "AI에게 읽히는 사이트인가", inLanguage: "ko", url: `${SITE_URL}/generate`, "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any", "offers": { "@type": "Offer", price: "0", priceCurrency: "KRW" } }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "파일 만들기" }]} />
      <h1>llms.txt 만드는 법과 robots.txt GPTBot 허용 설정</h1>
      <p className="lead">llms.txt 는 사이트의 이름과 소개, 주요 페이지를 AI에게 안내하려고 사이트 루트에 두는 마크다운 파일입니다. 아래에 입력하면 llms.txt 와 AI 크롤러를 허용하거나 막는 robots.txt 가 만들어집니다. 입력은 이 브라우저 안에서만 처리되고 어디로도 전송되지 않습니다.</p>
      <h2 className="sr">파일 만들기</h2>
      <Suspense fallback={<p>불러오는 중…</p>}><Generator /></Suspense>
      <Faq items={[FAQ_LLMS, FAQ_GPTBOT, FAQ_WHERE]} />
    </>
  );
}
