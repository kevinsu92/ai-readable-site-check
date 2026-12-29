"use client";
import { useState } from "react";

// 점검 결과의 '지금 할 일' 카드: 고칠 파일을 펼쳐 보여 주고 복사, 다운로드, 코딩 도구용 프롬프트 복사를 한곳에서 한다.
interface Props {
  text: string; // 지금 할 일 한 문장
  file?: "robots" | "llms";
  fileText: string; // 고친 파일 전문
  prompt: string | null; // 고칠 것이 없으면 null
  note?: string; // robots.txt 를 어떻게 올려야 하는지
  fileName?: string;
  needsInput?: boolean; // llms.txt 소개 문장을 직접 채워야 하는 경우
  changes?: { added: string; removed: string[] }; // 지금 robots.txt 에서 달라지는 줄. 있으면 전문은 접는다.
  onRecheck?: () => void; // 파일을 올린 뒤 같은 주소를 다시 점검한다
}

export default function TodoActions({ text, file, fileText, prompt, needsInput = false, note, fileName, changes, onRecheck }: Props) {
  const [msg, setMsg] = useState("");
  const name = fileName ?? (file === "llms" ? "llms.txt" : "robots.txt");

  async function copy(value: string, ok: string) {
    try { await navigator.clipboard.writeText(value); setMsg(ok); }
    catch { setMsg("복사하지 못했어요. 펼쳐 둔 파일을 직접 선택해 복사하세요."); }
    setTimeout(() => setMsg(""), 5000);
  }
  function save() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([fileText], { type: "text/plain;charset=utf-8" }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return (
    <div className="todo" id="todo" data-testid="todo">
      <p className="todo-k">지금 할 일</p>
      <p className="todo-t">{text}</p>
      {file && (
        <>
          <p className="hint" style={{ margin: "0 0 var(--s1)" }}>{note ?? `고친 ${name}이에요. 사이트 최상위에 올리면 돼요.`}</p>
          {changes && (changes.added || changes.removed.length > 0) ? (
            <div data-testid="todo-changes">
              {changes.removed.length > 0 && <><p className="hint" style={{ margin: 0 }}>지우는 줄 {changes.removed.length}개</p><pre className="chg chg-out">{changes.removed.join("\n")}</pre></>}
              {changes.added && <><p className="hint" style={{ margin: 0 }}>넣는 줄</p><pre className="chg">{changes.added}</pre></>}
              <details className="fullfile">
                <summary>고친 파일 전체 보기</summary>
            <pre data-testid="todo-file" tabIndex={0} aria-label={`고친 ${name}`} style={{ maxHeight: 200, overflow: "auto", whiteSpace: "pre-wrap", overflowWrap: "anywhere", background: "var(--code-bg)", color: "var(--code-fg)", font: "13px/1.6 var(--mono)", padding: "var(--s3)", borderRadius: "var(--r-ctl)", margin: "0 0 var(--s2)" }}>{fileText}</pre>
              </details>
            </div>
          ) : (
            <pre data-testid="todo-file" tabIndex={0} aria-label={`고친 ${name}`} style={{ maxHeight: 200, overflow: "auto", whiteSpace: "pre-wrap", overflowWrap: "anywhere", background: "var(--code-bg)", color: "var(--code-fg)", font: "13px/1.6 var(--mono)", padding: "var(--s3)", borderRadius: "var(--r-ctl)", margin: "0 0 var(--s2)" }}>{fileText}</pre>
          )}
          <div className="actions">
            <button type="button" data-testid="todo-copy" onClick={() => copy(fileText, "복사했어요.")}>{name} 복사</button>{" "}
            <button type="button" className="ghost" aria-label={`지금 할 일의 ${name} 다운로드`} onClick={save}>다운로드</button>
          </div>
          {onRecheck && (
            <div className="actions" data-testid="recheck">
              <p className="hint" style={{ margin: "var(--s2) 0 var(--s1)" }}>사이트에 올렸다면 바로 확인해 보세요.</p>
              <button type="button" className="ghost" onClick={onRecheck}>올렸어요, 다시 점검</button>
            </div>
          )}
        </>
      )}
      {prompt && (
        <div className="actions" data-testid="prompt-row">
          <button type="button" className="ghost" data-testid="prompt-copy" onClick={() => copy(prompt, "프롬프트를 복사했어요. Claude Code나 Cursor 같은 코딩 도구에 붙여 넣으세요.")}>코딩 도구용 프롬프트 복사</button>
        </div>
      )}
      {file === "llms" && needsInput && <p className="hint">홈페이지에서 소개 문장을 찾지 못해 안내 줄이 들어 있어요. 올리기 전에 한 문장으로 바꿔 주세요.</p>}
      {msg && <p className="hint" role="status">{msg}</p>}
    </div>
  );
}
