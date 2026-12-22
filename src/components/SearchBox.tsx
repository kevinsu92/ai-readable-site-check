"use client";
import Link from "next/link";
import { useId, useMemo, useState } from "react";

export interface SearchItem { slug: string; name: string; host: string | null; cat: string; rank: number }

export default function SearchBox({ items }: { items: SearchItem[] }) {
  const [q, setQ] = useState("");
  const id = useId();
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return items.filter((i) => i.name.toLowerCase().includes(s) || (i.host ?? "").includes(s)).slice(0, 8);
  }, [q, items]);
  const s = q.trim();
  return (
    <div className="search" role="search">
      <label htmlFor={id}>브랜드 검색</label>
      <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="브랜드명 또는 도메인" autoComplete="off" aria-describedby={`${id}-s`} />
      <div id={`${id}-s`} aria-live="polite" className="searchres">
        {s && hits.length === 0 && (
          <p className="hint">&lsquo;{s}&rsquo;로 찾은 브랜드가 없습니다. 철자를 줄이거나 아래 카테고리에서 찾아보세요. 내 사이트라면 <Link href={`/check?domain=${encodeURIComponent(s)}`}>바로 점검</Link>할 수 있어요.</p>
        )}
        {hits.length > 0 && (
          <ul>
            {hits.map((h) => (
              <li key={h.slug}>
                <Link href={`/brand/${encodeURIComponent(h.slug)}`}>{h.name}</Link> <small>{h.cat} {h.rank}위{h.host ? ` · ${h.host}` : ""}</small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
