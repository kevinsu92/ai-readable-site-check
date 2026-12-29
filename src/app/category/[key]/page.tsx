import EmptyState from "@/components/EmptyState";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, getCategory, categoryRows, categorySummary, getDataset, isThinCategory } from "@/lib/data";
import { Crumbs, JsonLd, SampleBanner, SourceNote } from "@/components/ui";
import { Stamp3 } from "@/components/Stamp";
import { RankReadyChart } from "@/components/RankReadyChart";
import { Badge } from "@/components/ui";
import { stamps } from "@/lib/readiness";
import { liveRanks } from "@/lib/live";
import { StatusLine } from "@/components/StatusLine";
import { genrankBrandUrl, genrankCategoryUrl, SITE_URL } from "@/lib/genrank";
import { OG } from "@/lib/page-meta";
import { getFootnotes } from "@/lib/footnotes/data";

export const dynamicParams = false;
// ISR: GenRank 순위는 주 1회 바뀐다. 6시간마다 API 에서 다시 읽는다(src/lib/genrank-api.ts REVALIDATE.rankings 와 같은 값).
export const revalidate = 21600;
export function generateStaticParams() {
  return getCategories().map((c) => ({ key: c.key }));
}
type P = { params: Promise<{ key: string }> };

async function rankedRows(key: string) {
  // 순위는 GenRank API(/categories/{key}/rankings)에서 읽고, 실패하면 저장본을 쓴다. 사이트 읽기(도장)는 저장본.
  const lr = await liveRanks(key, getDataset().meta.week_start);
  // 새 주 순위를 읽었으면 그 주에 순위가 있는 곳만 남긴다. 저장본 순위를 새 주 제목 아래에 섞지 않는다.
  const rows = categoryRows(key)
    .flatMap((r) => {
      if (!lr.ranks) return [r];
      const l = lr.ranks.get(r.id);
      return l ? [{ ...r, rank: l.rank, score: l.score, previous_rank: l.previous_rank }] : [];
    })
    .sort((a, b) => a.rank - b.rank);
  return { lr, rows };
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { key } = await params;
  const c = getCategory(key);
  if (!c) return {};
  // 설명의 점수는 본문과 같은 줄에서 계산한다
  const s = categorySummary(key, (await rankedRows(key)).rows);
  const title = isThinCategory(key) ? `${c.name} AI 추천 브랜드의 AI 크롤러 준비도` : `${c.name} AI 추천 브랜드 ${s.rows}곳, AI 크롤러에 열려 있을까`;
  const description = `AI가 ${c.name} 카테고리에서 추천한 브랜드 ${s.measured === s.rows ? `${s.rows}곳의` : `${s.rows}곳 중 ${s.measured}곳의`} robots.txt, llms.txt, sitemap 상태를 모았습니다. 상위권 평균 ${s.topAvg ?? "—"}점이고 하위권 평균 ${s.bottomAvg ?? "—"}점입니다. 출처 GenRank.com.`;
  return { title, description, alternates: { canonical: `/category/${key}` }, openGraph: { ...OG, type: "article", title, description, url: `/category/${key}` }, ...(isThinCategory(key) ? { robots: { index: false, follow: true } } : {}) };
}

