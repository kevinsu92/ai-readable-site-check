// 내 사이트의 각주 결과를 달력 구독(.ics)으로 만든다. 달력 앱이 주소를 다시 읽으면 새 측정 주의 일정이 더해진다.
// 저장해 둔 GenRank 자료만 읽고 남의 사이트는 부르지 않는다.
import { reflectDay } from "../date.ts";
import { familyOf } from "./doors.ts";
import { bareHost, mineFor } from "./mine.ts";
import type { Footnotes } from "./summary.ts";
import type { Week } from "./weekly.ts";

/** 주소에 쓸 수 있는 도메인만 받는다. 아니면 null. */
export function watchHost(raw: string): string | null {
  const h = bareHost(raw);
  return h.length <= 253 && /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,}$/.test(h) ? h : null;
}

const text = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
/** RFC 5545: 한 줄은 75바이트까지. 글자 중간에서 자르지 않고 접는다. */
export function fold(line: string): string {
  const out: string[] = [];
  let cur = "", n = 0;
  for (const c of line) {
    const b = Buffer.byteLength(c);
    if (n + b > 75) { out.push(cur); cur = " "; n = 1; }
    cur += c; n += b;
  }
  return [...out, cur].join("\r\n");
}
const ymd = (week: string, plus: number) => new Date(Date.parse(`${week}T00:00:00Z`) + plus * 86400000).toISOString().slice(0, 10).replace(/-/g, "");
const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일`;

export function watchCalendar(d: Footnotes, weeks: Week[], host: string, origin: string): string {
  const url = `${origin}/check?domain=${encodeURIComponent(host)}`;
  const stamp = `${ymd(d.weekStart, 0)}T000000Z`;
  const event = (uid: string, date: [string, string], summary: string, body: string) => [
    "BEGIN:VEVENT", `UID:${uid}@ai-readable-site-check`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${date[0]}`, `DTEND;VALUE=DATE:${date[1]}`,
    `SUMMARY:${text(summary)}`, `DESCRIPTION:${text(`${body}\n${url}\n출처: GenRank.com`)}`, `URL:${url}`, "TRANSP:TRANSPARENT", "END:VEVENT",
  ];
  const mine = mineFor(d, host);
  // 다음 주 자료가 들어오는 날. 지난주에서 일주일 뒤 주를 기준으로 하고 휴지 기간은 건너뛴다.
  const again = reflectDay(new Date(Date.parse(`${d.weekStart}T00:00:00Z`) + 7 * 86400000).toISOString().slice(0, 10));
  // 일정은 측정 주 시작일이 아니라 자료가 반영되는 날(9일 뒤)에 둔다. 지난 날짜에 두면 구독해도 눈에 띄지 않는다.
  // 지난 주는 '막아 둔 글' 사례만 남아 있다. 0번인 주도 남겨 새 주가 들어와도 일정이 사라지지 않게 한다.
  const past = weeks.filter((w) => w.week < d.weekStart).flatMap((w) => {
    const n = w.cases.filter((c) => { const f = familyOf(c.modelId); return bareHost(c.domain) === host && !!f && c.doors[f] === "shut"; }).length;
    return event(`${host}-${w.week}`, [ymd(w.week, 9), ymd(w.week, 10)], `${host}: 막아 둔 글이 AI 각주에 ${n}번`, `${day(w.week)} 주 AI 답 ${w.answers}개를 본 값이에요.`);
  });
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI readable site check//KO", `X-WR-CALNAME:${text(`${host} AI 각주`)}`, "REFRESH-INTERVAL;VALUE=DURATION:P1D", "X-PUBLISHED-TTL:P1D",
    ...past,
    ...event(`${host}-${d.weekStart}`, [ymd(d.weekStart, 9), ymd(d.weekStart, 10)], `${host}: AI 각주 ${mine.hits.length}번, 막아 둔 글 ${mine.shut}번`,
      `${day(d.weekStart)} 주 AI 답 ${mine.answers}개의 각주를 본 값이에요. 질문 ${mine.questions}개만 뽑은 표본이고 막아 둔 글은 ${day(d.robotsReadOn)}에 읽은 robots.txt 기준이에요.`),
    // 새 주 자료는 월요일과 화요일에 확인하므로 그 뒤에 다시 보라고 적는다.
    ...event(`${host}-next`, [ymd(again, 0), ymd(again, 1)], `${host}: 새 주 각주 확인하기`, "새 측정 주가 반영됐는지 확인해 보세요."),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
