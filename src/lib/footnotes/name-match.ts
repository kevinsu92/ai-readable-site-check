// 추천한 이름이 각주 글 안에 있는지 본다. 틀리게 '없음'으로 지목하지 않으려고 일부러 느슨하게 잡는다.
export const normName = (s: string) => s.toLowerCase().normalize("NFC").replace(/&amp;/g, "&").replace(/[\s\p{P}\p{S}]/gu, "");

export function nameVariants(name: string, aliases: string[] = []): string[] {
  const out = new Set<string>();
  for (const n of [name, ...aliases]) {
    out.add(n);
    out.add(n.replace(/[([（][^)\]）]*[)\]）]/g, " "));
    for (const m of n.matchAll(/[([（]([^)\]）]+)[)\]）]/g)) out.add(m[1]);
    for (const m of n.matchAll(/[A-Za-z]*\d{2,}[A-Za-z0-9]*/g)) if (m[0].length >= 4) out.add(m[0]); // 모델 번호
    const words = n.trim().split(/\s+/);
    if (words.length > 1) out.add(words[0]); // 상품명 첫 낱말인 브랜드
  }
  return [...new Set([...out].map(normName).filter((v) => v.length >= 2))];
}

/** 각주 글(정규화한 문자열) 중 하나라도 못 읽었거나 각주가 없으면 판정하지 않는다(null). */
export function inFootnotes(hays: (string | null)[], variants: string[]): boolean | null {
  if (hays.some((h) => h !== null && variants.some((v) => h.includes(v)))) return true;
  return !hays.length || hays.includes(null) ? null : false;
}
