// GenRank.com 링크·출처 표기를 한 곳에서 관리한다. 경로 패턴(총괄 확인): 브랜드 /ko-kr/e/{slug}, 카테고리 /ko-kr/c/{key} (영문은 /en-us/).
export const GENRANK_ORIGIN = "https://www.genrank.com";
export const SOURCE_LABEL = "Source: GenRank.com";

export const genrankCategoryUrl = (key: string) => `${GENRANK_ORIGIN}/ko-kr/c/${encodeURIComponent(key)}`;
export const genrankBrandUrl = (slug: string) => `${GENRANK_ORIGIN}/ko-kr/e/${encodeURIComponent(slug)}`;
export const genrankQuestionUrl = (slug: string) => `${GENRANK_ORIGIN}/ko-kr/q/${encodeURIComponent(slug)}`;
export const genrankSourcesUrl = () => `${GENRANK_ORIGIN}/ko-kr/sources`;
export const GENRANK_API_DOCS = `${GENRANK_ORIGIN}/data/api`;
export const GENRANK_TERMS = `${GENRANK_ORIGIN}/terms#data-license`;

export function formatWeek(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${y}년 ${Number(m)}월 ${Number(d)}일 주`;
}

// 배포 주소: NEXT_PUBLIC_SITE_URL → Vercel 제공 환경변수(운영 도메인 우선) → 로컬 개발 주소 순서로 정한다.
const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? (vercel ? `https://${vercel}` : "http://localhost:3000")).replace(/\/$/, "");
