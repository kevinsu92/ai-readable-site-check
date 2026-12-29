import type { Metadata } from "next";
import Link from "next/link";
import AnswerGate from "@/components/AnswerGate";
import { PAGES, pageMeta } from "@/lib/page-meta";
import { JsonLd } from "@/components/ui";
import { examplesOf } from "@/lib/gate-examples";
import { SITE_URL, genrankSourcesUrl } from "@/lib/genrank";

export const metadata: Metadata = pageMeta("/gate");

export default function GatePage() {
  const examples = examplesOf();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: PAGES["/gate"].title, description: PAGES["/gate"].description, inLanguage: "ko", url: `${SITE_URL}/gate`, applicationCategory: "UtilitiesApplication", operatingSystem: "Web", offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" } }} />
      <h1>AI가 준 답, 출처의 문부터 확인해요</h1>
      <p className="who">블로그나 쇼핑몰 홈페이지 배포 전날이라면, 손님이 물을 질문의 AI 답부터 붙여 보세요.</p>
      <p className="glead">AI 답을 복사해 붙이면, 그 AI에게 <em>오지 말라고</em> 적어 둔 글을 출처로 댔는지 그 자리에서 보여 줘요.</p>
      {examples.length ? <AnswerGate examples={examples} /> : <p>견본으로 보여 줄 각주가 없어요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a></p>}
      <p className="hint">답의 글은 이 브라우저에만 남고 서버에는 주소만 보내요. 서버는 그 사이트의 robots.txt만 읽고 저장하지 않아요. <Link href="/footnotes">매주 AI 답의 각주를 맞춰 본 출입 명부</Link>, <Link href="/shelf">자주 보는 곳으로 내 책장 만들기</Link>, 출처 <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a></p>
    </>
  );
}
