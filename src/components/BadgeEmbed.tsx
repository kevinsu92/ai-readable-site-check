"use client";
import { useEffect, useState } from "react";

/** 결과 화면의 ‘배지 붙이기’: 블로그·README 에 붙이면 볼 때마다 새 점검(최대 6시간 캐시) 결과를 보여 준다. */
export default function BadgeEmbed({ host }: { host: string }) {
  const [msg, setMsg] = useState("");
  const [site, setSite] = useState("");
  useEffect(() => setSite(location.origin), []);
  const src = `${site}/api/badge?domain=${encodeURIComponent(host)}`;
  const link = `${site}/check?domain=${encodeURIComponent(host)}`;
  const html = `<a href="${link}"><img src="${src}" alt="AI 열람 허가 배지: ${host}" height="24"></a>`;
  const md = `[![AI 열람 허가 배지: ${host}](${src})](${link})`;
  async function copy(text: string, what: string) {
    try { await navigator.clipboard.writeText(text); setMsg(`${what} 코드를 복사했어요.`); }
    catch { setMsg("복사하지 못했어요. 아래 코드를 직접 선택해 복사하세요."); }
    setTimeout(() => setMsg(""), 4000);
  }
  return (
    <section className="card" aria-label="배지 붙이기" data-testid="badge-embed">
      <h3>배지 붙이기</h3>
      <p>블로그나 README 에 붙이면 지금 상태가 보이고, 누르면 이 점검 결과로 와요.</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <p><img src={`/api/badge?domain=${encodeURIComponent(host)}`} alt={`${host} AI 열람 허가 배지 미리보기`} height={24} loading="lazy" /></p>
      <div className="actions">
        <button type="button" data-testid="badge-copy-html" onClick={() => copy(html, "HTML")}>HTML 복사</button>{" "}
        <button type="button" className="ghost" data-testid="badge-copy-md" onClick={() => copy(md, "마크다운")}>마크다운 복사</button>
      </div>
      <pre tabIndex={0} aria-label="배지 HTML 코드" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{html}</pre>
      {msg && <p className="hint" role="status">{msg}</p>}
      <p className="hint">배지는 robots.txt와 llms.txt 그리고 sitemap만 보고 그려요. AI 봇 흉내 요청은 하지 않기 때문에 서버가 봇을 거절하는지는 반영되지 않고, 최대 6시간 동안 같은 그림이 보일 수 있어요.</p>
    </section>
  );
}
