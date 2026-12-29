"use client";
import Link from "next/link";
import { useState } from "react";

/** 홈의 작은 검문 칸: 실제 답 하나의 각주 수만큼 창이 있고, 누르면 닫아 둔 글의 창에 덧문이 내려온다. 요청을 보내지 않는다. */
export default function GateMini({ shut, question, source, week }: { shut: boolean[]; question: string; source: string; week: string }) {
  const [turn, setTurn] = useState(0);
  const n = shut.filter(Boolean).length;
  return (
    <div className="gmini needs-js" data-testid="gate-mini">
      <button type="button" onClick={() => setTurn(turn + 1)}>
        <span className="gwins" aria-hidden="true" key={turn}>{shut.map((s, i) => <i key={i} className={turn > 0 && s ? "down" : ""} style={{ animationDelay: `${i * 120}ms` }} />)}</span>
        <b>AI 답 검문해 보기</b>
      </button>
      {turn === 0 && <p><span><a href={source} rel="noopener" aria-label={`GenRank.com 원문, ${week} 주 질문: ${question}`}>&ldquo;{question}&rdquo;</a></span></p>}
      <div role="status">
        {turn > 0 && <p>{week} 주 &ldquo;{question}&rdquo;에 Claude가 단 각주 {shut.length}곳 중 <em>{n}곳</em>은 Claude에게 오지 말라고 적어 둔 글이에요. <span><a href={source} rel="noopener">GenRank.com 원문</a><Link href="/gate">내 답 검문하기</Link></span></p>}
      </div>
    </div>
  );
}
