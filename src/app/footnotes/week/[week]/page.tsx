import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import IssueView, { WEEK_NOTE, weekLabel } from "@/components/IssueView";
import { getIssues } from "@/lib/footnotes/weeks-data";
import { genrankQuestionUrl, genrankSourcesUrl, SITE_URL } from "@/lib/genrank";
import { cardImage } from "@/lib/cards";
import { JsonLd } from "@/components/ui";
import { OG } from "@/lib/page-meta";

export const dynamicParams = false;
export function generateStaticParams() { return getIssues().list.map((i) => ({ week: i.week.week })); }

export async function generateMetadata({ params }: { params: Promise<{ week: string }> }): Promise<Metadata> {
  const { week } = await params;
  const title = `${weekLabel(week)} AI 출입 명부`;
  const description = `${weekLabel(week)}의 AI 답에서 robots.txt가 막아 두었다고 적힌 글이 각주에 실린 곳을 앞 주와 견줬어요.`;
  return { title, description, alternates: { canonical: `/footnotes/week/${week}` }, openGraph: { ...OG, type: "article", title, description, url: `/footnotes/week/${week}`, images: cardImage(`week-${week}`) } };
}

export default async function WeekPage({ params }: { params: Promise<{ week: string }> }) {
  const { week } = await params;
  const { robotsReadOn, list } = getIssues();
  const issue = list.find((i) => i.week.week === week);
  if (!issue) notFound();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "홈", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "AI 출입 명부", item: `${SITE_URL}/footnotes` },
        { "@type": "ListItem", position: 3, name: `${weekLabel(week)} 명부`, item: `${SITE_URL}/footnotes/week/${week}` },
      ] }} />
      <p className="hint tap"><Link href="/footnotes">AI 출입 명부</Link></p>
      <h1>{weekLabel(week)} 명부</h1>
      <p>AI 답 {issue.week.answers}개 중 <b>{issue.week.answersWithShut}개</b>가 막혀 있다고 적힌 글을 각주로 달았어요. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>
      <details data-testid="week-sources">
        <summary>그런 답이 나온 질문의 GenRank.com 원문</summary>
        <ul>{[...new Map(issue.week.cases.map((c) => [c.slug, c.text]))].map(([slug, text]) => <li key={slug} className="tap"><a href={genrankQuestionUrl(slug)} rel="noopener">{text}</a></li>)}</ul>
      </details>
      <IssueView issue={issue} />
      <p className="hint">{WEEK_NOTE(robotsReadOn)}</p>
      <p>{list.filter((i) => i.week.week !== week).reverse().map((i) => <Link key={i.week.week} href={`/footnotes/week/${i.week.week}`} style={{ marginRight: 16, display: "inline-block", whiteSpace: "nowrap" }}>{weekLabel(i.week.week)}</Link>)}</p>
    </>
  );
}
