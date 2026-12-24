"use client";
import Link from "next/link";
import { useState } from "react";

export interface Row { slug: string; text: string; category: string; marks: boolean[]; paid: number }

export default function FootnoteList({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const shown = rows.filter((r) => `${r.text} ${r.category}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <label htmlFor="fnq">질문이나 분야로 거르기</label>
      <input id="fnq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="예: 캠핑" />
      {shown.length === 0 && <p role="status">맞는 질문이 없어요. 다른 낱말로 검색해 보세요.</p>}
      <ol style={{ listStyle: "none", padding: 0 }}>
        {shown.map((r) => (
          <li key={r.slug} style={{ borderBottom: "1px solid var(--line, #ddd4c4)", padding: "var(--s3) 0" }}>
            <Link href={`/footnotes/${r.slug}`}><b>{r.text}</b></Link>
            <p style={{ margin: "var(--s1) 0 0", fontSize: "var(--t-small)", color: "var(--mute)" }}>{r.category}, AI {r.marks.length}곳 중 {r.paid}곳의 각주에 대가 표기</p>
            <Marks marks={r.marks} />
          </li>
        ))}
      </ol>
    </>
  );
}

export function Marks({ marks }: { marks: boolean[] }) {
  return (
    <span aria-hidden="true" style={{ display: "inline-flex", gap: 4, marginTop: 4 }}>
      {marks.map((m, i) => (
        <span key={i} style={{ width: 22, height: 14, borderRadius: 3, border: "1.5px solid var(--stamp)", background: m ? "var(--stamp)" : "transparent", opacity: m ? 1 : 0.35 }} />
      ))}
    </span>
  );
}
