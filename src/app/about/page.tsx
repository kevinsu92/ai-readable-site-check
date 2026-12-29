import weekOf from "../../../data/derived/building.json";
import forecastRaw from "../../../data/derived/forecast.json";
import ledgerRaw from "../../../data/derived/forecast-ledger.json";
import { verdict, type Round } from "@/lib/footnotes/forecast";
import { pageMeta } from "@/lib/page-meta";
import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL, genrankSourcesUrl, GENRANK_ORIGIN } from "@/lib/genrank";
import { JsonLd, Crumbs, SourceNote } from "@/components/ui";
import { GENRANK_API_DOCS, GENRANK_TERMS } from "@/lib/genrank";
import { selfCheck } from "@/lib/self";
import { Stamp3 } from "@/components/Stamp";
import { Badge } from "@/components/Badge";
import { getDataset } from "@/lib/data";
import { REFS } from "@/lib/research";
import { plainUa } from "@/lib/stats";
import { Faq, FAQ_BLOCKED, FAQ_GPTBOT, FAQ_LLMS, FAQ_PRIVACY } from "@/components/Faq";
import { ci, FINDING_DEF, getStats, pct, sampleLine, type Rate } from "@/lib/stats";
import { getCategories, getFindings } from "@/lib/data";

export const metadata: Metadata = pageMeta("/about");

const ROWS: [string, string][] = [
  ["llms_txt", "llms.txt 보유"],
  ["sitemap_xml", "sitemap.xml 보유"],
  ["any_core_ai_crawler_closed", "핵심 AI 크롤러 중 하나 이상 차단"],
  ["all_core_ai_open", "robots.txt가 있고 핵심 AI 크롤러를 일부 경로도 안 막음"],
  ["genrank_bot_blocked_status", "서버가 자동 접속에 403 등 응답"],
];

const forecast = forecastRaw as Round;
const rounds = [...(ledgerRaw as Round[]), forecast];
const RESULT = { hit: "적중", miss: "빗나감", none: "채점 못 함" };
const count = (v: keyof typeof RESULT) => (ledgerRaw as Round[]).filter((r) => verdict(r) === v).length;

