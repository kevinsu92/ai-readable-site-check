"use client";
import { useState } from "react";
import { FAMILIES, type Door, type Family } from "@/lib/footnotes/doors";
import { platformOf } from "@/lib/footnotes/platforms";

const MARK: Record<Door, string> = { open: "🟩", shut: "⬛", unknown: "⬜" };

/** 결과를 글로 옮기기: 네 칸 한 줄과, 할 일이나 닫힌 곳이 있으면 사이트 담당자에게 보낼 쪽지. 글은 브라우저에서 만든다. */
export default function ResultCopy({ host, doors, day, todo, noFile }: { host: string; doors: Record<Family, Door>; day: string; todo?: string; noFile?: boolean }) {
  const [msg, setMsg] = useState("");
  const families = Object.keys(FAMILIES) as Family[];
  const shut = families.filter((f) => doors[f] === "shut").map((f) => FAMILIES[f].label);
  const url = () => `${location.origin}/check?domain=${encodeURIComponent(host)}`;
  const cells = () => `${host} AI 검색 봇 네 문 (${day})\n${families.map((f) => `${FAMILIES[f].label} ${MARK[doors[f]]}`).join(" ")}\n🟩 열림 ⬛ 닫힘 ⬜ 모름\n${url()}`;
  const note = () => !shut.length ? `${host} 점검에서 할 일이 나왔어요(${day}).\n${todo}\n${noFile ? "점검 결과는 아래 주소에서 볼 수 있어요." : "고칠 파일은 아래 주소에서 받을 수 있어요."}\n${url()}` : `${host}의 robots.txt를 확인해 주세요.\n${day}에 점검해 보니 ${shut.join(", ")} 검색 봇에게 첫 화면이 닫혀 있다고 적혀 있었어요.\n일부러 막은 것이 아니면 아래에서 지금 파일과 비교해 고칠 수 있어요.\n${url()}`;
  // http 화면처럼 클립보드가 없는 곳에서는 writeText 를 부르기 전에 던진다
  const copy = async (text: string, done: string) => { try { await navigator.clipboard.writeText(text); setMsg(done); } catch { setMsg("복사하지 못했어요."); } };
  return (
    <p className="share-row needs-js">
      <button type="button" className="ghost" data-testid="cells-copy" onClick={() => copy(cells(), "네 칸 글을 복사했어요.")}>네 칸 글로 복사</button>
      {(shut.length > 0 || todo) && !platformOf(host) && <> <button type="button" className="ghost" data-testid="note-copy" onClick={() => copy(note(), "담당자에게 보낼 글을 복사했어요.")}>담당자에게 보낼 글 복사</button></>}
      <span role="status"> {msg}</span>
    </p>
  );
}
