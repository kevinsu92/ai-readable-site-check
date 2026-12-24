import { ogImage } from "@/lib/og";
import { getIssues } from "@/lib/footnotes/weeks-data";
import { CARDS } from "@/lib/cards";

// 주소마다 다른 공유 카드. 빌드 때 그려 둔다.
export const dynamicParams = false;
export const generateStaticParams = () => [...Object.keys(CARDS), ...getIssues().list.map((i) => `week-${i.week.week}`)].map((page) => ({ page }));

export async function GET(_: Request, { params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const week = page.match(/^week-\d{4}-(\d{2})-(\d{2})$/);
  const card = week ? { kicker: "AI 출입 명부", title: `${Number(week[1])}월 ${Number(week[2])}일 주 명부`, note: "지난주와 견줘 각주가 어떻게 달라졌는지" } : CARDS[page];
  return ogImage(card);
}
