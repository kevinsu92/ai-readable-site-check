import { ogImage, ogSize } from "@/lib/og";
import { getFootnotes } from "@/lib/footnotes/data";
import { paidAnswers } from "@/lib/footnotes/summary";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "AI가 단 각주 중 대가를 받는다고 밝힌 글";
export function generateStaticParams() { return getFootnotes().sheets.map((s) => ({ slug: s.slug })); }

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const q = getFootnotes().sheets.find((s) => s.slug === slug);
  if (!q) return ogImage({ kicker: "AI 각주 검표", title: "질문을 찾을 수 없습니다" });
  return ogImage({
    kicker: "AI 각주 검표",
    title: q.text,
    note: `AI ${q.answers.length}곳 중 ${paidAnswers(q)}곳의 각주에 대가를 받는다고 밝힌 글`,
    big: String(paidAnswers(q)),
    stamps: "곳의 각주",
  });
}
