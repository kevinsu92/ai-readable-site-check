import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FootnoteSheet from "@/components/FootnoteSheet";
import ShareLink from "@/components/ShareLink";
import { Crumbs } from "@/components/ui";
import { getFootnotes } from "@/lib/footnotes/data";
import { paidAnswers } from "@/lib/footnotes/summary";
import { genrankCategoryUrl } from "@/lib/genrank";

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
  const title = `${q.text} AI가 단 각주 검표`;
  const description = `AI ${q.answers.length}곳 중 ${paidAnswers(q)}곳의 각주에 글쓴이가 대가를 받는다고 밝힌 글이 있었어요. 추천 이름과 각주를 함께 봅니다.`;
  const url = `/footnotes/${q.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default async function SheetPage({ params }: Props) {
  const q = await find(params);
  if (!q) notFound();
  const d = getFootnotes();
  return (
    <>
      <Crumbs items={[{ href: "/", label: "홈" }, { href: "/footnotes", label: "AI 각주 검표" }, { label: q.text }]} />
      <h1>{q.text}</h1>
      <p>AI {q.answers.length}곳 중 {paidAnswers(q)}곳의 각주에 글쓴이가 대가를 받는다고 밝힌 글이 있었어요. <ShareLink anchor="sheet" label="이 검표지" /></p>
      <FootnoteSheet sheet={q} models={d.models} />
      <p className="hint">
        {d.weekStart} 주 답변이고 각주는 {d.checkedOn}에 열었어요. <a href={genrankCategoryUrl(q.categoryKey)} rel="noopener">원문: GenRank.com의 {q.categoryName} 순위</a>
      </p>
      <p className="hint">표기를 못 찾았다고 광고가 아니라는 보증은 아니에요. 대가 표기는 그 글이 틀렸다는 뜻이 아니에요. <Link href="/footnotes">한계 전체 보기</Link></p>
      <p><Link href="/check">이 분야에서 AI가 읽는 내 사이트를 점검하기</Link></p>
    </>
  );
}
