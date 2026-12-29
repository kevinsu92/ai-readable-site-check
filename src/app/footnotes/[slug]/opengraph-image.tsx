import { doorOg, ogImage, ogSize } from "@/lib/og";
import { getFootnotes } from "@/lib/footnotes/data";
import { monthDay } from "@/lib/date";
import { sheetPages, shutAnswers } from "@/lib/footnotes/summary";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "AI가 단 각주를 robots.txt와 대조한 출입 명부";
export function generateStaticParams() { return getFootnotes().sheets.map((s) => ({ slug: s.slug })); }

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const q = getFootnotes().sheets.find((s) => s.slug === slug);
  if (!q) return ogImage({ kicker: "AI 출입 명부", title: "질문을 찾을 수 없습니다" });
  const n = shutAnswers(q);
  // 막힌 글이 없는 질문에는 붉은 표시를 두지 않고 그 질문의 각주 수를 적는다
  if (!n) return ogImage({ kicker: "AI 출입 명부", title: q.text, big: String(sheetPages(q).urls.length), stamps: "각주", note: `${monthDay(getFootnotes().weekStart)} 주, 막힌 글은 확인되지 않았어요` });
  return doorOg({ say: "라고 적힌 글이 AI의 각주에", small: "AI 출입 명부", title: q.text, lines: [`AI ${q.answers.length}곳 중 ${n}곳의 답`], seal: "실림" });
}
