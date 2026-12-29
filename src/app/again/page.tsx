import type { Metadata } from "next";
import Link from "next/link";
import { Crumbs, JsonLd } from "@/components/ui";
import { shortName } from "@/components/FootnoteMarks";
import { pageMeta, PAGES } from "@/lib/page-meta";
import WeekWindows from "@/components/WeekWindows";
import { again, seatRows, shutStayed, RUN } from "@/lib/footnotes/again";
import { getIssues } from "@/lib/footnotes/weeks-data";
import { genrankQuestionUrl, genrankSourcesUrl, SITE_URL, GENRANK_ORIGIN } from "@/lib/genrank";
import { monthDay } from "@/lib/date";

export const metadata: Metadata = pageMeta("/again");

export default function AgainPage() {
  const { list, robotsReadOn } = getIssues();
  const { seats, ever } = again(list.map((i) => i.week));
  const latest = list.at(-1)?.week.week;
  const all = seatRows(list.map((i) => i.week));
  const stayed = shutStayed(list.map((i) => i.week));
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: PAGES["/again"].title, description: PAGES["/again"].description, inLanguage: "ko", url: `${SITE_URL}/again`, isBasedOn: GENRANK_ORIGIN }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { href: "/footnotes", label: "AI 출입 명부" }, { label: "또 그 자리" }]} />
      <h1>또 그 자리에 막은 글</h1>
      <p className="who">블로그나 쇼핑몰 홈페이지 배포 전날이라면, 내 사이트가 아래에 있는지 찾아보세요.</p>
      {seats.length === 0 || !latest ? <p>지금은 {RUN}주 이상 이어진 곳이 없어요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a></p> : (
        <>
          <p className="door-num">같은 질문의 같은 AI 답 <b>{seats.length}개</b>에 {RUN}주 이상 이어서, 그 AI의 검색 봇을 막아 둔 글이 각주로 달렸어요. <a href={genrankSourcesUrl()} rel="noopener" className="nw">GenRank.com 원문</a></p>
          <p className="hint">글은 주마다 달라질 수 있어요. 막은 글을 단 적 있는 질문과 AI의 짝은 {ever}곳이고 {monthDay(latest)} 주까지 이어진 것만 펴 놓았어요. 읽었다는 뜻이나 위반이라는 뜻은 아니에요. 이번 주에 막고도 실린 글 전부는 <Link href="/footnotes">막았는데 실림</Link>에 있어요.</p>
          {seats.map((s) => (
            <section key={`${s.slug}|${s.modelId}`} className="again">
              <h2>{s.text}</h2>
              <p>{shortName(s.modelId).replace("\n", " ")}, {s.weeks.length}주째. <a href={genrankQuestionUrl(s.slug)} rel="noopener">GenRank.com 이 질문</a></p>
              <ol aria-label="주마다 달린 막은 글 수">
                {s.weeks.map((w) => <li key={w.week}><span>{monthDay(w.week)}</span><b style={{ height: 24 + 14 * Math.min(w.cases.length, 8) }}>{w.cases.length}개</b></li>)}
              </ol>
              <details className="src-fold">
                <summary>주마다 어떤 글이었는지</summary>
                <ul>{s.weeks.flatMap((w) => w.cases.map((c) => <li key={`${w.week}|${c.url}`}>{monthDay(w.week)} 주 <a href={c.url} rel="nofollow noopener">{c.domain}</a></li>))}</ul>
              </details>
            </section>
          ))}
          <WeekWindows weeks={all.weeks} rows={all.rows} />
          {stayed.total > 0 && <p data-testid="shut-stayed">{`막은 글을 단 각주 ${stayed.total}건 가운데 다음 주에도 같은 질문, 같은 AI 답에 같은 주소가 달린 것은 ${stayed.stayed}건이에요. `}수가 적어서 다른 각주보다 덜 남는다고는 말하지 않아요. <Link href="/about#forecast">전체 각주의 예보 장부</Link></p>}
          <p className="hint">지난 주 답도 {monthDay(robotsReadOn)}에 읽은 robots.txt와 맞춰 봤어요. 그 주에도 막혀 있었는지는 몰라요. <Link href="/footnotes">출입 명부</Link></p>
        </>
      )}
    </>
  );
}
