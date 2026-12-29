// GenRank 가 주는 AI 이름 가운데 한국어로 부르는 것. 나머지(Claude, GPT, Gemini)는 그대로 쓴다.
const KO: Record<string, string> = { "Naver AI Briefing": "네이버 AI 브리핑", "Naver AI Tab": "네이버 AI 탭", "Google AI Overviews": "구글 AI 개요" };
export const aiName = (name: string): string => KO[name] ?? name;

/** 이름 뒤의 주격 조사. 지금 받는 영문 이름은 모두 모음 소리로 끝나 "가"가 맞는다. */
export function subjectParticle(name: string): "이" | "가" {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 ? "이" : "가";
}
