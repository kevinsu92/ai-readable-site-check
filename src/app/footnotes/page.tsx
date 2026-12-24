import type { Metadata } from "next";
import Link from "next/link";
import FootnoteList from "@/components/FootnoteList";
import { Legend } from "@/components/FootnoteMarks";
import { Empty } from "@/components/ui";
import { getFootnotes } from "@/lib/footnotes/data";
import { marksOf, paidAnswers, share, summarize } from "@/lib/footnotes/summary";
import { GENRANK_ORIGIN } from "@/lib/genrank";

export function generateMetadata(): Metadata {
  const s = summarize(getFootnotes().sheets);
  const title = "AI 각주 검표, 추천 답변이 단 글을 열어 봤어요";
  const description = `AI 답변 ${s.answers}개가 단 각주를 robots.txt를 지키며 열고, 글쓴이가 대가를 받는다고 스스로 밝힌 문장을 찾았습니다.`;
  return { title, description, alternates: { canonical: "/footnotes" }, openGraph: { title, description, url: "/footnotes", images: "/opengraph-image" } };
}

export default function FootnotesPage() {
  const d = getFootnotes();
  if (!d.sheets.length) return <Empty h1 title="아직 검표한 질문이 없어요">각주를 연 결과가 만들어지면 여기에 보여 드려요.</Empty>;
  const s = summarize(d.sheets);
  const rows = d.sheets
    .map((q) => ({ slug: q.slug, text: q.text, category: q.categoryName, marks: marksOf(q), paid: paidAnswers(q) }))
    .sort((a, b) => b.paid - a.paid);
  return (
    <>
      <h1>AI 각주 검표</h1>
      <div className="fn-split">
        <div className="fn-side">
          <div className="fn-slip">
            <span className="fn-tab">각주 검표지 모음</span>
            <p className="fn-lead">AI 답변 {s.answers}개 중 <b>{s.answersWithPaid}개({share(s.answersWithPaid, s.answers)})</b>는 글쓴이가 대가를 받는다고 밝힌 글을 각주로 달았어요.</p>
            <dl className="fn-dl">
              <dt>살핀 질문</dt><dd>{s.questions}개</dd>
              <dt>읽은 각주</dt><dd>{s.pages.toLocaleString("ko-KR")}쪽 중 {s.readable}쪽</dd>
              <dt>표기가 있던 쪽</dt><dd>{s.paid}쪽</dd>
              <dt>robots.txt가 막아 열지 않은 쪽</dt><dd>{s.robots}쪽</dd>
              <dt>답변 주</dt><dd>{d.weekStart}</dd>
              <dt>각주를 연 날</dt><dd>{d.checkedOn}</dd>
            </dl>
            <p className="fn-src"><a href={GENRANK_ORIGIN} rel="noopener">출처: GenRank.com</a></p>
          </div>
          <Legend />
        </div>
        <div className="fn-main">
          <FootnoteList rows={rows} />
          <Limits checkedOn={d.checkedOn} questions={s.questions} />
          <p><Link href="/check">내 사이트는 AI가 읽을 수 있는지 점검하기</Link></p>
        </div>
      </div>
    </>
  );
}

function Limits({ checkedOn, questions }: { checkedOn: string; questions: number }) {
  return (
    <section className="hint">
      <h2>읽기 전에 알아 둘 것</h2>
      <p>{checkedOn}에 저희가 각주를 직접 열어 본 결과예요. AI가 답을 만들 때 본 내용과 다를 수 있어요.</p>
      <p>대가 표기는 글쓴이가 수수료나 원고료, 제품을 받는다고 그 글에 스스로 적은 경우예요. 그 브랜드가 돈을 냈다는 뜻도 글이 틀렸다는 뜻도 아니에요. 사이트 전체에 붙은 공통 안내 문구일 수도 있어요.</p>
      <p>표기를 못 찾았다고 광고가 아니라는 보증은 아니에요. 이미지로 적은 표기는 읽지 못해요.</p>
      <p>각주에서 이름을 못 찾았다는 것은 그 답의 각주 안에 없었다는 뜻이에요. AI가 지어냈다는 뜻이 아니에요.</p>
      <p>질문 {questions}개만 살폈고 무작위 표본이 아니에요.</p>
    </section>
  );
}
