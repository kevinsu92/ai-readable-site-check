import EmptyState from "@/components/EmptyState";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brandById, getBrand, getCategory } from "@/lib/data";
import { AI_CRAWLERS, CRAWLER_LABEL, crawlerCounts, crawlerStateOf, fixes, grade, joinFiles, missingFiles, readiness, stamps } from "@/lib/readiness";
import { Badge, Crumbs, JsonLd, SampleBanner, SourceNote } from "@/components/ui";
import { Stamp3 } from "@/components/Stamp";
import { liveOverview, toReading } from "@/lib/live";
import { fmtReadRange } from "@/lib/date";
import { categoryLabel, typeLabel } from "@/lib/labels";
import { StatusLine } from "@/components/StatusLine";
import { getDataset } from "@/lib/data";
import { genrankBrandUrl, genrankCategoryUrl, SITE_URL } from "@/lib/genrank";
import { brandTitle } from "@/lib/brand-meta";
import { OG } from "@/lib/page-meta";
import { getFootnotes } from "@/lib/footnotes/data";
import { hostKey } from "@/lib/shelf";
import { monthDay } from "@/lib/date";

// 브랜드 페이지는 빌드 때 미리 만들지 않고 첫 방문 때 GenRank API 로 읽어 만든다(on-demand ISR). 모르는 slug 는 404.
export const dynamicParams = true;
// ISR: 브랜드 overview 는 호출 수가 많아 24시간마다 API 에서 다시 읽는다(REVALIDATE.overview 와 같은 값).
export const revalidate = 86400;
export function generateStaticParams() {
  return [] as { slug: string }[];
}
type P = { params: Promise<{ slug: string }> };
const find = async (p: P["params"]) => getBrand(decodeURIComponent((await p).slug));

// 제목, 첫 줄, 본문 목록이 같은 순위를 말하도록 가장 높은 순위의 카테고리를 앞에 둔다.
const bestFirst = <T extends { rank: number }>(list: T[]) => [...list].sort((a, b) => a.rank - b.rank);

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const b = await find(params);
  if (!b) return {};
  const lo = await liveOverview(b.id, getDataset().meta.week_start);
  // 설명의 점수는 본문과 같은 값으로 계산한다
  const reading = toReading(lo.data?.entity.site?.reading) ?? b.reading;
  const r = readiness(reading);
  const top = bestFirst(lo.data?.categories?.length ? lo.data.categories.map((c) => ({ key: c.key, rank: c.rank, name: c.name_ko as string | undefined })) : b.categories.map((c) => ({ ...c, name: undefined as string | undefined })))[0];
  const names = [top?.name, top ? getCategory(top.key)?.name : undefined];
  const cat = names.some(Boolean) ? categoryLabel(...names) : undefined;
  const title = brandTitle(b.name, top, names);
  const description = reading
    ? `${b.name} 사이트의 robots.txt, AI 크롤러 허용 여부, sitemap, llms.txt 상태와 AI 추천 순위${r !== null ? `, GenRank가 읽은 값으로 이 앱이 계산한 준비도 ${r}점` : ""}. 출처 GenRank.com.`
    : `${b.name}의 AI 추천 순위${cat ? `(${cat})` : ""}. 사이트 읽기 측정은 아직 없습니다. 출처 GenRank.com.`;
  const path = `/brand/${encodeURIComponent(b.slug)}`;
  // 사이트 이름을 덧붙여 60자를 넘으면 페이지 제목만 쓴다
  const full = `${title} | ${OG.siteName}`;
  return { title: full.length > 60 ? { absolute: title } : title, description, alternates: { canonical: path }, openGraph: { ...OG, type: "article", title, description, url: path } };
}

