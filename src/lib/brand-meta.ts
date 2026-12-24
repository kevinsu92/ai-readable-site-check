import { categoryLabel, FALLBACK_CATEGORY } from "./labels.ts";

/** 브랜드 페이지 제목. 카테고리 이름을 모르면 이름 없이 순위만 말한다. */
export function brandTitle(brand: string, top: { rank: number } | undefined, names: (string | undefined | null)[]): string {
  const cat = categoryLabel(...names);
  const where = top ? `${cat === FALLBACK_CATEGORY ? "" : `${cat} `}${top.rank}위` : "순위";
  return `${brand} AI 추천 ${where}, 사이트는 AI에 열려 있을까`;
}
