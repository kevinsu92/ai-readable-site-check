import type { Metadata } from "next";
import Link from "next/link";
import LinePreview from "@/components/LinePreview";
import { Crumbs } from "@/components/ui";
import { getFootnotes } from "@/lib/footnotes/data";
import { previewFor } from "@/lib/footnotes/preview";
import { GENRANK_ORIGIN } from "@/lib/genrank";
import { cardImage } from "@/lib/cards";

const TITLE = "robots.txt 이 줄을 올리면, AI 각주에 어떻게 보일까";
const DESCRIPTION = "검색용 AI 봇을 막는 줄을 켜고 끄면 이번 주 AI 답의 어느 각주에 '막았는데 실림' 도장이 찍히는지 바로 보여 줘요. 출처 GenRank.com.";
export const metadata: Metadata = { title: TITLE, description: DESCRIPTION, alternates: { canonical: "/preview" }, openGraph: { title: TITLE, description: DESCRIPTION, url: "/preview", images: cardImage("preview") } };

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
      <h1>이 줄을 올리면</h1>
      <p>robots.txt 한 줄로 각주의 도장이 바뀌어요. {d.weekStart} 주 답변, <a href={GENRANK_ORIGIN} rel="noopener">출처: GenRank.com</a>. <a href="#site">내 사이트로 바꿔 보기</a></p>
      {p ? <LinePreview key={p.host} p={p} asked={!!site.trim()} /> : <p className="empty">아직 명부가 없어요.</p>}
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
      <p><Link href="/check">지금 내 robots.txt부터 점검하기</Link></p>
    </>
  );
}