export default async function BrandPage({ params }: P) {
  const b = await find(params);
  if (!b) notFound();
  // GenRank API(/entities/{id}/overview)에서 순위·사이트 읽기·인용 출처·함께 언급·추세를 읽는다. 실패하면 저장본.
  const lo = await liveOverview(b.id, getDataset().meta.week_start);
  const ov = lo.data;
  const reading = toReading(ov?.entity.site?.reading) ?? b.reading;
  const savedWeek = getDataset().meta.week_start;
  const liveRanked = !!ov?.categories?.length;
  // 새로 읽은 순위의 전주는 같은 응답의 추세에서만 가져온다. 저장본의 전주 순위는 다른 주의 값이다.
  const lastWeekRank = (key: string) => {
    const points = ov?.trend?.find((t) => t.category.key === key)?.points;
    return points && points.at(-1)?.week_start === lo.status.week ? (points.at(-2)?.rank ?? null) : null;
  };
  const categories = bestFirst(ov?.categories?.length
    ? ov.categories.map((c) => ({ key: c.key, name: c.name_ko as string | undefined, rank: c.rank, total: c.total, previous_rank: lastWeekRank(c.key) }))
    : b.categories.map((c) => ({ ...c, name: undefined as string | undefined })));
  const score = readiness(reading);
  const todo = fixes(reading);
  const url = `${SITE_URL}/brand/${encodeURIComponent(b.slug)}`;
  const top = categories[0];
  const week = lo.status.week ?? savedWeek;
  const rankWeek = liveRanked ? week : savedWeek;
  const liveReading = !!toReading(ov?.entity.site?.reading);
  const topCat = top ? getCategory(top.key) : undefined;
  // 이 브랜드 사이트의 글이 각주에 실린 질문. 주소의 호스트가 같을 때만 센다.
  const notes = getFootnotes();
  const host = b.host ? hostKey(b.host) : "";
  const citedIn = host ? notes.sheets.filter((q) => q.answers.some((x) => x.footnotes.some((f) => hostKey(f.domain) === host))) : [];
  // 같은 카테고리의 앞뒤 순위 브랜드로 내부 링크
  // 앞뒤 순위는 저장 조사 안에서만 견준다
  const savedRank = topCat?.rankings.find((r) => r.id === b.id)?.rank;
  const peers = topCat && savedRank !== undefined
    ? topCat.rankings.filter((r) => Math.abs(r.rank - savedRank) <= 2 && r.id !== b.id).map((r) => brandById(r.id)).filter((x): x is NonNullable<typeof x> => !!x)
    : [];
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "WebPage", name: `${b.name}의 AI 크롤러 준비도`, url, inLanguage: "ko", dateModified: getDataset().meta.generated_at,
          about: { "@type": "Brand", name: b.name, ...(b.host ? { url: `https://${b.host}` } : {}) }, isBasedOn: genrankBrandUrl(b.slug) },
      ] }} />
      <Crumbs items={[{ href: "/", label: "홈" }, ...(topCat ? [{ href: `/category/${topCat.key}`, label: topCat.name }] : []), { label: b.name }]} />
      <article className="libcard">
        <header>
          <p className="eyebrow">{topCat?.name ?? "브랜드"}{b.host ? `, ${b.host}` : ""}</p>
          <h1>{b.name}</h1>
          {top && <p className="lead">AI 추천 {top.rank}위 / {top.total}곳{top.previous_rank ? ` (전주 ${top.previous_rank}위)` : ""} <span className="source"><a href={genrankBrandUrl(b.slug)} rel="noopener" className="nw">GenRank.com 원문</a>, {rankWeek} 주</span></p>}
        </header>
        <SampleBanner />
        {!reading ? (
          b.host ? <EmptyState id="brand-site" /> : <EmptyState id="brand-no-website" />
        ) : (
          <>
            <div className="cardfoot">
              <Stamp3 stamps={stamps(reading)} labels />
              <Badge score={score} reading={reading} />
            </div>
            <p data-testid="score-kind"><b>GenRank가 읽은 값으로 이 앱이 계산한 {score}점</b>. {grade(score) === "poor" && crawlerCounts(reading).closed === 0 && missingFiles(reading).length > 0 ? `${crawlerCounts(reading).unknown ? "크롤러를 막았는지는 확인하지 못했고" : "막은 크롤러는 없고"} ${joinFiles(missingFiles(reading))} 파일이 없어서 낮아요. ` : ""}</p>
            {todo.length > 0 && (
              <>
                <h2>이어 할 일</h2>
                <ul>{todo.map((t) => <li key={t}>{t}</li>)}</ul>
                <p className="brand-cta">
                  {b.host && <Link className="btn ghost" href={`/check?domain=${encodeURIComponent(b.host)}`}>{b.host} 직접 점검</Link>}{" "}
                  <Link className="btn" href="/generate">수정 파일 만들기</Link>
                </p>
              </>
            )}
            <h2>봇마다 어떻게 읽었나</h2>
            <div className="tablewrap">
              <table className="crawltable bfront">
                <caption className="sr">AI 크롤러별 허용 상태</caption>
                <thead><tr><th scope="col">크롤러</th><th scope="col" className="hide-s">운영</th><th scope="col">상태</th></tr></thead>
                <tbody>
                  {AI_CRAWLERS.map((c) => {
                    const s = crawlerStateOf(reading, c.token);
                    return (
                      <tr key={c.token}>
                        <td>{c.ua}</td><td className="hide-s">{c.operator}</td>
                        <td>{s ? <span className={`pill pill-${s}`}>{s === "open" ? "✓ " : s === "closed" ? "✕ " : "◐ "}{CRAWLER_LABEL[s]}</span> : "미확인"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <details className="src-fold"><summary>점수를 낸 방법</summary>
            <p className="hint" data-testid="score-basis">
              열림 점수 {score}점은 GenRank가 {lo.status.source === "live" ? "최근 알려 준" : `${fmtReadRange(getDataset().meta.reading_measured)}에 읽은 저장본의`} 이 사이트의 robots.txt와 llms.txt, sitemap으로 AI 크롤러 9종을 따진 값이에요. 지금 이 서버가 직접 읽는 <a href={`/check?domain=${encodeURIComponent(b.host ?? "")}`}>점검 결과</a>는 읽는 때와 방법이 달라 다를 수 있어요.
            </p>
            </details>
          </>
        )}
        <StatusLine s={lo.status} every="24시간" href={genrankBrandUrl(b.slug)} what="순위와 사이트 읽기 결과" />
        <SourceNote what="reading" read={liveReading ? (ov?.entity.site?.reading?.read_at?.slice(0, 10) ?? null) : undefined} href={genrankBrandUrl(b.slug)} linkText={`원문: GenRank.com ${b.name} 순위와 사이트 읽기`} />
      </article>
      {ov && (ov.sources?.length > 0 || ov.co_mentions?.length > 0 || ov.trend?.length > 0) && (
        <section aria-labelledby="ov">
          <h2 id="ov">AI 답변이 이 브랜드를 말할 때</h2>
          {ov.sources?.length > 0 && (
            <>
              <h3>인용한 출처</h3>
              <p className="source"><a href={genrankBrandUrl(b.slug)} rel="noopener">GenRank.com 원문</a>, {week} 주</p>
              <ul>{ov.sources.slice(0, 6).map((x) => <li key={x.domain}>{x.domain} <small>({typeLabel(x.type)}, 답변 {x.answers}건)</small></li>)}</ul>
            </>
          )}
          {ov.co_mentions?.length > 0 && (
            <>
              <h3>함께 언급된 브랜드</h3>
              <p className="source">이름은 GenRank.com 원문, {week} 주</p>
              <ul className="inline">{ov.co_mentions.slice(0, 6).map((x) => <li key={x.id}><a href={genrankBrandUrl(x.slug)} rel="noopener">{x.name}</a> <small>({x.answers}건)</small></li>)}</ul>
            </>
          )}
          {ov.trend?.[0] && ov.trend[0].points.length > 1 && (
            <p>4주 순위 추세({ov.trend[0].category.name_ko}): {ov.trend[0].points.map((p) => `${p.week_start} 주 ${p.rank}위`).join(", ")}</p>
          )}
          <StatusLine s={lo.status} every="24시간" href={genrankBrandUrl(b.slug)} what="인용 출처와 함께 언급, 추세" />
        </section>
      )}
      {!(ov && (ov.sources?.length > 0 || ov.co_mentions?.length > 0 || ov.trend?.length > 0)) && (
        <EmptyState id={ov ? "brand-citations" : "brand-citations-unread"}><a href={genrankBrandUrl(b.slug)} rel="noopener">원문: GenRank.com {b.name}</a></EmptyState>
      )}
      {citedIn.length > 0 && (
        <section aria-labelledby="cited">
          <h2 id="cited">{host}의 글이 각주에 실린 질문</h2>
          <p className="source">{monthDay(notes.weekStart)} 주, 질문 {notes.sheets.length}개 표본에서 찾았어요. 출처: GenRank.com</p>
          <ul>{citedIn.map((q) => <li key={q.slug} className="tap"><Link href={`/footnotes/${q.slug}`} prefetch={false}>{q.text}</Link></li>)}</ul>
        </section>
      )}
      <section aria-labelledby="k">
        <h2 id="k">카테고리 순위</h2>
        {categories.length === 0 && <EmptyState id="brand-ranks" />}
        <ul className="ranks">
          {categories.map((c) => (
            <li key={c.key}>
              {getCategory(c.key)
                ? <Link href={`/category/${c.key}`}>{categoryLabel(c.name, getCategory(c.key)?.name)}</Link>
                : <span>{categoryLabel(c.name)}</span>}
              <span className="rk2">{c.rank}위 <small>/ {c.total}곳{c.previous_rank ? `, 전주 ${c.previous_rank}위` : ""}</small></span>
              <span className="source"><a className="src-link" href={genrankCategoryUrl(c.key)} rel="noopener" aria-label={`원문: GenRank.com ${categoryLabel(c.name, getCategory(c.key)?.name)} 순위, ${rankWeek} 주`}>GenRank.com 원문</a>, {rankWeek} 주</span>
            </li>
          ))}
        </ul>
        {peers.length > 0 && (
          <>
            <h2>같은 카테고리 앞뒤 순위</h2>
            <p className="source">{savedWeek} 주에 저장한 조사의 순위예요.</p>
            <ul className="inline">{peers.map((p) => <li key={p.id}><Link href={`/brand/${encodeURIComponent(p.slug)}`}>{p.name}</Link></li>)}</ul>
          </>
        )}
        <SourceNote week={rankWeek} href={genrankBrandUrl(b.slug)} linkText={`원문: GenRank.com ${b.name} 인용 출처와 추세`} />
      </section>
    </>
  );
}
