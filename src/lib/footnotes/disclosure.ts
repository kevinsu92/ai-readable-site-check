// 글쓴이가 수수료나 원고료, 제품을 받는다고 스스로 적은 문장을 찾는다. 화면에 보이는 글만 본다.
// 느슨하게 잡으면 남을 잘못 지목하므로, 받았다는 긍정형 표현만 센다. 이미지로 적은 표기는 읽지 못한다.

const PATTERNS = [
  /파트너스활동의일환/,
  /일정액의수수료를(제공|지급)받/,
  /수수료를(제공받|지급받|받습니다|받고있)/,
  /원고료를(제공받|지급받|받고|받아)/,
  /소정의(원고료|수수료|대가|금액)[을를]?(제공받|지급받|받)/,
  /(제품|상품|이용권)[을를](무상으로)?(제공|지원)받아/,
  /무상으로(제공|지원)받/,
  /협찬을받아/,
  /체험단으로선정/,
  /유료광고포함/,
];
const NEGATION = /(지않|지아니|지는않|이아닙|이아니|없이|않았|않습)/;

export function visibleText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?(-->|$)/g, " ")
    .replace(/<(script|style|noscript|template)\b[\s\S]*?(<\/\1\s*>|$)/gi, " ")
    .replace(/<\/?(p|div|br|li|h[1-6]|tr|td|section|article)\b[^>]*>/gi, "\n")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;|&#8203;|​/g, " ")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")
    .replace(/[ \t\r\f]+/g, " ");
}

const squash = (s: string) => s.replace(/[\s\p{P}\p{S}]/gu, "");

/** 저작권을 지켜 문장을 15어절, 80자 이내로 자른다. */
function excerpt(sentence: string): string {
  const words = sentence.trim().split(/\s+/);
  const cut = words.slice(0, 15).join(" ");
  return cut.length > 80 ? `${cut.slice(0, 79)}…` : words.length > 15 ? `${cut}…` : cut;
}

/** 대가 표기 문장 조각. 찾지 못하면 null(광고가 아니라는 뜻이 아니다). */
export function findDisclosure(text: string): string | null {
  for (const sentence of text.split(/(?<=[.!?。])\s+|\n+/)) {
    const s = squash(sentence);
    if (s.length < 5) continue;
    for (const p of PATTERNS) {
      const m = s.match(p);
      if (!m) continue;
      if (NEGATION.test(s.slice(m.index!, m.index! + m[0].length + 8))) continue;
      return excerpt(sentence);
    }
  }
  return null;
}
