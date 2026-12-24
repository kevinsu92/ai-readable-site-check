import { ogImage, ogSize } from "@/lib/og";
import { getFootnotes } from "@/lib/footnotes/data";
import { shutAnswers } from "@/lib/footnotes/summary";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "AI가 단 각주를 robots.txt와 대조한 출입 명부";
export function generateStaticParams() { return getFootnotes().sheets.map((s) => ({ slug: s.slug })); }

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const q = getFootnotes().sheets.find((s) => s.slug === slug);
  if (!q) return ogImage({ kicker: "AI 출입 명부", title: "질문을 찾을 수 없습니다" });
  return ogImage({
    kicker: "AI 출입 명부",
    title: q.text,
    ...(shutAnswers(q)
      ? { note: `AI ${q.answers.length}곳 중 ${shutAnswers(q)}곳의 답에 막혀 있다고 적힌 글이 각주로`, big: String(shutAnswers(q)), stamps: "곳의 답" }
      : { note: "각주를 사이트의 robots.txt와 대조했어요" }),
  });
}
