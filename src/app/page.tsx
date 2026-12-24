import type { Metadata } from "next";
import Link from "next/link";
import { categorySummary, getCategories, getDataset, isThinCategory } from "@/lib/data";
import { citedHook } from "@/lib/stats";
import { JsonLd } from "@/components/ui";
import { SITE_URL, GENRANK_ORIGIN, formatWeek, genrankSourcesUrl } from "@/lib/genrank";
import CheckClient from "@/components/CheckClient";
import Revisit from "@/components/Revisit";
import ShareLink from "@/components/ShareLink";
import ExamplePermit from "@/components/ExamplePermit";
import DoorHero from "@/components/DoorHero";
import { getFootnotes } from "@/lib/footnotes/data";
import { homeCase } from "@/lib/footnotes/ledger";
import { genrankCategoryUrl } from "@/lib/genrank";
import { liveCitedHook, liveLatestWeek } from "@/lib/live";
import { citedFact, factLead, factPeers, factWhy } from "@/lib/cited-fact";
import { selfHost } from "@/lib/self-host";

export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: { url: "/" } };

// ISR: 6시간마다 GenRank 의 인용 출처 순위를 다시 읽어 아래 한 줄을 새로 계산한다(실패하면 저장해 둔 값).
export const revalidate = 21600;

/**
 * 홈 = 앱. 입력 → (결과는 같은 자리에서) → 근거 한 줄 → 더 보기 링크.
 * 순위·분포·출처 지도·FAQ·방법은 /crawlers·/categories·/about 으로 옮겼고 여기에는 링크만 둔다.
 */
export default async function Home() {
  const m = getDataset().meta;
  const cats = getCategories();
  const saved = citedHook();
  const src = await liveCitedHook(m.week_start);
  const live = src.hook;
  const fact = citedFact();
  const d = getFootnotes();
  const c = homeCase(d);
  const latestRun = await liveLatestWeek(m.week_start);
  const latest = latestRun.week ? { week: latestRun.week, since: latestRun.since ?? latestRun.week } : { week: m.week_start, since: m.week_start };
  // 홈의 숫자 근거: 표본이 큰 카테고리 2곳의 GenRank 원문 페이지를 첫 HTML 에 직접 둔다
  const origins = cats.filter((c) => !isThinCategory(c.key)).map((c) => ({ c, n: categorySummary(c.key).measured })).sort((a, b) => b.n - a.n).slice(0, 2).map(({ c }) => ({ href: genrankCategoryUrl(c.key), text: `원문: GenRank.com ${c.name} 순위` }));
  const hook = live ? { domains: live.domains, closed: live.closed, robotsN: live.robotsN, week: live.week ?? m.week_start } : saved && { domains: saved.domains, closed: saved.closed, robotsN: saved.robotsN, week: saved.when ?? m.week_start };
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "AI에게 읽히는 사이트인가", url: SITE_URL, inLanguage: "ko", isBasedOn: GENRANK_ORIGIN }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Dataset", name: "AI 추천 브랜드의 AI 크롤러 준비도 표본", inLanguage: "ko",
        description: "AI 답변에 오른 브랜드 사이트의 robots.txt, AI 크롤러 허용 여부, sitemap, llms.txt 상태를 AI 추천 순위와 함께 정리했습니다. 일부 카테고리의 상위권 표본입니다.",
        url: SITE_URL, creator: { "@type": "Organization", name: "GenRank.com", url: GENRANK_ORIGIN }, isBasedOn: GENRANK_ORIGIN,
        temporalCoverage: m.week_start, dateModified: m.generated_at }} />
      <section className="hero">
        <DoorHero />
        <div id="check" className="homecheck home">
          <h2 className="sr">내 사이트 점검</h2>
          {/* 서버가 입력창·예시 링크를 첫 HTML 에 렌더링한다. JS 가 없으면 /check?domain= 으로 이동한다. */}
          <CheckClient embedded selfHost={selfHost()} peers={fact ? factPeers(fact) : ""} />
          <Revisit latest={latest} />
        </div>
        {c && <p className="hint">{d.weekStart} 주 답변, <a href={GENRANK_ORIGIN} rel="noopener">출처: GenRank.com</a></p>}
        {fact && hook && (
          <p className="findline" id="finding-closed" data-testid="findline">
            {factLead(fact)}{" "}
            <Link href="/crawlers#srcmap">근거 보기</Link>{" "}<ShareLink anchor="finding-closed" label="AI 크롤러 차단 통계" />{" "}
            <small data-testid="findline-why">
              {factWhy(fact)}{" "}
              <a href={genrankSourcesUrl()} rel="noopener">원문: GenRank.com 인용 출처 순위</a>
              {live && (live.closed !== fact.k || live.robotsN !== fact.n) ? ` 지금 GenRank 순위를 다시 읽으면 ${formatWeek(hook.week)} 기준 ${live.robotsN}곳 중 ${live.closed}곳이에요.` : ""}
            </small>
          </p>
        )}
        <ExamplePermit />
        <nav className="srclist" data-testid="origins" aria-label="숫자의 원문(GenRank.com)">
          <h2>숫자의 원문</h2>
          <ul>
            {origins.map((o) => <li key={o.href}><a href={o.href} rel="noopener">{o.text}</a></li>)}
            <li><a href={genrankSourcesUrl()} rel="noopener">원문: GenRank.com 인용 출처 순위</a></li>
          </ul>
        </nav>
      </section>
      <nav aria-labelledby="more" className="more-links">
        <h2 id="more">더 보기</h2>
        <ul>
          <li><Link href="/crawlers">크롤러별 차단 현황과 인용 상위 도메인</Link></li>
          <li><Link href="/categories">카테고리 {cats.length}개의 열림 점수와 브랜드 검색</Link></li>
          <li><Link href="/generate">robots.txt와 llms.txt 직접 만들기</Link></li>
          <li><Link href="/about">방법과 한계, 자주 묻는 질문</Link></li>
        </ul>
      </nav>
    </>
  );
}
