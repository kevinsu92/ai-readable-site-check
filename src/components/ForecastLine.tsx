import raw from "../../data/derived/forecast.json";
import { addOneDay } from "@/lib/date";

const f = raw as { base: string; target: string; low: number; high: number; total: number; actual: { kept: number; pct: number } | null; missed?: "changed" | "nodata" };
const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일`;

/** 그 주 자료를 반영하고 다시 확인하는 화요일(refresh.yml) */
const scoreDay = (week: string) => day(addOneDay(addOneDay(week)));

/** 다음 주를 먼저 적어 두고, 새 주가 오면 같은 자리에서 채점한다. */
export default function ForecastLine() {
  if (f.missed) return <p className="h1-fc" data-testid="forecast"><b>예보 채점 못 함.</b> {day(f.target)} 주에 다시 달리는 각주를 {f.low}~{f.high}%라고 적었지만 {f.missed === "changed" ? "질문이나 AI가 바뀌어 같은 잣대로 견줄 수 없었어요" : "그 주 자료를 받지 못했어요"}. <a href="/about#forecast">적은 방법 보기</a></p>;
  if (!f.actual) return <p className="h1-fc" data-testid="forecast"><b>예보.</b> {day(f.base)} 주 각주의 {f.low}~{f.high}%가 {day(f.target)} 주 같은 AI의 같은 질문에도 달릴 거예요. <a href="/about#forecast">{`${scoreDay(f.target)}에 채점해요`}</a>.</p>;
  const hit = f.actual.pct >= f.low && f.actual.pct <= f.high;
  return <p className="h1-fc" data-testid="forecast"><b>예보 채점.</b> {day(f.target)} 주에 다시 달린 각주는 {f.actual.pct}%였어요. {f.low}~{f.high}%라고 적었으니 {hit ? "맞았어요" : "틀렸어요"}.</p>;
}
