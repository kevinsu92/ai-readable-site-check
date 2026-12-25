import Link from "next/link";
import raw from "../../data/derived/building.json";
import FootnoteBuilding from "./FootnoteBuilding";
import { view } from "@/lib/footnotes/building-view";
import { getFootnotes } from "@/lib/footnotes/data";
import { ticket } from "@/lib/footnotes/ticket";
import type { Building } from "@/lib/footnotes/building";
import { GENRANK_ORIGIN } from "@/lib/genrank";

const b = raw as unknown as Building;
const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일`;

/** 홈 첫 화면의 제목과 수치 문장. 서버 HTML 에 글로 적는다. */
export function BuildingTitle() {
  const s = b.shut;
  return (
    <>
      <h1>내 사이트에 AI가 들어올 수 있을까요?</h1>
      <p className="bld-lead" data-testid="findline">AI가 각주로 든 글 {b.total}쪽이 창 하나씩이에요. robots.txt가 검색 봇에게 닫은 창은 구글 {s.google}, 네이버 {s.naver}, GPT {s.gpt}, Claude <b>{s.claude}</b>개예요.</p>
    </>
  );
}

export default function BuildingHero() {
  const d = getFootnotes();
  const t = d && ticket(d);
  return (
    <>
      <FootnoteBuilding v={view(b)} shut={b.shut} />
      {t && <p className="bld-quiz"><Link href="/footnotes">한 문제. {t.who} 답의 각주 {t.stubs.length}개 중 {t.who} 검색 봇을 막은 곳은 몇 번일까요?</Link></p>}
      <p className="bld-note">어느 AI가 실었든 모든 각주를 그 검색 봇의 robots.txt 규칙에 대 본 값이에요. AI가 막힌 글을 읽었다는 뜻은 아니고, <Link href="/footnotes">답한 AI만 따진 검표</Link>와 다른 계산이에요. 구글, 네이버, 유튜브, 레딧 글은 뺐고 {b.unknown}쪽은 판정하지 못했어요. 닫힌 {b.anyShut}쪽 중 {b.topThree}쪽이 세 사이트에 몰려 있어요. {day(b.week)} 주, <a href={GENRANK_ORIGIN} rel="noopener">GenRank.com</a></p>
    </>
  );
}
