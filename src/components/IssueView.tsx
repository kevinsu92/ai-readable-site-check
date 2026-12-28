import EmptyState from "@/components/EmptyState";
import Link from "next/link";
import FourDoors from "./FourDoors";
import { shortName } from "./FootnoteMarks";
import { genrankQuestionUrl } from "@/lib/genrank";
import type { Issue, Page } from "@/lib/footnotes/weekly";

export const WEEK_NOTE = (readOn: string) => `AI의 답은 물을 때마다 달라져요. 그래서 각주가 새로 실리거나 빠졌다고 모두 뜻있는 변화는 아니에요. robots.txt는 ${Number(readOn.slice(5, 7))}월 ${Number(readOn.slice(8, 10))}일에 마지막으로 읽었어요. 앞선 주의 robots.txt가 지금과 같았는지는 확인하지 않았어요.`;
export const weekLabel = (w: string) => `${Number(w.slice(5, 7))}월 ${Number(w.slice(8, 10))}일 주`;

function Pages({ pages, gone = false }: { pages: Page[]; gone?: boolean }) {
  return (
    !pages.length ? <EmptyState id="week-group" /> :
    <ol className="fn-rows">
      {pages.map((p) => (
        <li key={p.url}>
          <a href={p.url} rel="nofollow noopener"><b>{p.domain}</b></a>
          <p>
            {p.modelIds.map((m) => shortName(m).replace("\n", " ")).join(", ")}의 &lsquo;<Link href={`/footnotes/${p.slug}`}>{p.text}</Link>&rsquo; 답{gone ? "에 지난주에는 실렸어요." : "에 실렸어요."}
            {!gone && p.streak > 1 ? ` ${p.streak}주째예요.` : ""}{" "}
            <a href={genrankQuestionUrl(p.slug)} rel="noopener">GenRank.com 원문</a>
          </p>
          <FourDoors doors={p.doors} />
        </li>
      ))}
    </ol>
  );
}

export default function IssueView({ issue }: { issue: Issue }) {
  const d = issue.diff;
  if (!d) return <p>비교할 앞 주가 없는 첫 호예요. 이 주에는 막았는데 실린 글이 {issue.pages}쪽이었어요.</p>;
  return (
    <>
      {([["새로 실림", d.fresh, false], ["이어짐", d.kept, false], ["빠짐", d.gone, true]] as const).map(([title, pages, gone]) => (
        <details key={title} open={title === "새로 실림"}>
          <summary>{title} {pages.length}쪽</summary>
          <Pages pages={pages} gone={gone} />
        </details>
      ))}
    </>
  );
}
