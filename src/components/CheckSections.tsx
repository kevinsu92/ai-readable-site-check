"use client";
import { genrankSourcesUrl, genrankCategoryUrl } from "@/lib/genrank";
import { kstDateTime } from "@/lib/date";
import type { ProbeSummary } from "@/lib/ua-probe";
import type { Verdict } from "@/lib/verdict";
import { typeLabel } from "@/lib/labels";
import type { CheckResult } from "@/lib/check";
import type { Compare } from "@/lib/compare";
import type { DomainLookup } from "@/lib/live";

// 점검 결과 화면의 칸들. 상태와 요청은 CheckClient.tsx 가 맡고 여기서는 받은 값을 그리기만 한다.

/** 브랜드 판정(verdict) 한 곳에서만 문구를 만든다: 같은 사이트에 상반된 문장이 나오지 않는다 */
export function VerdictBody({ v, g, host, savedWeek }: { v?: Verdict; g?: DomainLookup; host: string; savedWeek?: string | null }) {
  if (!v) return null;
  if (v.state === "found") {
    const live = v.source === "live" && g?.state === "found";
    return (
      <>
        <p><b>{host}</b>의 GenRank.com 브랜드 이름은 <a href={v.url} rel="noopener">{v.name}</a>입니다{live && g?.week ? ` (측정 ${g.week} 주)` : v.source === "saved" ? ` (저장해 둔 ${savedWeek ? `${savedWeek} 주 ` : ""}표본 기준)` : ""}.</p>
        {v.categories.length > 0 && <p>AI 추천 순위: {v.categories.slice(0, 3).map((c, i) => <span key={c.key}>{i > 0 && ", "}<a href={genrankCategoryUrl(c.key)} rel="noopener">{c.name}</a> {c.rank}위/{c.total}곳</span>)}</p>}
        {live && v.citedAnswers != null && <p>GenRank 브랜드 기록으로는 최근 4주 동안 AI 답변 <b>{v.citedAnswers.toLocaleString("ko-KR")}건</b>이 이 사이트를 출처로 인용했습니다. 이번 주 각주를 센 횟수와는 세는 법이 달라요.</p>}
        {live && g?.trend && g.trend.points.length > 1 && <p>4주 순위 추세({g.trend.category}): {g.trend.points.map((p) => `${p.rank}위`).join(", ")}</p>}
        {live && g?.sources && g.sources.length > 0 && <p>이 브랜드를 답할 때 AI가 인용한 출처: {g.sources.map((x) => `${x.domain}(${typeLabel(x.type)}, ${x.answers}건)`).join(", ")}</p>}
        {live && g?.coMentions && g.coMentions.length > 0 && <p>함께 언급된 브랜드: {g.coMentions.map((x) => x.name).join(", ")}</p>}
        {!live && <p className="hint">{g?.message ?? "GenRank에서 새로 읽지 못해 저장해 둔 순위를 보여 드려요."}</p>}
      </>
    );
  }
  if (v.state === "not_found") return <p>GenRank 순위에 등록된 사이트가 아닙니다(등록 웹사이트 기준 검색, 결과 없음).</p>;
  return <p className="hint">{v.message ?? "GenRank 조회를 하지 못했습니다."} GenRank 브랜드인지 확인하지 못했고, 저장 표본에도 이 도메인은 없습니다.</p>;
}

