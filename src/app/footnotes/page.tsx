import { JsonLd } from "@/components/ui";
import { SITE_URL, GENRANK_ORIGIN, genrankCategoryUrl, genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import Ticket from "@/components/Ticket";
import { monthDay } from "@/lib/date";
import { pageMeta } from "@/lib/page-meta";
import EmptyState from "@/components/EmptyState";
import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import DoorBench from "@/components/DoorBench";
import FootnoteList from "@/components/FootnoteList";
import FourDoors, { DOORS_NOTE } from "@/components/FourDoors";
import { familyOf } from "@/lib/footnotes/doors";
import FootnoteRoster from "@/components/FootnoteRoster";
import { shortName } from "@/components/FootnoteMarks";
import { getFootnotes } from "@/lib/footnotes/data";
import { getIssues } from "@/lib/footnotes/weeks-data";
import { WEEK_NOTE, weekLabel } from "@/components/IssueView";
import { cases } from "@/lib/footnotes/roster";
import { ledger } from "@/lib/footnotes/ledger";
import { marksOf, shutAnswers, summarize } from "@/lib/footnotes/summary";
import { byFamily, type Ticket as Case } from "@/lib/footnotes/ticket";
import { overlap } from "@/lib/footnotes/overlap";
// 검표 문제는 2026-12-20 주 답으로 고정한다. 새 주가 들어와도 문제가 사라지지 않는다.
import frozen from "../../../data/derived/ticket.json";
import building from "../../../data/derived/building.json";

export function generateMetadata(): Metadata {
  const s = summarize(getFootnotes().sheets);
  return pageMeta("/footnotes", { description: `AI 답변 ${s.answers}개가 단 각주를 사이트의 robots.txt와 대조했어요. ${s.answersWithShut}개 답이 자기 검색 봇을 막아 둔 글을 각주로 달았어요.` });
}

export default function FootnotesPage() {
  const d = getFootnotes();
  if (!d.sheets.length) return <><h1>AI 출입 명부</h1><EmptyState id="footnotes-none" /></>;
  const s = summarize(d.sheets);
  const quiz = frozen as Case;
  const shared = overlap(d);
  const caseItem = (c: ReturnType<typeof cases>[number]) => (
              <li key={c.footnote.url}>
                <a href={c.footnote.url} rel="nofollow noopener"><b>{c.footnote.domain}</b></a>
                <p>{shortName(c.modelId).replace("\n", " ")}의 &lsquo;<Link href={`/footnotes/${c.slug}`}>{c.question}</Link>&rsquo; 답에 실렸어요(<a href={genrankQuestionUrl(c.slug)} rel="noopener">GenRank.com 이 질문</a>, <a href={genrankCategoryUrl(c.categoryKey)} rel="noopener">{c.categoryName} 순위</a>, {monthDay(d.weekStart)} 주). 이 사이트의 robots.txt에는 이렇게 적혀 있어요.</p>
                <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "var(--s1) 0 0", fontSize: 13 }}>{c.footnote.rule}</pre>
                {c.footnote.doors && <FourDoors doors={c.footnote.doors} by={familyOf(c.modelId)} />}
              </li>
  );
  const { list: issueList, robotsReadOn } = getIssues();
  const last = issueList.at(-1);
  const rows = d.sheets
    .map((q) => ({ slug: q.slug, text: q.text, category: q.categoryName, marks: marksOf(q), shut: shutAnswers(q) }))
    .sort((a, b) => b.shut - a.shut);
  return (
    <>
      <h1>AI 출입 명부</h1>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: "AI 출입 명부", inLanguage: "ko", url: `${SITE_URL}/footnotes`, isBasedOn: GENRANK_ORIGIN }} />
      <p className="door-num">{monthDay(d.weekStart)} 주 답 {s.answers}개 중 <b>{s.answersWithShut}개</b>가 자기 검색 봇에게 &ldquo;들어오지 마세요&rdquo;라고 적어 둔 글을 각주로 달았어요. 그 글을 아래 장부에 적었어요. robots.txt는 {monthDay(d.robotsReadOn)}에 읽었어요. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>
      {quiz && <Ticket t={quiz} names={quiz.week === d.weekStart} />}
      {building.week === d.weekStart && building.anyShut > s.shutPages && <p className="hint" data-testid="home-count">{s.shutPages}쪽은 그 {s.answersWithShut}개 답에 달린, 답한 AI의 봇에게 막힌 글을 센 수예요. 첫 화면 건물의 {building.anyShut}쪽은 누가 달았든 Claude, GPT, 구글, 네이버 중 하나에게라도 닫힌 글이라 더 많아요.</p>}
      {shared.pages > 0 && <p data-testid="overlap">{monthDay(d.weekStart)} 주에 GenRank가 AI 여섯 곳에 물은 질문 {d.sheets.length}개를 하나씩 세면 각주 {shared.pages.toLocaleString("ko-KR")}건 가운데 {shared.single.toLocaleString("ko-KR")}건은 한 AI만 단 주소였어요. <a href="#roster-h">질문별 장부 보기</a>. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>}
      {last?.diff && (
        <section aria-labelledby="week-h" data-testid="week-strip">
          <h2 id="week-h">최신 주 명부</h2>
          <p>{weekLabel(last.week.week)}. 새로 실린 글 <b>{last.diff.fresh.length}</b>쪽, 계속 실린 글 {last.diff.kept.length}쪽, 빠진 글 {last.diff.gone.length}쪽. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>
          <p>{[...issueList].reverse().map((i) => <Link key={i.week.week} href={`/footnotes/week/${i.week.week}`} style={{ marginRight: 16, display: "inline-block", whiteSpace: "nowrap" }}>{weekLabel(i.week.week)} 호</Link>)}</p>
          <p className="hint">{WEEK_NOTE(robotsReadOn)}</p>
        </section>
      )}
      <FootnoteRoster rows={ledger(d)} week={d.weekStart} />
      <div className="fn-split">
        <div className="fn-side">
          <div className="fn-slip">
            <span className="fn-tab">이번 집계</span>
            <p className="fn-lead">{monthDay(d.weekStart)} 주 AI 답변 {s.answers}개 중 <b>{s.answersWithShut}개</b>가 그 AI의 검색용 봇에게 막혀 있다고 적힌 주소를 각주로 달았어요.</p>
            <p className="fn-src"><a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>
            <details className="benchfold"><summary>살핀 범위와 AI별 수 보기</summary>
            <dl className="fn-dl">
              <dt>살핀 질문</dt><dd>{s.questions}개 중 {s.questionsWithShut}개</dd>
              <dt>각주 주소</dt><dd>{s.pages.toLocaleString("ko-KR")}쪽</dd>
              <dt>막았는데 실린 곳</dt><dd>{s.shutPages}쪽</dd>
              <dt>robots.txt를 확인 못 한 곳</dt><dd>{s.unknownPages}쪽</dd>
              <dt>명부에서 뺀 회사 자신의 글</dt><dd>{s.platformPages}쪽</dd>
              <dt>명부에서 뺀 레딧</dt><dd>{s.redditPages}쪽</dd>
              <dt>답변 주</dt><dd>{monthDay(d.weekStart)}</dd>
              <dt>robots.txt를 읽은 날</dt><dd>{monthDay(d.robotsReadOn)}</dd>
            </dl>
            <dl className="fn-dl" data-testid="by-family">
              {byFamily(d).map((f) => <Fragment key={f.family}><dt>{f.label} 답</dt><dd>{f.answers}개 중 {f.withShut}개</dd></Fragment>)}
            </dl>
            <p className="hint">위 숫자는 막아 둔 글을 각주로 단 답을 AI별로 센 거예요. 네이버 답에 실린 네이버 글과 구글 답에 실린 구글, 유튜브 글은 세지 않았어요. 질문이 적어서 어느 AI가 더하다고 순위를 매기기는 어려워요.</p>
            </details>
          </div>
        </div>
        <div className="fn-main">
          <h2>이런 곳이었어요</h2>
          <p data-testid="door-split">막았는데 실린 {s.shutPages}쪽 가운데 {s.shutButGoogleOpen}쪽은 구글의 검색용 봇에게는 열려 있었어요. Claude, GPT, 구글, 네이버 모두에게 닫혀 있던 글은 {s.shutForAll}쪽이에요. {monthDay(d.weekStart)} 주, <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a></p>
          {s.answersWithShut > 0 && <p data-testid="named-split">그 {s.answersWithShut}개 답 가운데 {s.answersNamed}개에는 답한 AI의 검색 봇을 이름으로 적어 막은 글이 있어요. 나머지 {s.answersWithShut - s.answersNamed}개는 모든 봇(*)에게 적은 줄에 걸린 주소이고, 상품 화면이나 연결 주소처럼 글이 아닌 곳이 섞일 수 있어요.</p>}
          <p className="hint">{DOORS_NOTE}</p>
          <ol className="fn-rows" data-testid="door-cases">{cases(d).slice(0, 1).map(caseItem)}</ol>
          {cases(d).length > 1 && (
            <details className="benchfold">
              <summary>다른 사례 {cases(d).length - 1}곳과 근거 줄 보기</summary>
              <ol className="fn-rows" start={2}>{cases(d).slice(1).map(caseItem)}</ol>
            </details>
          )}
          <p className="tap"><Link href="/check">내 사이트의 문은 누구에게 열려 있는지 확인하기</Link></p>
          <p className="tap"><a href="/feed.xml">새 측정 주를 RSS로 받기</a></p>
          <h2 className="sr">질문별로 보기</h2>
          <details className="benchfold"><summary>질문별로 보기</summary><FootnoteList rows={rows} week={d.weekStart} /></details>
          <details className="benchfold"><summary>내 robots.txt를 붙여 넣어 네 문 바꿔 보기</summary><DoorBench /></details>
          <details className="benchfold"><summary>읽기 전에 알아 둘 한계</summary><Limits readOn={d.robotsReadOn} questions={s.questions} /></details>
        </div>
      </div>
    </>
  );
}

