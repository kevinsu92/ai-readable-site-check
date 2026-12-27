import type { Metadata } from "next";
import { pageMeta, PAGES } from "@/lib/page-meta";
import { Crumbs, JsonLd } from "@/components/ui";
import Writer from "@/components/Writer";
import { getWriteData } from "@/lib/write";
import { genrankSourcesUrl, SITE_URL } from "@/lib/genrank";

export const metadata: Metadata = pageMeta("/write");

const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8))}일`;

export default function WritePage() {
  const d = getWriteData();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebApplication", name: "올리기 전에 한 벌 더", description: PAGES["/write"].description, inLanguage: "ko", url: `${SITE_URL}/write`, applicationCategory: "UtilitiesApplication", operatingSystem: "Any", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" } }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "올리기 전에 한 벌 더" }]} />
      <h1>올리기 전에 한 벌 더</h1>
      <p>블로그에 올리려던 글을 붙여 넣으면, AI 검색 봇에게 문을 열 수 있는 내 홈페이지용 파일로 한 벌 더 만들어 드려요. 내 홈페이지가 있는 분을 위한 화면이에요.</p>
      <p className="lead">
        {day(d.from)}부터 {day(d.week)} 주까지 Claude와 GPT가 단 각주 {d.footnotes.toLocaleString("ko-KR")}건 가운데 네이버 블로그, 티스토리, 브런치, 유튜브, 인스타그램 각주는 <strong>{d.rented}건</strong>이었어요. 왜 적은지는 이 자료로 알 수 없어요.
      </p>
      <p className="source"><a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a>, {d.from}부터 {d.week} 주까지 질문 {d.questions.length}개. 답 하나에서 같은 주소는 한 번만 셌어요.</p>
      <Writer data={d} />
    </>
  );
}
