import type { Metadata } from "next";
import { domainToUnicode } from "node:url";
import raw from "../../../data/derived/same.json";
import { Crumbs } from "@/components/ui";
import { aiName } from "@/lib/ai-name";
import { monthDay } from "@/lib/date";
import { sameFor, spread, titled, type Same, type SameItem } from "@/lib/footnotes/picks";
import { genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import { pageMeta } from "@/lib/page-meta";

export const metadata: Metadata = pageMeta("/same");

const s = raw as Same;
const shown = spread(s.items);

function Card({ i }: { i: SameItem }) {
  return (
    <li className="sm">
      <p className="sm-q"><a href={genrankQuestionUrl(i.slug)} rel="noopener">&ldquo;{i.question}&rdquo;</a></p>
      <p className="sm-t"><a href={i.url} rel="nofollow noopener">{titled(i) ? i.title : `${i.host}의 글`}</a></p>
      <div className="sm-env">
        {i.picks.map((p) => <details key={p.ai}><summary>{aiName(p.ai)}</summary><p>{p.name}</p></details>)}
      </div>
    </li>
  );
}

export default async function SamePage({ searchParams }: { searchParams: Promise<{ site?: string | string[] }> }) {
  const q = (await searchParams).site;
  const site = ((Array.isArray(q) ? q[0] : q) ?? "").slice(0, 200);
  const mine = site ? sameFor(s.items, site) : null;
  return (
    <>
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "같은 글, 다른 1위" }]} />
      <h1>같은 글을 각주로 달고도 1위는 갈렸어요</h1>
      <p>{monthDay(s.week)} 주에 같은 질문에서 AI 둘 이상이 같은 글을 각주로 단 {s.articles}번 중 <b>{s.split}번</b>은 맨 앞에 부른 이름이 서로 달랐어요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a></p>
      <p><b>글 아래의 칸을 하나씩 열어 보세요.</b> 그 글을 각주로 단 AI가 맨 앞에 부른 이름이 나와요.</p>
      <ul className="sm-list">{shown.slice(0, 3).map((i) => <Card key={i.slug} i={i} />)}</ul>
      <details className="src-fold">
        <summary>1위가 갈린 다른 질문 {shown.length - 3}개</summary>
        <ul className="sm-list">{shown.slice(3).map((i) => <Card key={i.slug} i={i} />)}</ul>
      </details>
      <form className="checkform" action="/same#mine" method="get">
        <label htmlFor="site">내 글을 함께 단 AI들은 누구를 1위로 불렀을까요</label>
        <div className="row">
          <input id="site" name="site" defaultValue={site} placeholder="myshop.co.kr" inputMode="url" autoComplete="off" />
          <button type="submit">내 글 찾기</button>
        </div>
      </form>
      {site && (
        <section id="mine" aria-labelledby="mine-h">
          <h2 id="mine-h">{mine ? `${domainToUnicode(mine.host)}의 글 ${mine.items.length}개` : "주소를 다시 확인해 주세요"}</h2>
          {mine && (mine.items.length
            ? <ul className="sm-list">{mine.items.map((i) => <Card key={`${i.slug} ${i.url}`} i={i} />)}</ul>
            : <p role="status">AI 둘 이상이 함께 단 글에는 이 주소가 없어요. AI 하나만 단 글은 여기에 없어요.</p>)}
        </section>
      )}
      <p className="hint">그 글만 읽고 골랐다는 뜻은 아니에요. 답마다 다른 각주도 함께 달려요. 맨 앞에 부른 이름은 GenRank가 답에서 뽑아 1위로 적은 것이고, 같은 회사의 다른 제품은 다른 이름으로 셌어요. 어느 곳이 더 좋다는 뜻도 아니에요.</p>
    </>
  );
}
