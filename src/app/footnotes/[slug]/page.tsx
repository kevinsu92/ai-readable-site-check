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
import { marksOf, shutAnswers } from "@/lib/footnotes/summary";
import { genrankCategoryUrl, genrankQuestionUrl, SITE_URL } from "@/lib/genrank";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return getFootnotes().sheets.map((s) => ({ slug: s.slug })); }

const find = async (params: Props["params"]) => {
  const slug = decodeURIComponent((await params).slug);
  return getFootnotes().sheets.find((s) => s.slug === slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const q = await find(params);
  if (!q) return {};
  const title = `${q.text} AI 출입 명부`;
  const description = `"${q.text}" 질문이에요. ` + (shutAnswers(q) ? `AI ${q.answers.length}곳 중 ${shutAnswers(q)}곳의 답이 검색용 봇에게 막혀 있다고 적힌 주소를 각주로 달았어요. 각주마다 robots.txt와 대조했어요.` : `AI ${q.answers.length}곳의 답이 단 각주를 사이트의 robots.txt와 대조했어요. 이 질문에서는 막혀 있다고 적힌 주소가 없었어요.`);
  const url = `/footnotes/${q.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { ...OG, type: "article", title, description, url } };
}

export default async function SheetPage({ params }: Props) {
  const q = await find(params);
  if (!q) notFound();
  const d = getFootnotes();
  const shared = sharedPages(q);
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "홈", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "AI 출입 명부", item: `${SITE_URL}/footnotes` },
        { "@type": "ListItem", position: 3, name: q.text, item: `${SITE_URL}/footnotes/${q.slug}` },
      ] }} />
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
        </div>
      </div>
    </>
  );
}
