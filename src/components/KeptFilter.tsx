"use client";
import { useState } from "react";

/** 142줄에서 내 글 찾기. 이미 화면에 있는 목록만 거르고 아무것도 보내지 않는다. */
export default function KeptFilter() {
  const [msg, setMsg] = useState("");
  function filter(value: string) {
    const q = value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
    let n = 0;
    for (const li of document.querySelectorAll<HTMLElement>("ul.kept li")) {
      li.hidden = !!q && !li.dataset.url?.includes(q);
      if (!li.hidden) n++;
    }
    for (const s of document.querySelectorAll<HTMLElement>("section[data-kept]")) s.hidden = !s.querySelector("li:not([hidden])");
    setMsg(!q ? "" : n ? `${n}건이 있어요.` : "이 주소는 4주 개근 목록에 없어요.");
  }
  return (
    <div className="kept-find needs-js">
      <label htmlFor="kept-q">내 주소로 거르기</label>
      <input id="kept-q" placeholder="myshop.co.kr" autoCapitalize="off" autoComplete="off" onChange={(e) => filter(e.target.value)} />
      <p role="status" className="hint">{msg}</p>
    </div>
  );
}
