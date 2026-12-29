"use client";
import EmptyState from "@/components/EmptyState";
import { genrankSourcesUrl } from "@/lib/genrank";
import { useId, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

const W = { whiteSpace: "normal", overflowWrap: "anywhere" } as const;
export interface CitedRowView {
  host: string; typeLabel: string; responses: number; scope: "full" | "partial" | "none" | "unknown";
  scopeLabel: string; blockedText: string; checked: string; genrankUrl: string | null; sourcesUrl: string; week: string;
}
const MARK: Record<CitedRowView["scope"], string> = { full: "✕", partial: "◐", none: "✓", unknown: "?" };
const TONE: Record<CitedRowView["scope"], string> = { full: "pill-closed", partial: "pill-partial", none: "pill-open", unknown: "" };
const PAGE = 20;

/** 인용 상위 100개 도메인 전체 목록: 범위별 필터·정렬, 모바일은 카드 */
export default function CitedList({ rows, scopes }: { rows: CitedRowView[]; scopes: { key: string; label: string; n: number }[] }) {
  const id = useId();
  const [scope, setScope] = useState("all");
  const [sort, setSort] = useState<"answers" | "host">("answers");
  const [shown, setShown] = useState(PAGE);
  const list = useMemo(() => {
    const f = rows.filter((r) => scope === "all" || r.scope === scope);
    return [...f].sort((a, b) => (sort === "host" ? a.host.localeCompare(b.host) : b.responses - a.responses));
  }, [rows, scope, sort]);
  const cards = useRef<HTMLUListElement>(null);
  const more = () => { flushSync(() => setShown(shown + PAGE)); (cards.current?.children[shown] as HTMLElement | undefined)?.focus(); };
  return (
    <div>
      <div className="catctl">
        <label htmlFor={`${id}f`}>차단 범위
          <select id={`${id}f`} value={scope} onChange={(e) => { setScope(e.target.value); setShown(PAGE); }}>
            <option value="all">전체 {rows.length}곳</option>
            {scopes.map((s) => <option key={s.key} value={s.key}>{s.label} {s.n}곳</option>)}
          </select>
        </label>
        <label htmlFor={`${id}s`}>정렬
          <select id={`${id}s`} value={sort} onChange={(e) => setSort(e.target.value as "answers" | "host")}>
            <option value="answers">인용 많은 순</option>
            <option value="host">도메인 이름순</option>
          </select>
        </label>
      </div>
      <p className="hint" role="status" aria-live="polite">{list.length}곳 표시</p>
      {list.length === 0 ? (
        <EmptyState id="cited-search"><p className="hint">인용 자체가 없는 주에는 <a href={genrankSourcesUrl()} rel="noopener">원문: GenRank.com 인용 출처</a>에서 확인할 수 있어요.</p></EmptyState>
      ) : (
        <ul className="cards" ref={cards}>
          {list.slice(0, shown).map((r) => (
            <li key={r.host} className="bookcard norank" tabIndex={-1}>
              <span className="rk" aria-hidden="true">{MARK[r.scope]}</span>
              <span className="nm">
                <strong>{r.host}</strong>
                <small>{r.typeLabel}, 인용 응답 {r.responses.toLocaleString("ko-KR")}건</small>
                <small>{r.week} 주 집계</small><small>{r.checked} KST 확인</small>
                <small>
                  {r.genrankUrl ? <><a href={r.genrankUrl} rel="noopener" className="src-link" style={W}>원문: GenRank.com 브랜드</a>{" "}</> : null}<a href={r.sourcesUrl} rel="noopener" className="src-link" style={W}>원문: GenRank.com 인용 출처</a>
                </small>
              </span>
              <span className="st">{r.blockedText}</span>
              <span className="sc"><span className={`pill ${TONE[r.scope]}`}>{MARK[r.scope]} {r.scopeLabel}</span></span>
            </li>
          ))}
        </ul>
      )}
      {list.length > shown && <p><button type="button" className="ghost" onClick={more}>더 보기 ({list.length - shown}곳 남음)</button></p>}
    </div>
  );
}
