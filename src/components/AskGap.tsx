"use client";
import Link from "next/link";
import { useState } from "react";
import { genrankQuestionUrl } from "@/lib/genrank";
import { monthDay } from "@/lib/date";
import type { Ask } from "@/lib/footnotes/mine";

/** 0번에서 끝나지 않게: 질문을 고르면 그 답에 실린 곳과 비어 있는 내 자리를 함께 보인다. 요청을 보내지 않는다. */
export default function AskGap({ asks, host, week }: { asks: Ask[]; host: string; week: string }) {
  const [slug, setSlug] = useState(asks[0].slug);
  const q = asks.find((x) => x.slug === slug) ?? asks[0];
  return (
    <div className="askgap" data-testid="ask-gap">
      <label><b>내 손님이 물을 질문을 골라 보세요</b>
        <select value={q.slug} onChange={(e) => setSlug(e.target.value)}>{asks.map((x) => <option key={x.slug} value={x.slug}>{x.text}</option>)}</select>
      </label>
      <p>{monthDay(week)} 주에 이 답의 각주에 실린 곳</p>
      <ul>
        {q.pages.map((p) => <li key={p.domain}><a href={p.url} rel="noopener nofollow">{p.domain}</a></li>)}
        {q.total > q.pages.length && <li>그 밖에 {q.total - q.pages.length}곳</li>}
        <li className="askgap-me"><b>{host}</b> <span>빈자리</span></li>
      </ul>
      <p className="tap"><a href={genrankQuestionUrl(q.slug)} rel="noopener">GenRank.com 질문: {q.text}</a> <Link href={`/write?q=${q.slug}`} prefetch={false}>이 질문에 답하는 글 준비하기</Link></p>
      <p className="hint">글을 써도 각주에 실린다는 뜻은 아니에요.</p>
    </div>
  );
}
