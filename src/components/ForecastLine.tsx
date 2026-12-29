import raw from "../../data/derived/forecast.json";
import log from "../../data/derived/forecast-ledger.json";
import { reflectDay, monthDay } from "@/lib/date";
import { genrankSourcesUrl } from "@/lib/genrank";
import { verdict, type Round } from "@/lib/footnotes/forecast";
import ForecastGuess from "./ForecastGuess";

const f = raw as Round;
const ledger = log as Round[];

// 숫자와 조사를 나눠 쓰면 서버 HTML 에 주석이 끼어 test:meta 가 한 말을 여러 어절로 센다. 템플릿 문자열로 붙여 둔다.
/** 다음 주를 먼저 적어 두고, 새 주가 오면 지난 결과와 그다음 예보를 같은 자리에 잇는다. */
export default function ForecastLine() {
  const open = !f.actual && !f.missed;
  const last = open ? ledger.at(-1) : f;
  if (!last) return <p className="h1-fc" data-testid="forecast"><b>예보.</b> {monthDay(f.base)} 주 각주의 <span className="nw">{`${f.low}~${f.high}%가`}</span> 다음 주 같은 AI의 같은 질문에도 달릴 거예요. <a href="/about#forecast">{`${monthDay(reflectDay(f.base))} 채점`}</a>. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a>.<ForecastGuess target={f.target} /></p>;
  const v = verdict(last);
  return (
    <p className="h1-fc" data-testid="forecast">
      <b>{v === "hit" ? "적중." : v === "miss" ? "빗나감." : "채점 못 함."}</b>{" "}
      {last.actual
        ? <>각주의 <span className="nw">{`${last.low}~${last.high}%가`}</span> 일주일 뒤 같은 AI의 같은 질문에도 달린다고 먼저 적었{v === "hit" ? "고" : "는데"} <span className="nw">{`${last.actual.pct}%였어요.`}</span></>
        : <>먼저 적은 <span className="nw">{`${last.low}~${last.high}%는`}</span> {last.missed === "changed" ? "질문이나 AI가 바뀌어" : "자료를 못 받아"} 견줄 수 없었어요.</>}
      {open && <>{" "}다음은 <span className="nw">{`${f.low}~${f.high}%로`}</span> 적어 뒀어요.</>}{" "}
      <a href="/about#forecast">공개 장부</a>. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a>
      <ForecastGuess target={open ? f.target : undefined} past={last.actual ? { target: last.target, hit: v === "hit" } : undefined} />
    </p>
  );
}
