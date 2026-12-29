// 주소를 적는 동안 건물의 창과 맞춰 볼 이름
/** 적는 중인 글에서 사이트 이름만 남긴다. 아직 주소 모양이 아니면 빈 글 */
export function typedHost(raw: string): string {
  const h = raw.trim().toLowerCase().replace(/^([a-z]+:)?\/\//, "").split(/[/?#]/)[0]
    .replace(/^.*@/, "").split(":")[0].replace(/[.,]+$/, "").replace(/^www\./, "");
  if (h.length > 253 || !/^([\p{L}\p{N}_-]+\.)+[\p{L}\p{N}-]{2,}$/u.test(h)) return "";
  // co.kr, co.jp 처럼 누구의 것도 아닌 끝말
  return /^(co|or|ne|go|ac|pe|re|com|net|org)\.[a-z]{2}$/.test(h) ? "" : h;
}
const under = (h: string, d: string) => h === d || h.endsWith(`.${d}`);
// 건물에서 모두에게서 뺀 곳(building.ts 와 같아야 한다)
const LEFT_OUT = ["google.com", "youtube.com", "youtu.be", "naver.com", "reddit.com"];
// 이 이름만으로는 누구의 글인지 가릴 수 없는 곳. 아래 이름(a.tistory.com)은 한 사람의 것이라 켠다.
const SHARED = ["tistory.com", "blogspot.com", "wordpress.com", "github.io", "inblog.io", "imweb.me", "mycafe24.com", "wixsite.com", "notion.site", "brunch.co.kr", "velog.io", "medium.com", "tilnote.io", "note.com", "instagram.com", "facebook.com", "x.com", "daum.net", "v.daum.net", "cafe.daum.net", "m.cafe.daum.net"];
/** 창을 켜지 않는 까닭. 켤 수 있으면 null */
export const whyDark = (host: string) => (LEFT_OUT.some((d) => under(host, d)) ? "left" : SHARED.includes(host.replace(/^m\./, "")) ? "shared" : null);
export const isMine = (domain: string, host: string) => !!host && !whyDark(host) && under(domain, host.replace(/^m\./, ""));
