import { ogImage, ogSize } from "@/lib/og";
import { getBrand, getBrands, getCategory, getDataset } from "@/lib/data";
import { readiness, stamps } from "@/lib/readiness";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "브랜드의 AI 크롤러 준비도";
export async function generateStaticParams() { return getBrands().map((b) => ({ slug: b.slug })); }

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const b = getBrand(decodeURIComponent((await params).slug));
  if (!b) return ogImage({ kicker: "AI에게 읽히는 사이트인가", title: "브랜드를 찾을 수 없습니다" });
  const r = readiness(b.reading);
  const s = stamps(b.reading);
  const L = { ok: "열림", partial: "일부", denied: "차단", blank: "없음", unknown: "미확인" } as const;
  const top = [...b.categories].sort((a, c) => a.rank - c.rank)[0];
  return ogImage({
    kicker: `${getCategory(top?.key ?? "")?.name ?? "브랜드"}${top ? `, ${getDataset().meta.week_start} 주 AI 추천 ${top.rank}위` : ""}`,
    title: b.name,
    note: b.reading ? "GenRank가 읽은 값으로 계산한 준비도" : "사이트 읽기 측정 전",
    big: r === null ? undefined : String(r),
    stamps: b.reading ? `robots ${L[s.robots]}, sitemap ${L[s.sitemap]}, llms.txt ${L[s.llms]}` : undefined,
  });
}
