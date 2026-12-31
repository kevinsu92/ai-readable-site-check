// AI 답 검문소: 붙여넣은 답에서 링크를 뽑고, 그 사이트의 robots.txt 만 읽어 AI 네 곳의 검색 봇에게 열렸는지 본다.
// 답의 글은 브라우저 밖으로 나가지 않는다. 서버에는 주소만 보내고 글 쪽은 받지 않는다.
import { robotsText } from "./robots-parse.ts";
import { excludedReason, judgeAll, type Doors, type Excluded, type Family } from "./footnotes/doors.ts";

export const MAX_LINKS = 20;
/** 남이 적은 robots.txt 를 맞춰 보는 비용의 상한: 경로는 앞 1,024자만 보고, 한 요청의 계산이 이 시간을 넘으면 나머지는 모름. */
export const MAX_PATH = 1024;
export const JUDGE_BUDGET_MS = 1500;

/** 흔한 추적 꼬리표는 떼고, 같은 주소는 한 번만. */
export function cleanUrl(raw: string): string | null {
  const s = raw.replace(/[)\]}>.,;:!?'"”’。]+$/u, "");
  if (!URL.canParse(s)) return null;
  const u = new URL(s);
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.port || u.username || u.password || !u.hostname.includes(".")) return null;
  for (const k of [...u.searchParams.keys()]) if (k.startsWith("utm_")) u.searchParams.delete(k);
  u.hash = "";
  return u.toString();
}

export const URL_IN_TEXT = /https?:\/\/[^\s<>"'`|\\^{}[\]]+/g;
/** https 없이 주소만 적은 줄에는 붙여 준다. */
export const normalize = (text: string) => text.replace(/^([ \t]*)((?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?)[ \t]*$/gim, "$1https://$2");

/** 대화 공유 링크. 서비스 약관이 자동 수집을 막고 있어 열지 않고, 사이트 주소로도 세지 않는다. */
export function isShareLink(url: string): boolean {
  const u = new URL(url), h = u.hostname.replace(/^www\./, "");
  return ((h === "chatgpt.com" || h === "chat.openai.com") && /^\/(share|s)\//.test(u.pathname)) || (h === "claude.ai" && u.pathname.startsWith("/share/")) ||
    (h === "gemini.google.com" && u.pathname.startsWith("/share")) || (h === "g.co" && u.pathname.startsWith("/gemini/share")) || h === "share.google" || h === "naver.me";
}

export function extractLinks(text: string): string[] {
  const found = (normalize(text).match(URL_IN_TEXT) ?? []).map((m) => cleanUrl(m)).filter((u): u is string => !!u && !isShareLink(u));
  return [...new Set(found)].slice(0, MAX_LINKS);
}
/** 상한을 넘어 읽지 않는 주소의 수. 말없이 버리지 않고 화면에 적는다 */
export function droppedLinks(text: string): number {
  const found = (normalize(text).match(URL_IN_TEXT) ?? []).map((m) => cleanUrl(m)).filter((u): u is string => !!u && !isShareLink(u));
  return Math.max(0, new Set(found).size - MAX_LINKS);
}
/** 복사한 곳이 남긴 흔적으로 어느 AI 의 답인지 짐작한다. 모르면 null. */
export const guessFamily = (text: string): Family | null => (/utm_source=chatgpt\.com/.test(text) ? "gpt" : null);

export interface Verdict { url: string; host: string; doors: Doors; excluded: Partial<Record<Family, Excluded>> }
export type RobotsGet = (host: string, scheme: "http" | "https") => Promise<{ status: number | null; text: string }>;

export async function judgeLinks(urls: string[], get: RobotsGet, budget = JUDGE_BUDGET_MS): Promise<Verdict[]> {
  const cache = new Map<string, Promise<string | null>>();
  let spent = 0;
  return Promise.all(urls.map(async (url) => {
    const u = new URL(url);
    let robots = cache.get(u.origin);
    if (!robots) cache.set(u.origin, (robots = get(u.hostname, u.protocol === "http:" ? "http" : "https").then((r) => robotsText(r.status, r.text), () => null)));
    const excluded: Verdict["excluded"] = {};
    for (const f of ["claude", "gpt", "google", "naver"] as const) {
      const why = excludedReason(u.hostname, f);
      if (why) excluded[f] = why;
    }
    const text = await robots;
    const t = Date.now();
    const doors = judgeAll(spent < budget ? text : null, (u.pathname + u.search).slice(0, MAX_PATH));
    spent += Date.now() - t;
    return { url, host: u.hostname.replace(/^www\./, ""), doors, excluded };
  }));
}
