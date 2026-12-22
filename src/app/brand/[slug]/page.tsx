import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brandById, getBrand, getBrands, getCategory } from "@/lib/data";
import { AI_CRAWLERS, CRAWLER_LABEL, crawlerStateOf, fixes, readiness, stamps } from "@/lib/readiness";
import { Badge, Crumbs, JsonLd, SampleBanner, SourceNote } from "@/components/ui";
import { Stamp3 } from "@/components/Stamp";
import { genrankBrandUrl, SITE_URL } from "@/lib/genrank";

export const dynamicParams = false;
export function generateStaticParams() {
  return getBrands().map((b) => ({ slug: b.slug }));
}
type P = { params: Promise<{ slug: string }> };
const find = async (p: P["params"]) => getBrand(decodeURIComponent((await p).slug));

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const b = await find(params);
  if (!b) return {};
  const r = readiness(b.reading);
  const top = b.categories[0];
  const cat = top ? getCategory(top.key)?.name : undefined;
  const title = `${b.name} AI 추천 ${top ? `${cat} ${top.rank}위` : "순위"}, 사이트는 AI에 열려 있을까`;
  const description = b.reading
    ? `${b.name} 사이트의 robots.txt·AI 크롤러 허용·sitemap·llms.txt 상태와 AI 추천 순위${r !== null ? `, 준비도 ${r}점` : ""}. 출처 GenRank.com.`
    : `${b.name}의 AI 추천 순위${cat ? `(${cat})` : ""}. 사이트 읽기 측정은 아직 없습니다. 출처 GenRank.com.`;
  const path = `/brand/${encodeURIComponent(b.slug)}`;
  return { title, description, alternates: { canonical: path }, openGraph: { title, description, url: path, type: "article" } };
}

export default async function BrandPage({ params }: P) {
  const b = await find(params);
  if (!b) notFound();
  const score = readiness(b.reading);
  const todo = fixes(b.reading);
  const url = `${SITE_URL}/brand/${encodeURIComponent(b.slug)}`;
  const top = b.categories[0];
  const topCat = top ? getCategory(top.key) : undefined;
  // 같은 카테고리의 앞뒤 순위 브랜드로 내부 링크
  const peers = topCat
    ? topCat.rankings.filter((r) => Math.abs(r.rank - top.rank) <= 2 && r.id !== b.id).map((r) => brandById(r.id)).filter((x): x is NonNullable<typeof x> => !!x)
    : [];
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@graph": [
        { "@type": "BreadcrumbList", itemListElement: [
          { "@type": "ListItem", position: 1, name: "홈", item: SITE_URL },
          ...(topCat ? [{ "@type": "ListItem", position: 2, name: topCat.name, item: `${SITE_URL}/category/${topCat.key}` }] : []),
          { "@type": "ListItem", position: topCat ? 3 : 2, name: b.name, item: url } ] },
        { "@type": "WebPage", name: `${b.name}의 AI 크롤러 준비도`, url, inLanguage: "ko",
          about: { "@type": "Brand", name: b.name, ...(b.host ? { url: `https://${b.host}` } : {}) }, isBasedOn: genrankBrandUrl(b.slug) },
      ] }} />
      <Crumbs items={[{ href: "/", label: "홈" }, ...(topCat ? [{ href: `/category/${topCat.key}`, label: topCat.name }] : []), { label: b.name }]} />
      <article className="libcard">
        <header>
          <p className="eyebrow">{topCat?.name ?? "브랜드"}{b.host ? ` · ${b.host}` : ""}</p>
          <h1>{b.name}</h1>
          {top && <p className="lead">AI 추천 {top.rank}위 / {top.total}곳{top.previous_rank ? ` (전주 ${top.previous_rank}위)` : ""}</p>}
        </header>
        <SampleBanner />
        {!b.reading ? (
          <p className="empty">{b.host ? "이 사이트는 아직 읽지 못했습니다(월 1회 측정)." : "GenRank에 등록된 웹사이트가 없습니다."}</p>
        ) : (
          <>
            <div className="cardfoot">
              <Stamp3 stamps={stamps(b.reading)} labels />
              <Badge score={score} />
            </div>
            <div className="tablewrap">
              <table className="crawltable">
                <caption className="sr">AI 크롤러별 허용 상태</caption>
                <thead><tr><th scope="col">크롤러</th><th scope="col" className="hide-s">운영</th><th scope="col">상태</th></tr></thead>
                <tbody>
                  {AI_CRAWLERS.map((c) => {
                    const s = crawlerStateOf(b.reading, c.token);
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
            {todo.length > 0 && (
              <>
                <h2>이어 할 일</h2>
                <ul>{todo.map((t) => <li key={t}>{t}</li>)}</ul>
                <p>
                  {b.host && <Link className="btn ghost" href={`/check?domain=${encodeURIComponent(b.host)}`}>{b.host} 직접 점검</Link>}{" "}
                  <Link className="btn" href="/generate">수정 파일 만들기</Link>
                </p>
              </>
            )}
          </>
        )}
        <SourceNote what="reading" href={genrankBrandUrl(b.slug)} label="GenRank.com" />
      </article>
      <section aria-labelledby="k">
        <h2 id="k">카테고리 순위</h2>
        <ul>
          {b.categories.map((c) => (
            <li key={c.key}>
              <Link href={`/category/${c.key}`}>{getCategory(c.key)?.name ?? c.key}</Link> — {c.rank}위 / {c.total}
              {c.previous_rank ? ` (전주 ${c.previous_rank}위)` : ""}
            </li>
          ))}
        </ul>
        {peers.length > 0 && (
          <>
            <h2>같은 카테고리 앞뒤 순위</h2>
            <ul className="inline">{peers.map((p) => <li key={p.id}><Link href={`/brand/${encodeURIComponent(p.slug)}`}>{p.name}</Link></li>)}</ul>
          </>
        )}
        <SourceNote href={genrankBrandUrl(b.slug)} />
      </section>
    </>
  );
}
