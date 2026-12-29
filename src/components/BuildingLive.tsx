"use client";
import { useEffect, useMemo, useState } from "react";
import { isMine, typedHost, whyDark } from "@/lib/footnotes/typed";
import { genrankSourcesUrl } from "@/lib/genrank";

// 주소를 적는 동안 건물에서 내 창을 켠다. 이미 화면에 있는 자료만 보고, 아무것도 보내지 않는다.
export function useTyped(windows: [string, number, number][]) {
  const [host, setHost] = useState("");
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const on = (e: Event) => { const t = e.target as HTMLInputElement; if (t.id === "dom") setHost(typedHost(t.value)); };
    document.addEventListener("input", on);
    return () => document.removeEventListener("input", on);
  }, []);
  // '없어요'는 손이 멈춘 뒤에만 말한다(…co 에서 …com 으로 가는 중일 수 있다)
  useEffect(() => { const t = setTimeout(() => setSettled(host), 600); return () => clearTimeout(t); }, [host]);
  const lit = useMemo(() => windows.filter((w) => isMine(w[0], host)), [windows, host]);
  return { host: lit.length || settled === host ? host : "", lit };
}

const STRIP = 48;
/** 입력창 바로 아래에 내 창만 떼어 보여 준다(휴대폰에서는 자판이 건물을 가린다) */
export function MyStrip({ host, lit, classOf, shutNow, week }: { host: string; lit: [string, number, number][]; classOf: (bits: number) => string; shutNow: number; week: string }) {
  const shown = lit.slice(0, STRIP);
  return (
    <div className="bld-live" data-testid="live-windows">
      {shown.length > 0 && (
        <svg viewBox={`0 0 ${24 * 14} ${Math.ceil(shown.length / 24) * 18}`} aria-hidden="true">
          {shown.map((w, i) => <rect key={`${host}${i}`} x={(i % 24) * 14 + 1} y={Math.floor(i / 24) * 18 + 1} width="11" height="15" className={classOf(w[1])} style={{ animationDelay: `${i * 18}ms` }} />)}
        </svg>
      )}
      {/* 아직 적지 않았을 때도 무엇이 일어날지 보인다 */}
      {!host && <p className="bld-live-idle"><i aria-hidden="true" />주소를 적으면 내 창이 켜져요</p>}
      <p role="status">
        {host && (lit.length
          ? <><b>{host}</b>의 글 {lit.length}쪽이 건물에 있어요. 지금 고른 봇에게 닫힌 글은 <b>{shutNow}쪽</b>이에요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a>, {week} 주.</>
          : whyDark(host) === "shared" ? <><b>{host}</b> 주소는 여러 사람이 함께 써서 내 글만 골라 켤 수 없어요. <span className="nw">내이름.{host}</span>처럼 내 주소를 적어 주세요. 확인을 누르면 직접 점검해요.</>
          : whyDark(host) === "left" ? <>구글, 네이버, 유튜브, 레딧 글은 이 건물에서 뺐어요. 확인을 누르면 직접 점검해요.</>
          : <><b>{host}</b> 창은 이 건물에 없어요. 확인을 누르면 직접 점검해요.</>)}
      </p>
    </div>
  );
}
