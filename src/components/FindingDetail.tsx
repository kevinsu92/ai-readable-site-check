"use client";
import { useState } from "react";
import { GUIDE } from "@/lib/guide";

export interface RawResp { status: number | null; contentType: string; finalHost: string; snippet: string }

const RAW_KEY: Record<string, "robots" | "llms" | "sitemap" | "home" | undefined> = { robots: "robots", crawlers: "robots", sitemap: "sitemap", llms: "llms", https: "home" };
const FILE: Record<string, string> = { robots: "/robots.txt", crawlers: "/robots.txt", sitemap: "/sitemap.xml", llms: "/llms.txt", https: "/" };

/** 점검 항목 하나의 ‘왜 중요한가 · 이렇게 고치기 · 원 응답 보기’ (접힘) */
export default function FindingDetail({ k, title, raw, serverRows }: { k: string; title: string; raw?: Partial<Record<string, RawResp>>; serverRows?: string[] }) {
  const [open, setOpen] = useState(false);
  const g = GUIDE[k];
  if (!g) return null;
  const rk = RAW_KEY[k];
  const r = rk ? raw?.[rk] : undefined;
  return (
    <span className="finding" style={{ display: "block", marginTop: 4 }} data-testid={`finding-${k}`}>
      <button type="button" className="linkbtn" style={{ fontSize: 14 }} aria-expanded={open} aria-label={`${open ? "접기" : "왜 중요하고 어떻게 고치나요"}: ${title}`} onClick={() => setOpen(!open)}>{open ? "접기" : "왜 중요하고 어떻게 고치나요"}</button>
      {open && <span style={{ display: "block" }}>
      <span style={{ display: "block", margin: "6px 0" }}><b>왜 중요한가요?</b> {g.why}</span>
      <span style={{ display: "block", margin: "6px 0" }}><b>이렇게 고치세요.</b> {g.how}</span>
      {r && (
        <span className="hint" style={{ display: "block", margin: "6px 0", overflowWrap: "anywhere" }} data-testid={`raw-${k}`}>
          <b>서버가 보낸 내용</b> {r.finalHost}{FILE[k]}의 상태 코드는 {r.status ?? "응답 없음"}{r.contentType ? `이고 콘텐츠 유형은 ${r.contentType}` : ""}이에요.
          {r.snippet ? <><br />본문 앞부분: {r.snippet}</> : null}
        </span>
      )}
      {k === "server" && serverRows && serverRows.length > 0 && (
        <span className="hint" style={{ display: "block", margin: "6px 0" }} data-testid="raw-server"><b>원 응답</b> 홈 페이지를 요청했을 때 받은 코드는 {serverRows.join(", ")}이에요.</span>
      )}
      </span>}
    </span>
  );
}
