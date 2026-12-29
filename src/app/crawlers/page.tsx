import { pageMeta } from "@/lib/page-meta";
import EmptyState from "@/components/EmptyState";
import type { Metadata } from "next";
import { crawlerTable, getCategories, getDataset } from "@/lib/data";
import { AI_CRAWLERS } from "@/lib/readiness";
import { Crumbs, JsonLd, SampleBanner, SourceNote } from "@/components/ui";
import { SITE_URL, GENRANK_ORIGIN, genrankCategoryUrl, genrankSourcesUrl } from "@/lib/genrank";
import SourceMap from "@/components/SourceMap";
import Facade from "@/components/Facade";
import { pct, wilson } from "@/lib/stats";

export const metadata: Metadata = pageMeta("/crawlers");

export default function Crawlers() {
  const m = getDataset().meta;
  const rows = crawlerTable(AI_CRAWLERS.map((c) => c.token));
  const n = rows[0]?.n ?? 0;
  const name = new Map(AI_CRAWLERS.map((c) => [c.token, c]));
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "Dataset", license: "https://www.genrank.com/terms#data-license", name: "AI 크롤러별 허용과 차단 현황 (표본)", inLanguage: "ko", url: `${SITE_URL}/crawlers`,
        description: `GenRank.com이 읽은 ${n}개 브랜드 사이트의 robots.txt 기준 AI 크롤러 허용과 차단 집계입니다.`,
        creator: { "@type": "Organization", name: "AI에게 읽히는 사이트인가", url: SITE_URL }, isBasedOn: GENRANK_ORIGIN, temporalCoverage: m.week_start, dateModified: m.generated_at }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "크롤러별 현황" }]} />
      <h1>AI 크롤러별 허용과 차단 현황</h1>
      <h2 className="sr">브랜드 표본</h2>
      <p className="lead">AI 크롤러는 robots.txt 의 User-agent 규칙에 따라 허용되거나 차단됩니다. 아래는 GenRank.com 이 사이트를 읽은 브랜드 {n}곳 표본에서 크롤러별로 집계한 값입니다. 사이트를 읽었어도 robots.txt를 읽지 못한 곳은 여기서 뺐습니다.</p>
      <SampleBanner />
      {n > 0 && <p className="hint">아래 그림의 창 하나가 사이트 한 곳이에요. 덧문은 차단, 반 덧문은 일부, 켜진 창은 허용입니다.</p>}
      {n === 0 ? (
        <EmptyState id="crawler-stats" />
      ) : (
        <>
          <SourceNote what="reading" href={genrankSourcesUrl()} linkText="원문: GenRank.com 인용 출처 순위" />
          <ul className="cards">
            {rows.map((r) => {
              const c = name.get(r.token)!;
              const read = r.open + r.partial + r.closed;
              const [lo, hi] = wilson(r.closed, read);
              return (
                <li key={r.token} className="bookcard norank">
                  <span className="rk">{r.closed}</span>
                  <span className="nm"><strong>{c.ua}</strong><small>{c.operator}, {c.purpose}</small></span>
                  <span className="st">확인 {read}곳 중 허용 {r.open}, 일부 {r.partial}, 차단 {r.closed}{read ? ` (95% 신뢰구간 ${Math.round(lo * 100)}~${Math.round(hi * 100)}%)` : ""}</span>
                  <span className="sc">{read ? pct(r.closed / read) : "—"}</span>
                  <span className="fc"><Facade cols={50} parts={[["shut", r.closed], ["half", r.partial], ["lit", r.open]]} /></span>
                </li>
              );
            })}
          </ul>
          <h2>표본을 뽑은 분야</h2>
          <p className="src-row">{getCategories().map((c) => <a key={c.key} href={genrankCategoryUrl(c.key)} rel="noopener" style={{ display: "inline-flex", alignItems: "center", minHeight: "var(--hit)", marginRight: "var(--s3)" }}>{c.name}</a>)}</p>
          <p className="hint">순위는 GenRank.com 원문을 한 번 저장한 조사값이라 측정 주는 {m.week_start}에 머물러요.</p>
          <h2>읽을 때 주의할 점</h2>
          <ul>
            <li>표본은 {n}곳이며 일부 카테고리의 상위권에 치우쳐 있어 전체 사이트의 비율이 아닙니다. 신뢰구간이 넓습니다.</li>
            <li>robots.txt 의 규칙만 본 값입니다. 서버가 자동 접속을 403 등으로 막는 경우는 반영되지 않고, 읽지 못한 사이트(unreadable)는 집계에서 빠집니다. robots.txt 가 없는 사이트는 모든 AI 크롤러 허용으로 셉니다.</li>
            <li>일부는 특정 경로만 막은 경우이고, 차단은 사이트 전체(/)를 막은 경우입니다.</li>
          </ul>
        </>
      )}
      <SourceMap />
      <SourceNote what="reading" href={genrankSourcesUrl()} linkText="원문: GenRank.com 인용 출처 순위" />
    </>
  );
}
