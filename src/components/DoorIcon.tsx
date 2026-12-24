import type { CellState } from "@/lib/footnotes/ledger";

/** 문 도형 다섯 가지. 색을 빼도 모양으로 구분된다. */
export default function DoorIcon({ state }: { state: CellState }) {
  const s = { width: 24, height: 24, viewBox: "0 0 24 24", "aria-hidden": true as const, focusable: false };
  const closed = (w: number) => (<><path d="M6 3h12v18H6z" fill="none" stroke="currentColor" strokeWidth={w} /><circle cx="14.5" cy="12" r="1.6" fill="currentColor" /></>);
  if (state === "shut_cited") return <span className="dicon dicon-hit"><svg {...s} width={20} height={20}>{closed(2.2)}</svg></span>;
  if (state === "open_cited") return <span className="dicon dicon-open"><svg {...s} width={28} height={28}><path d="M5 21V3h14v18" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M5 3l9 3v18l-9-3z" fill="currentColor" /></svg></span>;
  if (state === "shut") return <span className="dicon"><svg {...s}>{closed(1.6)}</svg></span>;
  if (state === "unknown") return <span className="dicon"><svg {...s}><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 3" /></svg></span>;
  return <span className="dicon"><svg {...s}><path d="M8 12h8" stroke="currentColor" strokeWidth="1.6" /></svg></span>;
}
