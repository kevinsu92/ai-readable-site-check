"use client";
import { parseHist } from "@/lib/history";
import Link from "next/link";
import { useContext, useEffect, useRef, useState, useMemo } from "react";
import { DoorSlot } from "./DoorSlot";
import { MyStrip, useTyped } from "./BuildingLive";
import { isMine, whyDark } from "@/lib/footnotes/typed";
import { genrankCategoryUrl, genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import { layout, PREV_BIT, UNKNOWN_BIT, type View } from "@/lib/footnotes/building-view";
import type { Door, Family } from "@/lib/footnotes/doors";
import { monthDay } from "@/lib/date";

const VISIT: [Family, string][] = [["google", "구글"], ["naver", "네이버"], ["gpt", "GPT"], ["claude", "Claude"]];
const NAME = Object.fromEntries(VISIT) as Record<Family, string>;
type Who = Family | "any";
const ANY = (1 << VISIT.length) - 1;
/** 덧문을 두드리는 두 번의 낮은 소리. 소리 파일 없이 브라우저가 만든다. */
function knock(ctx: AudioContext) {
  for (const at of [0, 0.18]) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = "triangle";
    o.frequency.setValueAtTime(190, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.13);
  }
}
const shutClass = (bits: number) => (bits & UNKNOWN_BIT ? "win wu" : `win${VISIT.map((_, i) => (bits & (1 << i) ? ` w${i}` : "")).join("")}`);

interface Mine { host: string; doors: Record<Family, Door> }

