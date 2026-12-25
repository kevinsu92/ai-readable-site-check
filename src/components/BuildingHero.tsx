import Link from "next/link";
import raw from "../../data/derived/building.json";
import doorWeeks from "../../data/derived/door-weeks.json";
import FootnoteBuilding from "./FootnoteBuilding";
import { view } from "@/lib/footnotes/building-view";
import type { Building } from "@/lib/footnotes/building";
import { GENRANK_ORIGIN, genrankQuestionUrl } from "@/lib/genrank";

const b = raw as unknown as Building;
const last = doorWeeks.weeks[doorWeeks.weeks.length - 1];
const day = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일`;
/** 첫 화면에 보일 실제 사례 하나: 가장 최근 주에 Claude 가 Claude 에게 닫힌 글을 각주로 단 첫 질문. 사이트 이름은 적지 않는다. */
const example = last.cases.find((c) => c.modelId.startsWith("anthropic/") && c.doors.claude === "shut");
/** 닫힌 창 가운데 앞 주에는 각주가 아니던 글 */
const fresh = b.floors.flatMap((f) => f.windows).filter((w) => w.shut && !w.prev).length;

/** 홈 첫 화면의 제목과 수치 문장. 서버 HTML 에 글로 적는다. */
export function BuildingTitle() {
  return (
    <>
      <h1>내 사이트에 AI가 들어올 수 있을까요?</h1>
      <p className="bld-lead" data-testid="findline"><b>{last.answersWithShut}개</b><span>{day(last.week)} 주 AI 답 {last.answers}개 중 그 AI에게 막아 둔 글을 <Link href="/footnotes">각주로 단 답</Link>. <a href="#week-guess">다음 주는?</a></span></p>
      {example && <p className="bld-case" data-testid="example-case"><a href={genrankQuestionUrl(example.slug)} rel="noopener">&ldquo;{example.text}&rdquo;</a>라고 물었더니 Claude는 Claude에게 오지 말라고 적어 둔 글을 각주로 달았어요. <Link href="/footnotes">그 줄 보기</Link></p>}
    </>
  );
}

export default function BuildingHero() {
  return (
    <div className="bldwrap">
      <FootnoteBuilding v={view(b)} shut={b.shut} anyShut={b.anyShut} total={b.total} before={doorWeeks.weeks[doorWeeks.weeks.length - 2].week} />
      <p className="bld-fresh" data-testid="fresh">닫힌 창 {b.anyShut}개 중 <b>{fresh}개</b>는 지난주에 없던 글이에요.</p>
      <p className="bld-note">각주를 검색 봇 규칙에 대 본 값이에요. AI가 막힌 글을 읽었다는 뜻은 아니에요. 구글, 네이버, 유튜브, 레딧 글은 뺐고 {b.unknown}쪽은 판정 못 했어요. {day(b.week)} 주, <a href={GENRANK_ORIGIN} rel="noopener">GenRank.com</a></p>
    </div>
  );
}
