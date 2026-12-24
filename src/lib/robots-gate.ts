// 우리가 보내는 모든 요청의 문지기. 남의 사이트의 경로를 요청하기 전에 그 사이트의 robots.txt 를 읽고,
// 우리 이름(GenRankCheck, 전용 그룹이 없으면 *)이 허용된 경로만 연다. 봇 이름을 붙여 요청할 때는 그 봇도 허용돼야 한다.
import { parseRobots, pathAllowed } from "./robots-parse.ts";
import { safeGet, type FetchResult, type SafeGetOptions } from "./safe-fetch.ts";

export const OUR_BOT = "GenRankCheck";
export type Access = "ok" | "denied" | "unknown";
type Groups = ReturnType<typeof parseRobots>["groups"];

/** null = 읽지 못함(5xx, 429, 연결 실패)이라 아무것도 요청하지 않는다. 4xx 와 HTML 응답은 규칙 없음(RFC 9309). */
export function robotsGroups(status: number | null, text: string): Groups | null {
  if (status === 200) return /<html[\s>]/i.test(text.slice(0, 500)) ? [] : parseRobots(text).groups;
  return status !== null && status >= 400 && status < 500 && status !== 429 ? [] : null;
}

export function accessOf(groups: Groups | null, path: string, bots: string[] = []): Access {
  if (groups === null) return "unknown";
  return [OUR_BOT, ...bots].every((b) => pathAllowed(groups, b, path)) ? "ok" : "denied";
}

type Getter = (host: string, path: string, o: SafeGetOptions) => Promise<FetchResult>;

export function createGate(get: Getter = safeGet, base: SafeGetOptions = {}) {
  const cache = new Map<string, Promise<Groups | null>>();
  const keyOf = (url: URL) => `${url.protocol}//${url.host}`;
  const groupsFor = (url: URL) => {
    let hit = cache.get(keyOf(url));
    if (!hit) {
      hit = get(url.hostname, "/robots.txt", { ...base, scheme: url.protocol === "http:" ? "http" : "https" }).then((r) => robotsGroups(r.status, r.text), () => null);
      cache.set(keyOf(url), hit);
    }
    return hit;
  };
  return {
    /** 이미 읽은 robots.txt 를 넣어 두 번 읽지 않는다. */
    seed(origin: string, r: { status: number | null; text: string }) { cache.set(origin, Promise.resolve(robotsGroups(r.status, r.text))); },
    access: async (url: URL, bots: string[] = []): Promise<Access> => accessOf(await groupsFor(url), url.pathname + url.search, bots),
    /** 허용될 때만 요청한다. 리다이렉트로 옮겨 가는 곳도 매번 다시 확인한다. */
    async get(host: string, path: string, o: SafeGetOptions = {}, bots: string[] = []): Promise<FetchResult> {
      return get(host, path, { ...o, beforeHop: async (u) => (await this.access(u, bots)) === "ok" });
    },
  };
}
export type Gate = ReturnType<typeof createGate>;
