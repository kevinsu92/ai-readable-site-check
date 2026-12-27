import Link from "next/link";
import weeks from "../../data/derived/door-weeks.json";
import WeekGuess from "./WeekGuess";
import { genrankSourcesUrl } from "@/lib/genrank";
import { getIssues } from "@/lib/footnotes/weeks-data";

/** 처음 온 사람에게 다시 오면 보이는 것과, 이번 주 명부가 지난주와 무엇이 다른지 알려 준다. */
export default function WeekLine() {
  const last = getIssues().list.at(-1);
  // 다시 올 이유는 서버 HTML 에 둔다(지난 기록 카드는 브라우저에서만 그려진다).
  const back = (
    <>
      <WeekGuess weeks={weeks.weeks.slice(-4).map((w) => ({ week: w.week, n: w.answersWithShut, answers: w.answers }))} />
      <p className="weekline" data-testid="come-back">다시 오면 지난번과 비교해 드려요. 주소를 점검하면 매주 결과를 받는 달력을 구독할 수 있어요.</p>
    </>
  );
  if (!last?.diff) return back;
  const { week, diff } = last;
  return (
    <>
    {back}
    <p className="weekline" data-testid="week-line">
      명부는 새로 {diff.fresh.length}쪽, 빠진 {diff.gone.length}쪽이에요.{" "}
      <Link href={`/footnotes/week/${week.week}`}>{Number(week.week.slice(5, 7))}월 {Number(week.week.slice(8, 10))}일 주 비교</Link>, <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a>
    </p>
    </>
  );
}
