import Link from "next/link";
import { citedFact, factLead, factWhy } from "@/lib/cited-fact";
import { citedDomains, getStats, probeDate, naverFree, pct, scopeCounts, SCOPE_LABEL, SCOPE_ORDER, TYPE_LABEL, CORE_LABEL } from "@/lib/stats";
import { SourceNote } from "./ui";
import ShareLink from "./ShareLink";
import Facade, { type Pane } from "./Facade";
import CitedList, { type CitedRowView } from "./CitedList";
import { genrankBrandUrl, genrankSourcesUrl } from "@/lib/genrank";
import { findBrandByHost } from "@/lib/data";

const PANE: Record<string, Pane> = { full: "shut", partial: "half", none: "lit", unknown: "unknown" };
const ciText = (r: { ci95: [number, number] }) => `${Math.round(r.ci95[0] * 100)}~${Math.round(r.ci95[1] * 100)}%`;
const SEG: Record<string, { color: string; mark: string; meaning: string }> = {
  full: { color: "var(--stamp)", mark: "✕", meaning: "핵심 AI 크롤러 4종 중 하나 이상이 robots.txt 에서 사이트 전체(Disallow: /)를 막음" },
  partial: { color: "var(--warn)", mark: "◐", meaning: "전체 차단은 없고 특정 경로만 Disallow" },
  none: { color: "var(--ok)", mark: "✓", meaning: "robots.txt 가 없거나 핵심 4종에 대한 차단이 없음" },
  unknown: { color: "var(--ink-2)", mark: "?", meaning: "robots.txt 를 읽지 못함 (403, 429, 연결 실패)" },
};

