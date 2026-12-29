"use client";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import CopyBlock from "./CopyBlock";
import { AI_CRAWLERS } from "@/lib/readiness";
import { CONTENT_SIGNAL, allowFor, buildLlms, buildRobots, siteValid, type Intent } from "@/lib/generate";
import IntentPicker from "./IntentPicker";

export default function Generator() {
  const sp = useSearchParams();
  return <GeneratorForm pre={sp.get("site")} block={sp.get("block")} fix={sp.get("fix")} />;
}

/** 주소의 값 없이 그리면 서버 HTML 에도 입력칸과 기본 파일이 담긴다. */
export function GeneratorForm({ pre = null, block = null, fix = null }: { pre?: string | null; block?: string | null; fix?: string | null }) {
  const blocked = new Set((block ?? "").split(",").filter(Boolean));
  const [siteUrl, setSiteUrl] = useState(pre ? `https://${pre.replace(/^https?:\/\//, "")}` : "");
  const [siteName, setSiteName] = useState(pre ? pre.replace(/^https?:\/\//, "").replace(/\/.*$/, "") : "");
  const [summary, setSummary] = useState("");
  const [allow, setAllow] = useState<Record<string, boolean>>(Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, !blocked.has(c.token) || fix === "1"])));
  const [intent, setIntent] = useState<Intent | null>(null);
  const [signal, setSignal] = useState(true);
  const [disallow, setDisallow] = useState("");
  // 실제 주소를 받아 왔으면 없을지도 모르는 쪽을 지어 넣지 않는다.
  const [pages, setPages] = useState(pre ? [] : [{ title: "", url: "", note: "" }]);

  const opts = { siteUrl, siteName, summary, allow, disallowPaths: disallow, pages, contentSignal: intent && signal ? CONTENT_SIGNAL[intent] : undefined };
  const robots = useMemo(() => buildRobots(opts), [siteUrl, siteName, summary, allow, disallow, pages, intent, signal]); // eslint-disable-line react-hooks/exhaustive-deps
  const llms = useMemo(() => buildLlms(opts), [siteUrl, siteName, summary, allow, disallow, pages]); // eslint-disable-line react-hooks/exhaustive-deps


  return (
    <div className="gen">
      <form className="card" onSubmit={(e) => e.preventDefault()}>
        <label>
          사이트 주소
          <input placeholder="https://myshop.co.kr" value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} inputMode="url" autoComplete="off" aria-invalid={!!siteUrl && !siteValid(siteUrl)} aria-describedby="site-err" />
          <span id="site-err" className="errmsg" role="status">{!siteUrl || siteValid(siteUrl) ? "" : "http(s) 주소 형식이 아니에요. 예를 들면 https://example.com 입니다. 주소를 고치기 전에는 파일 속 주소가 example.com 이에요."}</span>
        </label>
        <label>
          사이트 이름
          <input placeholder="가게나 서비스 이름" value={siteName} onChange={(e) => setSiteName(e.target.value)} />
        </label>
        <label>
          한 줄 소개
          <textarea rows={2} placeholder="무엇을 파는지, 누구를 위한 곳인지 한 문장" value={summary} onChange={(e) => setSummary(e.target.value)} />
        </label>
        <IntentPicker intent={intent} onIntent={(i) => { setIntent(i); setAllow(allowFor(i)); }} signal={signal} onSignal={setSignal} />
        <details open={!!block || undefined}>
          <summary>AI 크롤러별로 직접 고르기</summary>
        <fieldset>
          <legend className="sr">AI 크롤러별 허용(직접 고르기)</legend>
          {AI_CRAWLERS.map((c) => (
            <label key={c.token} className="check">
              <input type="checkbox" checked={allow[c.token]} onChange={(e) => { setIntent(null); setAllow({ ...allow, [c.token]: e.target.checked }); }} />
              <span>
                <strong>{c.ua}</strong> <small>{c.operator}, {c.purpose}</small>
              </span>
            </label>
          ))}
        </fieldset>
        </details>
        <label>
          막을 경로 (한 줄에 하나)
          <textarea rows={3} placeholder="/admin" value={disallow} onChange={(e) => setDisallow(e.target.value)} />
        </label>
        <details>
          <summary>llms.txt에 주요 페이지 넣기</summary>
        <fieldset>
          <legend className="sr">llms.txt 에 적을 주요 페이지</legend>
          <ol className="pagelist">
            {pages.map((p, i) => (
              <li className="pagerow" key={i} aria-label={`주요 페이지 ${i + 1}`}>
                <label><span className="sr">{i + 1}번 제목</span><input placeholder="제목" value={p.title} onChange={(e) => setPages(pages.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></label>
                <label><span className="sr">{i + 1}번 주소</span><input placeholder="/경로" value={p.url} onChange={(e) => setPages(pages.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} /></label>
                <label><span className="sr">{i + 1}번 설명(선택)</span><input placeholder="설명(선택)" value={p.note} onChange={(e) => setPages(pages.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} /></label>
                <button type="button" className="ghost needs-js" onClick={() => setPages(pages.filter((_, j) => j !== i))} aria-label={`${i + 1}번 페이지 삭제`}>삭제</button>
              </li>
            ))}
          </ol>
          <button type="button" className="ghost needs-js" onClick={() => setPages([...pages, { title: "", url: "", note: "" }])} disabled={pages.length >= 12}>
            + 페이지 추가
          </button>
        </fieldset>
        </details>
      </form>

      <div className="outputs">
        <p className="hint">새로 만드는 파일이에요. 이미 robots.txt가 있으면 덮어쓰지 말고 필요한 묶음만 옮겨 주세요.</p>
        <CopyBlock name="robots.txt" text={robots} hint={`사이트 루트(${siteUrl.replace(/\/+$/, "")}/robots.txt)에 올리세요.`} />
        {siteUrl.trim() ? <CopyBlock name="llms.txt" text={llms} hint={`사이트 루트(${siteUrl.replace(/\/+$/, "")}/llms.txt)에 올리세요.`} /> : <p className="hint">사이트 주소를 적으면 llms.txt도 여기에 만들어져요.</p>}
      </div>
    </div>
  );
}
