import { ogImage, ogSize } from "@/lib/og";
import { day, kept } from "@/lib/footnotes/kept";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "AI 각주 4주 개근 기록";
export function generateStaticParams() { return kept.items.map((i) => ({ key: i.id })); }

export default async function Image({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const i = kept.items.find((x) => x.id === key);
  if (!i) return ogImage({ kicker: "AI 각주", title: "기록을 찾을 수 없어요" });
  return ogImage({ kicker: `${day(kept.weeks[0])}부터 ${day(kept.weeks[3])} 주까지`, title: i.domain, note: i.question, big: "4주", stamps: "네 번 모두" });
}
