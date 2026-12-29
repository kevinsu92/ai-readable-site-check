"use client";
import { useRef, useState } from "react";

// 답을 보기 전에 먼저 그린다. 창 100개짜리 층 넷 가운데 뒤의 셋을 손가락으로 끄고, 실제 값과 겹쳐 본다. 그린 것은 어디에도 보내지 않는다.
const COLS = 5, ROWS = 20, W = 13, H = 10, GAP = 3, LEFT = 8, STEP = 88, TOP = 20;
const TALL = ROWS * (H + GAP) - GAP;
const START = [60, 60, 60];
export default function DrawLife({ actual, labels }: { actual: number[]; labels: string[] }) {
  const [mine, setMine] = useState<number[]>(START);
  const [touched, setTouched] = useState<boolean[]>([false, false, false]);
  const [shown, setShown] = useState(false);
  const holding = useRef<number | null>(null);
  const set = (i: number, n: number) => {
    setMine((m) => m.map((v, k) => (k === i ? Math.max(0, Math.min(100, n)) : v)));
    setTouched((t) => t.map((v, k) => v || k === i));
  };
  const at = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const k = 360 / box.width;
    return { i: Math.floor(((e.clientX - box.left) * k - LEFT + (STEP - 77) / 2) / STEP) - 1, n: Math.round(100 - (((e.clientY - box.top) * k - TOP) / TALL) * 100) };
  };
  const down = (e: React.PointerEvent<SVGSVGElement>) => {
    const { i, n } = at(e);
    if (shown || i < 0 || i > 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    holding.current = i;
    set(i, n);
  };
  // 옆으로 그으면 옆 주로 이어서 그린다
  const move = (e: React.PointerEvent<SVGSVGElement>) => { if (holding.current === null) return; const { i, n } = at(e); set(Math.max(0, Math.min(2, i)), n); };
  const up = () => { holding.current = null; };
  const key = (i: number) => (e: React.KeyboardEvent) => {
    const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (!d || shown) return;
    e.preventDefault();
    set(i, mine[i] + d);
  };
  const cols = [100, ...(shown ? actual : mine)];
  const y = (n: number) => TOP + TALL * (1 - n / 100);
  const far = mine.reduce((s, v, i) => s + Math.abs(v - actual[i]), 0);
  return (
    <div className="dl needs-js" data-testid="draw-life">
      <svg viewBox={`0 0 360 ${TOP + TALL + 24}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className={shown ? "dl-done" : undefined}>
        {cols.map((n, c) => {
          const x = LEFT + c * STEP;
          const lit = Math.round(n);
          const cells = Array.from({ length: 100 }, (_, k) => <rect key={k} x={x + (k % COLS) * (W + GAP)} y={TOP + TALL - H - Math.floor(k / COLS) * (H + GAP)} width={W} height={H} className={k < lit ? "dl-on" : "dl-off"} />);
          const inner = <>
            <rect x={x - 4} y={TOP - 4} width={COLS * (W + GAP) + 5} height={TALL + 8} className="dl-wall" />
            {cells}
            {c > 0 && <line x1={x - 5} x2={x + COLS * (W + GAP) + 2} y1={y(mine[c - 1])} y2={y(mine[c - 1])} className="dl-line" />}
            <text x={x + 38} y={13} className="dl-n">{shown || c === 0 || touched[c - 1] ? `${lit}개` : "?"}</text>
            <text x={x + 38} y={TOP + TALL + 20} className="dl-w">{labels[c]}</text>
          </>;
          return c === 0 ? <g key={c}>{inner}</g> : (
            <g key={c} role="slider" tabIndex={shown ? -1 : 0} aria-label={`${labels[c]} 남은 출처`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={mine[c - 1]} aria-valuetext={`${mine[c - 1]}개`} onKeyDown={key(c - 1)}>{inner}</g>
          );
        })}
      </svg>
      <div className="dl-act">
        {shown
          ? <button type="button" className="ghost" onClick={() => { setShown(false); setMine(START); setTouched([false, false, false]); }}>다시 그리기</button>
          : <button type="button" data-testid="draw-show" disabled={!touched.every(Boolean)} onClick={() => setShown(true)}>{touched.every(Boolean) ? "실제와 겹쳐 보기" : `창을 눌러 ${touched.filter((t) => !t).length}주를 더 정하세요`}</button>}
      </div>
      <div role="status">{shown && <p className="dl-say">{labels[1]} {mine[0]}개라고 그렸는데 <b>{actual[0]}개</b>였어요. {labels[3]}에는 {mine[2]}개라고 그렸고 <b>{actual[2]}개</b>였어요. {far <= 15 ? "거의 맞혔어요." : "빨간 선이 그린 자리예요."}</p>}</div>
    </div>
  );
}
