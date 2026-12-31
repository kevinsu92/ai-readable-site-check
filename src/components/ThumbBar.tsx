"use client";
import { useEffect, useState, type RefObject } from "react";

/** 휴대폰에서 엄지가 닿는 아래쪽 줄. 넓은 화면에서는 CSS 가 감춘다. */
export default function ThumbBar({ host, todo, note, onShare, input }: { host?: string; todo?: boolean; note?: string; onShare?: () => void; input: RefObject<HTMLInputElement | null> }) {
  // 첫 화면에서는 입력창이 위로 지나간 뒤에만 낸다
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = input.current;
    if (host || !el) return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [host, input]);

  // 휴대폰 자판은 누른 그 순간에 초점을 옮겨야 뜬다
  function type() {
    const fold = input.current?.closest("details");
    if (fold) fold.open = true;
    input.current?.focus({ preventScroll: true });
    input.current?.scrollIntoView({ block: "center" });
  }

  if (!host && !past) return null;
  return (
    <div className="thumbbar needs-js" data-testid="thumbbar">
      {host ? (
        <>
          <p role="status">{note}</p>
          {todo && <button type="button" onClick={() => document.getElementById("todo")?.scrollIntoView({ block: "start" })}>지금 할 일</button>}
          <button type="button" className="ghost" onClick={onShare}>결과 보내기</button>
          <button type="button" className="ghost" onClick={type}>다른 주소</button>
        </>
      ) : (
        <button type="button" onClick={type}>내 사이트 주소 적기</button>
      )}
    </div>
  );
}
