import Link from "next/link";
import raw from "../../data/derived/building.json";
import { kept } from "@/lib/footnotes/kept";
import doorWeeks from "../../data/derived/door-weeks.json";
import FootnoteBuilding from "./FootnoteBuilding";
import ForecastLine from "./ForecastLine";
import GateMini from "./GateMini";
import { examplesOf } from "@/lib/gate-examples";
import { blogFinding, streak } from "@/lib/footnotes/blog-finding";
import blogWeeks from "../../data/derived/blog-weeks.json";
import { getFootnotes } from "@/lib/footnotes/data";
import { view } from "@/lib/footnotes/building-view";
import { homeHeadline } from "@/lib/home-headline";
import type { Building } from "@/lib/footnotes/building";
import {genrankCategoryUrl, genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import { monthDay, reflectDay } from "@/lib/date";
import forecast from "../../data/derived/forecast.json";
import { brief } from "@/lib/footnotes/brief";
import { again, RUN } from "@/lib/footnotes/again";
import type { Week } from "@/lib/footnotes/weekly";

const b = raw as unknown as Building;
const last = doorWeeks.weeks[doorWeeks.weeks.length - 1];
/** 첫 화면에 보일 실제 사례 하나: 가장 최근 주에 Claude 가 Claude 에게 닫힌 글을 각주로 단 첫 질문. 사이트 이름은 적지 않는다. */
const example = last.cases.find((c) => c.modelId.startsWith("anthropic/") && c.doors.claude === "shut");
/** 닫힌 창 가운데 앞 주에는 각주가 아니던 글 */
const fresh = b.floors.flatMap((f) => f.windows).filter((w) => w.shut && !w.prev).length;
/** 첫 화면 숫자가 나온 질문. 같은 질문은 한 번만 적는다. */
const asked = [...new Map(last.cases.filter((c) => Object.values(c.doors).includes("shut")).map((c) => [c.slug, c.text]))];

/** 최근 주까지 네 주 넘게 막은 글이 이어진 질문과 AI 의 짝 */
const seats = again(doorWeeks.weeks as unknown as Week[]).seats;
const stayed = seats.length;
/** 이어진 주가 모두 같으면 "4주째", 더 긴 곳이 섞이면 "4주 이상" */
const run = seats.every((s) => s.weeks.length === seats[0].weeks.length) ? `${seats[0]?.weeks.length}주째예요` : `${RUN}주 이상 이어졌어요`;

/** 홈 첫 화면의 제목과 수치 문장. 서버 HTML 에 글로 적는다. */
export function BuildingTitle() {
  return (
    <>
      {/* 닫힘의 색을 제목의 그 말에도 */}
      <h1>{homeHeadline.split("오지 말라고").flatMap((t, i) => (i ? [<em key={i}>오지 말라고</em>, t] : [t]))}</h1>
      <p className="h1-src">{monthDay(last.week)} 주 답 {last.answers}개 중 <b>{last.answersWithShut}개</b>가 그랬어요. 읽었다는 뜻은 아니에요. {example ? <a href={genrankQuestionUrl(example.slug)} rel="noopener">GenRank.com 원문</a> : <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a>}</p>
    </>
  );
}

/** 발견의 AI 별 값과 원문, 플랫폼 기록 링크. 건물이 첫 화면에 보이도록 건물 아래에 둔다. */
function BlogMore() {
  const blog = blogFinding(getFootnotes());
  if (!blog) return null;
  const run = streak(blogWeeks, blog.week);
  const search = run.length > 1 ? run.reduce((n, w) => n + w.search, 0) : blog.searchCites;
  const tistory = (model: string) => run.reduce((n, w) => n + ((w.platforms?.tistory?.[model] ?? 0)), 0);
  const gemini = tistory("google/gemini-3.5-flash-lite");
  const noTistory = !tistory("anthropic/claude-haiku-5.5") && !tistory("openai/gpt-6-luna") && gemini > 0;
  return (
    <div data-testid="blog-more">
      <p className="bld-sub">검색창 AI는 네이버 블로그를 {search}번 실었어요. {noTistory && `티스토리도 Claude, GPT에는 0개, Gemini에는 ${gemini}개예요. `}{noTistory ? "두 곳이" : "네이버 블로그가"} Claude와 GPT 봇을 막은 탓인지는 몰라요. {run.length > 1 ? `${monthDay(run[0].week)}부터 ${monthDay(run[run.length - 1].week)} 주까지` : `${monthDay(blog.week)} 주`}, <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a></p>
          <details className="src-fold" data-testid="blog-sources">
            <summary>AI별 수와 GenRank.com 원문</summary>
            <table className="blog-t"><thead><tr><th scope="col">AI</th><th scope="col">네이버 블로그</th><th scope="col">전체 각주</th></tr></thead>
              <tbody>{blog.models.map((m) => <tr key={m.name}><th scope="row">{m.name}</th><td>{m.blog}</td><td>{m.total}</td></tr>)}</tbody></table>
            {run.length > 1 && <ul>{run.map((w) => <li key={w.week} className="hint">{monthDay(w.week)} 주: 채팅형 AI 답 {w.chatAnswers}개에 {w.chat}개, 검색창 AI {w.search}개</li>)}</ul>}
            <p className="hint">위 표는 {monthDay(blog.week)} 주 값이에요. 출처: <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a>. 블로그 각주가 많이 달린 질문이에요. 12월 26일에 읽은 <a href="https://blog.naver.com/robots.txt" rel="noopener">네이버 블로그 robots.txt</a>에는 ClaudeBot, Claude-SearchBot, GPTBot, OAI-SearchBot, Google-Extended를 막는 줄이 있어요.</p>
            <ul>{blog.questions.map((q) => <li key={q.slug}><a href={genrankQuestionUrl(q.slug)} rel="noopener">{q.text}</a></li>)}</ul>
          </details>
          <p className="bld-try">AI별 기록: <a href="/check?domain=blog.naver.com">네이버 블로그</a> <a href="/check?domain=notice.tistory.com">티스토리</a> <a href="/check?domain=brunch.co.kr">브런치</a></p>
    </div>
  );
}

/** 건물 아래에 놓는 발견. */
function BlogFind() {
  const blog = blogFinding(getFootnotes());
  const run = blog ? streak(blogWeeks, blog.week) : [];
  const sum = (k: "chatAnswers") => run.reduce((n, w) => n + w[k], 0);
  return (
    <>
      {blog && (
        <div data-testid="blog-find">
          <p className="bld-lead"><b>0개</b><span>{run.length > 1 ? `${run.length}주 동안` : `${monthDay(blog.week)} 주`} Claude, GPT, Gemini 답 {run.length > 1 ? sum("chatAnswers") : blog.chatAnswers}개에 달린 네이버 블로그 각주</span></p>
          <p className="bld-src tap">{blog.questions[0] && <span><a href={genrankQuestionUrl(blog.questions[0].slug)} rel="noopener">예시 질문의 GenRank.com 원문</a>({monthDay(blog.week)} 주)</span>} <Link href="/write">블로그에 올리기 전에 한 벌 더</Link></p>
        </div>
      )}
    </>
  );
}

/** 입력창 바로 아래: 작은 검문 칸과 다시 올 때 */
export function HomeBelow() {
  const gate = examplesOf().find((x) => x.family === "claude");
  return (
    <>
      {gate && <GateMini shut={gate.items.map((v) => v.doors.claude === "shut")} question={brief(gate.question, 6)} source={gate.source} week={gate.week} />}
      <p className="h1-src h1-again">{stayed > 0 && <span className="h1-line">{`${stayed}개는 같은 질문, 같은 AI가 `}<Link href="/again">{run}</Link>. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a></span>}<span className="h1-line"><a href="#forecast">{`${monthDay(reflectDay(forecast.base))} 각주 예보 채점`}</a></span></p>
    </>
  );
}

export default function BuildingHero({ watch }: { watch?: React.ReactNode }) {
  return (
    <div className="bldwrap">
      <FootnoteBuilding week={monthDay(b.week)} v={view(b)} shut={b.shut} anyShut={b.anyShut} total={b.total} before={doorWeeks.weeks[doorWeeks.weeks.length - 2].week} />
      {/* 첫 화면은 발견, 입력, 건물만. 예보와 다시 올 거리는 건물을 본 다음에 */}
      <div className="bld-after" id="forecast">
        <ForecastLine />
        {watch}
      </div>
      <BlogFind />
      <BlogMore />
      <p className="bld-fresh" data-testid="fresh">닫힌 창 {b.anyShut}개 중 <b>{fresh}개</b>는 지난주 각주에 없던 글이에요. {monthDay(b.week)} 주, <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a></p>
      {example && <p className="bld-case" data-testid="example-case">{monthDay(last.week)} 주 질문 <a href={genrankQuestionUrl(example.slug)} rel="noopener">&ldquo;{brief(example.text, 6)}&rdquo;</a>에서 Claude는 Claude에게 오지 말라고 적어 둔 글을 각주로 달았어요.</p>}
      <p className="bld-note">robots.txt와 맞춰 본 결과예요. 구글, 네이버, 유튜브, 레딧 글은 뺐고 {b.unknown}쪽은 몰라요.</p>
      <p className="bld-second" data-testid="findline"><Link href="/footnotes">그 {last.answersWithShut}개 답과 막힌 글 보기</Link>. <Link href="/kept">12월 개근 각주 {kept.items.length}개</Link></p>
      <details className="src-fold" data-testid="lead-sources">
        <summary>{last.answersWithShut}개 답의 원문: GenRank.com 질문 {asked.length}개</summary>
        <p className="hint">{monthDay(last.week)} 주 답</p>
        <ul>{asked.map(([slug, text]) => <li key={slug}><a href={genrankQuestionUrl(slug)} rel="noopener">{text}</a></li>)}</ul>
      </details>
      <details className="src-fold" data-testid="origins">
        <summary>분야별 원문: GenRank.com 순위 {b.floors.length}곳</summary>
        <p className="hint">{monthDay(b.week)} 주 각주</p>
        <ul className="src-row">{b.floors.map((f) => <li key={f.key}><a href={genrankCategoryUrl(f.key)} rel="noopener">{f.name}</a></li>)}</ul>
      </details>
    </div>
  );
}
