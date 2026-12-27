"use client";
import EmptyState from "@/components/EmptyState";
import Link from "next/link";
import { genrankBrandUrl } from "@/lib/genrank";
import { useId, useMemo, useState } from "react";

export interface SearchItem { slug: string; name: string; host: string | null; cat: string; rank: number }

export default function SearchBox({ items, week }: { items: SearchItem[]; week: string }) {
  const [q, setQ] = useState("");
  const id = useId();
  const hits = useMemo(() => {
    // 주소를 통째로 붙여 넣어도 도메인으로 찾는다
    const s = q.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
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
          <EmptyState id="brand-search" q={s}><p className="hint">내 사이트라면 <Link href={`/check?domain=${encodeURIComponent(s)}`}>바로 점검</Link>할 수 있어요.</p></EmptyState>
        )}
        {hits.length > 0 && (
          <ul>
            {hits.map((h) => (
              <li key={h.slug}>
                <Link href={`/brand/${encodeURIComponent(h.slug)}`}>{h.name}</Link> <small>{h.cat} {h.rank}위{h.host ? `, ${h.host}` : ""} <a href={genrankBrandUrl(h.slug)} rel="noopener">GenRank.com 원문</a>, {week} 주</small>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
