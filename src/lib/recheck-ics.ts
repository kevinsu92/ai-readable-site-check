// 한 번 내려받는 재점검 일정. 알림만 보고도 지난 값과 볼 것을 알 수 있게 적는다.
import { addOneDay, addOneMonth } from "./date.ts";
import { genrankQuestionUrl } from "./genrank.ts";
import { fold, icsText } from "./ics.ts";

/** when: "12월 27일 주" 처럼 지난 값을 센 때. hits 는 실린 횟수, pages 는 창(서로 다른 글) 수 */
export interface LastSeen { when: string; hits: number; pages: number; question?: { slug: string; text: string } | null }

export function recheckIcs({ host, origin, monthly, today, last }: { host: string; origin: string; monthly: boolean; today: string; last?: LastSeen | null }): string {
  const start = addOneMonth(today);
  const compact = (ymd: string) => ymd.replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const url = `${origin}/check?domain=${encodeURIComponent(host)}`;
  const q = last?.question;
  const title = !last ? `AI 크롤러 재점검: ${host}`
    : last.hits ? `${host}: AI 각주 창 ${last.pages}개가 남았는지 보기`
    : q ? `${host}: 고른 질문의 각주에 내 글이 생겼는지 보기` : `${host}: AI 각주에 내 글이 생겼는지 보기`;
  const body = [
    last && (last.hits ? `${last.when}에는 AI 답의 각주에 ${last.hits}번 실렸고 창은 ${last.pages}개였어요.` : `${last.when}에는 0번이었어요.`),
    last && !last.hits && q && `고른 질문: ${q.text}\n${genrankQuestionUrl(q.slug)}`,
    `${host}의 robots.txt가 바뀌었는지도 다시 점검: ${url}`,
    last && "출처: GenRank.com",
  ].filter(Boolean).join("\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI readable site check//KO", "BEGIN:VEVENT", `UID:${host}-${Date.now()}@ai-readable-site-check`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(start)}`, `DTEND;VALUE=DATE:${compact(addOneDay(start))}`, `SUMMARY:${icsText(title)}`,
    ...(monthly ? ["RRULE:FREQ=MONTHLY"] : []),
    `DESCRIPTION:${icsText(body)}`, `URL:${url}`, "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