/** 출처 사이트 지도: AI 가 많이 인용하는 도메인의 AI 크롤러 허용·차단 (robots.txt 기준) */
export default function SourceMap({ compact = false }: { compact?: boolean }) {
  const c = getStats()?.cited_sources;
  const top = c?.top100_weighted;
  if (!c || !top) return null;
  const { list, complete } = citedDomains();
  const counts = scopeCounts(list);
  const probed = probeDate();
  const types = Object.entries(c.by_type_top100 ?? {}).sort((a, b) => b[1].domains - a[1].domains);
  const r = top.any_core_ai_crawler_closed_of_robots_found;
  const nf = naverFree();
  const fact = citedFact();
  const fullTop = list.filter((d) => d.scope === "full").sort((a, b) => b.responses - a.responses);
  const rows: CitedRowView[] = list.map((d) => ({
    host: d.host, typeLabel: TYPE_LABEL[d.type] ?? d.type, responses: d.responses, scope: d.scope, scopeLabel: SCOPE_LABEL[d.scope],
    blockedText: d.scope === "full" ? `핵심 4종 중 ${d.core_blocked}종 전체 차단${d.closed.length ? `: ${d.closed.map((x) => CORE_LABEL[x] ?? x).join(", ")}` : ""}` : d.scope === "partial" ? "전체 차단은 없고 일부 경로만 제한" : d.scope === "none" ? "robots.txt 기준 차단 없음" : "robots.txt 를 읽지 못함",
    checked: d.probed_at ?? probed, sourcesUrl: genrankSourcesUrl(), week: c.week_start ?? "", genrankUrl: (() => { const b = findBrandByHost(d.host); return b ? genrankBrandUrl(b.slug) : null; })(),
  }));
  return (
    <section aria-labelledby="srcmap">
      <h2 id="srcmap">출처 사이트 지도 <ShareLink anchor="srcmap" label="출처 사이트 지도" /></h2>
      {fact && (
        <p data-testid="cited-fact"><b>{factLead(fact)}</b> <small style={{ display: "block", color: "var(--mute)" }}>{factWhy(fact)}</small></p>
      )}
      <p className="lead">
        GenRank.com 에서 AI 답변이 가장 많이 인용한 국내 도메인 {top.domains}곳 가운데 robots.txt 파일이 있는 {r.n}곳 중 <b className="num">{r.k}곳({pct(r.rate)}, 95% 신뢰구간 {ciText(r)})</b>이 핵심 AI 크롤러 4종 중 하나 이상을 <b>사이트 전체(Disallow: /)</b>로 막았습니다. 이 숫자가 아래 그림의 ‘전체 차단’입니다. robots.txt 가 없는 곳은 그림에서 ‘차단 없음’에 넣었고 이 {r.n}곳에는 들지 않아요. 차단 여부는 <b>robots.txt 기준</b>이며 학습이나 검색 이용 허용 여부나 법적 효력을 뜻하지 않습니다.
      </p>
      <p className="hint">도메인 이름은 인터넷에 공개된 사이트의 주소라 그대로 표시하며, 특정 사이트를 평가하려는 것이 아닙니다. robots.txt 확인일 {probed} KST.</p>

      {complete && (
        <figure className="chart">
          <figcaption>인용 상위 {list.length}개 도메인의 robots.txt 범위</figcaption>
          <div role="img" aria-label={SCOPE_ORDER.map((k) => `${SCOPE_LABEL[k]} ${counts[k]}곳`).join(", ")}>
            <Facade big cols={20} parts={SCOPE_ORDER.map((k) => [PANE[k], counts[k]] as [Pane, number])} />
          </div>
          <ul className="legend" aria-label="범례">
            {SCOPE_ORDER.map((k) => <li key={k}><i className={`pane pane-${PANE[k]}`} aria-hidden="true" /> {SCOPE_LABEL[k]} {counts[k]}곳</li>)}
          </ul>
          <details>
            <summary>표로 보기</summary>
            <div className="tablewrap" tabIndex={0} role="region" aria-label="출처 사이트 표">
              <table>
                <caption className="sr">robots.txt 로 AI 크롤러를 닫은 범위별 곳 수</caption>
                <thead><tr><th scope="col">범위</th><th scope="col">곳 수</th><th scope="col">뜻</th></tr></thead>
                <tbody>{SCOPE_ORDER.map((k) => <tr key={k}><th scope="row">{SCOPE_LABEL[k]}</th><td>{counts[k]}</td><td>{SEG[k].meaning}</td></tr>)}</tbody>
              </table>
            </div>
          </details>
        </figure>
      )}

      {!compact && (
        <>
          <h3 id="by-crawler">크롤러별 전체 차단 비율 (확인 {r.n}곳) <ShareLink anchor="by-crawler" label="크롤러별 전체 차단 비율" /></h3>
          <ul className="cards">
            {([["gptbot", top.gptbot_closed], ["claudebot", top.claudebot_closed], ["google-extended", top.google_extended_closed], ["perplexitybot", top.perplexitybot_closed]] as const).map(([k, v]) => (
              <li key={k} className="bookcard norank">
                <span className="rk">{v.k}</span>
                <span className="nm"><strong>{CORE_LABEL[k]}</strong><small>{v.k}/{v.n}곳 차단</small><small>95% 신뢰구간 {ciText(v)}</small></span>
                <span className="st" />
                <span className="sc">{pct(v.rate)}</span>
                <span className="fc"><Facade cols={46} parts={[["shut", v.k], ["lit", v.n - v.k]]} /></span>
              </li>
            ))}
          </ul>
          <h3 id="by-type">출처 유형별 <ShareLink anchor="by-type" label="출처 유형별 통계" /></h3>
          <ul className="cards">
            {types.map(([t, v]) => (
              <li key={t} className="bookcard norank">
                <span className="rk">{v.domains}</span>
                <span className="nm">
                  <strong>{TYPE_LABEL[t] ?? t}</strong>
                  <small>{v.any_core_ai_crawler_closed_of_robots_found.n === 0 ? "robots.txt 확인 0곳" : `차단 ${v.any_core_ai_crawler_closed_of_robots_found.k}/${v.any_core_ai_crawler_closed_of_robots_found.n}곳`}{v.robots_found.n < 10 ? ", 표본 적음" : ""}</small>
                  {v.any_core_ai_crawler_closed_of_robots_found.n > 0 && <small>95% 신뢰구간 {ciText(v.any_core_ai_crawler_closed_of_robots_found)}</small>}
                </span>
                <span className="st">{v.citation_weighted?.closed_core_share_of_probed !== undefined ? `인용 횟수 가중 ${pct(v.citation_weighted.closed_core_share_of_probed)}` : ""}</span>
                <span className="sc">{v.any_core_ai_crawler_closed_of_robots_found.n ? pct(v.any_core_ai_crawler_closed_of_robots_found.rate) : "—"}</span>
                <span className="fc"><Facade cols={40} parts={[["shut", v.any_core_ai_crawler_closed_of_robots_found.k], ["lit", v.any_core_ai_crawler_closed_of_robots_found.n - v.any_core_ai_crawler_closed_of_robots_found.k]]} /></span>
              </li>
            ))}
          </ul>
          <h3>인용 상위 {list.length}개 도메인 전체 목록</h3>
          <CitedList rows={rows} scopes={SCOPE_ORDER.map((k) => ({ key: k, label: SCOPE_LABEL[k], n: counts[k] }))} />
        </>
      )}

      {compact && fullTop.length > 0 && (
        <>
          <h3>인용이 많은데 AI 크롤러를 전체 차단한 도메인 (상위 5)</h3>
          <ul className="cards">
            {fullTop.slice(0, 5).map((d) => (
              <li key={d.host} className="bookcard norank">
                <span className="rk">✕</span>
                <span className="nm"><strong>{d.host}</strong><small>{TYPE_LABEL[d.type] ?? d.type}, 인용 응답 {d.responses.toLocaleString("ko-KR")}건</small><small>{c.week_start} 주 집계</small><small>{d.probed_at ?? probed} KST 확인</small><small><a href={genrankSourcesUrl()} rel="noopener">GenRank 인용 출처</a></small></span>
                <span className="st">핵심 4종 중 {d.core_blocked}종 전체 차단 (robots.txt 기준)</span>
                <span className="sc" />
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="hint">
        인용 횟수로 가중하면 {top.citation_weighted?.closed_core_share_of_probed !== undefined ? pct(top.citation_weighted.closed_core_share_of_probed) : "—"}입니다(가중 비율은 신뢰구간 미산출, 국내 포털 도메인 비중이 큼).
        {nf ? ` 네이버, 다음·카카오, 네이트 도메인을 빼면 가중 ${pct(nf.weighted.share)}(인용 응답 ${nf.weighted.answers_closed.toLocaleString("ko-KR")}/${nf.weighted.answers_total.toLocaleString("ko-KR")}건), 비가중 ${nf.unweighted.k}/${nf.unweighted.n}곳(${pct(nf.unweighted.rate)}, 95% 신뢰구간 ${ciText(nf.unweighted)})입니다.` : ""} 인용은 검색형 AI 응답 기준이고 크롤링 허용과는 별개 개념입니다.
      </p>
      {nf?.family_definition && <p className="hint">{nf.family_definition} {nf.method}</p>}
      {compact && <p><Link className="btn ghost" href="/crawlers">출처 사이트 지도 전체 보기</Link></p>}
      <SourceNote href={genrankSourcesUrl()} linkText="원문: GenRank.com 인용 출처 순위" what="reading" label={`출처 인용 집계는 ${c.week_start ?? ""} 주 기준이고 robots.txt는 직접 확인했어요`} />
    </section>
  );
}
