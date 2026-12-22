"use client";
import { useEffect, useState } from "react";
import { icsFor, loadHist } from "./CheckClient";

const ST = { margin: "var(--s3) 0 0", paddingTop: "var(--s2)", borderTop: "1px solid var(--rule)", fontSize: 15, lineHeight: 1.6, maxWidth: "34em" } as const;
interface Rec { host: string; at: string }

/** 홈 입력창 바로 아래: 지난 점검 기록(이 브라우저에만 저장)과 한 달 뒤 재점검 알림(.ics) 진입점 */
export default function Revisit() {
  const [recs, setRecs] = useState<Rec[]>([]);
  useEffect(() => {
    const h = loadHist();
    setRecs(Object.entries(h).map(([host, a]) => ({ host, at: a[a.length - 1]?.at ?? "" })).filter((r) => r.at).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 4));
  }, []);
  function ics(host: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([icsFor(host, location.origin, false)], { type: "text/calendar;charset=utf-8" }));
    a.download = `recheck-${host}.ics`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  if (recs.length === 0) {
    return <p className="revisit" data-testid="revisit" style={ST}>점검을 마치면 <b>한 달 뒤 재점검 알림(.ics)</b>을 내 달력에 넣을 수 있어요. 지난 점검 기록은 이 브라우저에만 남아요.</p>;
  }
  return (
    <p className="revisit" data-testid="revisit" style={ST}>
      지난번에 점검한 사이트:{" "}
      {recs.map((r) => <span key={r.host}><a href={`/check?domain=${encodeURIComponent(r.host)}`}>{r.host}</a> ({r.at.slice(0, 10)}){" · "}</span>)}
      <button type="button" className="linkbtn" onClick={() => ics(recs[0].host)}>{recs[0].host} 한 달 뒤 재점검 알림(.ics)</button>
    </p>
  );
}
