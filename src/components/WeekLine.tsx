import Link from "next/link";
import building from "../../data/derived/building.json";
import { getIssues } from "@/lib/footnotes/weeks-data";
import { GENRANK_ORIGIN } from "@/lib/genrank";

/** 처음 온 사람에게 다시 오면 보이는 것과, 이번 주 명부가 지난주와 무엇이 다른지 알려 준다. */
export default function WeekLine() {
  const last = getIssues().list.at(-1);
  const r = building.retention;
  // 다시 올 이유는 서버 HTML 에 둔다(지난 기록 카드는 브라우저에서만 그려진다).
  const back = <p className="weekline" data-testid="come-back">다시 오면 지난번과 비교해 드려요. 달력 알림도 있어요. 이번 주 각주 가운데 일주일 전 같은 AI의 같은 질문에도 있던 것은 {Math.round((r.kept / r.total) * 100)}%였어요.</p>;
  if (!last?.diff) return back;
  const { week, diff } = last;
  return (
    <>
    {back}
    <p className="weekline" data-testid="week-line">
      지난주보다 새로 {diff.fresh.length}쪽, 빠진 곳 {diff.gone.length}쪽.{" "}
      <Link href={`/footnotes/week/${week.week}`}>이번 주 명부</Link> <small><a href={GENRANK_ORIGIN} rel="noopener">GenRank.com</a> {week.week} 주</small>
    </p>
    </>
  );
}
