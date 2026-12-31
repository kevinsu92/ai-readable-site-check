import { monthDay as day } from "@/lib/date";
import { domainToUnicode } from "node:url";
import { aiName } from "@/lib/ai-name";
import type { Metadata } from "next";
import raw from "../../../data/derived/lost.json";
import { Crumbs, JsonLd } from "@/components/ui";
import { genrankQuestionUrl, genrankSourcesUrl, SITE_URL, GENRANK_ORIGIN } from "@/lib/genrank";
import { lostFor, readable, type Lost, type LostItem } from "@/lib/footnotes/lost";
import { pageMeta, PAGES } from "@/lib/page-meta";

export const metadata: Metadata = pageMeta("/lost");

const l = raw as unknown as Lost;
/** 처음 보이는 목록: 질문마다 여러 AI 가 함께 달았던 글 하나 */
const shelf = [...new Map(l.items.filter(readable).reverse().map((i) => [i.slug, i])).values()].reverse();

const DOORS = [["Claude", "C"], ["GPT", "G"], ["구글", "구"], ["네이버", "네"]] as const;

function Item({ i }: { i: LostItem }) {
  return (
    <li className="lost-item">
      {(i.open || i.shut) && (
        <span className="lost-panes" aria-hidden="true">{DOORS.map(([name, short]) => <i key={name} data-shut={i.shut?.includes(name) || undefined}><b>{short}</b></i>)}</span>
      )}
      <b>{readable(i) ? i.title : "제목이 없는 글"}</b> <span className="hint">({i.host})</span>
      <br />마지막으로 본 곳: {i.models.map(aiName).join(", ")}의 <a href={genrankQuestionUrl(i.slug)} rel="noopener">&ldquo;{i.question}&rdquo;</a> 답, <span className="nw">{day(l.prevWeek)} 주</span>
      {i.open && <><br />문: 네 곳 다 열려 있었어요</>}
      {i.shut && <><br />문: {i.shut.join(", ")} 검색 봇에게 닫는 줄이 있었어요</>}
    </li>
  );
}

export default async function LostPage({ searchParams }: { searchParams: Promise<{ site?: string | string[]; exact?: string }> }) {
  const { site: q, exact } = await searchParams;
  const site = ((Array.isArray(q) ? q[0] : q) ?? "").slice(0, 200);
  const mine = site ? lostFor(l.items, site, exact === "1") : null;
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: PAGES["/lost"].title, description: PAGES["/lost"].description, inLanguage: "ko", url: `${SITE_URL}/lost`, isBasedOn: GENRANK_ORIGIN }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "분실물 보관소" }]} />
      <h1>AI 각주에서 한 주 만에 빠진 글을 맡아 두고 있어요</h1>
      <p>{day(l.prevWeek)} 주에 달렸던 글 {l.total.toLocaleString("ko-KR")}개 중 <b>{l.gone.toLocaleString("ko-KR")}개</b>는 {day(l.week)} 주 같은 질문의 답에 없었어요.</p>
      <p>robots.txt 문을 네 곳 다 열어 둔 글도 {l.openTotal}개 중 <b>{l.openGone}개</b>가 빠졌어요.</p>
      <p className="hint">글이 지워졌다는 뜻은 아니에요. 그 질문의 답에 다시 달리지 않았다는 뜻이에요. 한 주에 한 번 잰 값이라 왜 빠졌는지는 몰라요. 문 상태는 {day(l.robotsReadOn)}에 읽은 robots.txt이고, 모르는 것은 적지 않았어요. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>
      <form className="checkform" action="/lost#mine" method="get">
        <label htmlFor="site">내 사이트 주소</label>
        <div className="row">
          <input id="site" name="site" defaultValue={site} placeholder="myshop.co.kr" inputMode="url" autoComplete="off" />
          <button type="submit">내 글 찾기</button>
        </div>
      </form>
      {site && (
        <section id="mine" aria-labelledby="mine-h">
          <h2 id="mine-h">{mine ? `${domainToUnicode(mine.host)}에서 맡아 둔 글 ${mine.items.length}개` : "주소를 다시 확인해 주세요"}</h2>
          {mine && (mine.items.length
            ? <ul className="lost-list">{mine.items.map((i) => <Item key={`${i.slug} ${i.host} ${i.title}`} i={i} />)}</ul>
            : <p role="status">이 주소의 글은 빠진 목록에 없어요. 지난주에 각주가 아니었을 수도 있어요.</p>)}
        </section>
      )}
      <section aria-labelledby="shelf-h">
        <h2 id="shelf-h">보관 중인 글</h2>
        <ul className="lost-list">{shelf.slice(0, 5).map((i) => <Item key={i.slug} i={i} />)}</ul>
        <details>
          <summary>다른 질문의 글 {shelf.length - 5}개 더 보기</summary>
          <ul className="lost-list">{shelf.slice(5).map((i) => <Item key={i.slug} i={i} />)}</ul>
        </details>
      </section>
    </>
  );
}
