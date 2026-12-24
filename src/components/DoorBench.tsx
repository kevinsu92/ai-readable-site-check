"use client";
import { useState } from "react";
import FourDoors from "./FourDoors";
import { bench, PRESETS } from "@/lib/footnotes/bench";

/** robots.txt 붙여 넣어 보기. 판정은 모두 이 브라우저 안에서 끝난다. */
export default function DoorBench() {
  const [text, setText] = useState<string>(PRESETS[0].text);
  const [path, setPath] = useState("/");
  const [copied, setCopied] = useState(false);
  const r = bench(text, path);
  const edit = (v: string) => { setText(v); setCopied(false); };
  return (
    <section aria-labelledby="bench-h" className="bench" data-testid="door-bench">
      <h2 id="bench-h">robots.txt 붙여 넣어 보기</h2>
      <p>robots.txt를 고치면 네 문이 바로 바뀌어요. 붙여 넣은 내용은 어디에도 보내지 않아요.</p>
      <div className="bench-presets" role="group" aria-label="예시 규칙">
        {PRESETS.map((p) => <button key={p.name} type="button" className="ghost" aria-pressed={text === p.text} onClick={() => edit(p.text)}>{p.name}</button>)}
      </div>
      <label htmlFor="bench-text">robots.txt</label>
      <textarea id="bench-text" rows={9} value={text} onChange={(e) => edit(e.target.value)} spellCheck={false} />
      <label htmlFor="bench-path">확인할 경로</label>
      <input id="bench-path" value={path} onChange={(e) => setPath(e.target.value)} autoComplete="off" spellCheck={false} />
      <div role="status">
        <p className="hint">{PRESETS.some((p) => p.text === text) ? "아래 네 문은 점검한 사이트가 아니라 칸에 든 예시 규칙의 판정이에요." : "아래 네 문은 칸에 적은 규칙의 판정이에요."}</p>
        <FourDoors doors={r.doors} />
        {r.lines.map((l) => (
          <div key={l.family}>
            <p className="hint" style={{ margin: "var(--s2) 0 0" }}>{l.label}의 {l.bot}에게 걸린 줄</p>
            <pre>{l.rule}</pre>
          </div>
        ))}
        {r.cut && <p>500KiB를 넘어서 앞부분만 읽었어요.</p>}
      </div>
      <button type="button" className="ghost" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}>{copied ? "복사했어요" : "고친 파일 복사"}</button>
      <p className="hint">문이 열려 있어도 AI가 실어 준다는 뜻은 아니에요. 닫아도 빠진다고 장담할 수 없어요. <a href="/footnotes">출입 명부</a>가 그 예예요.</p>
    </section>
  );
}
