"use client";
import Link from "next/link";
import { useState } from "react";
import ShareImage from "./ShareImage";
import { genrankQuestionUrl } from "@/lib/genrank";
import type { FamilyCount, Ticket as T } from "@/lib/footnotes/ticket";

const TOPIC: Record<string, string> = { Claude: "Claude에게", GPT: "GPT에게", 구글: "구글에게", 네이버: "네이버에게" };
const stampText = (shut: boolean) => (shut ? "막았는데 실림" : "열려 있음");

/** 홈의 검표. 질문 하나의 각주에 도장을 차례로 찍고, 도장을 누르면 근거가 펴진다. JS 가 없으면 도장이 찍힌 채로 보인다. */
export default function Ticket({ t, counts, total, withShut }: { t: T; counts: FamilyCount[]; total: number; withShut: number }) {
  const [round, setRound] = useState(0);
  return (
    <section className="ticket" data-testid="ticket" data-stamped={round ? "" : undefined} aria-labelledby="tk-q">
      <p className="tk-kicker">{TOPIC[t.who]} 이렇게 물었어요</p>
      <h3 id="tk-q">&ldquo;{t.question}&rdquo;</h3>
      <button type="button" className="tk-go needs-js" data-testid="stamp-go" onClick={() => setRound(round + 1)}>{round ? "다시 찍기" : "각주 검표하기"}</button>
      <ol className="tk-stubs" key={round}>
        {t.stubs.map((s, i) => (
          <li key={s.n}>
            <details>
              <summary>
                <span className="tk-n">각주 {s.n}</span>
                <span className="tk-label">{s.label}</span>
                <span className={`tk-stamp ${s.shut ? "tk-shut" : "tk-open"}`} style={{ animationDelay: `${i * 0.45}s` }}>{stampText(s.shut)}</span>
              </summary>
              <div className="tk-why">
                {s.rule ? <pre>{s.rule}</pre> : <p>{t.who}를 막는 줄 없음</p>}
                <p><a href={genrankQuestionUrl(t.slug)} rel="noopener">GenRank.com 이 질문</a></p>
              </div>
            </details>
          </li>
        ))}
      </ol>
      <p className="tk-share">
        <ShareImage name="footnote-check" card={{
          kicker: `AI 각주 검표, ${t.who} 답`, title: `“${t.question}”`,
          rows: t.stubs.map((s) => ({ label: `각주 ${s.n}`, mark: stampText(s.shut), alert: s.shut })),
          foot: ["AI가 규칙을 어겼다는 뜻은 아니에요.", `${t.week} 주 답변, 출처 GenRank.com`],
        }} />
      </p>
      <p className="tk-find" data-testid="findline">AI 답 {total}개 중 <b>{withShut}개</b>가 막힌 글을 각주로 달았어요.</p>
      <dl className="tk-fam">
        {counts.map((c) => <div key={c.family}><dt>{c.label}</dt><dd>{c.answers}개 중 <b>{c.withShut}개</b></dd></div>)}
      </dl>
      <p className="tk-note">어겼다는 뜻은 아니에요. <Link href={`/footnotes/${t.slug}`}>사이트 이름 보기</Link>, {t.week} 주</p>
    </section>
  );
}
