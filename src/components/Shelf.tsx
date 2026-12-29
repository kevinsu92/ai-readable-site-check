"use client";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { FAMILIES } from "@/lib/footnotes/doors";
import { genrankQuestionUrl } from "@/lib/genrank";
import { AIS, hostKey, PICKS, type Book, type Win } from "@/lib/shelf";

const KEY = "shelf";
const SAY: Record<Win, string> = { shut: "덧문", part: "일부", open: "열림", skip: "자기 곳", unknown: "모름" };
const isShut = (w: Win) => w === "shut" || w === "part";

export default function Shelf({ books, week }: { books: Book[]; week: string }) {
  const [mine, setMine] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [msg, setMsg] = useState<{ host: string; near?: string } | null>(null);
  useEffect(() => { try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]"); if (Array.isArray(v)) setMine(v.filter((x): x is string => typeof x === "string")); } catch { /* 저장을 못 쓰는 브라우저 */ } }, []);
  const save = (next: string[]) => { setMine(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 저장 없이도 동작 */ } };
  const by = new Map(books.map((b) => [b[0], b]));
  const name = (h: string) => PICKS.find((p) => p[0] === h)?.[1] ?? h;
  const toggle = (h: string) => save(mine.includes(h) ? mine.filter((x) => x !== h) : [...mine, h]);
  function add(e: FormEvent) {
    e.preventDefault();
    const h = hostKey(typed);
    if (!h.includes(".")) return setMsg({ host: "" });
    if (!by.has(h)) return setMsg({ host: h, near: books.find((b) => b[0].endsWith(`.${h}`))?.[0] });
    setMsg(null);
    setTyped("");
    if (!mine.includes(h)) save([...mine, h]);
  }
  const list = mine.flatMap((h) => { const b = by.get(h); return b ? [b] : []; });
  const closed = AIS.map((_, i) => list.filter((b) => isShut(b[2][i])).length);
  const anyClosed = list.filter((b) => b[2].some(isShut)).length;
  return (
    <div className="shelf needs-js">
      <div className="spicks">
        {PICKS.filter(([h]) => by.has(h)).sort((a, z) => Number(by.get(z[0])![2].some(isShut)) - Number(by.get(a[0])![2].some(isShut))).map(([h, label]) => <button key={h} type="button" data-testid={`pick-${h}`} aria-pressed={mine.includes(h)} onClick={() => toggle(h)}>{label}</button>)}
      </div>
      <form onSubmit={add}>
        <label className="sr" htmlFor="shelf-host">다른 곳의 주소</label>
        <input id="shelf-host" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="다른 곳 주소 적기" autoCapitalize="off" />
        <button type="submit" className="ghost">넣기</button>
      </form>
      <p role="status" className="hint">{msg && (msg.host ? <>{msg.host}의 글은 {week} 주 각주에 없었어요. {msg.near && <><button type="button" className="linkbtn" data-testid="shelf-near" onClick={() => { if (!mine.includes(msg.near!)) save([...mine, msg.near!]); setMsg(null); setTyped(""); }}>{msg.near} 넣기</button> </>}<Link href={`/check?domain=${encodeURIComponent(msg.host)}`}>지금 점검하기</Link></> : "blog.naver.com처럼 주소를 적어 주세요.")}</p>
      {list.length === 0 ? <p className="sempty">자주 보는 곳을 누르면 여기에 내 책장이 생겨요.</p> : (
        <table className="swall" data-testid="shelf-wall">
          <caption>내가 고른 {list.length}곳 중 <b>{anyClosed}곳</b>에는 AI의 검색 봇에게 닫아 둔 글이 있어요.</caption>
          <thead><tr><th scope="col">내가 보는 곳</th>{AIS.map((f) => <th key={f} scope="col">{FAMILIES[f].label}</th>)}</tr></thead>
          <tbody>{list.map(([h, n, wins, slug]) => <tr key={h}><th scope="row">{name(h)}<small>글 {n}편, <span className="nw">{week} 주</span></small><a href={genrankQuestionUrl(slug)} rel="noopener" aria-label={`${name(h)} 글이 달린 GenRank.com 질문`}>GenRank.com<br />예시 질문</a></th>{wins.map((w, i) => <td key={AIS[i]}><i className={`swin s-${w}`}><span>{SAY[w]}</span></i></td>)}</tr>)}</tbody>
          <tfoot><tr><th scope="row">닫힌 곳</th>{closed.map((c, i) => <td key={AIS[i]}>{c}</td>)}</tr></tfoot>
        </table>
      )}
    </div>
  );
}
