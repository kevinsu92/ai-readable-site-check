import { JsonLd, Crumbs } from "@/components/ui";
import { SITE_URL, GENRANK_ORIGIN, genrankSourcesUrl } from "@/lib/genrank";
import { pageMeta } from "@/lib/page-meta";
import { monthDay } from "@/lib/date";
import EmptyState from "@/components/EmptyState";
import type { Metadata } from "next";
import Link from "next/link";
import LinePreview from "@/components/LinePreview";
import { getFootnotes } from "@/lib/footnotes/data";
import { previewFor } from "@/lib/footnotes/preview";

export const metadata: Metadata = pageMeta("/preview");

type Search = Promise<{ site?: string | string[]; category?: string | string[] }>;
const one = (v?: string | string[]) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function PreviewPage({ searchParams }: { searchParams: Search }) {
  const q = await searchParams;
  const d = getFootnotes();
  const site = one(q.site).slice(0, 200);
  const categories = [...new Map(d.sheets.map((s) => [s.categoryKey, s.categoryName]))].sort((a, b) => a[1].localeCompare(b[1], "ko"));
  const category = categories.some(([k]) => k === one(q.category)) ? one(q.category) : "";
  const p = previewFor(d, site, { categoryKey: category || undefined });
  return (
    <>
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "이 줄을 올리면" }]} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: "이 줄을 올리면", inLanguage: "ko", url: `${SITE_URL}/preview`, isBasedOn: GENRANK_ORIGIN }} />
      <h1>이 줄을 올리면</h1>
      <p>robots.txt 한 줄로 각주의 도장이 바뀌어요. {monthDay(d.weekStart)} 주 답변, <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a>. <a href="#site">내 사이트로 바꿔 보기</a></p>
      {p ? <LinePreview key={p.host} p={p} asked={!!site.trim()} /> : <EmptyState id="footnotes-none" />}
      <form className="checkform" action="/preview" method="get">
        <label htmlFor="site">내 사이트 주소</label>
        <div className="row">
          <input id="site" name="site" defaultValue={site} placeholder="myshop.co.kr" inputMode="url" autoComplete="off" />
          <button type="submit">보기</button>
        </div>
        <label htmlFor="category">표본에 없을 때 예를 고를 분야</label>
        <select id="category" name="category" defaultValue={category}>
          <option value="">전체</option>
          {categories.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
        </select>
      </form>
      <p className="tap"><Link href="/check">지금 내 robots.txt부터 점검하기</Link></p>
    </>
  );
}
