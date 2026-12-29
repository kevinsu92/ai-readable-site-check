import EmptyState from "@/components/EmptyState";
import type { StampState } from "@/lib/readiness";
import { stampCount, type Stamps } from "@/lib/readiness";

export interface Pt { rank: number; name: string; stamps: Stamps }

const W = 400, H = 240, L = 36, B = 30, T = 34, R = 12;

/** x = AI 순위(1이 왼쪽), y = 열림 표시 수 0~3. 모양: 3 채운 원 · 2 반원 · 1 마름모 외곽 · 0 × (색은 보조) */
export function RankReadyChart({ points, caption }: { points: Pt[]; caption: string }) {
  const pts = points.map((p) => ({ ...p, n: stampCount(p.stamps) }));
  if (pts.length < 5) return <EmptyState id="chart-sample" />;
  const maxRank = Math.max(...pts.map((p) => p.rank));
  const x = (r: number) => L + ((r - 1) / Math.max(1, maxRank - 1)) * (W - L - R);
  const y = (n: number) => H - B - (n / 3) * (H - B - T);
  const shape = (n: number, cx: number, cy: number, i: number) => {
    const col = n === 3 ? "var(--ok)" : n === 0 ? "var(--stamp)" : "var(--warn)";
    if (n === 3) return <circle key={i} cx={cx} cy={cy} r="4.5" fill={col} />;
    if (n === 2) return <g key={i}><circle cx={cx} cy={cy} r="4.5" fill="none" stroke={col} strokeWidth="1.5" /><path d={`M${cx} ${cy - 4.5}a4.5 4.5 0 0 1 0 9z`} fill={col} /></g>;
    if (n === 1) return <path key={i} d={`M${cx} ${cy - 5}l5 5-5 5-5-5z`} fill="none" stroke={col} strokeWidth="1.5" />;
    return <path key={i} d={`M${cx - 4} ${cy - 4}l8 8M${cx + 4} ${cy - 4}l-8 8`} stroke={col} strokeWidth="1.8" strokeLinecap="round" />;
  };
  // 같은 줄에서 겹치는 점은 위아래로 비켜 놓는다
  const put: { cx: number; n: number; d: number }[] = [];
  for (const p of [...pts].sort((a, b) => a.rank - b.rank)) {
    const cx = x(p.rank);
    const d = [0, -11, 11, -22].find((v) => !put.some((q) => q.n === p.n && q.d === v && Math.abs(q.cx - cx) < 10)) ?? 0;
    put.push({ cx, n: p.n, d });
  }
  const id = "rrc";
  return (
    <figure className="chart">
      <figcaption id={`${id}-c`}>{caption}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={`${id}-c`} className="chartsvg">
        {[0, 1, 2, 3].map((n) => (
          <g key={n}>
            <line x1={L} x2={W - R} y1={y(n)} y2={y(n)} stroke="var(--rule)" strokeDasharray={n === 0 ? undefined : "2 3"} />
            <text x={L - 8} y={y(n) + 4} textAnchor="end" fontSize="12" fill="var(--ink-2)">{n}</text>
          </g>
        ))}
        {[1, Math.round(maxRank / 2), maxRank].map((r) => (
          <text key={r} x={x(r)} y={H - 12} textAnchor="middle" fontSize="12" fill="var(--ink-2)">{r}위</text>
        ))}
        <text x={L} y={12} fontSize="11.5" fill="var(--ink-2)">열림 표시 수 (robots, sitemap, llms.txt)</text>
        {put.map((p, i) => shape(p.n, p.cx, y(p.n) + p.d, i))}
      </svg>
      <ul className="legend" aria-label="범례">
        <li><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="var(--ok)" /></svg> 3칸 모두</li>
        <li><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="var(--warn)" strokeWidth="1.5" /><path d="M7 2a5 5 0 0 1 0 10z" fill="var(--warn)" /></svg> 2칸</li>
        <li><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1l5 6-5 6-5-6z" fill="none" stroke="var(--warn)" strokeWidth="1.5" /></svg> 1칸</li>
        <li><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="var(--stamp)" strokeWidth="1.8" /></svg> 0칸</li>
      </ul>
      <details>
        <summary>표로 보기</summary>
        <div className="tablewrap">
          <table>
            <thead><tr><th scope="col">순위</th><th scope="col">브랜드</th><th scope="col">열림 표시</th></tr></thead>
            <tbody>{pts.map((p) => (<tr key={p.rank + p.name}><td>{p.rank}</td><td>{p.name}</td><td>{p.n} / 3</td></tr>))}</tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
export type { StampState };
