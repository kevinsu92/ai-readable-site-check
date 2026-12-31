"use client";
import { useEffect, useState } from "react";
import { icsFor, loadHist } from "./CheckClient";
import { kstDate } from "@/lib/date";
import { platformOf } from "@/lib/footnotes/platforms";
import { checkedBefore, type Snap } from "@/lib/history";

interface Rec { host: string; at: string; score: number | null; prev: number | null; genrank: Snap["genrank"]; cited?: string[] }

function change(r: Rec): string {
  if (r.score === null) return "점수 없음";
  if (r.prev === null) return `${r.score}점`;
  const d = r.score - r.prev;
  return d === 0 ? `${r.score}점 (지난번과 같음)` : `${r.prev}점에서 ${r.score}점으로 ${d > 0 ? "올랐어요" : "내렸어요"}`;
}

/** 점수 옆에 언제 잰 값인지, 그리고 GenRank 브랜드면 원문을 함께 둔다. */
function Basis({ r }: { r: Rec }) {
  return (
    <small>
      {kstDate(r.at)} 점검
      {r.genrank && <>, <a href={r.genrank.url} rel="noopener">GenRank.com {r.genrank.name}</a>{r.genrank.week ? ` ${r.genrank.week} 주 측정` : ""}</>}
    </small>
  );
}

/**
 * 지난 점검 기록(이 브라우저에만 저장).
 * 다시 온 사람에게 첫 화면 맨 위에 지난 주소를 보이고, 누르면 다시 점검해 달라진 것을 보여 준다.
 */
export default function Revisit({ latest = null }: { latest?: { week: string; since: string } | null }) {
  const [recs, setRecs] = useState<Rec[] | null>(null);
  useEffect(() => {
    const h = loadHist();
    setRecs(Object.entries(h).map(([host, a]) => { const last = a[a.length - 1]; const before = a[a.length - 2]; return { host, at: last?.at ?? "", score: last?.score ?? null, prev: before?.score ?? null, genrank: last?.genrank ?? null, cited: last?.cited }; }).filter((r) => r.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4));
  }, []);
  function ics({ host, at, cited }: Rec) {
    // 지난 점검에 남긴 각주 열쇠(질문|AI|주소)에서 횟수와 창 수를 센다. 기록이 없으면 숫자를 적지 않는다
    const last = cited && !platformOf(host) ? { when: `${kstDate(at)} 점검 때`, hits: cited.length, pages: new Set(cited.map((k) => k.split("|").slice(2).join("|"))).size } : null;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([icsFor(host, location.origin, false, last)], { type: "text/calendar;charset=utf-8" }));
    a.download = `recheck-${host}.ics`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  if (!recs?.length) return null;
  const [first, ...rest] = recs;
  const stale = latest ? checkedBefore(recs, latest.since) : [];
  const again = stale[0]?.host ?? first.host;
  return (
    <div className="revisit-top" data-testid="revisit">
      {latest && stale.length > 0 && <p data-testid="new-week" role="status"><b>{latest.week} 주 측정이 새로 나왔어요.</b></p>}
      <p data-testid="score-changes">지난번 <b>{first.host}</b>: {change(first)} <Basis r={first} /></p>
      <a className="btn" data-testid="recheck-now" href={`/check?domain=${encodeURIComponent(again)}`}>{again} 다시 점검해 달라진 것 보기</a>
      <details>
        <summary>다른 기록과 알림</summary>
        {rest.length > 0 && <ul>{rest.map((r) => <li key={r.host}><a href={`/check?domain=${encodeURIComponent(r.host)}`}>{r.host}: {change(r)}</a> <Basis r={r} /></li>)}</ul>}
        <button type="button" className="linkbtn" onClick={() => ics(first)}>{first.host} 한 달 뒤 재점검 알림(.ics)</button>
      </details>
    </div>
  );
}
