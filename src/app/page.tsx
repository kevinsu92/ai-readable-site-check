import Link from "next/link";
import { getBrands, getCategories, categorySummary, overallStats, getFindings, getDataset, allPoints, isThinCategory } from "@/lib/data";
import { RankReadyChart } from "@/components/RankReadyChart";
import { stamps } from "@/lib/readiness";
import SourceMap from "@/components/SourceMap";
import { sampleLine, getStats, citedHook, llmsShare, naverFree, pct, FINDING_DEF } from "@/lib/stats";
import { Faq, FAQ_BLOCKED, FAQ_LLMS, FAQ_GPTBOT, type FaqItem } from "@/components/Faq";
import { JsonLd, SampleBanner, SourceNote } from "@/components/ui";
import CategoryList from "@/components/CategoryList";
import SearchBox, { type SearchItem } from "@/components/SearchBox";
import { SITE_URL, GENRANK_ORIGIN, formatWeek, genrankSourcesUrl } from "@/lib/genrank";
import { Suspense } from "react";
import CheckClient from "@/components/CheckClient";
import { StatusLine } from "@/components/StatusLine";
import { liveLatestWeek } from "@/lib/live";

import type { Metadata } from "next";
export const metadata: Metadata = { alternates: { canonical: "/" }, openGraph: { url: "/" } };

// ISR: 6시간마다 GenRank API(/runs)로 최신 완료 측정 주를 다시 확인한다.
export const revalidate = 21600;

