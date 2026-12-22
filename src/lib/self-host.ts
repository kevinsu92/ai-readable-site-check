import { SITE_URL } from "./genrank.ts";

/** 이 서비스 자신의 배포 도메인(예시 버튼용). 로컬·자리표시자 주소에서는 빈 문자열 */
export function selfHost(url: string = SITE_URL): string {
  try {
    const h = new URL(url).hostname;
    return h === "localhost" || h === "127.0.0.1" || /(^|\.)example\.(com|org)$/.test(h) ? "" : h;
  } catch {
    return "";
  }
}
