import { ogImage, ogSize } from "@/lib/og";
import { categorySummary, getCategories, getCategory } from "@/lib/data";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "카테고리의 AI 크롤러 준비도";
export async function generateStaticParams() { return getCategories().map((c) => ({ key: c.key })); }

export default async function Image({ params }: { params: Promise<{ key: string }> }) {
  const key = (await params).key;
  const c = getCategory(key);
  if (!c) return ogImage({ kicker: "AI에게 읽히는 사이트인가", title: "카테고리를 찾을 수 없습니다" });
  const s = categorySummary(key);
  return ogImage({
    kicker: `AI 추천 상위 ${s.rows}곳 · 측정 ${s.measured}곳`,
    title: c.name,
    note: `상위권 평균 ${s.topAvg ?? "—"}점 · 하위권 평균 ${s.bottomAvg ?? "—"}점`,
    big: s.topAvg === null ? undefined : String(s.topAvg),
    stamps: "상위권 준비도",
  });
}
