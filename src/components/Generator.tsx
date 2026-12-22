"use client";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import CopyBlock from "./CopyBlock";
import { AI_CRAWLERS } from "@/lib/readiness";
import { buildLlms, buildRobots, siteValid } from "@/lib/generate";

export default function Generator() {
  const sp = useSearchParams();
  const pre = sp.get("site");
  const blocked = new Set((sp.get("block") ?? "").split(",").filter(Boolean));
  const [siteUrl, setSiteUrl] = useState(pre ? `https://${pre.replace(/^https?:\/\//, "")}` : "https://example.com");
  const [siteName, setSiteName] = useState("우리 서비스");
  const [summary, setSummary] = useState("무엇을 하는 사이트인지 한두 문장으로 적어 주세요.");
  const [allow, setAllow] = useState<Record<string, boolean>>(Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, !blocked.has(c.token) || sp.get("fix") === "1"])));
  const [disallow, setDisallow] = useState("/admin\n/private");
  const [pages, setPages] = useState([
    { title: "서비스 소개", url: "/about", note: "무엇을 하는 곳인지" },
    { title: "가격", url: "/pricing", note: "" },
  ]);

  const opts = { siteUrl, siteName, summary, allow, disallowPaths: disallow, pages };
  const robots = useMemo(() => buildRobots(opts), [siteUrl, siteName, summary, allow, disallow, pages]); // eslint-disable-line react-hooks/exhaustive-deps
  const llms = useMemo(() => buildLlms(opts), [siteUrl, siteName, summary, allow, disallow, pages]); // eslint-disable-line react-hooks/exhaustive-deps


  return (
    <div className="gen">
      <form className="card" onSubmit={(e) => e.preventDefault()}>
        <label>
          사이트 주소
          <input value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} inputMode="url" autoComplete="off" aria-invalid={!siteValid(siteUrl)} aria-describedby="site-err" />
          <span id="site-err" className="errmsg" role="status">{siteValid(siteUrl) ? "" : "http(s) 주소 형식이 아니에요. 예: https://example.com — 지금은 example.com 으로 만들어 둡니다."}</span>
        </label>
        <label>
          사이트 이름
          <input value={siteName} onChange={(e) => setSiteName(e.target.value)} />
        </label>
        <label>
          한 줄 소개
          <textarea rows={2} value={summary} onChange={(e) => setSummary(e.target.value)} />
        </label>
        <fieldset>
          <legend>AI 크롤러별 허용</legend>
          {AI_CRAWLERS.map((c) => (
            <label key={c.token} className="check">
              <input type="checkbox" checked={allow[c.token]} onChange={(e) => setAllow({ ...allow, [c.token]: e.target.checked })} />
              <span>
                <strong>{c.ua}</strong> <small>{c.operator} · {c.purpose}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <label>
          막을 경로 (한 줄에 하나)
          <textarea rows={3} value={disallow} onChange={(e) => setDisallow(e.target.value)} />
        </label>
        <fieldset>
          <legend>llms.txt 에 적을 주요 페이지</legend>
          <ol className="pagelist">
            {pages.map((p, i) => (
              <li className="pagerow" key={i} aria-label={`주요 페이지 ${i + 1}`}>
                <label><span className="sr">{i + 1}번 제목</span><input placeholder="제목" value={p.title} onChange={(e) => setPages(pages.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} /></label>
                <label><span className="sr">{i + 1}번 주소</span><input placeholder="/경로" value={p.url} onChange={(e) => setPages(pages.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} /></label>
                <label><span className="sr">{i + 1}번 설명(선택)</span><input placeholder="설명(선택)" value={p.note} onChange={(e) => setPages(pages.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)))} /></label>
                <button type="button" className="ghost" onClick={() => setPages(pages.filter((_, j) => j !== i))} aria-label={`${i + 1}번 페이지 삭제`}>삭제</button>
              </li>
            ))}
          </ol>
          <button type="button" className="ghost" onClick={() => setPages([...pages, { title: "", url: "", note: "" }])} disabled={pages.length >= 12}>
            + 페이지 추가
          </button>
        </fieldset>
      </form>

      <div className="outputs">
        <CopyBlock name="robots.txt" text={robots} hint={`사이트 루트(${siteUrl.replace(/\/+$/, "")}/robots.txt)에 올리세요.`} />
        <CopyBlock name="llms.txt" text={llms} hint={`사이트 루트(${siteUrl.replace(/\/+$/, "")}/llms.txt)에 올리세요.`} />
      </div>
    </div>
  );
}
