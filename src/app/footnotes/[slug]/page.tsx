import type { Metadata } from "next";
import { monthDay } from "@/lib/date";
import Link from "next/link";
import { seenBefore, sharedPages } from "@/lib/footnotes/sheet-extra";
import { notFound } from "next/navigation";
import FootnoteSheet from "@/components/FootnoteSheet";
import { Legend, Marks } from "@/components/FootnoteMarks";
import ShareLink from "@/components/ShareLink";
import { Crumbs, JsonLd } from "@/components/ui";
import { OG } from "@/lib/page-meta";
import { getFootnotes } from "@/lib/footnotes/data";
import { getCategory, isThinCategory } from "@/lib/data";
import { marksOf, sheetPages, shutAnswers } from "@/lib/footnotes/summary";
import { genrankCategoryUrl, genrankQuestionUrl, SITE_URL } from "@/lib/genrank";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return getFootnotes().sheets.map((s) => ({ slug: s.slug })); }

const find = async (params: Props["params"]) => {
  const slug = decodeURIComponent((await params).slug);
  return getFootnotes().sheets.find((s) => s.slug === slug);
};

/** 검색 결과에 보이는 말. 질문을 앞에 두고 이 화면에서 센 수만 적는다. */
function sheetMeta(q: NonNullable<Awaited<ReturnType<typeof find>>>) {
  const { urls, shut } = sheetPages(q);
  const week = monthDay(getFootnotes().weekStart);
  return {
    title: `${q.text} AI 답의 각주 ${urls.length}개`,
    description: `${week} 주 AI ${q.answers.length}곳이 "${q.text}"에 답하며 단 각주 ${urls.length}개를 robots.txt와 맞춰 봤어요. ` + (shut ? `${shut}개는 답한 AI의 검색 봇에게 막혀 있다고 적힌 글이에요.` : "답한 AI의 검색 봇에게 막혀 있다고 확인된 글은 없었어요.") + " 출처 GenRank.com.",
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = await find(params);
  if (!q) return {};
  const { title, description } = sheetMeta(q);
  const url = `/footnotes/${q.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { ...OG, type: "article", title, description, url } };
}

export default async function SheetPage({ params }: Props) {
  const q = await find(params);
  if (!q) notFound();
  const d = getFootnotes();
  const shared = sharedPages(q);
  const siblings = d.sheets.filter((s) => s.categoryKey === q.categoryKey && s.slug !== q.slug);
  const category = getCategory(q.categoryKey) && !isThinCategory(q.categoryKey) ? getCategory(q.categoryKey) : undefined;
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "WebPage", name: sheetMeta(q).title, description: sheetMeta(q).description, url: `${SITE_URL}/footnotes/${q.slug}`, inLanguage: "ko",
        dateModified: d.robotsReadOn, isBasedOn: genrankQuestionUrl(q.slug), about: { "@type": "Thing", name: q.text }, isPartOf: { "@type": "WebSite", name: OG.siteName, url: SITE_URL },
        citation: sheetPages(q).urls.map((u) => ({ "@type": "CreativeWork", url: u })) }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { href: "/footnotes", label: "AI 출입 명부" }, { label: q.text }]} />
      <h1>{q.text}</h1>
      <div className="fn-split">
        <div className="fn-side">
          <div className="fn-slip">
            <span className="fn-tab">AI 출입 명부</span>
            <p className="fn-lead">{shutAnswers(q) ? <>AI {q.answers.length}곳 중 <b>{shutAnswers(q)}곳</b>의 답에 막았는데 실린 글이 있었어요.</> : <>이 질문의 답에서는 막았는데 실린 글이 없었어요.</>}</p>
            <p className="fn-src">
              <a href={genrankQuestionUrl(q.slug)} rel="noopener">원문: GenRank.com의 이 질문 답변</a>
              <a href={genrankCategoryUrl(q.categoryKey)} rel="noopener">원문: GenRank.com의 {q.categoryName} 순위</a>
              <span>{monthDay(d.weekStart)} 주 답변, robots.txt는 {monthDay(d.robotsReadOn)}에 읽었어요.</span>
            </p>
            <p data-testid="shared">{`이 질문에 달린 글 ${shared.total}개 중 두 AI 이상이 함께 단 것은 ${shared.shared}개예요.`}</p>
            <Marks marks={marksOf(q)} />
            <p className="fn-share"><ShareLink anchor="sheet" label="이 명부" /></p>
          </div>
          <Legend states={["shut", "open", "excluded", "unknown"]} />
          <p className="hint">막았는데 실렸다는 것은 규칙을 어겼다는 뜻이 아니에요. 검색 엔진에 저장된 내용이나 제휴 계약, 전에 읽어 둔 사본으로 알았을 수도 있어요. <Link href="/footnotes">한계 전체 보기</Link></p>
        </div>
        <div className="fn-main">
          <FootnoteSheet sheet={q} models={d.models} again={seenBefore(q, d.weekStart)} />
          <p className="tap"><Link href="/check">내 사이트 명부 만들기</Link></p>
          <nav aria-labelledby="near">
            <h2 id="near">{q.categoryName}의 다른 질문</h2>
            <ul>{siblings.map((s) => <li key={s.slug} className="tap"><Link href={`/footnotes/${s.slug}`} prefetch={false}>{s.text}</Link></li>)}</ul>
            {category && <p className="tap"><Link href={`/category/${category.key}`} prefetch={false}>{category.name} AI 추천 브랜드의 크롤러 준비도</Link></p>}
            <p className="tap"><Link href={`/footnotes/week/${d.weekStart}`} prefetch={false}>{monthDay(d.weekStart)} 주 명부 전체</Link></p>
          </nav>
        </div>
      </div>
    </>
  );
}
