"use client";
import { useEffect, useState } from "react";
import { addOneDay, reflectDay, monthDay } from "@/lib/date";
import { genrankSourcesUrl } from "@/lib/genrank";

// 다음 주 값 맞히기: 지난 주들의 실제 값을 보여 주고 다음 주 값을 고르게 한다. 고른 것은 이 브라우저에만 남는다.
export interface WeekCount { week: string; n: number; answers: number }
const KEY = "aisite.guess.v1";
const BANDS = [
  { id: "low", label: "12개 이하", has: (n: number) => n <= 12 },
  { id: "mid", label: "13~15개", has: (n: number) => n >= 13 && n <= 15 },
  { id: "high", label: "16개 이상", has: (n: number) => n >= 16 },
];
const plus = (w: string, days: number) => { let d = w; for (let i = 0; i < days; i++) d = addOneDay(d); return d; };

export default function WeekGuess({ weeks }: { weeks: WeekCount[] }) {
  const next = plus(weeks[weeks.length - 1].week, 7);
  const [saved, setSaved] = useState<Record<string, string>>({});
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "{}"); if (v && typeof v === "object") setSaved(v); } catch { /* 저장소를 못 쓰면 건너뛴다 */ } }, []);
  function pick(id: string) {
    const all = { ...saved, [next]: id };
    setSaved(all);
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* 저장 불가는 무시 */ }
  }
  function remind() {
    const d = reflectDay(weeks[weeks.length - 1].week);
    const c = (s: string) => s.replace(/-/g, "");
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const text = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI readable site check//KO", "BEGIN:VEVENT", `UID:guess-${next}@ai-readable-site-check`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${c(d)}`, `DTEND;VALUE=DATE:${c(plus(d, 1))}`, "SUMMARY:AI 각주 맞히기 결과 보기", `URL:${location.origin}/`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar;charset=utf-8" }));
    a.download = `guess-${next}.ics`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  const [asked, setAsked] = useState("");
  function ask(label: string) {
    const text = `그 AI에게 막은 글을 단 AI 답, ${monthDay(next)} 주는 몇 개일까요? 나는 '${label}'.\n${location.origin}/#week-guess`;
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else navigator.clipboard?.writeText(text).then(() => setAsked("복사했어요."), () => setAsked("복사하지 못했어요."));
  }
  // 이미 자료가 들어온 주에 골라 둔 것이 있으면 맞았는지 알려 준다
  const past = [...weeks].reverse().find((w) => saved[w.week]);
  const mine = BANDS.find((b) => b.id === saved[next]);
  return (
    <div className="guess" id="week-guess" data-testid="week-guess">
      <h3>다음 주 맞혀 보기</h3>
      <p>그 AI에게 막은 글을 단 <a href={genrankSourcesUrl()} rel="noopener">AI 답</a>은 {weeks.map((w, i) => `${i && w.week.slice(5, 7) === weeks[i - 1].week.slice(5, 7) ? `${Number(w.week.slice(8, 10))}일` : monthDay(w.week)} ${w.n}개`).join(", ")}였어요. <b>{monthDay(next)} 주는 몇 개일까요?</b></p>
      {past && <p role="status">{monthDay(past.week)} 주는 {past.n}개였어요. {BANDS.find((b) => b.id === saved[past.week])?.has(past.n) ? "맞혔어요." : "이번에는 빗나갔어요."}</p>}
      <div className="guess-row needs-js">
        {BANDS.map((b) => <button key={b.id} type="button" className="ghost" aria-pressed={saved[next] === b.id} onClick={() => pick(b.id)}>{b.label}</button>)}
      </div>
      <div role="status">{mine && <p>&lsquo;{mine.label}&rsquo;{(mine.label.charCodeAt(mine.label.length - 1) - 0xac00) % 28 ? "을" : "를"} 골랐어요. 그 주 자료가 나오면 맞았는지 여기에 알려 드려요. <button type="button" className="linkbtn" onClick={remind}>달력에 넣기</button> <button type="button" className="linkbtn" onClick={() => ask(mine.label)}>친구에게 물어보기</button> {asked}</p>}</div>
    </div>
  );
}
