import Link from "next/link";
import { getIssues } from "@/lib/footnotes/weeks-data";
import { GENRANK_ORIGIN } from "@/lib/genrank";

/** 처음 온 사람에게 이번 주 명부가 지난주와 무엇이 다른지 한 줄로 알려 준다. */
export default function WeekLine() {
  const last = getIssues().list.at(-1);
  if (!last?.diff) return null;
  const { week, diff } = last;
  return (
    <p className="weekline" data-testid="week-line">
      지난주와 견주면 막았는데 실린 글 {diff.fresh.length}쪽이 새로 올랐고 {diff.gone.length}쪽이 빠졌어요.{" "}
      <Link href={`/footnotes/week/${week.week}`}>이번 주 명부</Link> <small><a href={GENRANK_ORIGIN} rel="noopener">GenRank.com</a> {week.week} 주</small>
    </p>
  );
}