/** 같은 카테고리 AI 추천 상위 10곳과 준비도를 한 목록에 놓고, 한 문장으로 요약한다 */
export function CompareCard({ c, score, verdict }: { c?: Compare; score: number | null; verdict?: Verdict }) {
  if (!c || score === null) return null;
  return (
    <aside className="card" id="compare-card" aria-label="같은 카테고리 비교" data-testid="compare-card">
      <h3>같은 카테고리 상위 브랜드와 비교</h3>
      {c.state === "ok" && c.category ? (
        <>
          {c.sentence && <p><b>{c.sentence}</b></p>}
          {c.rows.every((r) => r.you || r.ready === null) ? <p className="hint">상위 10곳은 아직 이 앱이 읽지 않아 표를 만들지 않았어요.</p> : <div className="comparetable">
            <table>
              <caption className="sr">{c.category.name} AI 추천 상위 10곳과 내 사이트의 열림 점수</caption>
              <thead><tr><th scope="col">순위</th><th scope="col">사이트</th><th scope="col">열림 점수</th></tr></thead>
              <tbody>
                {[...c.rows].sort((a, b) => (a.you ? 0 : 1) - (b.you ? 0 : 1) || (a.rank ?? 99) - (b.rank ?? 99)).map((r) => (
                  <tr key={r.id ?? "you"} className={r.you ? "self" : undefined}>
                    <td>{r.rank ?? "나"}</td>
                    <th scope="row">{r.name}{r.you ? " (점검한 사이트)" : ""}</th>
                    <td>{r.ready === null ? "측정 전" : `${r.ready}점`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
          <p className="source"><a href={genrankCategoryUrl(c.category.key)} rel="noopener">원문: GenRank.com {c.category.name} 순위</a>{c.week ? `, ${c.week} 주 측정` : ""}. 열림 점수는 이 앱이 robots.txt와 llms.txt, sitemap으로 계산한 값이라 GenRank 점수와는 다릅니다.</p>
        </>
      ) : c.state === "no_category" ? (
        <p>{verdict?.state === "found" ? "이 브랜드의 카테고리 정보가 없어 카테고리 비교는 하지 않습니다." : verdict?.state === "unknown" ? "지금은 GenRank 순위를 확인하지 못했어요. 나중에 다시 점검해 주세요." : "GenRank 순위에 등록된 사이트가 아니어서 카테고리 비교는 하지 않습니다."}</p>
      ) : (
        <p className="hint">{c.message ?? "카테고리 비교를 하지 못했습니다."}</p>
      )}
      {c.sample && <p data-testid="sample-standing">저장 표본 {c.sample.n}곳(GenRank가 사이트를 읽은 브랜드) 중 <b>{c.sample.lowerPct}%</b>보다 준비도가 높습니다. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>}
    </aside>
  );
}

const KIND_LABEL = { allowed: "허용", blocked: "차단 또는 확인 요구", unknown: "판정 불가", not_sent: "요청하지 않음" } as const;
const DECL_LABEL: Record<string, string> = { open: "허용", partial: "일부 경로 제한", closed: "금지" };

/** 선언(robots.txt) 대 실제(UA별 응답 코드) — 불일치를 따로 강조한다 */
export function ProbeSection({ p }: { p?: ProbeSummary }) {
  if (!p || p.state === "skipped") return <p className="hint">AI 봇으로 요청한 응답은 확인하지 않았습니다(robots.txt 선언만 점검).</p>;
  if (p.state === "rate_limited") return <p className="hint" role="status">{p.note}</p>;
  const mism = p.rows.filter((r) => r.mismatch);
  return (
    <section id="probe-section" aria-label="선언 대 실제 응답" data-testid="probe-section">
      <h3>AI 봇 이름으로 홈페이지를 요청한 응답</h3>
      <p className="hint">일반 브라우저 요청은 {p.baseline?.status ?? "응답 없음"}{p.baseline ? ` (${KIND_LABEL[p.baseline.kind]})` : ""}였어요. {p.at ? `${kstDateTime(p.at)}에 ` : ""}robots.txt가 허용한 봇 이름으로만 접속해 서버가 뭐라고 답하는지 확인했어요. 이 결과는 24시간 동안 그대로 보여 드려요. robots.txt가 막아 둔 봇으로는 요청하지 않아요.</p>
      {mism.length > 0 ? (
        <div className="empty" role="status" style={{ textAlign: "left" }} data-testid="probe-mismatch">
          <b>robots.txt는 허용인데 서버가 거절했어요</b>
          <ul>{mism.map((m) => <li key={m.token}><b>{m.label}</b>: {m.mismatch}</li>)}</ul>
        </div>
      ) : p.baseline?.kind === "allowed" ? <p>robots.txt에서 허용한 봇을 서버가 거절한 경우는 없었어요.</p> : null}
      <div className="tablewrap">
        <table>
          <caption className="sr">AI 봇별 robots.txt 선언과 실제 응답</caption>
          <thead><tr><th scope="col">봇</th><th scope="col">robots.txt 선언</th><th scope="col">실제 응답</th></tr></thead>
          <tbody>
            {p.rows.map((r) => (
              <tr key={r.token}>
                <th scope="row">{r.label}</th>
                <td>{r.declared ? DECL_LABEL[r.declared] : "선언 없음"}</td>
                <td>{r.actual.kind === "not_sent" ? "robots.txt가 막아 두어 요청하지 않았어요" : `${r.actual.status ?? "응답 없음"}, ${KIND_LABEL[r.actual.kind]}`}{r.mismatch ? " (선언과 달라요)" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {p.note && <p className="hint">{p.note}</p>}
      <p className="hint">‘차단 또는 확인 요구’는 서버가 접근을 거절한 응답이에요. ‘판정 불가’는 오류가 났거나 요청이 너무 잦았거나 시간이 넘은 경우예요. 그래서 허용으로도 차단으로도 세지 않아요.</p>
    </section>
  );
}

/** 결과 위쪽에 바로 보이는 한 줄 요약 ①: 같은 카테고리 상위와의 비교(집계 문장, 브랜드 이름 없음) */
export function CompareLine({ c, score, verdict, onOpen }: { c?: Compare; score: number | null; verdict?: Verdict; onOpen: () => void }) {
  const src = c?.state === "ok" && c.category ? <> <a href={genrankCategoryUrl(c.category.key)} rel="noopener">원문: GenRank.com {c.category.name}</a>{c.week ? `, ${c.week} 주 측정` : ""}</> : null;
  if (!c || score === null) return <>같은 카테고리 비교는 점수를 계산하지 못해 하지 않았어요.</>;
  if (c.state === "ok" && c.category) {
    const others = c.rows.filter((x) => !x.you && x.ready !== null) as { ready: number }[];
    if (others.length >= 3) {
      const avg = Math.round(others.reduce((a, x) => a + x.ready, 0) / others.length);
      return (
        <>
          <b>같은 카테고리({c.category.name}) 상위 {others.length}곳 평균 {avg}점, 이 사이트 {score}점</b>{". "}
          <button type="button" className="linkbtn" data-testid="open-compare" onClick={onOpen}>비교 표 보기</button>{src}
        </>
      );
    }
    const known = c.rows.filter((x) => !x.you && x.ready !== null).slice(0, 3);
    return (
      <>
        <b>같은 카테고리({c.category.name}) 상위 10곳 중 사이트를 읽은 곳이 {known.length}곳뿐이라 평균은 내지 않아요.</b>{" "}
        {known.length > 0 ? `비교할 수 있는 곳: ${known.map((x) => `${x.name} ${x.ready}점`).join(", ")}, 이 사이트 ${score}점. ` : `이 사이트 ${score}점은 비교할 곳이 아직 없어요. `}
        나머지는 GenRank가 월 1회 사이트를 읽으면 채워져요. <button type="button" className="linkbtn" onClick={onOpen}>비교 표에서 순위 보기</button>{src}
      </>
    );
  }
  if (c.state === "no_category") return <>{verdict?.state === "found" ? "이 브랜드의 카테고리 정보가 없어 카테고리 비교는 없어요." : verdict?.state === "unknown" ? "지금은 GenRank 순위를 확인하지 못했어요. 나중에 다시 점검해 주세요." : "GenRank 순위에 등록된 사이트가 아니라 카테고리 비교는 없어요."}</>;
  return <>{c.message ?? "카테고리 비교를 하지 못했어요."}</>;
}

/** 사람이 보는 화면 vs AI 봇이 JavaScript 없이 읽는 글자 */
export function BotViewSection({ b }: { b?: CheckResult["botView"] }) {
  if (!b) return null;
  if (b.state !== "done") return <section id="botview-section" aria-label="AI 봇이 읽는 글자" data-testid="botview-section"><h3>AI 봇이 보는 내 홈페이지</h3><p className="hint">{b.note}</p></section>;
  const v = b.view;
  const j = b.judge;
  return (
    <section id="botview-section" aria-label="AI 봇이 읽는 글자" data-testid="botview-section">
      <h3>AI 봇이 보는 내 홈페이지</h3>
      <p>
        <b data-testid="bot-chars">AI 봇이 읽는 글자 {v.textChars.toLocaleString("ko-KR")}자</b>
        . 링크는 {v.links}개이고 구조화 데이터(JSON-LD)는 {v.jsonLd ? `${v.jsonLd}개` : "없어요"}. 스크립트가 HTML의 {Math.round(v.scriptShare * 100)}%를 차지해요.
      </p>
      {j.level !== "ok" && (
        <div className="empty" role="status" style={{ textAlign: "left" }} data-testid="botview-warn">
          <p><b>{j.level === "empty" ? "AI 봇에게 비어 보이는 사이트일 수 있어요." : "JavaScript 로만 그려지는 내용이 많을 수 있어요."}</b> {j.reason}</p>
          <p className="hint">꼭 그렇다는 뜻은 아니에요. 사람 눈에는 글이 가득해도 JavaScript를 실행하지 않고 HTML만 읽으면 위의 글자밖에 안 보여요. Vercel 의 2024년 12월 17일 글에 따르면 당시 GPTBot, ClaudeBot, PerplexityBot은 JavaScript를 실행하지 않았고 Gemini와 AppleBot은 실행했어요(지금은 다를 수 있어요). 중요한 소개 문장과 상품명, 가격은 HTML 안에 글자로 넣어 두면 어떤 봇이든 읽을 수 있어요.</p>
        </div>
      )}
      <dl className="botview">
        <dt>제목</dt><dd>{v.title || "없음"}</dd>
        <dt>설명(meta description)</dt><dd>{v.description || "없음"}</dd>
        <dt>큰 제목(h1)</dt><dd>{v.h1.length ? v.h1.join(" / ") : "없음"}</dd>
        {v.headings.length > 0 && (<><dt>소제목(h2, h3)</dt><dd>{v.headings.join(" / ")}</dd></>)}
        <dt>noscript 안내</dt><dd>{v.noscriptChars ? `${v.noscriptChars.toLocaleString("ko-KR")}자` : "없음"}</dd>
        <dt>본문 앞부분</dt><dd>{v.preview || "읽히는 글자가 없어요"}</dd>
      </dl>
      <p className="hint">GPTBot 이름으로 홈페이지를 한 번 요청해 받은 HTML(최대 200KB)에서 글자를 뽑았어요. JavaScript 는 실행하지 않았고 서버에는 저장하지 않아요. AI 봇 접속을 끄면 이 요청도 보내지 않아요. 요청 끝에는 ‘GenRankCheck-Simulation’ 표시가 붙어요.</p>
    </section>
  );
}

/** 허가증의 GenRank 칸: 순위 숫자와 원문 링크를 같은 칸에 둔다(브랜드로 등록된 경우에만) */
export function CertRank({ v, week, footnoted }: { v?: Verdict; week: string; footnoted: boolean }) {
  if (v?.state === "unknown") return <p className="cr-none">지금은 GenRank 순위를 확인하지 못했어요. 나중에 다시 점검해 주세요.</p>;
  if (!v || v.state !== "found") return <p className="cr-none">GenRank.com 브랜드 순위에 등록된 사이트가 아니어서 순위는 없어요.</p>;
  const c = v.categories[0];
  const live = v.source === "live";
  return (
    <>
      <p className="cr-k">GenRank.com {c ? `${c.name} 순위` : "순위"}</p>
      {c && <p className="cr-v"><b>{c.rank}위</b> / {c.total}곳</p>}
      {/* 위에 이번 주 각주 횟수가 있으면 세는 법이 다른 수를 나란히 두지 않는다 */}
      {!footnoted && live && v.citedAnswers != null && <p className="cr-s">브랜드 기록으로는 최근 4주 AI 답변 <b>{v.citedAnswers.toLocaleString("ko-KR")}건</b>이 인용</p>}
      <p className="cr-src"><a href={v.url} rel="noopener">원문: GenRank.com{/^genrank/i.test(v.name ?? "") ? "" : ` ${v.name ?? ""}`}</a>{week ? `, ${week} 측정` : ""}{live ? "" : " (저장해 둔 값)"}</p>
    </>
  );
}

/** 한 줄 요약 ②: AI 봇 UA 응답이 robots.txt 선언과 같은지 */
export function ProbeLine({ p, onOpen }: { p?: ProbeSummary; onOpen: () => void }) {
  if (!p || p.state === "skipped") return <>AI 봇으로 요청한 응답은 확인하지 않았어요(AI 봇 접속을 껐어요).</>;
  if (p.state === "rate_limited") return <>AI 봇으로 요청한 응답은 요청이 많아 확인하지 못했어요. 잠시 뒤 다시 점검해 보세요.</>;
  if (p.baseline?.kind === "not_sent") return <>robots.txt가 막아 두었거나 읽지 못해 홈페이지를 요청하지 않았어요.</>;
  if (p.baseline?.kind !== "allowed") return <>{p.baseline?.kind === "blocked" ? "서버가 일반 브라우저 요청도 허용하지 않아" : p.baseline?.status === 429 ? "요청이 많다고 거절해" : "첫 화면이 정상 응답을 주지 않아"} AI 봇 응답을 비교하지 못했어요.</>;
  const sent = p.rows.filter((x) => x.actual.kind !== "not_sent");
  const held = p.rows.length - sent.length;
  const refused = sent.filter((x) => x.mismatch).length;
  return (
    <>
      <b>{sent.length === 0 ? `robots.txt가 막아 둔 ${held}종 이름으로는 요청하지 않았어요` : refused ? `허용해 둔 봇 ${sent.length}종 중 ${refused}종을 서버가 거절해요` : `요청한 AI 봇 ${sent.length}종을 서버가 거절하지 않았어요`}</b>
      {held && sent.length ? `. robots.txt가 막아 둔 ${held}종은 요청하지 않았어요.` : "."}{" "}
      <button type="button" className="linkbtn" data-testid="open-probe" onClick={onOpen}>봇별 응답 보기</button>
    </>
  );
}
