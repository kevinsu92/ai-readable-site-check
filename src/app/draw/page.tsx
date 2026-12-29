import type { Metadata } from "next";
import Link from "next/link";
import raw from "../../../data/derived/forecast-past.json";
import DrawLife from "@/components/DrawLife";
import { Crumbs } from "@/components/ui";
import { monthDay } from "@/lib/date";
import { lastFour } from "@/lib/footnotes/survive";
import { genrankSourcesUrl } from "@/lib/genrank";
import { pageMeta } from "@/lib/page-meta";

export const metadata: Metadata = pageMeta("/draw");

const { main: s, second } = lastFour(raw.weeks);
const n = (v: number) => v.toLocaleString("ko-KR");
const labels = ["첫 주", ...s.steps.map((_, i) => `${i + 1}주 뒤`)];

export default function DrawPage() {
  const [a, b, c] = s.steps;
  // 두 번째 무리도 같은 모양일 때만 '버틸수록 더 남는다'고 말한다
  const grows = a.keep < b.keep && b.keep < c.keep && second.steps[0].keep < second.steps[1].keep;
  const src = <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a>;
  return (
    <>
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "출처의 수명 그리기" }]} />
      <h1>AI가 단 출처 100개, <span className="nw">3주 뒤</span> 몇 개 남을까요</h1>
      <p><b>답을 보기 전에 먼저 그려 보세요.</b> 창 하나가 출처 하나예요. 주마다 남을 만큼 창을 손가락으로 켜고 끄세요. {src}, {monthDay(s.from)}~{monthDay(c.week)} 주</p>
      <DrawLife actual={s.steps.map((x) => x.of100)} labels={labels} />
      <details className="src-fold" data-testid="draw-answer">
        <summary>그리지 않고 답만 보기</summary>
        <h2>{grows ? "첫 주가 고비예요. 버틴 글은 갈수록 더 남았어요" : "주마다 이만큼 남았어요"}</h2>
        <p>{monthDay(s.from)} 주에 달려 있던 각주 {n(s.total)}개 가운데 한 주 뒤에도 남은 것은 <b>{n(a.left)}개({a.keep}%)</b>였어요. 거기서 또 한 주를 버틴 것은 {b.keep}%, 다시 한 주를 버틴 것은 <b>{c.keep}%</b>예요.</p>
        <table className="dl-t">
          <caption>같은 질문, 같은 AI의 답에 빠지지 않고 달린 각주. {src}</caption>
          <thead><tr><th scope="col">주</th><th scope="col">남은 각주</th><th scope="col">앞 주에서 버틴 비율</th></tr></thead>
          <tbody>
            <tr><th scope="row">{monthDay(s.from)}</th><td>{n(s.total)}개</td><td>시작</td></tr>
            {s.steps.map((x) => <tr key={x.week}><th scope="row">{monthDay(x.week)}</th><td>{n(x.left)}개</td><td>{x.keep}%</td></tr>)}
          </tbody>
        </table>
        <p className="hint">{monthDay(second.from)} 주에서 시작해 세어도 {second.steps.map((x) => `${x.keep}%`).join(", ")}였어요. 한 번 빠졌다 돌아온 각주는 빠진 것으로 셌어요. 질문 42개만 본 표본이고, 빠졌다고 글이 지워졌거나 나쁘다는 뜻은 아니에요. 왜 남는지는 이 자료로 알 수 없어요.</p>
      </details>
      <h2>내 글은 버텼을까</h2>
      <p className="tap"><Link href="/kept" prefetch={false}>4주를 모두 버틴 글에서 찾기</Link></p>
      <p className="tap"><Link href="/lost" prefetch={false}>지난주에 빠진 글에서 찾기</Link></p>
    </>
  );
}
