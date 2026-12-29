"use client";
import { useState } from "react";

/** download 를 끄면 복사만 둔다. 한 줄짜리 조각을 파일로 받아 올리면 원래 파일을 덮는다. */
export default function CopyBlock({ name, text, hint, download: canDownload = true }: { name: string; text: string; hint?: string; download?: boolean }) {
  const [msg, setMsg] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setMsg("복사됨");
    } catch {
      setMsg("복사하지 못했어요. 아래 내용을 직접 선택해 복사하세요.");
    }
    setTimeout(() => setMsg(""), 2500);
  }
  function download() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  return (
    <section className="card">
      <div className="outhead">
        <h3>{name}</h3>
        <div className="needs-js">
          <button type="button" data-testid={`copy-${name.replace(/\W+/g, "-")}`} aria-label={`${name} 복사`} onClick={copy}>복사</button> {canDownload && <button type="button" className="ghost" aria-label={`${name} 다운로드`} onClick={download}>다운로드</button>}
        </div>
      </div>
      <pre tabIndex={0} aria-label={`${name} 내용`}>{text}</pre>
      <p className="hint" role="status" aria-live="polite">{msg || hint}</p>
    </section>
  );
}