export default async function CategoryPage({ params }: P) {
  const { key } = await params;
  const c = getCategory(key);
  if (!c) notFound();
  const { lr, rows } = await rankedRows(key);
  const s = categorySummary(key, rows);
  // 순위를 API 에서 새로 읽었으면 그 주를, 아니면 저장본의 주를 적는다
  const week = lr.status.week ?? getDataset().meta.week_start;
  const others = getCategories().filter((x) => x.key !== key).slice(0, 6);
  const url = `${SITE_URL}/category/${key}`;
  const pts = rows.filter((r) => r.brand.reading).map((r) => ({ rank: r.rank, name: r.brand.name, stamps: stamps(r.brand.reading) }));
  const asked = getFootnotes().sheets.filter((q) => q.categoryKey === key);
  const gap = s.topAvg !== null && s.bottomAvg !== null ? s.topAvg - s.bottomAvg : null;
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "Dataset", license: "https://www.genrank.com/terms#data-license", name: `${c.name} AI 추천 상위 브랜드의 AI 크롤러 준비도`, inLanguage: "ko", url,
          description: `AI 답변에서 ${c.name} 카테고리 상위로 추천된 ${rows.length}개 브랜드의 robots.txt와 llms.txt, sitemap 상태입니다.`,
          creator: { "@type": "Organization", name: "AI에게 읽히는 사이트인가", url: SITE_URL }, isBasedOn: genrankCategoryUrl(key),
          temporalCoverage: week, dateModified: getDataset().meta.generated_at },
        { "@type": "ItemList", name: `${c.name} AI 추천 순위`, url, numberOfItems: rows.length,
          itemListElement: rows.map((r) => ({ "@type": "ListItem", position: r.rank, name: r.brand.name, url: `${SITE_URL}/brand/${encodeURIComponent(r.brand.slug)}` })) },
      ] }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { label: c.name }]} />
      <h1>{c.name}</h1>
      <p className="lead">
        {s.measured < 4 ? (
          <>AI가 추천한 브랜드 {s.rows}곳 중 사이트를 읽은 {s.measured}곳의 평균 준비도는 <b>{s.topAvg ?? "—"}</b>점이에요. 표본이 작아 순위별로 견주지 않아요.</>
        ) : (
          <>AI가 추천한 브랜드 {s.rows}곳의 사이트 준비도. 상위권 평균 <b>{s.topAvg ?? "—"}</b>점이고 하위권 평균 <b>{s.bottomAvg ?? "—"}</b>점{gap !== null ? (gap > 0 ? ` (상위권이 ${gap}점 높음)` : gap < 0 ? ` (하위권이 ${-gap}점 높음)` : " (차이 없음)") : ""}.</>
        )}
        {" "}<span className="source"><a href={genrankCategoryUrl(key)} rel="noopener">GenRank.com 원문</a>, {week} 주</span>
      </p>
      <SampleBanner />
      {rows.length === 0 ? (
        <EmptyState id="category-sample"><p>지금 순위는 <a href={genrankCategoryUrl(key)} rel="noopener">원문: GenRank.com {c.name} 순위</a>에서 볼 수 있어요.</p><p><Link className="btn" href="/categories">다른 카테고리 보기</Link></p></EmptyState>
      ) : (
        <>
          <RankReadyChart points={pts} caption={gap === null ? `AI 순위와 열림 표시 (측정 ${pts.length}곳)` : Math.abs(gap) < 10 ? `순위가 높다고 더 열려 있지는 않았어요 (측정 ${pts.length}곳)` : gap > 0 ? `순위가 높은 곳이 더 열려 있었어요 (측정 ${pts.length}곳)` : `순위가 낮은 곳이 오히려 더 열려 있었어요 (측정 ${pts.length}곳)`} />
          <p className="source"><a href={genrankCategoryUrl(key)} rel="noopener">원문: GenRank.com {c.name} 순위</a>, {week} 주</p>
          <p className="hint">창 세 칸은 차례로 robots.txt, sitemap, llms.txt예요. 켜진 창은 열림, 빈 창틀은 파일 없음이고 다른 표시는 일부만 막았거나 확인하지 못한 곳이에요.</p>
          <details className="src-fold"><summary>이 표에 든 곳</summary>
          <p className="hint" data-testid="category-note">표에는 GenRank의 이 카테고리 순위 중 사이트를 읽은 표본만 순위 그대로 나와요. GenRank 순위는 AI 답변이 이 카테고리 질문에서 언급한 브랜드 전체를 포함하므로, 다른 업종 브랜드(예: 카페나 스포츠 브랜드)가 낮은 순위에 올라 있을 수 있어요.</p>
          </details>
          <ol className="cards">
            {rows.map((r) => (
              <li key={r.id} className="bookcard">
                <span className="rk" aria-label={`${r.rank}위`}>{r.rank}</span>
                <span className="nm"><Link href={`/brand/${encodeURIComponent(r.brand.slug)}`}>{r.brand.name}</Link>{r.brand.host && <small>{r.brand.host}</small>}<small><a href={genrankBrandUrl(r.brand.slug)} rel="noopener" style={{ whiteSpace: "normal", overflowWrap: "anywhere" }} aria-label={`원문: GenRank.com ${r.brand.name}`}>GenRank.com 원문</a>, {week} 주</small></span>
                <span className="st"><Stamp3 stamps={stamps(r.brand.reading)} /></span>
                <span className="sc"><Badge score={r.ready} reading={r.brand.reading} /></span>
              </li>
            ))}
          </ol>
        </>
      )}
      <StatusLine s={lr.status} every="6시간" href={genrankCategoryUrl(key)} what={`${c.name} 순위${lr.total ? ` (전체 ${lr.total}곳 중)` : ""}`} />
      <SourceNote week={week} href={genrankCategoryUrl(key)} linkText={`원문: GenRank.com ${c.name} 순위`} label="순위 원본 보기" />
      <p className="after-source"><Link className="btn" href="/check">내 사이트도 점검하기</Link></p>
      {asked.length > 0 && (
        <>
          <h2>이 분야에서 AI에게 물은 질문</h2>
          <ul>{asked.map((q) => <li key={q.slug} className="tap"><Link href={`/footnotes/${q.slug}`} prefetch={false}>{q.text}</Link></li>)}</ul>
        </>
      )}
      <h2>다른 카테고리</h2>
      <ul className="inline">{others.map((o) => <li key={o.key}><Link href={`/category/${o.key}`}>{o.name}</Link></li>)}</ul>
    </>
  );
}
