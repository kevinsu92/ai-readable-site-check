import raw from "../../data/derived/forecast.json";
import log from "../../data/derived/forecast-ledger.json";
import { addOneDay } from "@/lib/date";
import { verdict, type Round } from "@/lib/footnotes/forecast";

const f = raw as Round;
const ledger = log as Round[];
const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일`;

/** 그 주 자료를 반영하고 다시 확인하는 화요일(refresh.yml) */
const scoreDay = (week: string) => day(addOneDay(addOneDay(week)));

/** 다음 주를 먼저 적어 두고, 새 주가 오면 지난 결과와 그다음 예보를 같은 자리에 잇는다. */
export default function ForecastLine() {
  const open = !f.actual && !f.missed;
  const last = open ? ledger.at(-1) : f;
  if (!last) return <p className="h1-fc" data-testid="forecast"><b>예보.</b> {day(f.base)} 주 각주의 <span className="nw">{f.low}~{f.high}%가</span> {day(f.target)} 주 같은 AI의 같은 질문에도 달릴 거예요. <a href="/about#forecast">{`${scoreDay(f.target)}에 채점해요`}</a>.</p>;
  const v = verdict(last);
  return (
    <p className="h1-fc" data-testid="forecast">
      <b>{v === "hit" ? "적중." : v === "miss" ? "빗나감." : "채점 못 함."}</b>{" "}
      {last.actual
        ? <>{day(last.base)} 주 각주의 <span className="nw">{last.actual.pct}%가</span> {day(last.target)} 주 같은 AI의 같은 질문에도 달렸어요. 예보는 <span className="nw">{last.low}~{last.high}%.</span></>
        : <>{last.missed === "changed" ? "질문이나 AI가 바뀌어" : `${day(last.target)} 주 자료를 못 받아`} <span className="nw">{last.low}~{last.high}%는</span> 맞고 틀림을 가리지 않았어요.</>}
      {open && <>{" "}<span className="nw">{day(f.target)} 주는</span> <span className="nw">{f.low}~{f.high}%,</span> <span className="nw">{scoreDay(f.target)}에</span> 채점해요.</>}{" "}
      <a href="/about#forecast">예보 장부</a>
    </p>
  );
}
