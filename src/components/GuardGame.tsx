"use client";
import { useRef, useState } from "react";
import type { Guest } from "@/lib/footnotes/guard";
import { genrankQuestionUrl } from "@/lib/genrank";

// 규칙을 읽고 들일지 돌려보낼지 고른다. 고른 것은 화면에만 있고 보내거나 저장하지 않는다.
export default function GuardGame({ guests, week }: { guests: Guest[]; week: string }) {
  const [picks, setPicks] = useState<("in" | "out")[]>([]);
  const [asked, setAsked] = useState(true); // 지금 손님에게 아직 답하지 않음
  const top = useRef<HTMLDivElement>(null);
  const i = asked ? picks.length : picks.length - 1;
  const end = asked && picks.length === guests.length;
  const g = guests[Math.min(i, guests.length - 1)];
  const last = picks[picks.length - 1];
  const right = picks.filter((p, k) => p === guests[k].answer).length;
  const sent = guests.filter((x) => x.answer === "out");
  const go = () => { setAsked(true); top.current?.scrollIntoView({ block: "nearest" }); };
  return (
    <div className="gd needs-js" ref={top} data-testid="guard">
      <ol className="gd-row" aria-label={`손님 ${guests.length}명 중 ${picks.length}명에게 답했어요`}>{guests.map((_, k) => <li key={k} className={picks[k] ? `gd-${picks[k]}` : k === i && !end ? "gd-now" : undefined} />)}</ol>
      {end ? (
        <div className="gd-end" role="status">
          <h2>{guests.length}명 중 {right}명을 규칙대로 대했어요</h2>
          <p className="gd-twist">규칙대로면 돌려보냈을 손님은 {sent.length}명이에요. <b>그 글 {sent.length}개가 모두 그 AI의 답에 출처로 달려 있었어요.</b></p>
          <ul>{sent.map((x) => <li key={x.slug}>{x.ai}가 답한 &ldquo;{x.question}&rdquo; <a href={genrankQuestionUrl(x.slug!)} rel="noopener">GenRank.com 원문, {week} 주</a></li>)}</ul>
          <p className="hint">봇이 문을 지나갔다는 뜻은 아니에요. 다른 곳에서 글을 알게 됐을 수 있고 까닭은 몰라요.</p>
          <form className="checkform" action="/check" method="get">
            <label htmlFor="gd-dom">내 문에는 뭐라고 적혀 있을까요</label>
            <div className="row"><input id="gd-dom" name="domain" placeholder="내 사이트 주소" inputMode="url" autoComplete="off" /><button type="submit">확인</button></div>
          </form>
          <button type="button" className="ghost" onClick={() => { setPicks([]); setAsked(true); }}>처음부터 다시</button>
        </div>
      ) : (
        <>
          <div className={`gd-gate${asked ? "" : g.answer === "out" ? " gd-shut" : " gd-lit"}`}>
            <p className="gd-sign"><small>문에 적힌 규칙</small><code>{g.sign}</code></p>
            <div className="gd-door" aria-hidden="true"><i /></div>
            <p className="gd-guest"><small>손님 {i + 1}</small><b>{g.bot}</b><span>{g.ai}의 검색 봇이에요. {g.path} 글을 보러 왔어요.</span></p>
          </div>
          {asked ? (
            <div className="gd-btns">
              <button type="button" className="ghost" data-testid="guard-out" onClick={() => { setPicks([...picks, "out"]); setAsked(false); }}>돌려보내기</button>
              <button type="button" className="ghost" data-testid="guard-in" onClick={() => { setPicks([...picks, "in"]); setAsked(false); }}>들여보내기</button>
            </div>
          ) : (
            <div role="status" className="gd-why">
              <p><b>{last === g.answer ? "규칙대로예요." : g.answer === "out" ? "규칙은 돌려보내라고 해요." : "규칙은 막지 않았어요."}</b> {g.why}</p>
              <button type="button" data-testid="guard-next" onClick={go}>{picks.length === guests.length ? "하루 마치기" : "다음 손님"}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