/** 각주 건물. 방문객 전환은 라디오와 CSS 만으로 되고, 창의 근거는 눌렀을 때 편다. */
export default function FootnoteBuilding({ week, v, shut, anyShut, total, before }: { week: string; v: View; shut: Record<Family, number>; anyShut: number; total: number; before: string }) {
  const [only, setOnly] = useState(false);
  const [who, setWho] = useState<Who>("any");
  const [chose, setChose] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [mine, setMine] = useState<Mine | null>(null);
  // 소리는 켠 사람에게만 난다. 처음은 늘 꺼져 있다.
  const sound = useRef<AudioContext | null>(null);
  const [loud, setLoud] = useState(false);
  const toggleSound = () => { if (!loud) { sound.current ??= new AudioContext(); void sound.current.resume(); knock(sound.current); } setLoud(!loud); };
  const rap = () => { if (loud && sound.current) knock(sound.current); };
  useEffect(() => {
    // 이 브라우저에서 마지막으로 점검한 주소를 옥상 창으로 단다
    try {
      const last = Object.entries(parseHist(localStorage.getItem("aisite.check.v1"))).at(-1);
      const doors = last?.[1].at(-1)?.doors;
      if (last && doors) setMine({ host: last[0], doors });
    } catch { /* 저장소를 못 쓰면 건너뛴다 */ }
    const on = (e: Event) => { const x = (e as CustomEvent<Mine>).detail; if (x.doors) setMine(x); };
    window.addEventListener("aisite:checked", on);
    return () => window.removeEventListener("aisite:checked", on);
  }, []);

  const door = useContext(DoorSlot);
  const all = useMemo(() => v.floors.flatMap((f) => f.windows), [v]);
  const typed = useTyped(all);
  const cardRef = useRef<HTMLDivElement>(null);
  /** 창을 직접 누르면 카드가 입력창 아래에 펴지므로 보이는 곳까지 옮긴다 */
  const pick = (i: number) => { setOpen(i); rap(); setTimeout(() => cardRef.current?.scrollIntoView({ block: "nearest" }), 60); };
  const g = layout(v);
  const bit = who === "any" ? ANY : 1 << VISIT.findIndex(([f]) => f === who);
  const host = mine?.host.replace(/^www\./, "");
  const closed = v.floors.flatMap((f) => f.windows).filter((w) => w[2] >= 0 && w[1] & bit && (!only || w[1] & PREV_BIT)).map((w) => w[2]);
  const myWindows = host ? v.floors.flatMap((f) => f.windows).filter((w) => isMine(w[0], host)).length : 0;
  const d = open === null ? null : v.details[open];
  // 옥상 창: 고른 방문객에게 닫혔으면 덧문, 모르면 점선. 다른 AI 를 몰라도 닫힘은 그대로 보인다
  const shutBits = mine ? VISIT.reduce((n, [f], i) => (mine.doors[f] === "shut" ? n | (1 << i) : n), 0) : 0;
  const unsure = !!mine && (who === "any" ? !shutBits && VISIT.some(([f]) => mine.doors[f] === "unknown") : mine.doors[who] === "unknown");
  const myClass = shutClass(unsure ? UNKNOWN_BIT : shutBits);
  /** 창은 휴대폰에서 4~8px 라 정확히 누를 수 없다. 누른 곳에서 가장 가까운 닫힌 창(22px 안)을 연다 */
  const tap = (e: React.MouseEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const k = 360 / box.width;
    const x = (e.clientX - box.left) * k, y = (e.clientY - box.top) * k;
    let best = -1, near = 22 * k;
    v.floors.forEach((f, n) => f.windows.forEach((w, i) => {
      if (w[2] < 0 || !(w[1] & bit) || (only && !(w[1] & PREV_BIT))) return;
      const far = Math.hypot(g.floors[n].at[i][0] + 3.5 - x, g.floors[n].at[i][1] + 4 - y);
      if (far < near) { near = far; best = w[2]; }
    }));
    if (best >= 0) pick(best);
  };
  const kept = v.floors.flatMap((f) => f.windows).filter((w) => w[1] & PREV_BIT).length;
  const next = () => { setOpen(closed[(closed.indexOf(open ?? -1) + 1) % closed.length]); rap(); };

  return (
    <div className="bld" id="my-building" data-testid="building">
      {door && <div className="bld-door-slot">{door}<MyStrip host={typed.host} lit={typed.lit} week={week} shutNow={typed.lit.filter((w) => w[1] & bit).length} classOf={shutClass} /></div>}
      <div className="bld-face">
      <fieldset className={chose ? "bld-who" : "bld-who quiet"}>
        <legend>누구에게 닫혔나 <a href={genrankSourcesUrl()} rel="noopener">GenRank.com, {week} 주</a></legend>
        {([["any", "하나라도"], ...VISIT] as [Who, string][]).map(([f, name]) => (
          <label key={f}><input type="radio" name="visitor" value={f} checked={who === f} onChange={() => { setWho(f); setOpen(null); setChose(true); }} /><span>{name} <b>{f === "any" ? anyShut : shut[f]}</b></span></label>
        ))}
      </fieldset>
      <svg className={[only && "bld-kept", door && typed.lit.length && "bld-typed"].filter(Boolean).join(" ") || undefined} onClick={tap} viewBox={`0 0 360 ${g.height}`} role="img" aria-label={who === "any" ? `검색 봇 하나에게라도 닫힌 창은 ${anyShut}개` : `${NAME[who]} 검색 봇에게 닫힌 창은 ${shut[who]}개`}>
        <defs>
          <pattern id="slat" width="3" height="2.6" patternUnits="userSpaceOnUse"><rect width="3" height="2.6" className="slat-bg" /><rect width="3" height="0.9" className="slat-line" /></pattern>
        </defs>
        <path className="bld-wall" d={`M1 ${g.roof}H359V${g.height - 1}H1Z`} />
        <path className="bld-roof" d={`M1 ${g.roof}L44 8H316L359 ${g.roof}Z`} />
        {mine && (
          <g data-testid="my-window">
            <rect x="170" y="12" width="20" height="19" className={myClass} />
            <rect x="167" y="10" width="26" height="23" className="win-me" />
            <text x="200" y="27" className="win-me-say" aria-hidden="true">내 창</text>
          </g>
        )}
        {v.floors.map((f, n) => (
          <g key={f.name}>
            {f.windows.map((w, i) => (
              <rect key={i} x={g.floors[n].at[i][0].toFixed(1)} y={g.floors[n].at[i][1]} width="7" height="8" className={`${shutClass(w[1])}${w[1] & PREV_BIT ? " kept" : ""}${host && isMine(w[0], host) ? " mine" : ""}${isMine(w[0], typed.host) ? " lit" : ""}`} />
            ))}
            {f.windows.map((w, i) => open !== null && w[2] === open && <rect key={`sel${i}`} data-testid="picked" x={(g.floors[n].at[i][0] - 2).toFixed(1)} y={g.floors[n].at[i][1] - 2} width="11" height="12" className="win-pick" />)}
            <line x1="1" x2="359" y1={g.floors[n].line} y2={g.floors[n].line} className="bld-floor" />
          </g>
        ))}
        <path className="bld-door" d={`M164 ${g.height - 1}V${g.door + 14}a16 12 0 0 1 32 0V${g.height - 1}Z`} />
      </svg>
      <p className="bld-key bld-legend"><i className="k-open" />열림 <i className="k-shut" />닫힘 <i className="k-unknown" />판정 못 함, AI 회사 자체 글과 레딧은 뺌. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a>, {week} 주</p>
      </div>
      <div className="bld-side">
      {mine && <p className="bld-mine" role="status">옥상이 내 창이에요.{host && !whyDark(host) && ` ${mine.host}의 글이 꽂힌 창 ${myWindows}개.`} {week} 주, <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a></p>}
      <div className="bld-btns">
        <button type="button" className="ghost needs-js" data-testid="open-window" onClick={next}>{open === null ? "닫힌 창 열어 보기" : "다음 닫힌 창"}</button>
        <button type="button" className="ghost needs-js" data-testid="only-kept" onClick={() => { setOnly(!only); setOpen(null); }}>{only ? "모든 창 켜기" : "지난주 창만 남기기"}</button>
      </div>
      <div role="status">{only && <p className="bld-kept-say"><b>{total}쪽 중 {kept}쪽</b>만 {monthDay(before)} 주에도 각주였어요. {who === "any" ? "" : `${NAME[who]} 검색 봇에게 `}닫힌 창은 {closed.length}개 남았어요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a></p>}</div>
      <div aria-live="polite" ref={cardRef}>
        {d && (
          <article className="bld-card" data-testid="window-card">
            <h3>닫힌 창 {closed.length}개 중 {closed.indexOf(open!) + 1}번째, {d.floor} 층</h3>
            <pre>{who === "any" ? Object.values(d.rules)[0] : d.rules[who]}</pre>
            <p>&ldquo;{d.question}&rdquo; 답의 각주예요. <a href={genrankQuestionUrl(d.slug)} rel="noopener">GenRank.com 이 질문</a> <a href={genrankCategoryUrl(d.floorKey)} rel="noopener">GenRank.com {d.floor} 순위</a></p>
            <table>
              <caption>대출 카드: 이 글이 각주에 꽂힌 주. 도장은 글을 실은 AI예요</caption>
              <tbody>{d.weeks.map((w) => <tr key={w.week}><th scope="row">{monthDay(w.week)} 주</th><td>{w.who.length ? w.who.map((f) => <span key={f} className="bld-stamp">{NAME[f]}</span>) : "없음"}</td></tr>)}</tbody>
            </table>
            <p className="hint">robots.txt는 {monthDay(v.readOn)}에 한 번 읽었어요. 지난 주에도 같았는지는 몰라요. <Link href={`/footnotes/${d.slug}`}>사이트 이름은 명부에서</Link></p>
          </article>
        )}
      </div>
      <p className="bld-key">AI가 각주로 든 글 {total}쪽이 창 하나씩이에요. <button type="button" className="linkbtn needs-js" data-testid="knock" aria-pressed={loud} aria-label="창을 열 때 두드리는 소리" onClick={toggleSound}>{loud ? "소리✓" : "소리"}</button></p>
      </div>
    </div>
  );
}
