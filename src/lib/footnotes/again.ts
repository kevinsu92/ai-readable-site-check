// '또 그 자리': 자리는 질문 하나와 AI 하나다. 그 AI에게 막힌 글이 각주에 달린 주가 최근 주까지 몇 주 이어졌는지 센다.
// 자료는 door-weeks.json 이고, 주마다 글은 달라도 된다. robots.txt 는 지난 주에도 최근에 읽은 규칙을 댄 값이다.
import { familyOf } from "./doors.ts";
import type { Week, WeekCase } from "./weekly.ts";

export const RUN = 4;
export interface Seat { slug: string; text: string; modelId: string; /** 최근 주까지 이어진 주 */ weeks: { week: string; cases: WeekCase[] }[] }

const shut = (c: WeekCase) => { const f = familyOf(c.modelId); return !!f && c.doors[f] === "shut"; };
const seatOf = (c: WeekCase) => `${c.slug}|${c.modelId}`;

/** 자리마다 최근 주부터 거꾸로, 막힌 글이 끊기지 않은 주를 모은다. */
export function again(all: Week[]) {
  const weeks = [...all].sort((a, b) => a.week.localeCompare(b.week));
  const last = weeks.at(-1);
  const ever = new Set(weeks.flatMap((w) => w.cases.filter(shut).map(seatOf)));
  if (!last) return { seats: [] as Seat[], ever: 0, now: 0 };
  const now = new Map(last.cases.filter(shut).map((c) => [seatOf(c), c]));
  const seats: Seat[] = [];
  for (const [key, c] of now) {
    const run: Seat["weeks"] = [];
    for (const w of [...weeks].reverse()) {
      const cases = w.cases.filter((x) => shut(x) && seatOf(x) === key);
      if (!cases.length) break;
      run.unshift({ week: w.week, cases });
    }
    if (run.length >= RUN) seats.push({ slug: c.slug, text: c.text, modelId: c.modelId, weeks: run });
  }
  return { seats, ever: ever.size, now: now.size };
}

export interface SeatRow { slug: string; text: string; modelId: string; counts: number[]; /** 막은 글이 달린 주의 수 */ n: number }

/** 막은 글을 한 번이라도 단 자리 전부. 주 순서대로 막은 글 수를 담고, 많이 나온 자리부터 놓는다. */
export function seatRows(all: Week[]) {
  const weeks = [...all].sort((a, b) => a.week.localeCompare(b.week));
  const rows = new Map<string, SeatRow>();
  weeks.forEach((w, i) => {
    for (const c of w.cases) {
      if (!shut(c)) continue;
      const row = rows.get(seatOf(c)) ?? { slug: c.slug, text: c.text, modelId: c.modelId, counts: weeks.map(() => 0), n: 0 };
      if (!row.counts[i]) row.n++;
      row.counts[i]++;
      rows.set(seatOf(c), row);
    }
  });
  return { weeks: weeks.map((w) => w.week), rows: [...rows.values()].sort((a, b) => b.n - a.n) };
}

/** 막은 각주가 다음 주 같은 질문의 같은 AI 답에 같은 주소로 다시 달린 수. */
export function shutStayed(all: Week[]) {
  const weeks = [...all].sort((a, b) => a.week.localeCompare(b.week));
  const key = (c: WeekCase) => `${seatOf(c)}|${c.url}`;
  let total = 0, stayed = 0;
  for (let i = 0; i + 1 < weeks.length; i++) {
    const next = new Set(weeks[i + 1].cases.map(key));
    for (const k of new Set(weeks[i].cases.filter(shut).map(key))) {
      total++;
      if (next.has(k)) stayed++;
    }
  }
  return { total, stayed };
}
