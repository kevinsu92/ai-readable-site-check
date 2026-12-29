// 내 책장: 자주 보는 곳을 고르면, 이번 주 AI 답의 각주에 실린 그곳의 글이 AI 네 곳에 열려 있는지 창으로 보여 준다.
import type { Footnotes } from "./footnotes/summary.ts";
import { excludedReason, type Family } from "./footnotes/doors.ts";

export const AIS = ["claude", "gpt", "google", "naver"] as const satisfies readonly Family[];
export type Win = "shut" | "part" | "open" | "skip" | "unknown";
/** host, 실린 글 수, AI 네 곳의 창, 그 글이 달린 GenRank 질문 하나 */
export type Book = [string, number, Win[], string];

/** 앞에 단추로 놓는 곳. 이번 주 각주에 실린 것만 남는다. */
export const PICKS: [string, string][] = [["blog.naver.com", "네이버 블로그"], ["v.daum.net", "다음 뉴스"], ["instagram.com", "인스타그램"], ["brunch.co.kr", "브런치"], ["namu.wiki", "나무위키"], ["velog.io", "velog"],
  ["clien.net", "클리앙"], ["musinsa.com", "무신사"], ["prod.danawa.com", "다나와"], ["hankyung.com", "한국경제"], ["banksalad.com", "뱅크샐러드"], ["a-ha.io", "아하"]];

export const hostKey = (input: string) => input.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").split(/[/?#\s]/)[0].replace(/^(www|m)\./, "").replace(/\.$/, "");

export function shelfOf(d: Footnotes): Book[] {
  const pages = new Map<string, Map<string, Record<Family, string>>>();
  const asked = new Map<string, string>();
  for (const s of d.sheets) for (const a of s.answers) for (const n of a.footnotes) {
    if (!n.doors) continue;
    const h = hostKey(n.domain);
    if (!asked.has(h)) asked.set(h, s.slug);
    (pages.get(h) ?? pages.set(h, new Map()).get(h)!).set(n.url, n.doors);
  }
  return [...pages].map(([host, m]) => {
    const doors = [...m.values()];
    return [host, doors.length, AIS.map((f): Win => {
      if (excludedReason(host, f)) return "skip";
      const shut = doors.filter((x) => x[f] === "shut").length;
      if (shut) return shut === doors.length ? "shut" : "part";
      return doors.some((x) => x[f] === "open") ? "open" : "unknown";
    }), asked.get(host)!] as Book;
  });
}
