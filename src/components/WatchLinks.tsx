"use client";
import { useState, useSyncExternalStore } from "react";

/** 새 측정 주의 각주 결과를 달력으로 받는 단추. */
export default function WatchLinks({ host }: { host: string }) {
  // 배포 주소 환경변수는 서버에만 있다. 화면을 맞추는 동안은 서버와 브라우저가 같은 값(빈 글)을 쓰고, 그다음 지금 연 주소를 붙인다.
  const origin = useSyncExternalStore(() => () => {}, () => location.origin, () => "");
  const [copied, setCopied] = useState(false);
  const feed = `${origin}/watch/${encodeURIComponent(host.replace(/^www\./, ""))}`;
  return (
    <div className="watch" data-testid="watch">
      <a className="btn ghost" href={feed.replace(/^https?:/, "webcal:")}>매주 결과를 내 달력에 받기</a>
      <button type="button" className="ghost" onClick={() => { navigator.clipboard?.writeText(feed).then(() => setCopied(true), () => {}); }}>{copied ? "주소를 복사했어요" : "구독 주소 복사"}</button>
      <details><summary>단추가 안 열리면 주소로 추가해요</summary><p className="hint">&lsquo;다른 캘린더&rsquo;의 &lsquo;URL로 추가&rsquo;에 이 주소를 붙여 넣으세요. <a href={feed}>{feed}</a></p></details>
    </div>
  );
}
