"use client";
import EmptyState from "@/components/EmptyState";
import Link from "next/link";
import { useRef, useState } from "react";
import { Marks, type Mark } from "./FootnoteMarks";
import { genrankQuestionUrl } from "@/lib/genrank";

export interface Row { slug: string; text: string; category: string; marks: Mark[]; shut: number }

const FIRST = 5;

export default function FootnoteList({ rows, week }: { rows: Row[]; week: string }) {
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  // 누른 단추가 사라지므로 새로 편 첫 줄로 초점을 옮긴다
  const showAll = () => { setAll(true); setTimeout(() => list.current?.children[FIRST]?.querySelector("a")?.focus(), 0); };
  const shown = rows.filter((r) => `${r.text} ${r.category}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <label htmlFor="fnq">질문이나 분야로 거르기</label>
      <input id="fnq" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="예: 캠핑" />
      {shown.length === 0 && <EmptyState id="question-search" />}
      <ol className="fn-rows" ref={list}>
        {shown.map((r, i) => (
          <li key={r.slug} hidden={!all && !q.trim() && i >= FIRST}>
            <Link href={`/footnotes/${r.slug}`}><b>{r.text}</b></Link>
            <p>{r.category}, AI {r.marks.length}곳 중 {r.shut}곳의 답에 막았는데 실린 글. <a href={genrankQuestionUrl(r.slug)} rel="noopener">GenRank.com 원문</a>, {week} 주</p>
            <Marks marks={r.marks} />
          </li>
        ))}
      </ol>
      {!all && !q.trim() && shown.length > FIRST && <button type="button" className="ghost" onClick={showAll}>질문 {shown.length}개 모두 보기</button>}
    </>
  );
}
