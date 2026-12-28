// llms.txt 검증(llmstxt.org v2.1 구조): 200 응답만으로 '있음'으로 보지 않는다(soft-404 방지).
// 규칙: HTML 이 아닌 텍스트이고, 첫 비어 있지 않은 줄이 H1(# 제목)이며, 마크다운 링크가 하나 이상 있어야 '형식 정상'.
export interface LlmsCheck { exists: boolean; valid: boolean; hasH1: boolean; links: number; note?: string }

export function validateLlms(status: number | null, text: string): LlmsCheck {
  if (status !== 200) return { exists: false, valid: false, hasH1: false, links: 0 };
  const head = text.slice(0, 500);
  if (!text.trim()) return { exists: false, valid: false, hasH1: false, links: 0, note: "200 응답이지만 내용이 비어 있습니다" };
  if (/<html[\s>]|<!doctype html/i.test(head)) return { exists: false, valid: false, hasH1: false, links: 0, note: "200 응답이지만 HTML 페이지라 llms.txt 로 보지 않았습니다(soft-404 가능성)" };
  const first = text.split(/\r?\n/).find((l) => l.trim() !== "") ?? "";
  const hasH1 = /^#\s+\S/.test(first);
  const links = (text.match(/\[[^\]\n]{1,300}\]\((https?:\/\/|\/)[^)\s]{1,2000}\)/g) ?? []).length;
  const valid = hasH1 && links > 0;
  return { exists: true, valid, hasH1, links, note: valid ? undefined : `파일은 있지만 형식이 미흡합니다(${[!hasH1 ? "첫 줄이 # 제목(H1)이 아님" : "", links === 0 ? "마크다운 링크 없음" : ""].filter(Boolean).join(", ")})` };
}
