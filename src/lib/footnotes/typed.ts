// 주소를 적는 동안 건물의 창과 맞춰 볼 이름
/** 적는 중인 글에서 사이트 이름만 남긴다. 아직 주소 모양이 아니면 빈 글 */
export function typedHost(raw: string): string {
  const h = raw.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").split(/[/?#:]/)[0].replace(/^www\./, "");
  if (!/^[^\s.]+(\.[^\s.]+)*\.[^\s.]{2,}$/.test(h)) return "";
  return /^(co|or|ne|go|ac|pe|re)\.kr$/.test(h) ? "" : h;
}
export const isMine = (domain: string, host: string) => !!host && (domain === host || domain.endsWith(`.${host}`));
