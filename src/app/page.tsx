import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, getDataset } from "@/lib/data";
import { JsonLd } from "@/components/ui";
import { SITE_URL, GENRANK_ORIGIN } from "@/lib/genrank";
import CheckClient from "@/components/CheckClient";
import Revisit from "@/components/Revisit";
import WeekLine from "@/components/WeekLine";
import BuildingHero, { BlogFind, BuildingTitle } from "@/components/BuildingHero";
import { liveLatestWeek } from "@/lib/live";
import { selfHost } from "@/lib/self-host";
import { getFootnotes } from "@/lib/footnotes/data";
import { blogFinding, streak } from "@/lib/footnotes/blog-finding";
import blogWeeks from "../../data/derived/blog-weeks.json";

// 홈 제목의 발견은 저장한 각주에서 만든다. 손으로 적으면 새 주에 낡는다.
export function generateMetadata(): Metadata {
  const base = pageMeta("/");
  const blog = blogFinding(getFootnotes());
  const run = blog ? streak(blogWeeks, blog.week) : [];
  if (!blog || run.length < 2) return base;
  const title = `${Number(blog.week.slice(5, 7))}월 ${Number(blog.week.slice(8, 10))}일까지 ${run.length}주, Claude와 GPT 답에 네이버 블로그 각주 0개`;
  return { ...base, title, openGraph: { ...base.openGraph, title }, twitter: { ...base.twitter, title } };
}

// ISR: 6시간마다 GenRank 의 인용 출처 순위를 다시 읽어 아래 한 줄을 새로 계산한다(실패하면 저장해 둔 값).
export const revalidate = 21600;

/**
 * 홈 = 앱. 입력 → (결과는 같은 자리에서) → 근거 한 줄 → 더 보기 링크.
 * 순위·분포·출처 지도·FAQ·방법은 /crawlers·/categories·/about 으로 옮겼고 여기에는 링크만 둔다.
 */
export default async function Home() {
  const m = getDataset().meta;
  const cats = getCategories();
  const latestRun = await liveLatestWeek(m.week_start);
  const latest = latestRun.week ? { week: latestRun.week, since: latestRun.since ?? latestRun.week } : { week: m.week_start, since: m.week_start };
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "AI에게 읽히는 사이트인가", url: SITE_URL, inLanguage: "ko", isBasedOn: GENRANK_ORIGIN }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Dataset", name: "AI 추천 브랜드의 AI 크롤러 준비도 표본", inLanguage: "ko",
        description: "AI 답변에 오른 브랜드 사이트의 robots.txt, AI 크롤러 허용 여부, sitemap, llms.txt 상태를 AI 추천 순위와 함께 정리했습니다. 일부 카테고리의 상위권 표본입니다.",
        url: SITE_URL, creator: { "@type": "Organization", name: "GenRank.com", url: GENRANK_ORIGIN }, isBasedOn: GENRANK_ORIGIN,
        temporalCoverage: m.week_start, dateModified: m.generated_at }} />
      <section className="hero">
        <Revisit latest={latest} />
        <BuildingTitle />
        <div id="check" className="homecheck home">
          <h2 className="sr">내 사이트 점검</h2>
          {/* 서버가 입력창·예시 링크를 첫 HTML 에 렌더링한다. JS 가 없으면 /check?domain= 으로 이동한다. */}
          <CheckClient embedded selfHost={selfHost()} building={<><BlogFind /><BuildingHero /></>} />
          <WeekLine />
        </div>
      </section>
    </>
  );
}
