import raw from "../../data/derived/forecast.json";

const f = raw as { base: string; target: string; low: number; high: number; total: number; actual: { kept: number; pct: number } | null };
const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일`;

/** 다음 주를 먼저 적어 두고, 새 주가 오면 같은 자리에서 채점한다. */
export default function ForecastLine() {
  if (!f.actual) return <p className="h1-fc" data-testid="forecast"><b>예보.</b> 이번 주 각주 가운데 {day(f.target)} 주에도 다시 달리는 것은 {f.low}~{f.high}%예요. 맞았는지 여기 적을게요.</p>;
  const hit = f.actual.pct >= f.low && f.actual.pct <= f.high;
  return <p className="h1-fc" data-testid="forecast"><b>예보 채점.</b> {day(f.target)} 주에 다시 달린 각주는 {f.actual.pct}%였어요. {f.low}~{f.high}%라고 적었으니 {hit ? "맞았어요" : "틀렸어요"}.</p>;
}
