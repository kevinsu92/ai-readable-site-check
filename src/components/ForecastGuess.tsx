"use client";
import { useEffect, useState } from "react";

// 예보 줄에서 한 번 눌러 보는 맞히기. 고른 것은 이 브라우저에만 남는다.
const KEY = "aisite.fc.v1";
type Pick = "yes" | "no";
const NAME = { yes: "네", no: "아니요" };

export default function ForecastGuess({ target, past }: { target?: string; past?: { target: string; hit: boolean } }) {
  const [saved, setSaved] = useState<Record<string, Pick>>({});
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "{}"); if (v && typeof v === "object") setSaved(v); } catch { /* 저장소를 못 쓰면 건너뛴다 */ } }, []);
  function pick(id: Pick) {
    const all = { ...saved, [target!]: id };
    setSaved(all);
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* 저장 불가는 무시 */ }
  }
  const before = past && saved[past.target];
  return (
    <>
      {before && <span className="fc-was" role="status"> 내 답은 {(before === "yes") === past.hit ? "맞았어요." : "빗나갔어요."}</span>}
      {target && (
        <span className="fc-guess needs-js" role="group" aria-label="이 예보가 맞을까요" data-testid="forecast-guess">
          {" "}<span role="status">{saved[target] ? "내 답" : "맞을까요?"}</span>
          {(["yes", "no"] as const).map((id) => <button key={id} type="button" className="linkbtn" aria-pressed={saved[target] === id} onClick={() => pick(id)}>{NAME[id]}</button>)}
        </span>
      )}
    </>
  );
}
