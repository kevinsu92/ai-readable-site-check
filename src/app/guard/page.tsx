import type { Metadata } from "next";
import Link from "next/link";
import raw from "../../../data/derived/door-weeks.json";
import GuardGame from "@/components/GuardGame";
import { Crumbs } from "@/components/ui";
import { monthDay } from "@/lib/date";
import { guests } from "@/lib/footnotes/guard";
import type { Week } from "@/lib/footnotes/weekly";
import { genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import { pageMeta } from "@/lib/page-meta";

export const metadata: Metadata = pageMeta("/guard");

const last = raw.weeks[raw.weeks.length - 1] as unknown as Week;
const list = guests(last);
const week = monthDay(last.week);

export default function GuardPage() {
  return (
    <>
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "하루 문지기" }]} />
      <h1>오늘은 내가 <span className="nw">AI 봇의 문지기</span></h1>
      <p>사이트 문 앞에 AI 봇이 찾아와요. <b>문에 적힌 규칙을 읽고 들일지 돌려보낼지 정하세요.</b> 규칙은 모두 실제 사이트의 robots.txt예요.</p>
      {list.length ? <GuardGame guests={list} week={week} /> : <p>{week} 주에는 막은 글을 각주로 단 답이 없어 문지기가 쉬어요.</p>}
      {list.length > 0 && <details className="src-fold" data-testid="guard-answer">
        <summary>놀이 없이 규칙 {list.length}개 읽기</summary>
        <ol className="gd-list">{list.map((g, i) => (
          <li key={i}><pre className="ex-rule">{g.sign}</pre><p>{g.bot}: <b>{g.answer === "out" ? "돌려보내기" : "들여보내기"}</b>. {g.why}{g.slug && <> 그런데 이 글은 {week} 주 {g.ai} 답에 출처로 달려 있었어요. <a href={genrankQuestionUrl(g.slug)} rel="noopener">GenRank.com 원문</a></>}</p></li>
        ))}</ol>
      </details>}
      <p className="tap"><Link href="/footnotes" prefetch={false}>막은 글이 달린 답 모두 보기</Link></p>
      <p className="hint">{week} 주 각주에서 골랐고 사이트 이름은 적지 않았어요. robots.txt에서 해당하는 줄만 옮겼어요. 규칙은 {monthDay(raw.robotsReadOn)}에 읽었어요. 출처: <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a></p>
    </>
  );
}
