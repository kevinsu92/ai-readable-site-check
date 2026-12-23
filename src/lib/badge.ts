// 블로그·README 에 붙이는 '열람 허가 배지' SVG. 외부 글꼴·스크립트 없이 만든다.
export type BadgeGrade = "good" | "fair" | "poor" | "na";

const COLOR: Record<BadgeGrade, string> = { good: "#2f6b3f", fair: "#8a5a00", poor: "#b3261e", na: "#5f5a50" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
// 한글은 넓게, 나머지는 좁게 잡는 대략의 글자 폭
const width = (s: string) => [...s].reduce((a, c) => a + (/[ᄀ-ᇿ㄰-㆏가-힯]/.test(c) ? 12 : c === " " ? 3.5 : 7), 0);

export function badgeSvg(value: string, grade: BadgeGrade, label = "AI 열람"): string {
  const lw = Math.ceil(width(label) + 16);
  const vw = Math.ceil(width(value) + 16);
  const w = lw + vw;
  const title = esc(`${label}: ${value}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="24" viewBox="0 0 ${w} 24" role="img" aria-label="${title}"><title>${title}</title><rect width="${w}" height="24" rx="4" fill="#2b2823"/><path d="M${lw} 0h${vw - 4}a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H${lw}z" fill="${COLOR[grade]}"/><g fill="#fff" font-family="Apple SD Gothic Neo,Malgun Gothic,Noto Sans KR,sans-serif" font-size="12" text-anchor="middle"><text x="${lw / 2}" y="16">${esc(label)}</text><text x="${lw + vw / 2}" y="16" font-weight="700">${esc(value)}</text></g></svg>`;
}
