import Link from "next/link";
import { getFootnotes } from "@/lib/footnotes/data";
import { homeCase } from "@/lib/footnotes/ledger";
import { summarize } from "@/lib/footnotes/summary";
import { GENRANK_ORIGIN, genrankCategoryUrl, genrankQuestionUrl } from "@/lib/genrank";

const particle: Record<string, string> = { Claude: "Claude가", GPT: "GPT가", 구글: "구글이", 네이버: "네이버가" };

/** 홈 첫 화면의 문. 입력창이 바로 아래에 오므로 낮게 만든다. */
export default function DoorHero() {
  const c = homeCase(getFootnotes());
  return (
    <div className="door">
      <div className="door-in">
        <h1>내 사이트에 AI가 들어올 수 있을까요?</h1>
        {c && <p className="door-say">&ldquo;<em>들어오지 마세요</em>&rdquo;라고 적힌 글이<br />AI의 각주에 있었어요</p>}
      </div>
      <span className="knob" aria-hidden="true" />
    </div>
  );
}

/** 문에 적은 말의 근거가 되는 각주 쪽지. 쪽지에는 도메인을 쓰지 않는다. */
export function DoorFinding() {
  const d = getFootnotes();
  const c = homeCase(d);
  const s = summarize(d.sheets);
  return (
    <>
      {c && (
        <>
          <div className="slip">
            <span className="seal" aria-hidden="true">막았는데<br />실림</span>
            <small>{particle[c.who]} <a href={genrankCategoryUrl(c.categoryKey)} rel="noopener">{c.categoryName}</a> <a href={genrankQuestionUrl(c.slug)} rel="noopener">질문</a>에 단 각주<span className="sr">, 막았는데 실림</span></small>
            <b>{c.label}</b>
            <pre>{c.rule}</pre>
            {c.allowed.length > 0 && <small data-testid="slip-allowed">{c.allowed.slice(0, 2).join(", ")}{c.allowed.length > 2 ? ` 등 ${c.allowed.length}종` : ""}은 따로 허용해요</small>}
          </div>
          <p className="slip-note">robots.txt 원문이에요. AI가 규칙을 어겼다는 뜻은 아니에요.</p>
          <p className="door-num" data-testid="findline">AI 답 {s.answers}개 중 <b>{s.answersWithShut}개</b>가 이런 글을 달았어요. <Link href="/footnotes" style={{ whiteSpace: "nowrap" }}>AI 출입 명부</Link> <small>{d.weekStart} 주 답변, <a href={GENRANK_ORIGIN} rel="noopener">출처: GenRank.com</a></small></p>
        </>
      )}
    </>
  );
}
