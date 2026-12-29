import type { Metadata } from "next";
import Link from "next/link";
import Shelf from "@/components/Shelf";
import { PAGES, pageMeta } from "@/lib/page-meta";
import { JsonLd } from "@/components/ui";
import { getFootnotes } from "@/lib/footnotes/data";
import { shelfOf } from "@/lib/shelf";
import { SITE_URL, genrankSourcesUrl } from "@/lib/genrank";
import { monthDay } from "@/lib/date";

export const metadata: Metadata = pageMeta("/shelf");

export default function ShelfPage() {
  const d = getFootnotes();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: PAGES["/shelf"].title, description: PAGES["/shelf"].description, inLanguage: "ko", url: `${SITE_URL}/shelf`, applicationCategory: "UtilitiesApplication", operatingSystem: "Web", offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" } }} />
      <h1>자주 보는 곳을 고르면, AI에게 닫아 둔 칸이 보이는 내 책장이 돼요</h1>
      <p className="who">블로그나 쇼핑몰 홈페이지 배포 전날이라면, 지금 글을 올리는 곳부터 골라 보세요.</p>
      <p>AI 네 곳의 검색 봇에게 닫아 둔 글이 있는 곳에는 덧문이 내려와요. 받은 답 하나를 살필 때는 <Link href="/gate">답 검문</Link>으로 가세요.</p>
      <Shelf books={shelfOf(d)} week={monthDay(d.weekStart)} />
      <p className="hint">{monthDay(d.weekStart)} 주 AI 답의 각주에 실린 글만 셌어요. 그곳 전체가 아니에요. ‘일부’는 그중 몇 편만 닫힌 곳이고 ‘자기 곳’은 그 AI 회사의 글이라 세지 않은 칸이에요. robots.txt는 {monthDay(d.robotsReadOn)}에 읽었어요. 위반이라는 뜻은 아니에요. 고른 곳은 이 브라우저에만 남아요. 출처 <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a></p>
    </>
  );
}
