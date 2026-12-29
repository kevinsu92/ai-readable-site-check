import doorWeeks from "../../../data/derived/door-weeks.json";
import { SITE_URL } from "@/lib/genrank";
import { monthDay } from "@/lib/date";

// 새 측정 주 알림(RSS). 저장한 주마다 한 항목이고 바깥 요청은 없다.
export const dynamic = "force-static";

export function GET() {
  const items = [...doorWeeks.weeks].reverse().map((x) => `<item><title>${monthDay(x.week)} 주: 답 ${x.answers}개 중 ${x.answersWithShut}개가 그 AI에게 막은 글을 달았어요</title><link>${SITE_URL}/footnotes/week/${x.week}</link><guid>${SITE_URL}/footnotes/week/${x.week}</guid><pubDate>${new Date(`${x.week}T00:00:00+09:00`).toUTCString()}</pubDate><description>읽었다는 뜻이나 위반이라는 뜻은 아닙니다. 출처: GenRank.com</description></item>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>AI에게 읽히는 사이트인가: 주별 출입 명부</title><link>${SITE_URL}/footnotes</link><description>AI 답의 각주를 robots.txt와 맞춰 본 주별 기록. 지난 주 답도 최근에 읽은 robots.txt와 맞춰 봤습니다.</description><language>ko</language>${items.join("")}</channel></rss>`, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