function Limits({ readOn, questions }: { readOn: string; questions: number }) {
  return (
    <section className="hint" data-testid="door-limits">
      <h2>읽기 전에 알아 둘 것</h2>
      <p>robots.txt는 {monthDay(readOn)}에 읽었어요. AI가 그 글을 읽은 때와 다를 수 있고, 왜 실렸는지는 알 수 없어요.</p>
      <p>&lsquo;막았는데 실림&rsquo;은 규칙을 어겼다는 뜻이 아니에요. 검색 엔진에 저장된 내용이나 제휴 계약, 막기 전에 읽어 둔 사본으로 알았을 수도 있는데 저희는 어느 쪽인지 알 수 없어요.</p>
      <p>robots.txt는 들어오지 말라는 부탁일 뿐 자물쇠는 아니에요. 그래서 사용자가 시켜서 글을 읽으러 오는 봇은 따르지 않을 수 있어요.</p>
      <p>살펴본 질문은 {questions}개뿐이고 무작위로 고른 것이 아니에요. 각주에 걸린 글은 열어 보지 않았어요.</p>
      <p>GPT와 Claude, Gemini는 GenRank가 API로 물은 모델이라 앱 화면의 답과 다를 수 있어요.</p>
      <p>
        검색 봇은 Claude가 Claude-SearchBot, GPT가 OAI-SearchBot, 구글이 Googlebot, 네이버가 Yeti로 보았어요. 네이버의 구분은 공식 문서를 확인하지 못했어요.
      </p>
      <p>
        레딧은 <a href="https://openai.com/index/openai-and-reddit-partnership/" rel="noopener">OpenAI</a>와 <a href="https://blog.google/inside-google/company-announcements/expanded-reddit-partnership/" rel="noopener">Google</a>이 2024년에 데이터 이용 제휴를 발표해 robots.txt만 보고는 판단할 수 없어서 모든 AI의 집계에서 뺐어요.
      </p>
      <p>정정이나 제외를 원하시면 <a href="https://github.com/kevinsu92/ai-readable-site-check/issues" rel="noopener">GitHub 이슈</a>로 알려 주세요.</p>
    </section>
  );
}
