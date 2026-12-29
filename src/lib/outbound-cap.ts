// 한 곳으로 몰리는 요청의 상한. 하위 도메인 스무 개나 리다이렉트로 우리 서버가 남의 사이트를 두드리지 못하게
// 등록 도메인 단위로 센다. 요청 직전(리다이렉트의 매 홉)에 묻는다.
import { allow } from "./rate-limit.ts";
import { safeGet, type SafeGetOptions } from "./safe-fetch.ts";

export const PER_CALL = 8;
export const PER_MINUTE = 30;
/** 점검 요청: 한 등록 도메인은 1분에 15번까지 */
export const CHECKS_PER_MINUTE = 15;
/** 점검 요청: 정확히 같은 호스트는 1분에 5번까지 */
export const HOST_PER_MINUTE = 5;
/** 다른 곳으로 넘겨져 도착하는 요청: 한 등록 도메인은 1분에 40번까지 */
export const AWAY_PER_MINUTE = 40;

// 두 마디가 함께 끝이 되는 나라(co.kr 같은 것). 목록 밖은 끝 두 마디로 묶는데, 넓게 묶일 뿐 빠져나가지는 않는다.
const CC = /^(kr|jp|uk|cn|au|nz|br|tw|hk|sg|za|in|id|th|vn|il)$/;
const SECOND = /^(co|or|ne|ac|go|re|pe|com|net|org|gov|edu|mil|gr|ed|ad|lg|hs|ms|es|kg|sc|seoul|busan|daegu|incheon|gwangju|daejeon|ulsan|gyeonggi|gangwon|chungbuk|chungnam|jeonbuk|jeonnam|gyeongbuk|gyeongnam|jeju)$/;

/** 등록 도메인. blog.naver.com → naver.com, www.a.co.kr → a.co.kr. tistory.com, github.io 처럼 한 회사가 받는 곳은 한 덩어리로 센다. */
export function siteOf(host: string): string {
  const l = host.toLowerCase().replace(/\.+$/, "").split(".");
  return l.slice(l.length > 2 && CC.test(l[l.length - 1]) && SECOND.test(l[l.length - 2]) ? -3 : -2).join(".");
}

/** 이용자 요청 하나마다 새로 만든다. safeGet 의 beforeHop 에 넘긴다. */
export function siteCap(perCall = PER_CALL, perMinute = PER_MINUTE) {
  const used = new Map<string, number>();
  return async (url: URL) => {
    const site = siteOf(url.hostname);
    const n = used.get(site) ?? 0;
    if (n >= perCall) return false;
    used.set(site, n + 1);
    return allow(`answer-site:${site}`, perMinute);
  };
}

/** 점검을 시작하기 전에 묻는다. 같은 호스트를 거듭 묻거나, 하위 도메인을 바꿔 가며 한 곳을 두드리지 못하게. */
export const allowCheck = (host: string) => allow(`host:${host}`, HOST_PER_MINUTE) && allow(`check-site:${siteOf(host)}`, CHECKS_PER_MINUTE);

/** 점검이 쓰는 safeGet. 입력한 곳이 아닌 등록 도메인으로 리다이렉트되면 그 도메인 몫으로 센다. */
export function checkGet(host: string, get: typeof safeGet = safeGet) {
  const home = siteOf(host);
  return (h: string, path: string, o: SafeGetOptions = {}) => get(h, path, {
    ...o,
    beforeHop: async (url: URL) => {
      const site = siteOf(url.hostname);
      if (site !== home && !allow(`check-away:${site}`, AWAY_PER_MINUTE)) return false;
      return o.beforeHop ? o.beforeHop(url) : true;
    },
  });
}
