import data from "../../../data/derived/kept.json";

export const kept = data;
export type Kept = (typeof data.items)[number];
export const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8))}일`;

/** 주소를 읽을 수 있게 줄인다. 도메인은 따로 보여 주므로 경로만 남긴다. */
export function shortPath(url: string) {
  const u = new URL(url);
  if (u.pathname.startsWith("/inflow/")) return `네이버 쇼핑 중계 링크, 상품 번호 ${u.searchParams.get("p") ?? "없음"}`;
  let p = u.pathname + u.search;
  try { p = decodeURI(p); } catch { /* 깨진 인코딩은 그대로 둔다 */ }
  p = p.replace(/·/g, " ");
  return p.length > 36 ? `${p.slice(0, 35)}…` : p;
}