export default async function Home() {
  const cats = getCategories();
  const st = overallStats();
  const findings = getFindings();
  const m = getDataset().meta;
  const catName = new Map(cats.map((c) => [c.key, c.name]));
  const items: SearchItem[] = getBrands().map((b) => ({
    slug: b.slug, name: b.name, host: b.host, cat: catName.get(b.categories[0]?.key) ?? "", rank: b.categories[0]?.rank ?? 0,
  }));

  const t = getStats()?.tests?.top10_vs_rest_any_core_closed;
  const faqCorr: FaqItem[] = t ? [{ q: "AI 추천 순위가 높으면 사이트도 AI에게 더 열려 있나요?", a: `이번 표본(상위 10위 ${t.n_a}곳, 나머지 ${t.n_b}곳)에서는 핵심 AI 크롤러 차단 비율의 차이가 통계적으로 구별되지 않았습니다(p=${t.p_two_sided}). 표본이 작아 단정할 수는 없습니다. 출처: GenRank.com 순위와 직접 확인.` }] : [];
  const hook = citedHook();
  const nf = naverFree();
  const llms = llmsShare();
  const hero = findings[0];
  const runs = await liveLatestWeek(m.week_start);
  const newer = runs.status.source === "live" && runs.week && runs.week > m.week_start;
  const pts = allPoints().map((p) => ({ rank: p.rank, name: p.name, stamps: stamps(p.reading) }));
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebSite", name: "AI에게 읽히는 사이트인가", url: SITE_URL, inLanguage: "ko", isBasedOn: GENRANK_ORIGIN }} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Dataset", name: "AI 추천 브랜드의 AI 크롤러 준비도 표본", inLanguage: "ko",
        description: "AI 답변에 오른 브랜드 사이트의 robots.txt·AI 크롤러 허용·sitemap·llms.txt 상태와 AI 추천 순위. 일부 카테고리의 상위권 표본입니다.",
        url: SITE_URL, creator: { "@type": "Organization", name: "GenRank.com", url: GENRANK_ORIGIN }, isBasedOn: GENRANK_ORIGIN,
        temporalCoverage: m.week_start, dateModified: m.generated_at }} />
      <section className="hero">
        <p className="eyebrow">측정 {formatWeek(m.week_start)} · <a href={GENRANK_ORIGIN} rel="noopener">GenRank.com</a></p>
        <h1>내 사이트, AI 크롤러가 읽을 수 있을까?</h1>
        <p className="moment">도메인을 넣으면 GPTBot·ClaudeBot이 내 사이트를 읽을 수 있는지 바로 보여 줍니다.</p>
        <div id="check" className="homecheck">
          <h2 className="sr">내 사이트 점검</h2>
          <Suspense fallback={<p className="hint">점검 입력창을 불러오는 중…</p>}>
            <CheckClient embedded />
          </Suspense>
        </div>
        {hook ? (
          <>
            <h2 className="finding">AI가 가장 많이 인용하는 사이트 {hook.domains}곳 중 robots.txt를 확인한 {hook.robotsN}곳에서 <span className="num">{hook.closed}곳({pct(hook.rate)})</span>이 AI 크롤러를 막았다</h2>
            <p>95% 신뢰구간 {Math.round(hook.ci[0] * 100)}~{Math.round(hook.ci[1] * 100)}%{hook.weighted !== undefined ? ` · 인용 횟수로 가중하면 ${pct(hook.weighted)}` : ""}{nf ? `, 네이버 계열을 빼면 ${Math.round(nf.weighted.share * 100)}%(가중 ${(nf.weighted.share * 100).toFixed(1)}%, 비가중 ${nf.unweighted.k}/${nf.unweighted.n}곳)` : ""}. ‘막았다’는 robots.txt 에서 GPTBot·ClaudeBot·Google-Extended·PerplexityBot 중 하나 이상이 사이트 전체(Disallow: /)를 막은 경우입니다. 일부 경로만 제한한 곳은 포함하지 않았습니다.</p>
            <p className="basis">{sampleLine(cats.length)} · 집계 {hook.when} 주 · 출처 GenRank.com · robots.txt 차단은 학습·검색 이용 여부나 법적 효력을 뜻하지 않고, 인용과 크롤링 허용은 별개입니다 · <Link href="/about">표본·한계</Link></p>
          </>
        ) : hero ? (
          <>
            <h2 className="finding"><span className="num">{hero.value}</span>{/^[의가이은는]/.test(hero.label) ? "" : " "}{hero.label}</h2>
            <p>{hero.detail}</p>
            <p className="basis">{hero.basis}{sampleLine(cats.length) ? ` · ${sampleLine(cats.length)}` : ""} · <Link href="/about">한계 보기</Link></p>
          </>
        ) : (
          <>
            <h2 className="finding">AI가 추천하는 브랜드 사이트, AI에게 열려 있을까?</h2>
            <p>robots.txt · sitemap · llms.txt 상태를 순위와 함께 봅니다. {sampleLine(cats.length)}</p>
          </>
        )}
        <div className="cta">
          <Link className="btn ghost" href="/generate">robots·llms.txt 만들기</Link>
          <Link className="btn ghost" href="/check">결과 공유·재점검 일정은 점검 페이지에서</Link>
        </div>
      </section>
      <StatusLine s={runs.status} every="6시간" href={GENRANK_ORIGIN} what="최신 완료 측정 주(/runs)" />
      {newer && <p className="banner" role="note">GenRank에 새 주({formatWeek(runs.week as string)}) 측정이 나왔습니다. 아래 홈의 발견·표본은 저장본({formatWeek(m.week_start)})이고, 카테고리·브랜드 페이지의 순위는 API에서 다시 읽습니다.</p>}
      <SampleBanner />
      <SearchBox items={items} />
      <section aria-labelledby="f">
        <h2 id="f">이번 주 측정: 사이트 {st.measured}곳 중 열림 점수 80 이상 {st.openShare === null ? "—" : `${st.openShare}%`}</h2>
        <ul className="stats">
          <li><b>{st.measured}</b><span>GenRank가 사이트를 읽은 브랜드</span></li>
          <li><b>{st.openShare === null ? "—" : `${st.openShare}%`}</b><span>열림 점수 80 이상</span></li>
          <li><b>{llms ? pct(llms.rate) : "—"}</b><span>llms.txt 보유{llms ? ` (직접 확인 ${llms.n}곳 중 ${llms.k}곳)` : ""}</span></li>
        </ul>
        <p className="hint">{sampleLine(cats.length)}</p>
        <SourceNote what="reading" />
      </section>
      {findings.filter((f) => !(hook && f.id === "cited-sources-closed")).length > 0 && (
        <section aria-labelledby="fd">
          <h2 id="fd">이번 측정에서 본 것</h2>
          <ul className="findings">
            {findings.filter((f) => !(hook && f.id === "cited-sources-closed")).map((f) => (
              <li key={f.id}><b className="num">{f.value}</b>{/^[의가이은는]/.test(f.label) ? "" : " "}{f.label}<small>{f.detail}</small>{f.basis ? <small>{f.basis}</small> : null}{FINDING_DEF[f.id] ? <small>정의: {FINDING_DEF[f.id]}</small> : null}<small><a href={f.id === "cited-sources-closed" ? genrankSourcesUrl() : GENRANK_ORIGIN} rel="noopener">GenRank {f.id === "cited-sources-closed" ? "출처 페이지" : "원문"}</a> · 순위 측정 {formatWeek(m.week_start)}</small></li>
            ))}
          </ul>
          <SourceNote what="reading" />
        </section>
      )}
      <SourceMap compact />
      <section aria-labelledby="ch">
        <h2 id="ch">순위가 높으면 사이트도 열려 있을까</h2>
        <RankReadyChart points={pts} caption={`AI 순위(카테고리 내 최고)와 찍힌 도장 수 — 측정 ${pts.length}곳`} />
        <SourceNote what="reading" />
      </section>
      <section id="cats" aria-labelledby="c">
        <h2 id="c">카테고리별: 상위권 vs 하위권 열림 점수</h2>
        {cats.length === 0 ? (
          <div className="empty"><h2>카테고리 데이터를 불러오지 못했습니다.</h2><p>잠시 뒤 새로고침해 주세요.</p></div>
        ) : (
          <CategoryList week={m.week_start} items={cats.map((c) => { const x = categorySummary(c.key); return { key: c.key, name: c.name, rows: x.rows, measured: x.measured, topAvg: x.topAvg, bottomAvg: x.bottomAvg, thin: isThinCategory(c.key) }; })} />
        )}
        <SourceNote />
      </section>
      <section aria-labelledby="mob">
        <h2 id="mob">휴대전화(390px) 화면</h2>
        <p className="hint">홈, 점검 결과, 크롤러별 현황을 390px 폭에서 캡처한 화면입니다. 가로 스크롤 없이 한 열로 보입니다.</p>
        <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 8 }}>
          {[["home-390.png", "홈: 도메인 입력창과 인용 출처 발견"], ["check-390.png", "점검 결과: 점수, 같은 카테고리 비교, 수정안"], ["crawlers-390.png", "크롤러별 허용·차단 현황"]].map(([f, alt]) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={f} src={`/screenshots/${f}`} alt={alt} width={195} height={422} loading="lazy" style={{ width: 195, height: "auto", border: "1px solid var(--rule)", borderRadius: 6, flex: "0 0 auto" }} />
          ))}
        </div>
      </section>
      <Faq items={[FAQ_BLOCKED, FAQ_LLMS, FAQ_GPTBOT, ...faqCorr]} />
    </>
  );
}
