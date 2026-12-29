import Link from "next/link";
import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { SITE_URL } from "@/lib/genrank";
import { Suspense } from "react";
import Generator, { GeneratorForm } from "@/components/Generator";
import { JsonLd, Crumbs } from "@/components/ui";
import { Faq, FAQ_GPTBOT, FAQ_LLMS, FAQ_WHERE } from "@/components/Faq";

export const metadata: Metadata = pageMeta("/generate");

export default function ToolPage() {
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: "AI에게 읽히는 사이트인가", inLanguage: "ko", url: `${SITE_URL}/generate`, "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any", "offers": { "@type": "Offer", price: "0", priceCurrency: "KRW" } }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "파일 만들기" }]} />
      <h1>llms.txt 만드는 법과 robots.txt GPTBot 허용 설정</h1>
      <p className="lead">AI 답의 각주에는 <Link href="/footnotes">그 AI의 검색 봇을 막아 둔 글</Link>도 실려 있었습니다. llms.txt 는 사이트의 이름과 소개, 주요 페이지를 AI에게 안내하려고 사이트 루트에 두는 마크다운 파일입니다. 아래에 입력하면 llms.txt 와 AI 크롤러를 허용하거나 막는 robots.txt 가 만들어집니다. 입력은 이 브라우저 안에서만 처리되고 어디로도 전송되지 않습니다.</p>
      <h2 className="sr">파일 만들기</h2>
      <Suspense fallback={<GeneratorForm />}><Generator /></Suspense>
      <Faq items={[FAQ_LLMS, FAQ_GPTBOT, FAQ_WHERE]} />
    </>
  );
}
