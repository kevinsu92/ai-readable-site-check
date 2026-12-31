import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import { getDataset } from "@/lib/data";
import { JsonLd } from "@/components/ui";
import { SITE_URL, GENRANK_ORIGIN, GENRANK_TERMS } from "@/lib/genrank";
import CheckClient from "@/components/CheckClient";
import Revisit from "@/components/Revisit";
import QuestionWatch, { QuestionBack } from "@/components/QuestionWatch";
import questionWeeks from "../../data/derived/question-weeks.json";
import WeekLine from "@/components/WeekLine";
import BuildingHero, { BuildingTitle } from "@/components/BuildingHero";
import { liveLatestWeek } from "@/lib/live";
import { selfHost } from "@/lib/self-host";
import { monthDay, reflectDay } from "@/lib/date";

export const metadata: Metadata = pageMeta("/");

// ISR: 6시간마다 GenRank 의 새 측정 주(/runs)를 확인한다. 건물의 수는 저장한 data/derived 에서 온다.
export const revalidate = 21600;

/** 홈: 제목, 점검 입력창, 각주 건물 순서. 결과는 같은 자리에 펴진다. */
export default async function Home() {
  const m = getDataset().meta;
  const latestRun = await liveLatestWeek(m.week_start);
  const latest = latestRun.week ? { week: latestRun.week, since: latestRun.since ?? latestRun.week } : { week: m.week_start, since: m.week_start };
  const firstQuestion = questionWeeks.find((q) => q.slug === "baby-nursery-best-kids-desk-chair") ?? questionWeeks[0];
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "AI에게 읽히는 사이트인가", url: SITE_URL, inLanguage: "ko", isBasedOn: GENRANK_ORIGIN, publisher: { "@type": "Organization", name: "AI에게 읽히는 사이트인가", url: SITE_URL }, dateModified: m.generated_at }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Dataset", license: GENRANK_TERMS, name: "AI 추천 브랜드의 AI 크롤러 준비도 표본", inLanguage: "ko",
        description: "AI 답변에 오른 브랜드 사이트의 robots.txt, AI 크롤러 허용 여부, sitemap, llms.txt 상태를 AI 추천 순위와 함께 정리했습니다. 일부 카테고리의 상위권 표본입니다.",
        url: SITE_URL, creator: { "@type": "Organization", name: "AI에게 읽히는 사이트인가", url: SITE_URL }, isBasedOn: GENRANK_ORIGIN,
        temporalCoverage: m.week_start, dateModified: m.generated_at }} />
      <section className="hero">
        <Revisit latest={latest} />
        <QuestionBack />
        <BuildingTitle />
        <div id="check" className="homecheck home">
          <h2 className="sr">내 사이트 점검</h2>
          {/* 서버가 입력창·예시 링크를 첫 HTML 에 렌더링한다. JS 가 없으면 /check?domain= 으로 이동한다. */}
          <CheckClient embedded selfHost={selfHost()} building={<BuildingHero />} watch={firstQuestion && <QuestionWatch first={firstQuestion} />} nextWeek={firstQuestion ? monthDay(reflectDay(firstQuestion.week)) : ""} />
          <WeekLine />
        </div>
      </section>
    </>
  );
}
