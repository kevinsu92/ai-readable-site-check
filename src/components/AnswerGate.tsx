"use client";
import { Fragment, useRef, useState, type ClipboardEvent } from "react";
import { MAX_LINKS, cleanUrl, droppedLinks, extractLinks, guessFamily, isShareLink, normalize, URL_IN_TEXT, type Verdict } from "@/lib/answer";
import { FAMILIES, type Family } from "@/lib/footnotes/doors";
import GateShare from "./GateShare";

export interface Example { items: Verdict[]; family: Family; week: string; question: string; source: string; readOn: string; weeks: number; shutWeeks: number }

const NAMES = Object.entries(FAMILIES).map(([f, v]) => [f as Family, v.label] as const);
const state = (v: Verdict | undefined, f: Family) => (!v ? "unknown" : v.excluded[f] ? "skip" : v.doors[f]);
const SAY = { shut: "닫아 둔 글", open: "열린 글", unknown: "모름", skip: "자기 회사 글" } as const;

/** 붙여넣은 서식에 숨은 링크 주소를 글 뒤에 붙인다. */
function withLinks(text: string, html: string) {
  if (!html) return text;
  const hrefs = [...new DOMParser().parseFromString(html, "text/html").querySelectorAll("a[href]")].map((a) => a.getAttribute("href")!).filter((h) => /^https?:/.test(h) && !text.includes(h));
  return hrefs.length ? `${text}\n\n${[...new Set(hrefs)].join("\n")}` : text;
}

