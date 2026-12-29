import type { Metadata } from "next";
import Link from "next/link";
import raw from "../../../data/derived/firsts.json";
import { Crumbs } from "@/components/ui";
import { aiName } from "@/lib/ai-name";
import { monthDay } from "@/lib/date";
import { tally, type Firsts, type FirstQuestion } from "@/lib/footnotes/picks";
import { genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import { pageMeta } from "@/lib/page-meta";

export const metadata: Metadata = pageMeta("/first");

const f = raw as Firsts;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function Grid({ q, name }: { q: FirstQuestion; name: number | null }) {
  return (
    <table className="ft-grid">
      <caption className="sr">AI마다 주별로 맨 앞에 부른 이름</caption>
      <thead><tr><th scope="col">AI</th>{f.weeks.map((w) => <th key={w} scope="col">{monthDay(w)}</th>)}</tr></thead>
      <tbody>{q.ais.map((a, i) => (
        <tr key={a}>
          <th scope="row">{aiName(a)}</th>
          {q.cells[i].map((c, w) => <td key={f.weeks[w]} className={c !== null && c === name ? "on" : undefined}>{c === null ? "없음" : q.names[c]}</td>)}
        </tr>
      ))}</tbody>
    </table>
  );
}

export default async function FirstPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; n?: string | string[] }> }) {
  const p = await searchParams;
  const q = f.questions.find((x) => x.slug === one(p.q)) ?? f.questions[0];
  const n = /^\d{1,2}$/.test(one(p.n)) && Number(one(p.n)) < q.names.length ? Number(one(p.n)) : null;
  const t = n === null ? null : tally(q, n);
  // 이름 순서로 놓아 많이 불린 곳이 앞에 보이지 않게 한다
  const names = q.names.map((name, i) => ({ name, i })).sort((a, b) => a.name.localeCompare(b.name, "ko"));
  return (
    <>
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "1위에 불 켜기" }]} />
      <h1>내가 믿는 곳, AI는 <span className="nw">몇 번</span> 1위로 불렀을까요</h1>
      <p>같은 질문을 같은 AI에게 한 주 뒤 다시 물은 {f.pairs}번 가운데 <b>{f.pairs - f.stayed}번</b>은 맨 앞에 부른 이름이 바뀌었어요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a>, {monthDay(f.weeks[0])}~{monthDay(f.weeks[f.weeks.length - 1])} 주</p>
      <form className="checkform" action="/first" method="get">
        <label htmlFor="q">질문</label>
        <div className="row">
          <select id="q" name="q" autoComplete="off" defaultValue={q.slug} key={q.slug}>{f.questions.map((x) => <option key={x.slug} value={x.slug}>{x.question}</option>)}</select>
          <button type="submit">이 질문으로</button>
        </div>
      </form>
      <h2 id="pick">{q.question}</h2>
      <p>한 번이라도 맨 앞에 불린 이름 {q.names.length}개예요. <b>믿는 곳을 하나 누르면 그 이름을 부른 답에 불이 켜져요.</b></p>
      <ul className="ft-names">{names.map(({ name, i }) => <li key={i}><Link href={`/first?q=${encodeURIComponent(q.slug)}&n=${i}#pick`} prefetch={false} scroll={false} aria-current={i === n ? "true" : undefined}>{name}</Link></li>)}</ul>
      {t && n !== null
        ? <div role="status"><p className="ft-num">{q.names[n]}, 답 {t.total}개 중 <b>{t.hit}개</b></p><Grid q={q} name={n} /></div>
        : <details className="src-fold"><summary>고르지 않고 표만 보기</summary><Grid q={q} name={null} /></details>}
      <p className="tap"><a href={genrankQuestionUrl(q.slug)} rel="noopener">GenRank.com 이 질문</a></p>
      <p className="hint">{monthDay(f.weeks[0])} 주부터 {monthDay(f.weeks[f.weeks.length - 1])} 주까지, 한 주에 AI마다 한 번 받은 답이에요. 맨 앞에 부른 이름은 GenRank가 답에서 뽑아 1위로 적은 것이고, 같은 회사의 다른 제품은 다른 이름으로 셌어요. 1위가 더 좋은 곳이라는 뜻은 아니에요. 그 사이 GenRank의 측정 방법 버전도 바뀌었을 수 있어서, 이름이 바뀐 까닭이 AI인지는 몰라요. {f.weeks.length}주 내내 같은 이름을 맨 앞에 부른 자리는 {f.runs}곳 중 {f.steady}곳이에요.</p>
    </>
  );
}
