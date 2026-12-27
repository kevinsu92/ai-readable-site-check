"use client";
import { useState } from "react";

/** AI 여섯 곳을 칸 하나씩. 채운 칸은 최근 주에 각주가 있었다는 뜻이고, 그대로 복사해 옮겨 적을 수 있다. */
export default function PlatformCells({ name, sample, week, cells }: { name: string; sample: string; week: string; cells: { label: string; on: boolean }[] }) {
  const [copied, setCopied] = useState(false);
  const row = (from: number, to: number) => cells.slice(from, to).map((c) => (c.on ? "■" : "□")).join("");
  const text = () => `내 글 집: ${name} (${week} 주)\nClaude GPT Gemini ${row(0, 3)}\n검색창 AI 셋 ${row(3, 6)}\n${location.origin}/check?domain=${sample}`;
  return (
    <div className="cells6">
      <ul aria-label={`${week} 주에 ${name} 글을 각주로 단 AI`}>
        {cells.map((c) => <li key={c.label} className={c.on ? "on" : undefined}><i aria-hidden="true" /><span>{c.label}</span><b className="sr">{c.on ? "있음" : "없음"}</b></li>)}
      </ul>
      <button type="button" className="ghost" onClick={() => { navigator.clipboard?.writeText(text()).then(() => setCopied(true), () => {}); }}>{copied ? "복사했어요" : "여섯 칸 복사"}</button>
    </div>
  );
}
