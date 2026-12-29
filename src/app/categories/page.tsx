import { JsonLd, Crumbs, SampleBanner, SourceNote } from "@/components/ui";
import { SITE_URL, GENRANK_ORIGIN, genrankCategoryUrl } from "@/lib/genrank";
import { fmtReadRange } from "@/lib/date";
import { pageMeta } from "@/lib/page-meta";
import EmptyState from "@/components/EmptyState";
import type { Metadata } from "next";
import { getBrands, getCategories, categorySummary, overallStats, getDataset, allPoints, isThinCategory } from "@/lib/data";
import { RankReadyChart } from "@/components/RankReadyChart";
import { stamps } from "@/lib/readiness";
import { sampleLine, llmsShare, pct } from "@/lib/stats";
import CategoryList from "@/components/CategoryList";
import SearchBox, { type SearchItem } from "@/components/SearchBox";

export const metadata: Metadata = pageMeta("/categories");

export default function Categories() {
  const cats = getCategories();
  const st = overallStats();
  const llms = llmsShare();
  const m = getDataset().meta;
  const catName = new Map(cats.map((c) => [c.key, c.name]));
  const items: SearchItem[] = getBrands().map((b) => ({ slug: b.slug, name: b.name, host: b.host, cat: catName.get(b.categories[0]?.key) ?? "", rank: b.categories[0]?.rank ?? 0 }));
  const pts = allPoints().map((p) => ({ rank: p.rank, name: p.name, stamps: stamps(p.reading) }));
  return (
    <>
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "카테고리" }]} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: "카테고리별 AI 크롤러 열림 점수", inLanguage: "ko", url: `${SITE_URL}/categories`, isBasedOn: GENRANK_ORIGIN }} />
      <h1>카테고리별 AI 크롤러 열림 점수</h1>
      <p className="lead">GenRank.com 카테고리마다 AI 추천 상위권과 하위권 브랜드 사이트의 열림 점수를 비교합니다. {sampleLine(cats.length)}</p>
      <SampleBanner />
      <SearchBox items={items} week={m.week_start} />
      <section aria-labelledby="f">
        <h2 id="f">{getDataset().meta.week_start} 주 저장본: 사이트 {st.measured}곳 중 열림 점수 80 이상 {st.openShare === null ? "—" : `${st.openShare}%`}</h2>
        <p>GenRank가 사이트를 읽은 브랜드 <b>{st.measured}</b>곳 가운데 열림 점수 80 이상은 <b>{st.openShare === null ? "—" : `${st.openShare}%`}</b>예요.{llms ? <> llms.txt는 직접 확인한 {llms.n}곳 중 <b>{llms.k}곳</b>({pct(llms.rate)})에 있었어요.</> : null}</p>
        <details data-testid="total-sources">
          <summary>합계에 든 카테고리의 GenRank.com 원문, {fmtReadRange(m.reading_measured)} 읽기</summary>
          <ul className="inline">{cats.filter((c) => categorySummary(c.key).measured > 0).map((c) => <li key={c.key}><a href={genrankCategoryUrl(c.key)} rel="noopener">{c.name}</a></li>)}</ul>
        </details>
      </section>
      <section aria-labelledby="ch">
        <h2 id="ch">순위가 높으면 사이트도 열려 있을까</h2>
        <RankReadyChart points={pts} caption={`AI 순위(카테고리 내 최고)와 열림 표시 수 (측정 ${pts.length}곳)`} />
        <p className="source">원문은 위 합계 아래의 카테고리별 링크에 있어요.</p>
      </section>
      <section id="cats" aria-labelledby="c">
        <h2 id="c">카테고리별: 상위권 vs 하위권 열림 점수</h2>
        {cats.length === 0 ? (
          <EmptyState id="category-data" />
        ) : (
          <CategoryList week={m.week_start} items={cats.map((c) => { const x = categorySummary(c.key); return { key: c.key, name: c.name, rows: x.rows, measured: x.measured, topAvg: x.topAvg, bottomAvg: x.bottomAvg, thin: isThinCategory(c.key) }; })} />
        )}
        <SourceNote />
      </section>
    </>
  );
}
