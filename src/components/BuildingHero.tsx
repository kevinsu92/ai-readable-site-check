import Link from "next/link";
import raw from "../../data/derived/building.json";
import FootnoteBuilding from "./FootnoteBuilding";
import { view } from "@/lib/footnotes/building-view";
import type { Building } from "@/lib/footnotes/building";
import { GENRANK_ORIGIN } from "@/lib/genrank";

const b = raw as unknown as Building;
const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일`;

/** 홈 첫 화면의 제목과 수치 문장. 서버 HTML 에 글로 적는다. */
export function BuildingTitle() {
  return (
    <>
      <h1>내 사이트에 AI가 들어올 수 있을까요?</h1>
      <p className="bld-lead" data-testid="findline"><b>{b.anyShut}쪽</b> AI 각주 글 가운데 검색 봇에게 닫힌 곳</p>
    </>
  );
}

export default function BuildingHero() {
  return (
    <div className="bldwrap">
      <FootnoteBuilding v={view(b)} shut={b.shut} anyShut={b.anyShut} total={b.total} />
      <p className="bld-note">각주를 검색 봇 규칙에 대 본 값이에요. AI가 막힌 글을 읽었다는 뜻은 아니에요. <Link href="/footnotes">답한 AI 기준 검표</Link>도 있어요. 구글, 네이버, 유튜브, 레딧 글은 뺐고 {b.unknown}쪽은 판정 못 했어요. {day(b.week)} 주, <a href={GENRANK_ORIGIN} rel="noopener">GenRank.com</a></p>
    </div>
  );
}