export default function AnswerGate({ examples }: { examples: Example[] }) {
  const [text, setText] = useState("");
  const [shown, setShown] = useState<{ text: string; items: Verdict[]; example: Example | null; turn: number }>({ text: "", items: examples[0].items, example: examples[0], turn: 0 });
  const sheet = useRef<HTMLElement>(null);
  const show = () => requestAnimationFrame(() => sheet.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  const [family, setFamily] = useState<Family>(examples[0].family);
  const [msg, setMsg] = useState("");

  async function judge(input: string) {
    const urls = extractLinks(input);
    const shared = (input.match(URL_IN_TEXT) ?? []).some((m) => { const u = cleanUrl(m); return !!u && isShareLink(u); });
    if (!urls.length) return setMsg(shared ? "공유 링크는 열어 보지 않아요. 대화 안의 출처를 눌러 그 글의 주소를 복사해 한 줄씩 붙여 주세요." : "글에 주소가 없어요. 답의 출처를 눌러 주소를 복사한 뒤 한 줄에 하나씩 붙여 주세요.");
    setMsg(`주소 ${urls.length}개의 robots.txt를 읽는 중이에요.`);
    try {
      const r = await fetch("/api/answer", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ urls }), signal: AbortSignal.timeout(45_000) });
      const body = await r.json();
      if (!r.ok || !Array.isArray(body?.items)) return setMsg(body?.message ?? "읽지 못했어요. 잠시 뒤 다시 눌러 주세요.");
      const guess = guessFamily(input);
      if (guess) setFamily(guess);
      setShown((p) => ({ text: input, items: body.items, example: null, turn: p.turn + 1 }));
      setMsg(shared ? "대화 공유 링크는 열지 않아 셈에서 뺐어요." : "");
      show();
    } catch { setMsg("읽지 못했어요. 잠시 뒤 다시 눌러 주세요."); }
  }
  function pick(x: Example) {
    setFamily(x.family);
    setShown((p) => ({ text: "", items: x.items, example: x, turn: p.turn + 1 }));
    setMsg("");
    show();
  }
  async function paste() {
    try {
      const t = await navigator.clipboard.readText();
      setText(t);
      await judge(t);
    } catch { setMsg("클립보드를 못 읽었어요. 아래 칸에 직접 붙여 주세요."); }
  }
  function onPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    const t = withLinks(e.clipboardData.getData("text/plain"), e.clipboardData.getData("text/html"));
    e.preventDefault();
    setText(t);
    void judge(t);
  }

  const by = new Map(shown.items.map((v) => [v.url, v]));
  const shut = shown.items.filter((v) => state(v, family) === "shut").length;
  const unknown = shown.items.filter((v) => state(v, family) === "unknown").length;
  // 글 속의 주소 자리를 덧문 조각으로 바꾼다
  const readable = normalize(shown.text).replace(/\[([^\]]*)\]\((https?:[^)\s]+)\)/g, "$1 $2");
  const parts = readable.split(new RegExp(`(${URL_IN_TEXT.source})`, "g"));
  const chip = (raw: string, key: number) => {
    const url = cleanUrl(raw);
    const v = url ? by.get(url) : undefined;
    if (!v) return <Fragment key={key}>{raw}</Fragment>;
    const s = state(v, family);
    return <a key={key} style={{ animationDelay: `${Math.min(key, 16) * (shown.example ? 120 : 60)}ms` }} className={`gchip g-${s}`} href={v.url} rel="nofollow noopener" target="_blank"><span>{shown.items.filter((x) => x.host === v.host).length > 1 ? v.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 40) : v.host}</span><b>{SAY[s]}</b></a>;
  };

  return (
    <div className="gate">
      <div className="needs-js">
        <p className="gpick-t">눌러 보세요. AI가 실제로 한 답이에요.</p>
        <div className="gpick">
          {examples.map((x) => <button key={x.family} type="button" data-testid={`gate-ex-${x.family}`} aria-pressed={shown.example === x} onClick={() => pick(x)}><b>{FAMILIES[x.family].label}</b><span>{x.question.replace(/ *추천해 줘$/, "")}</span></button>)}
        </div>
        <button type="button" className="gpaste" data-testid="gate-paste" onClick={paste}>내가 복사한 답 붙여넣기</button>
        <label className="sr" htmlFor="gate-text">AI 답이나 출처 주소</label>
        <textarea id="gate-text" rows={2} value={text} onPaste={onPaste} onChange={(e) => setText(e.target.value)} placeholder="AI 답 전체나 출처 주소를 한 줄에 하나씩" />
        {text && <button type="button" className="ghost" onClick={() => judge(text)}>이 글 검문하기</button>}
        <p role="status" className="hint">{msg}</p>
      </div>

      <section ref={sheet} className="gsheet" aria-live="polite" data-testid="gate-sheet">
        {shown.example && <p className="gtag">{shown.example.week} 주 &ldquo;{shown.example.question}&rdquo;에 {FAMILIES[shown.example.family].label}{shown.example.family === "google" ? "이" : "가"} 단 각주. <a href={shown.example.source} rel="noopener">GenRank.com 원문</a></p>}
        <fieldset className="gwho needs-js">
          <legend>어느 AI의 답으로 볼까요</legend>
          {NAMES.map(([f, name]) => <label key={f}><input type="radio" name="gwho" checked={family === f} onChange={() => setFamily(f)} /><span>{name}</span></label>)}
        </fieldset>
        <p className="gsum">출처 {shown.items.length}곳 중 <b>{shut}곳</b>은 {FAMILIES[family].label}의 검색 봇에게 오지 말라고 적어 둔 글이에요.{unknown > 0 && ` ${unknown}곳은 확인하지 못했어요.`}{!shown.example && droppedLinks(shown.text) > 0 && ` 앞의 ${MAX_LINKS}곳만 읽었어요.`}</p>
        <div className="gtext" key={shown.turn}>{shown.example ? shown.items.map((v, i) => chip(v.url, i)) : parts.map((p, i) => (i % 2 ? chip(p, i) : <Fragment key={i}>{p}</Fragment>))}</div>
        <GateShare states={shown.items.map((v) => state(v, family))} ai={FAMILIES[family].label} week={shown.example?.week} />
        <p className="tap"><a href="/check">내 사이트도 닫혀 있는지 점검하기</a></p>
        {shown.example && family === shown.example.family && <p className="gweeks">저장한 {shown.example.weeks}주 가운데 <b>{shown.example.shutWeeks}주</b>에 이 질문의 {FAMILIES[family].label} 답에 닫아 둔 글이 있었어요.</p>}
        <p className="hint">{shown.example ? `robots.txt는 ${shown.example.readOn}에 읽었어요.` : "robots.txt는 방금 읽었어요."} 그 AI가 글을 읽었다는 뜻도, 위반이라는 뜻도 아니에요.</p>
      </section>
    </div>
  );
}