export default async function About() {
  const me = await selfCheck();
  const m = getDataset().meta;
  const st = getStats();
  const o = st?.overall;
  const bands = Object.entries(st?.by_rank_band ?? {});
  const findings = getFindings();
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "AboutPage", name: "AI에게 읽히는 사이트인가", inLanguage: "ko", url: `${SITE_URL}/about` }} />
      <Crumbs items={[{ href: "/", label: "홈" }, { label: "방법과 표본, 한계" }]} />
      <h1>방법과 표본, 한계</h1>
      <h2 id="footnotes">AI 출입 명부는 이렇게 만듭니다</h2>
      <h3 id="forecast">각주 예보와 채점</h3>
      <p>{forecast.base} 주 각주 {forecast.total.toLocaleString("ko-KR")}개 가운데 {forecast.low}~{forecast.high}%가 {forecast.target} 주에도 같은 질문, 같은 AI의 답에 달린다고 적었습니다. {forecast.actual ? `실제 값은 ${forecast.actual.pct}%였습니다. ` : ""}{forecast.missed ? `${forecast.missed === "changed" ? "질문이나 AI 이름이 바뀌어" : "그 주 자료를 받지 못해"} 채점하지 못했습니다. ` : ""}적어 둔 AI가 모두 있고 질문이 열에 아홉 넘게 남아 있을 때만 채점합니다. 12월 6일부터 27일 주 사이의 세 번은 30%, 29%, 31%였는데 뒤에 센 값이라 맞힌 것으로 치지 않습니다. 적은 때는 <a href="https://github.com/kevinsu92/ai-readable-site-check/commits/main/data/derived/forecast.json" rel="noopener">저장소의 커밋 날짜</a>로 확인할 수 있습니다. 아래 건물 절의 수는 새 주 각주를 기준으로 거꾸로 센 것이라 분모가 다릅니다.</p>
      <p>채점이 끝나면 같은 실행에서 다음 주 범위를 적고, 지난 줄은 결과와 함께 장부에 남깁니다. 범위는 사람이 고르지 않고 마지막으로 잰 값에서 3을 빼고 더합니다. 지난 값을 따라가는 쉬운 예보라서 적중이 이어져도 앞일을 잘 맞힌다는 뜻은 아닙니다.</p>
      <p>마감 뒤 심사 기간인 2027년 1월 12일부터 19일까지는 새 자료를 받지 않습니다. 그동안 화면의 각주는 그 전에 받은 주의 것이고, 아직 채점하지 않은 예보는 갱신을 다시 시작한 뒤에 채점합니다.</p>
      {ledgerRaw.length > 0 && <p data-testid="forecast-tally">지금까지 먼저 적고 공개한 예보 {ledgerRaw.length}번의 결과는 적중 {count("hit")}번, 빗나감 {count("miss")}번{count("none") > 0 ? `, 채점 못 함 ${count("none")}번` : ""}입니다.</p>}
      <div className="tablewrap">
        <table>
          <caption className="sr">각주 예보 장부</caption>
          <thead><tr><th scope="col">대상 주</th><th scope="col">적은 범위</th><th scope="col">실제</th><th scope="col">결과</th></tr></thead>
          <tbody>
            {rounds.map((r) => (
              <tr key={r.target}><td>{r.target.slice(5).replace("-", ".")}</td><td>{r.low}~{r.high}%</td><td>{r.actual ? `${r.actual.pct}%` : r.missed ? "없음" : "아직"}</td><td>{r.actual || r.missed ? RESULT[verdict(r)] : "채점 전"}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">각주 자료 <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>
      <h3 id="building">첫 화면의 각주 건물</h3>
      <p>창 하나는 {weekOf.week} 주 답의 각주 주소 하나입니다. 어느 AI가 달았는지와 상관없이 구글, 네이버, GPT, Claude의 검색 봇 규칙에 똑같이 대 보았습니다. AI가 그 글을 읽었다거나 규칙을 어겼다는 뜻이 아닙니다. 방문객마다 같은 글을 견주려고 구글, 네이버, 유튜브, 레딧의 글은 모두에게서 뺐습니다. 계산은 <code>scripts/building.mjs</code>와 <code>src/lib/footnotes/building.ts</code>에 있습니다.</p>
      <p>두 주 모두 각주가 있는 답만 세면 {weekOf.retention.to} 주 각주 {weekOf.retention.total.toLocaleString("ko-KR")}개 가운데 {weekOf.retention.from} 주에 같은 AI의 같은 질문에도 있던 주소는 {weekOf.retention.kept}개였습니다. 같은 날 두 번 물은 자료가 없어 일주일 사이에 바뀐 몫과 물을 때마다 달라지는 몫은 가려내지 못했습니다. 두 주 사이에 GenRank의 측정 방법이 달라졌을 수 있고 질문 42개는 무작위 표본이 아닙니다. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>
      <p>GenRank가 저장한 AI 답변의 각주 주소마다 그 사이트의 robots.txt를 읽고, 답한 AI의 검색용 봇에게 그 경로가 열려 있는지 판정합니다. 검색 봇이 금지일 때 막았는데 실림으로 표시합니다. 사용자 요청 봇은 열어 두었어도 검색 봇이 금지면 닫힌 것으로 봅니다. 각주 페이지의 본문은 받지 않고 답변 원문도 저장하지 않습니다. 이 표시는 규칙을 어겼다는 뜻이 아닙니다. 정정이나 제외를 원하시면 <a href="https://github.com/kevinsu92/ai-readable-site-check/issues" rel="noopener">GitHub 이슈</a>로 알려 주세요. <a href="/footnotes">명부 보기</a></p>

      <h2>데이터</h2>
      <p>
        순위와 사이트 읽기 정보는 <a href={GENRANK_ORIGIN}>GenRank.com</a> API(<a href={GENRANK_API_DOCS}>문서</a>)에서 읽습니다. 서버 코드가 순위와 측정 주, 인용 출처를 6~24시간 주기로 API에서 다시 읽고(키는 서버에서만 사용), 호출이 실패하거나 키가 없으면 수집해 둔 저장본으로 되돌아가며 화면에 어느 쪽인지 표시합니다. 표본 통계(차단 비율 등)는 수집하고 직접 확인해야 해서 저장본에서 옵니다. 브라우저가 GenRank API를 직접 호출하지는 않습니다. 저장본의 순위는 {m.week_start} 주({m.language === "ko" ? "한국어" : "영어"} 인덱스, 방법론 {m.methodology_version}), 사이트 읽기는 GenRank가 월 1회 측정한 값에, 이 프로젝트가 공개 사이트를 직접 열어 본 결과를 교차 검증으로 더했습니다. 이용 조건은 <a href={GENRANK_TERMS}>GenRank 약관</a>을 따릅니다.
      </p>
      <h2>표본, 그리고 이 수치가 말하는 범위</h2>
      {st?.sample ? (
        <>
          <p>{sampleLine(getCategories().length)}. 전체 카테고리나 브랜드를 다룬 것이 아니라 일부 카테고리의 상위권 표본입니다. GenRank가 웹사이트를 저장한 브랜드만 포함해 대형 공식 사이트로 쏠려 있을 수 있습니다. 표본이 작아 신뢰구간이 넓으니 “경향”으로 읽어 주세요.</p>
          {o && (
            <div className="tablewrap">
              <table>
                <caption className="sr">항목별 비율과 95% 신뢰구간</caption>
                <thead><tr><th scope="col">항목</th><th scope="col">비율</th><th scope="col">표본</th><th scope="col">95% 신뢰구간</th></tr></thead>
                <tbody>
                  {ROWS.map(([k, label]) => {
                    const r = o[k] as Rate | undefined;
                    return r && typeof r === "object" ? (
                      <tr key={k}><td>{label}</td><td>{pct(r.rate)}</td><td>{r.k} / {r.n}</td><td>{ci(r).replace("95% 신뢰구간 ", "")}</td></tr>
                    ) : null;
                  })}
                </tbody>
              </table>
            </div>
          )}
          <SourceNote what="reading" href={genrankSourcesUrl()} linkText="원문: GenRank.com 인용 출처(표본 브랜드)" />
          {st.tests?.top10_vs_rest_any_core_closed && (
            <p>상위 10위와 나머지의 AI 크롤러 차단 비율 차이는 통계적으로 구별되지 않았습니다(p={st.tests.top10_vs_rest_any_core_closed.p_two_sided}, robots.txt를 읽은 {st.tests.top10_vs_rest_any_core_closed.n_a}곳과 {st.tests.top10_vs_rest_any_core_closed.n_b}곳 기준). 아래 핵심 수치의 p값은 비교한 묶음과 분모가 달라 이 값과 다릅니다. 순위와 준비도의 상관을 주장하지 않습니다.</p>
          )}
        </>
      ) : (
        <p>이 빌드에는 표본 통계(stats.json)가 없습니다.</p>
      )}
      {findings.length > 0 && (
        <>
          <h2>발견과 근거</h2>
          <ul className="findings">
            {findings.map((f) => <li key={f.id}><b className="num">{f.value}</b> {f.label}<small>{f.detail}</small>{FINDING_DEF[f.id] ? <small>정의: {FINDING_DEF[f.id]}</small> : null}</li>)}
          </ul>
          <SourceNote what="reading" linkText="원문: GenRank.com 인용 출처" />
        </>
      )}
      {bands.length > 0 && (
        <>
          <h2>순위 구간별 비교</h2>
          <p>카테고리 내 순위 구간별로 사이트를 직접 확인한 결과입니다. 구간별 표본이 작아 신뢰구간이 넓고, 구간 사이 차이는 대부분 통계적으로 확정되지 않았습니다.</p>
          <ul className="cards">
            {bands.map(([band, v]) => {
              const cl = v.any_core_ai_crawler_closed as Rate | undefined;
              const lt = v.llms_txt as Rate | undefined;
              const sb = v.genrank_bot_blocked_status as Rate | undefined;
              return (
                <li key={band} className="bookcard">
                  <span className="rk">{String(v.brands)}</span>
                  <span className="nm"><strong>{band}</strong><small>브랜드 {String(v.brands)}곳, 직접 확인 {String(v.probed)}곳</small></span>
                  <span className="st">{cl ? `AI 크롤러 차단 ${cl.k}/${cl.n}(${ci(cl).replace("95% 신뢰구간 ", "")})` : ""}{lt ? `, llms.txt ${pct(lt.rate)}` : ""}{sb ? `, 서버 403 ${pct(sb.rate)}` : ""}</span>
                  <span className="sc" />
                </li>
              );
            })}
          </ul>
          <SourceNote what="reading" linkText="원문: GenRank.com 인용 출처" />
        </>
      )}
      <h2 id="ua-simulation">AI 봇 시뮬레이션 요청이란</h2>
      <p>
        점검할 때 이 서버는 입력한 도메인의 <b>홈페이지(/) 한 곳</b>을 일반 브라우저와 GPTBot, ClaudeBot, OAI-SearchBot, PerplexityBot의 식별 정보(User-Agent)로 <b>1회씩, 많아야 5회</b> 요청하고 <b>응답 코드(상태 줄과 헤더)만</b> 읽습니다. 본문은 받지 않고 버립니다(아래 ‘6번째 요청’ 제외). robots.txt 는 허용이라 썼는데 서버가 403 으로 거절하는 경우를 찾기 위해서입니다. robots.txt 가 그 봇에게 홈페이지를 막아 두었거나 robots.txt 를 읽지 못하면 그 봇 이름으로는 요청하지 않습니다.
      </p>
      <ul>
        <li><b>이것은 시뮬레이션입니다.</b> 실제 OpenAI나 Anthropic, Perplexity의 요청이 아닙니다. 모든 요청의 식별 정보 끝에 <code>GenRankCheck-Simulation (+{SITE_URL}/about#ua-simulation)</code> 을 붙이므로 서버 로그에서 구별됩니다. 사이트 운영자는 이 문자열로 차단하거나 문의할 수 있습니다.</li>
        <li><b>6번째 요청:</b> 결과의 ‘AI 봇이 보는 내 홈페이지’ 칸을 만들려고 GPTBot 식별 정보로 홈페이지 HTML 을 최대 200KB, 6초까지 한 번 더 받아 글자 수 등을 셉니다. JavaScript 는 실행하지 않고 내용은 저장하지 않으며, 같은 <code>GenRankCheck-Simulation</code> 표시가 붙습니다. 공유 카드 그림도 링크에 시뮬레이션을 끄지 않았을 때만(<code>probe=1</code>) 이 요청을 보냅니다.</li>
        <li>같은 도메인은 24시간 동안 다시 요청하지 않고(캐시), 도메인당 분당 3회, 서비스 전체로는 분당 30회로 제한합니다(5회 요청 기준. 6번째 요청은 점검 API의 도메인당 분당 5회, IP당 분당 10회 제한을 따릅니다). 결과는 서버에 저장하지 않습니다.</li>
        <li>점검 입력창의 ‘AI 봇 접속 끄기’를 켜면 6번을 포함해 이 요청들을 보내지 않습니다(주소에 <code>&amp;probe=0</code>).</li>
        <li>판정은 2xx와 3xx면 허용, 401, 403, 451이면 차단 또는 챌린지입니다. 429, 5xx, 404, 시간 초과는 ‘판정 불가’(허용도 차단도 아님). 기준(일반 브라우저) 응답이 허용이 아니면 봇과의 차이를 비교하지 않습니다.</li>
      </ul>
      <h2 id="collection">무엇을 어떤 이름으로 가져오는가</h2>
      <p>점검기는 GenRankCheck라는 이름으로 입력한 도메인의 robots.txt를 먼저 읽습니다. 그 파일이 GenRankCheck나 모든 봇(*)에게 막아 둔 경로는 요청하지 않고, 화면에 요청하지 않았다고 적습니다. 허용된 경우에만 llms.txt, sitemap.xml, 홈페이지를 읽으며 리다이렉트로 옮겨 가는 곳에서도 다시 확인합니다. robots.txt가 서버 오류나 429를 돌려주면 아무것도 더 요청하지 않습니다. 표본 수집 스크립트도 같은 규칙을 따르고, 출입 명부는 robots.txt 파일만 읽습니다. 답 검문소는 붙여넣은 글에서 주소만 서버로 보내고, 그 사이트의 robots.txt만 읽은 뒤 저장하지 않습니다. 대화 공유 링크는 서비스 약관 때문에 열지 않습니다. 순위와 인용 자료는 발급받은 키로 GenRank API를 불러 가져옵니다.</p>

      <h2 id="research">방법과 선행 연구</h2>
      <p>점검 규칙은 아래 문서에 근거합니다. 2026-12-22~23 에 원문 페이지를 열어 제목과 날짜, 핵심 수치를 확인한 것만 실었고, 확인하지 못한 자료는 뺐습니다. <code>noai</code>, <code>noimageai</code> 메타와 <code>ai.txt</code> 는 신뢰할 출처를 찾지 못해 <b>표준으로 보지 않으며</b> 점검하지 않습니다. 벤더 블로그(HasData)와 초안(aipref)은 참고용으로 표시했습니다.</p>
      <details>
      <summary>근거 문서 {REFS.length}개 보기</summary>
      <ul className="refs">
        {REFS.map((r) => (
          <li key={r.id} id={`ref-${r.id}`}>
            <a href={r.url} rel="noopener">{r.title}</a> ({r.org}, {r.date}). {plainUa(r.summary)}
            <small style={{ display: "block", color: "var(--ink-2)" }}>이 앱에서 쓰는 곳: {plainUa(r.uses)}</small>
          </li>
        ))}
      </ul>
      </details>
      <h2 id="self">이 사이트의 AI 준비도 점검 결과</h2>
      <p>
        이 사이트의 열람 허가 배지:{" "}
        <a href={`/check?domain=${encodeURIComponent(new URL(SITE_URL).host)}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/api/badge?domain=${encodeURIComponent(new URL(SITE_URL).host)}`} alt="이 사이트의 AI 열람 허가 배지" height={24} loading="lazy" style={{ verticalAlign: "middle" }} />
        </a>
        {" "}내 사이트 결과 화면에서 같은 배지의 HTML이나 마크다운 코드를 복사할 수 있어요.
      </p>
      <p>이 사이트도 /check 와 같은 판정 로직으로 배포할 때 스스로 점검합니다.</p>
      <p><Badge score={me.score} reading={me.reading} /> <Stamp3 stamps={me.stamps} labels /></p>
      {me.todo.length > 0 ? <ul>{me.todo.map((t) => <li key={t}>{t}</li>)}</ul> : <p>고칠 곳이 없습니다.</p>}
      <p>위 배지와 별도로, 배포본(ai-readable-site-check.vercel.app)을 <Link href="/check?domain=ai-readable-site-check.vercel.app">/check</Link> 로 직접 점검한 결과는 <b>100점</b>(AI 크롤러 9종 허용, robots.txt, sitemap, llms.txt, https 모두 확인, 2026-12-22 확인)이었습니다.</p>
      <p className="hint">위 배지는 빌드 때 계산한 것입니다. 배포된 사이트의 실제 /robots.txt 를 지금 읽어 보려면 {SITE_URL.startsWith("http://localhost") ? "배포 후 " : ""}<a href={`/check?domain=${encodeURIComponent(me.host)}`}>배포본 점검하기</a>를 누르세요.</p>
      {!me.reading.https && <p className="hint">https 항목은 배포 주소가 https 일 때 통과합니다(지금 주소: {me.host}).</p>}
      <h2>열림 점수(준비도, 0~100)</h2>
      <p>화면의 ‘열림 점수’는 문서와 메타에서 ‘준비도’라고도 부르는 같은 값입니다. 이 앱이 계산한 파생 지표이며 GenRank.com의 점수가 아닙니다.</p>
      <ul>
        <li>robots.txt 존재 20점</li>
        <li>AI 크롤러 9종 허용 비율 40점 (일부 허용은 절반, robots.txt가 없으면 기본 허용으로 만점, 판독 불가는 절반)</li>
        <li>sitemap 15점, llms.txt 15점, https 10점</li>
        <li>429, 403, 시간 초과로 읽지 못한 sitemap과 llms.txt는 없다고 보지 않고 절반만 셉니다. robots.txt 자체가 429이면 점수를 매기지 않습니다</li>
      </ul>
      <h2>읽는 법과 한계</h2>
      <ul>
        {(st?.limitations ?? []).map((l) => <li key={l}>{plainUa(l)}</li>)}
        <li>상관은 인과가 아닙니다. 크롤러를 열었다고 순위가 오른다는 뜻이 아닙니다.</li>
        <li>측정되지 않은 사이트는 “—”로 두고 평균에서 제외합니다.</li>
        <li>사이트가 자동 접속을 막으면(403 등) 읽지 못한 것이지 “없다”는 뜻이 아닙니다. GenRank 값과 직접 확인값이 다를 수 있습니다(읽는 시점과 접속 주체가 달라서).</li>
        <li>점검 결과: 서버에는 저장하지 않고, 점검 이력은 이 브라우저에만 저장됩니다.</li>
        <li>특정 브랜드를 보증하거나 비방하지 않습니다.</li>
      </ul>
      <Faq items={[FAQ_BLOCKED, FAQ_LLMS, FAQ_GPTBOT, FAQ_PRIVACY]} />
      <SourceNote what="reading" />
    </>
  );
}
