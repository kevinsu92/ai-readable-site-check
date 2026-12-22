import type { Metadata } from "next";
import Link from "next/link";
import { getCategories, getFindings, getDataset } from "@/lib/data";
import { sampleLine, getStats, citedHook, naverFree, pct, FINDING_DEF } from "@/lib/stats";
import { Faq, FAQ_BLOCKED, FAQ_LLMS, FAQ_GPTBOT, type FaqItem } from "@/components/Faq";
import { JsonLd, SampleBanner } from "@/components/ui";
import { SITE_URL, GENRANK_ORIGIN, formatWeek, genrankCategoryUrl, genrankSourcesUrl } from "@/lib/genrank";
import CheckClient from "@/components/CheckClient";
import { StatusLine } from "@/components/StatusLine";
import { liveCitedHook, liveLatestWeek } from "@/lib/live";

export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: { url: "/" } };

// ISR: 6시간마다 GenRank API(/runs, /sources)를 다시 읽어 최신 측정 주와 인용 출처 발견을 새로 계산한다.
export const revalidate = 21600;

export default async function Home() {
  const cats = getCategories();
  const findings = getFindings();
  const m = getDataset().meta;
  const t = getStats()?.tests?.top10_vs_rest_any_core_closed;
  const faqCorr: FaqItem[] = t ? [{ q: "AI 추천 순위가 높으면 사이트도 AI에게 더 열려 있나요?", a: `이번 표본(상위 10위 ${t.n_a}곳, 나머지 ${t.n_b}곳)에서는 핵심 AI 크롤러 차단 비율의 차이가 통계적으로 구별되지 않았습니다(p=${t.p_two_sided}). 표본이 작아 단정할 수는 없습니다. 출처: GenRank.com 순위와 직접 확인.` }] : [];
  const saved = citedHook();
  const nf = naverFree();
  const [runs, src] = await Promise.all([liveLatestWeek(m.week_start), liveCitedHook(m.week_start)]);
  const newer = runs.status.source === "live" && runs.week && runs.week > m.week_start;
  const live = src.hook; // /sources 로 다시 센 값(없으면 저장본)
  const hook = live
    ? { domains: live.domains, robotsN: live.robotsN, closed: live.closed, rate: live.rate, ci: live.ci, when: live.week ?? m.week_start }
    : saved && { domains: saved.domains, robotsN: saved.robotsN, closed: saved.closed, rate: saved.rate, ci: saved.ci, when: saved.when ?? m.week_start };
  const second = findings.find((f) => f.id !== "cited-sources-closed");
  const sampleCats = cats.slice(0, 4);
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "AI에게 읽히는 사이트인가", url: SITE_URL, inLanguage: "ko", isBasedOn: GENRANK_ORIGIN }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Dataset", name: "AI 추천 브랜드의 AI 크롤러 준비도 표본", inLanguage: "ko",
        description: "AI 답변에 오른 브랜드 사이트의 robots.txt·AI 크롤러 허용·sitemap·llms.txt 상태와 AI 추천 순위. 일부 카테고리의 상위권 표본입니다.",
        url: SITE_URL, creator: { "@type": "Organization", name: "GenRank.com", url: GENRANK_ORIGIN }, isBasedOn: GENRANK_ORIGIN,
        temporalCoverage: m.week_start, dateModified: m.generated_at }} />
      <section className="hero">
        <p className="eyebrow">측정 {formatWeek(m.week_start)} · <a href={GENRANK_ORIGIN} rel="noopener">GenRank.com</a></p>
        <h1>내 사이트에 AI가 들어올 수 있을까?</h1>
        <p className="moment">도메인을 넣으면 GPTBot·ClaudeBot이 들어올 수 있는지 robots.txt 선언과 실제 응답 코드로 함께 확인하고, 막혔다면 고칠 파일을 만들어 줍니다. GenRank.com 순위·인용 데이터는 참고 정보로 붙습니다.</p>
        <div id="check" className="homecheck">
          <h2 className="sr">내 사이트 점검</h2>
          {/* 서버가 입력창·예시 링크를 첫 HTML 에 렌더링한다. JS 가 없으면 /check?domain= 으로 이동한다. */}
          <CheckClient embedded />
        </div>
        {hook ? (
          <>
            <h2 className="finding">AI가 가장 많이 인용하는 사이트 {hook.domains}곳 중 robots.txt를 확인한 {hook.robotsN}곳에서 <span className="num">{hook.closed}곳({pct(hook.rate)})</span>이 AI 크롤러를 막았다</h2>
            <p>95% 신뢰구간 {Math.round(hook.ci[0] * 100)}~{Math.round(hook.ci[1] * 100)}%{saved?.weighted !== undefined ? ` · 저장본 집계로 인용 횟수 가중 ${pct(saved.weighted)}` : ""}{nf ? `, 네이버 계열을 빼면 ${Math.round(nf.weighted.share * 100)}%(가중 ${(nf.weighted.share * 100).toFixed(1)}%, 비가중 ${nf.unweighted.k}/${nf.unweighted.n}곳)` : ""}. ‘막았다’는 robots.txt 에서 GPTBot·ClaudeBot·Google-Extended·PerplexityBot 중 하나 이상이 사이트 전체(Disallow: /)를 막은 경우입니다. 일부 경로만 제한한 곳은 포함하지 않았습니다.</p>
            <p className="basis">
              {live ? `인용 상위 도메인은 GenRank /sources(${formatWeek(live.week ?? m.week_start)})에서 읽고, robots.txt 차단 여부는 저장해 둔 직접 확인 결과와 맞춰 셌습니다(맞춘 도메인 ${live.covered}곳). ` : ""}
              {sampleLine(cats.length)} · 출처{" "}
              <a href={genrankSourcesUrl()} rel="noopener">GenRank 출처 페이지</a>
              {live && live.topBlockers.length > 0 ? ` · 인용이 많은 전체 차단 도메인: ${live.topBlockers.map((b) => `${b.domain}(${b.responses.toLocaleString("ko-KR")}건)`).join(", ")}` : ""} · robots.txt 차단은 학습·검색 이용 여부나 법적 효력을 뜻하지 않고, 인용과 크롤링 허용은 별개입니다 · <Link href="/about">표본·한계</Link>
            </p>
            <StatusLine s={src.status} every="6시간" href={genrankSourcesUrl()} what="인용 상위 도메인(/sources)" />
          </>
        ) : (
          <>
            <h2 className="finding">AI가 추천하는 브랜드 사이트, AI에게 열려 있을까?</h2>
            <p className="basis">{sampleLine(cats.length)}</p>
          </>
        )}
      </section>
      <StatusLine s={runs.status} every="6시간" href={GENRANK_ORIGIN} what="최신 완료 측정 주(/runs)" />
      {newer && <p className="banner" role="note">GenRank에 새 주({formatWeek(runs.week as string)}) 측정이 나왔습니다. 홈의 표본 수치는 저장본({formatWeek(m.week_start)})이고, 카테고리·브랜드 페이지의 순위는 API에서 다시 읽습니다.</p>}
      <SampleBanner />

      {second && (
        <section aria-labelledby="fd">
          <h2 id="fd">이번 측정의 다른 발견</h2>
          <ul className="findings">
            <li><b className="num">{second.value}</b>{/^[의가이은는]/.test(second.label) ? "" : " "}{second.label}<small>{second.detail}</small>{second.basis ? <small>{second.basis}</small> : null}{FINDING_DEF[second.id] ? <small>정의: {FINDING_DEF[second.id]}</small> : null}
              <small>표본 카테고리의 GenRank 순위 원문: {sampleCats.map((c, i) => <span key={c.key}>{i ? " · " : ""}<a href={genrankCategoryUrl(c.key)} rel="noopener">{c.name}</a></span>)} · 순위 측정 {formatWeek(m.week_start)}</small>
            </li>
          </ul>
        </section>
      )}

      <section aria-labelledby="next">
        <h2 id="next">점검 다음에 할 일</h2>
        <ul>
          <li><Link href="/generate">내 사이트용 robots.txt · llms.txt 직접 만들기</Link> — GPTBot·ClaudeBot 허용 줄과 주요 페이지 안내를 채워 복사합니다.</li>
          <li>점검 결과 아래에서 <b>결과 링크 공유</b>와 <b>한 달 뒤 재점검 일정(.ics)</b>을 받을 수 있습니다. 같은 도메인을 다시 점검하면 지난번과 달라진 곳을 보여 줍니다.</li>
          <li><Link href="/crawlers">크롤러별 차단 현황과 인용 상위 도메인 100곳</Link> · <Link href="/categories">카테고리별 열림 점수와 브랜드 검색</Link></li>
        </ul>
      </section>
      <Faq items={[FAQ_BLOCKED, FAQ_LLMS, FAQ_GPTBOT, ...faqCorr]} />
    </>
  );
}
