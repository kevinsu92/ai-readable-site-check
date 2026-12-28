"use client";
import { useState } from "react";

/** 통계 블록 옆 ‘공유’ 버튼: 이 블록으로 바로 이동하는 링크(주소#앵커)를 복사한다. 서버에는 아무것도 보내지 않는다. */
export default function ShareLink({ anchor, label }: { anchor: string; label: string }) {
  const [msg, setMsg] = useState("");
  async function go() {
    const url = `${location.origin}${location.pathname}#${anchor}`;
    try { await navigator.clipboard.writeText(url); setMsg("링크를 복사했어요"); }
    catch { setMsg(url); }
    setTimeout(() => setMsg(""), 4000);
  }
  return (
    <span className="sharelink" style={{ whiteSpace: "normal" }}>
      <button type="button" className="linkbtn" onClick={go} aria-label={`공유, ${label} 링크 복사`} data-testid={`share-${anchor}`}>공유</button>
      {msg && <small role="status"> {msg}</small>}
    </span>
  );
}
