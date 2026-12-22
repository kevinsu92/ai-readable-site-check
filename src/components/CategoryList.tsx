"use client";
import Link from "next/link";
import { useId, useMemo, useState } from "react";
import { genrankCategoryUrl } from "@/lib/genrank";

export interface CatItem { key: string; name: string; rows: number; measured: number; topAvg: number | null; bottomAvg: number | null; thin?: boolean }
type Sort = "ready" | "measured" | "name";
const PER = 9;

export default function CategoryList({ items: all, week }: { items: CatItem[]; week: string }) {
  const items = useMemo(() => all.filter((i) => !i.thin), [all]);
  const thin = useMemo(() => all.filter((i) => i.thin), [all]);
  const id = useId();
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("measured");
  const [onlyMeasured, setOnly] = useState(false);
  const [page, setPage] = useState(1);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const f = items.filter((i) => (!s || i.name.toLowerCase().includes(s)) && (!onlyMeasured || i.measured > 0));
    return [...f].sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name, "ko") : sort === "ready" ? (b.topAvg ?? -1) - (a.topAvg ?? -1) : b.measured - a.measured || a.name.localeCompare(b.name, "ko"),
    );
  }, [items, q, sort, onlyMeasured]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const cur = Math.min(page, pages);
  const shown = list.slice((cur - 1) * PER, cur * PER);

  return (
    <div>
      <div className="catctl">
        <label htmlFor={`${id}q`}>카테고리 찾기
          <input id={`${id}q`} type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="예: 신발" autoComplete="off" />
        </label>
        <label htmlFor={`${id}s`}>정렬
          <select id={`${id}s`} value={sort} onChange={(e) => { setSort(e.target.value as Sort); setPage(1); }}>
            <option value="measured">측정 브랜드 많은 순</option>
            <option value="ready">상위권 준비도 높은 순</option>
            <option value="name">이름순</option>
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={onlyMeasured} onChange={(e) => { setOnly(e.target.checked); setPage(1); }} /> 측정된 곳만</label>
      </div>
      <p className="hint" role="status" aria-live="polite">{list.length}개 카테고리 · {cur}/{pages} 쪽</p>
      {list.length === 0 ? (
        <div className="empty"><h3>&lsquo;{q.trim()}&rsquo;에 맞는 카테고리가 없습니다.</h3><p>검색어를 줄이거나 필터를 풀어 보세요.</p></div>
      ) : (
        <ul className="grid">
          {shown.map((c) => (
            <li key={c.key}>
              <Link href={`/category/${c.key}`} className="tile">
                <strong>{c.name}</strong>
                <span>상위 {c.rows}개 중 {c.measured}개 측정</span>
                <span className="bar" style={{ ["--v" as string]: c.topAvg ?? 0 }}><i /></span>
                <span>상위권 {c.topAvg ?? "—"} · 하위권 {c.bottomAvg ?? "—"}</span>
              </Link>
              <p className="source"><a href={genrankCategoryUrl(c.key)} rel="noopener">원문: {c.name} 순위 · GenRank.com</a> · <span style={{ whiteSpace: "nowrap" }}>{week} 주</span></p>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav className="pager" aria-label="카테고리 쪽 이동">
          <button type="button" className="ghost" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>이전</button>
          <span>{cur} / {pages}</span>
          <button type="button" className="ghost" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>다음</button>
        </nav>
      )}
      {thin.length > 0 && (
        <details>
          <summary>수집 중인 카테고리 {thin.length}개 (표본 브랜드 3곳 미만)</summary>
          <p className="hint">표본이 너무 작아 순위·평균을 비교하지 않습니다. 검색 색인에서도 제외했습니다.</p>
          <ul className="inline">{thin.map((c) => <li key={c.key}><Link href={`/category/${c.key}`}>{c.name}</Link></li>)}</ul>
        </details>
      )}
      <details>
        <summary>전체 카테고리 링크 ({items.length})</summary>
        <ul className="inline">{items.map((c) => <li key={c.key}><Link href={`/category/${c.key}`}>{c.name}</Link></li>)}</ul>
      </details>
    </div>
  );
}
