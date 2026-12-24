import type { Metadata } from "next";
import Link from "next/link";
import { categorySummary, getCategories, getDataset, isThinCategory } from "@/lib/data";
import { citedHook, pct, uaProbeView } from "@/lib/stats";
import { JsonLd } from "@/components/ui";
import { SITE_URL, GENRANK_ORIGIN, formatWeek, genrankSourcesUrl } from "@/lib/genrank";
import CheckClient from "@/components/CheckClient";
import Revisit from "@/components/Revisit";
import ShareLink from "@/components/ShareLink";
import ExamplePermit from "@/components/ExamplePermit";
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
  const ua = uaProbeView();
  const fact = citedFact();
  const latestRun = await liveLatestWeek(m.week_start);
  const latest = latestRun.week ? { week: latestRun.week, since: latestRun.since ?? latestRun.week } : { week: m.week_start, since: m.week_start };
  const gap = ua?.differs.top100 ? { n: ua.differs.top100.n, k: ua.differs.top100.k, rate: ua.differs.top100.rate, measuredOn: ua.measuredOn, sourcesUrl: genrankSourcesUrl() } : null;
  // 홈의 숫자 근거: 표본이 큰 카테고리 4곳의 GenRank 원문 페이지를 첫 HTML 에 직접 둔다
  const origins = cats.filter((c) => !isThinCategory(c.key)).map((c) => ({ c, n: categorySummary(c.key).measured })).sort((a, b) => b.n - a.n).slice(0, 4).map(({ c }) => ({ href: genrankCategoryUrl(c.key), text: `원문: GenRank.com ${c.name} 순위` }));
  const hook = live ? { domains: live.domains, closed: live.closed, robotsN: live.robotsN, week: live.week ?? m.week_start } : saved && { domains: saved.domains, closed: saved.closed, robotsN: saved.robotsN, week: saved.when ?? m.week_start };
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "AI에게 읽히는 사이트인가", url: SITE_URL, inLanguage: "ko", isBasedOn: GENRANK_ORIGIN }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Dataset", name: "AI 추천 브랜드의 AI 크롤러 준비도 표본", inLanguage: "ko",
        description: "AI 답변에 오른 브랜드 사이트의 robots.txt, AI 크롤러 허용 여부, sitemap, llms.txt 상태를 AI 추천 순위와 함께 정리했습니다. 일부 카테고리의 상위권 표본입니다.",
        url: SITE_URL, creator: { "@type": "Organization", name: "GenRank.com", url: GENRANK_ORIGIN }, isBasedOn: GENRANK_ORIGIN,
        temporalCoverage: m.week_start, dateModified: m.generated_at }} />
      <section className="hero">
        <h1>내 사이트에 AI가 들어올 수 있을까요?</h1>
        {fact && hook && (
          <p className="findline" id="finding-closed" data-testid="findline">
            {factLead(fact)}{" "}
            <Link href="/crawlers#srcmap">근거 보기</Link>{" "}<Link href="/footnotes">각주 검표</Link>{" "}<ShareLink anchor="finding-closed" label="AI 크롤러 차단 통계" />{" "}
            <small data-testid="findline-why">
              {factWhy(fact)}{" "}
              <a href={genrankSourcesUrl()} rel="noopener">원문: GenRank.com 인용 출처 순위</a>
              {live && (live.closed !== fact.k || live.robotsN !== fact.n) ? ` 지금 GenRank 순위를 다시 읽으면 ${formatWeek(hook.week)} 기준 ${live.robotsN}곳 중 ${live.closed}곳이에요.` : ""}
            </small>
          </p>
        )}
        <ExamplePermit />
        <p className="moment">쇼핑몰이나 블로그 주소를 넣으면 GPTBot과 ClaudeBot의 출입을 알려 드려요.</p>
        <div id="check" className="homecheck">
          <h2 className="sr">내 사이트 점검</h2>
          {/* 서버가 입력창·예시 링크를 첫 HTML 에 렌더링한다. JS 가 없으면 /check?domain= 으로 이동한다. */}
          <CheckClient embedded selfHost={selfHost()} gap={gap} peers={fact ? factPeers(fact) : ""} />
          <Revisit latest={latest} />
        </div>
        {ua?.differs.all && (
          <p className="findline findsub" id="finding-declared" data-testid="findsub">
            일반 브라우저는 통과하는데 AI 봇으로 요청하면 막힌 도메인이 <b>{pct(ua.differs.all.rate)}</b>(판정 가능한 {ua.differs.all.n}곳 중).{" "}
            <Link href="/crawlers#declared">자세히 보기</Link>{" "}<ShareLink anchor="finding-declared" label="선언과 실제 응답 통계" />{" "}
            <small>표본은 GenRank 인용 상위 도메인. <a href={genrankSourcesUrl()} rel="noopener">원문: GenRank.com 인용 출처 순위</a>, {formatWeek(hook?.week ?? m.week_start)} 측정, 응답 확인 {ua.measuredOn}.</small>
          </p>
        )}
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
