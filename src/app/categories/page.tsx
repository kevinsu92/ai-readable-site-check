import type { Metadata } from "next";
import { getBrands, getCategories, categorySummary, overallStats, getDataset, allPoints, isThinCategory } from "@/lib/data";
import { RankReadyChart } from "@/components/RankReadyChart";
import { stamps } from "@/lib/readiness";
import { sampleLine, llmsShare, pct } from "@/lib/stats";
import { Crumbs, SampleBanner, SourceNote } from "@/components/ui";
import CategoryList from "@/components/CategoryList";
import SearchBox, { type SearchItem } from "@/components/SearchBox";

export const metadata: Metadata = {
  title: "카테고리별 AI 크롤러 열림 점수 — 상위권 vs 하위권",
  description: "GenRank.com 카테고리별로 AI 추천 상위권과 하위권 브랜드 사이트의 AI 크롤러 열림 점수(robots.txt·llms.txt·sitemap)를 비교하고, 브랜드를 이름·도메인으로 찾습니다.",
  alternates: { canonical: "/categories" },
  openGraph: { url: "/categories", title: "카테고리별 AI 크롤러 열림 점수", images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "AI에게 읽히는 사이트인가" }] },
};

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
      <h1>카테고리별 AI 크롤러 열림 점수</h1>
      <p className="lead">GenRank.com 카테고리마다 AI 추천 상위권과 하위권 브랜드 사이트의 열림 점수를 비교합니다. {sampleLine(cats.length)}</p>
      <SampleBanner />
      <SearchBox items={items} />
      <section aria-labelledby="f">
        <h2 id="f">이번 주 측정: 사이트 {st.measured}곳 중 열림 점수 80 이상 {st.openShare === null ? "—" : `${st.openShare}%`}</h2>
        <ul className="stats">
          <li><b>{st.measured}</b><span>GenRank가 사이트를 읽은 브랜드</span></li>
          <li><b>{st.openShare === null ? "—" : `${st.openShare}%`}</b><span>열림 점수 80 이상</span></li>
          <li><b>{llms ? pct(llms.rate) : "—"}</b><span>llms.txt 보유{llms ? ` (직접 확인 ${llms.n}곳 중 ${llms.k}곳)` : ""}</span></li>
        </ul>
        <SourceNote what="reading" linkText="원문: 카테고리 순위 · GenRank.com" />
      </section>
      <section aria-labelledby="ch">
        <h2 id="ch">순위가 높으면 사이트도 열려 있을까</h2>
        <RankReadyChart points={pts} caption={`AI 순위(카테고리 내 최고)와 열림 표시 수 — 측정 ${pts.length}곳`} />
        <SourceNote what="reading" linkText="원문: 카테고리 순위 · GenRank.com" />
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
    </>
  );
}
