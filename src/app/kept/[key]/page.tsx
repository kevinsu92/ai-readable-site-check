import { aiName, subjectParticle } from "@/lib/ai-name";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CopyBlock from "@/components/CopyBlock";
import { Crumbs } from "@/components/ui";
import { OG } from "@/lib/page-meta";
import { SITE_URL, genrankQuestionUrl } from "@/lib/genrank";
import { day, kept, shortPath } from "@/lib/footnotes/kept";

type Props = { params: Promise<{ key: string }> };
export const dynamicParams = false;
export function generateStaticParams() { return kept.items.map((i) => ({ key: i.id })); }
const find = async (params: Props["params"]) => { const { key } = await params; return kept.items.find((i) => i.id === key); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const i = await find(params);
  if (!i) return {};
  const title = `${i.domain} 글의 4주 개근 기록`;
  const description = `"${i.question}" 질문의 ${aiName(i.ai)} 답에 네 번 모두 각주로 달린 글이에요.`;
  const url = `/kept/${i.id}`;
  return { title, description, alternates: { canonical: url }, openGraph: { ...OG, type: "article", title, description, url } };
}

export default async function KeptOne({ params }: Props) {
  const i = await find(params);
  if (!i) notFound();
  const line = `이 글은 ${day(kept.weeks[0])} 주부터 ${day(kept.weeks[3])} 주까지 네 번 잰 AI 답의 각주에 모두 있었어요(${aiName(i.ai)}, 질문 "${i.question}"). 기록: ${SITE_URL}/kept/${i.id}`;
  return (
    <>
      <Crumbs items={[{ href: "/", label: "홈" }, { href: "/kept", label: "4주 개근 AI 각주" }, { label: i.domain }]} />
      <h1>{i.domain} 글, 4주 개근</h1>
      <p className="who">블로그나 쇼핑몰 홈페이지 배포 전날이라면, 이 글이 내 글인지부터 보세요.</p>
      <div className="kept-cert">
        <p className="kept-all"><b>4주 출석</b><span>{`${kept.weeks.map(day).join(", ")} 주`}</span></p>
        <p>&ldquo;{i.question}&rdquo; 질문에 <b>{aiName(i.ai)}</b>{subjectParticle(aiName(i.ai))} 네 번 모두 이 글을 각주로 달았어요.</p>
        <p className="tap"><a href={genrankQuestionUrl(i.slug)} rel="noopener">{`GenRank.com 원문, ${day(kept.weeks[3])} 주`}</a></p>
        <p className="hint">원문 링크는 마지막으로 잰 주의 것이에요.</p>
        <p className="tap"><a href={i.url} rel="nofollow ugc noopener">{shortPath(i.url) === "/" ? i.domain : shortPath(i.url)}</a></p>
      </div>
      <h2 className="sr">이 글의 주인에게</h2>
      <CopyBlock name="내 글에 붙일 한 줄" text={line} download={false} hint="이 글의 주인이라면 글 끝에 붙여 보세요." />
      <p className="hint">{day(kept.weeks[3])} 주까지의 기록이고 그 뒤에도 달리는지는 말하지 않아요. GenRank.com 자료를 이 서비스가 맞춰 본 것이며 GenRank.com의 인증도, 글이 좋다는 평가도 아니에요.</p>
      <p className="tap"><a href={genrankQuestionUrl(i.slug)} rel="noopener">원문: GenRank.com의 이 질문 답변</a></p>
    </>
  );
}
