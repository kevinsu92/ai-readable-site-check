"use client";
import { useEffect, useState } from "react";
import ShareImage from "./ShareImage";
import { gateShare } from "@/lib/gate-share";
import type { WindowState } from "@/lib/share-card";

export default function GateShare(props: { states: WindowState[]; ai: string; week?: string }) {
  const [origin, setOrigin] = useState("");
  const [msg, setMsg] = useState("");
  const key = `${props.states.join()}|${props.ai}|${props.week ?? ""}`;
  useEffect(() => setOrigin(location.origin), []);
  useEffect(() => setMsg(""), [key]);
  const { card, text } = gateShare({ ...props, origin });
  async function copy() {
    try { await navigator.clipboard.writeText(text); setMsg("결과 글을 복사했어요."); }
    catch { setMsg(text); }
  }
  return (
    <div className="gshare needs-js">
      <ShareImage key={key} name="answer-gate" label="결과를 그림으로 보내기" card={card} />
      <button type="button" className="ghost" data-testid="gate-copy" onClick={copy}>결과 글 복사</button>
      <p className="hint" role="status">{msg}</p>
      <p className="hint">개수만 담겨요. 답의 글과 주소는 빠져요.</p>
    </div>
  );
}
