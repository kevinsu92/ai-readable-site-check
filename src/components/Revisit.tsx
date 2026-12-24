"use client";
import { useEffect, useState } from "react";
import { icsFor, loadHist } from "./CheckClient";
import { checkedBefore } from "@/lib/history";

const ST = { margin: "var(--s3) 0 0", paddingTop: "var(--s2)", borderTop: "1px solid var(--rule)", fontSize: 15, lineHeight: 1.6, maxWidth: "34em" } as const;
interface Rec { host: string; at: string; score: number | null; prev: number | null; prevAt: string | null }

function change(r: Rec): string {
  if (r.score === null) return "점수 없음";
  if (r.prev === null) return `${r.score}점`;
  const d = r.score - r.prev;
  return d === 0 ? `${r.score}점 (지난번과 같음)` : `${r.prev}점에서 ${r.score}점으로 ${d > 0 ? "올랐어요" : "내렸어요"}`;
}

/** 홈 입력창 바로 아래: 지난 점검 기록(이 브라우저에만 저장)과 한 달 뒤 재점검 알림(.ics) 진입점 */
export default function Revisit({ latest = null }: { latest?: { week: string; since: string } | null }) {
  const [recs, setRecs] = useState<Rec[]>([]);
  useEffect(() => {
    const h = loadHist();
    setRecs(Object.entries(h).map(([host, a]) => { const last = a[a.length - 1]; const before = a[a.length - 2]; return { host, at: last?.at ?? "", score: last?.score ?? null, prev: before?.score ?? null, prevAt: before?.at ?? null }; }).filter((r) => r.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4));
  }, []);
  function ics(host: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([icsFor(host, location.origin, false)], { type: "text/calendar;charset=utf-8" }));
    a.download = `recheck-${host}.ics`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  if (recs.length === 0) {
    return <p className="revisit" data-testid="revisit" style={ST}>점검을 마치면 <b>배지</b>와 <b>한 달 뒤 재점검 알림(.ics)</b>을 받을 수 있어요. 지난 점검 기록은 이 브라우저에만 남아요.</p>;
  }
  const stale = latest ? checkedBefore(recs, latest.since) : [];
  return (
    <div className="revisit" data-testid="revisit" style={ST}>
      {latest && stale.length > 0 && (
        <div data-testid="new-week" role="status" style={{ margin: "0 0 var(--s3)" }}>
          <p style={{ margin: "0 0 var(--s2)", fontWeight: 700 }}>새 측정 주가 나왔어요. 순위와 점수를 다시 확인해 보세요.</p>
          <p className="hint" style={{ margin: "0 0 var(--s2)" }}>GenRank {latest.week} 주 측정 전에 점검한 사이트예요.</p>
          <a className="btn" data-testid="recheck-now" href={`/check?domain=${encodeURIComponent(stale[0].host)}`}>{stale[0].host} 다시 점검</a>
        </div>
      )}
      <p style={{ margin: 0 }}>지난번 점검한 사이트의 점수 변화를 확인해 보세요.</p>
      <ul className="inline" data-testid="score-changes">
        {recs.map((r) => <li key={r.host}><a href={`/check?domain=${encodeURIComponent(r.host)}`}>{r.host}: {change(r)}</a> <small>{r.at.slice(0, 10)}</small></li>)}
      </ul>
      <button type="button" className="linkbtn" onClick={() => ics(recs[0].host)}>{recs[0].host} 한 달 뒤 재점검 알림(.ics)</button>
    </div>
  );
}
