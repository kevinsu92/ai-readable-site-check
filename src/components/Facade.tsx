/** 첫 화면 건물의 벽 한 조각: 창 하나가 한 곳. 켜진 창은 열림, 덧문은 차단, 반 덧문은 일부, 점선은 모름, 빈 테두리는 지난주에만 켜졌던 창.
 *  같은 모양끼리 path 하나로 그려 창이 수백 개여도 마크업이 작다. 수와 말은 옆의 글이 전하므로 그림은 읽지 않는다. */
export type Pane = "shut" | "half" | "lit" | "unknown" | "dark";

export default function Facade({ parts, cols, big = false }: { parts: [Pane, number][]; cols: number; big?: boolean }) {
  const total = parts.reduce((n, [, k]) => n + k, 0);
  if (!total) return null;
  const d: Record<Pane | "slat", string> = { shut: "", half: "", lit: "", unknown: "", dark: "", slat: "" };
  let i = 0;
  for (const [state, k] of parts) {
    for (let j = 0; j < k; j++, i++) {
      const x = 3 + (i % cols) * 10;
      const y = 3 + Math.floor(i / cols) * 14;
      if (state === "half") {
        d.lit += `M${x} ${y}h7v10h-7z`;
        d.shut += `M${x} ${y}h7v5h-7z`;
        d.slat += `M${x} ${y + 2.5}h7`;
      } else {
        d[state] += `M${x} ${y}h7v10h-7z`;
        if (state === "shut") d.slat += `M${x} ${y + 2.5}h7M${x} ${y + 5}h7M${x} ${y + 7.5}h7`;
      }
    }
  }
  const w = cols * 10 + 3;
  const h = Math.ceil(total / cols) * 14 + 2;
  return (
    <svg className={big ? "facade facade-big" : "facade"} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      <rect className="f-wall" width={w} height={h} />
      <path className="f-lit" d={d.lit} />
      <path className="f-shut" d={d.shut} />
      <path className="f-slat" d={d.slat} />
      <path className="f-unknown" d={d.unknown} />
      {d.dark && <path className="f-dark" d={d.dark} />}
    </svg>
  );
}
