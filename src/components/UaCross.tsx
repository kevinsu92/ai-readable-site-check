import ShareLink from "./ShareLink";
import Link from "next/link";
import { pct, plainUa, uaProbeView, type UaScope } from "@/lib/stats";
import { SourceNote } from "./ui";

const ciText = (c?: [number, number]) => (c ? `95% 신뢰구간 ${Math.round(c[0] * 100)}~${Math.round(c[1] * 100)}%` : "신뢰구간 미산출");
const frac = (x: { n: number; k: number; rate: number; ci?: [number, number] }) => `${x.n.toLocaleString("ko-KR")}쌍 중 ${x.k.toLocaleString("ko-KR")}쌍(${pct(x.rate)})`;

/** 2x2 교차표: 선언(robots.txt) × 실제(응답). 색뿐 아니라 기호·글자로도 구분하고, 표 자체가 대체 텍스트다. */
function Cross2x2({ s }: { s: UaScope }) {
  const c = s.cells ?? {};
  const row = (label: string, a: number, b: number) => {
    const t = a + b || 1;
    return { label, a, b, pa: a / t, pb: b / t };
  };
  const allow = row("선언: 허용", c.allow_allow ?? 0, c.allow_block ?? 0);
  const block = row("선언: 금지", c.block_allow ?? 0, c.block_block ?? 0);
  const cell = (n: number, share: number, ok: boolean) => (
    <td>
      <span className={`pill ${ok ? "pill-open" : "pill-closed"}`}>{ok ? "✓ 일치" : "⚠ 어긋남"}</span>
      <br />{n.toLocaleString("ko-KR")}쌍 ({pct(share)})
    </td>
  );
  return (
    <figure className="chart">
      <figcaption>{s.label}: 선언(robots.txt)과 실제 응답이 일치한 쌍과 어긋난 쌍 (일반 브라우저 요청이 허용인 도메인)</figcaption>
      {[allow, block].map((r) => (
        <div key={r.label} aria-hidden="true" style={{ display: "flex", height: 18, margin: "6px 0", border: "1px solid var(--rule)", borderRadius: 3, overflow: "hidden" }}>
          <span style={{ width: `${r.pa * 100}%`, background: r.label.includes("허용") ? "var(--ok)" : "var(--warn)" }} />
          <span style={{ width: `${r.pb * 100}%`, background: r.label.includes("허용") ? "var(--stamp)" : "var(--ok)" }} />
        </div>
      ))}
      <div className="tablewrap">
        <table>
          <caption className="sr">선언과 실제 응답의 교차표</caption>
          <thead><tr><th scope="col">선언 \ 실제 응답</th><th scope="col">실제 허용 (2xx, 3xx)</th><th scope="col">실제 차단 (401, 403, 429, 451, 5xx)</th></tr></thead>
          <tbody>
            <tr><th scope="row">{allow.label}</th>{cell(allow.a, allow.pa, true)}{cell(allow.b, allow.pb, false)}</tr>
            <tr><th scope="row">{block.label}</th>{cell(block.a, block.pa, false)}{cell(block.b, block.pb, true)}</tr>
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default function UaCross() {
  const v = uaProbeView();
  if (!v) return null;
  const main = v.scopes[0];
  return (
    <section id="declared" aria-labelledby="declared-h">
      <h2 id="declared-h">선언 vs 실제: robots.txt가 막는다는 말과 서버의 응답 <ShareLink anchor="declared" label="선언 vs 실제 통계" /></h2>
      <p className="lead">
        홈페이지를 일반 브라우저와 AI 봇(GPTBot과 ClaudeBot, PerplexityBot을 흉내 낸 것)의 식별 정보로 1회씩 요청해 robots.txt 선언과 실제 응답을 비교했습니다. 표본 {v.domains.toLocaleString("ko-KR")}곳(인용 상위 {v.top100}곳 포함), 측정 {v.measuredOn}.
      </p>
      <p className="hint">robots.txt의 Disallow는 ‘요청’이지 기술적 차단이 아닙니다. ‘선언은 금지인데 서버는 막지 않음’은 사이트를 탓하려는 말이 아니라 선언과 집행이 다르다는 뜻입니다. 허용 판정은 챌린지 페이지일 수 있어 낙관적 값입니다.</p>
      {main && <Cross2x2 s={main} />}
      <div className="tablewrap">
        <table>
          <caption className="sr">범위별 선언과 실제의 어긋남</caption>
          <thead><tr><th scope="col">범위</th><th scope="col">선언 금지인데 실제 허용</th><th scope="col">선언 허용인데 실제 차단</th></tr></thead>
          <tbody>
            {v.scopes.map((s) => (
              <tr key={s.label}>
                <th scope="row">{s.label}</th>
                <td>{frac(s.blockActualAllow)}<br /><small>{ciText(s.blockActualAllow.ci)}</small></td>
                <td>{frac(s.allowActualBlock)}<br /><small>{ciText(s.allowActualBlock.ci)}</small></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {v.differs.all && (
        <p>
          <b className="num">일반 브라우저와 AI 봇의 응답이 달랐던 도메인</b>: 표본 전체 {v.differs.all.k}/{v.differs.all.n}곳({pct(v.differs.all.rate)}, {ciText(v.differs.all.ci95)})
          {v.differs.top100 ? `, 인용 상위 100곳 ${v.differs.top100.k}/${v.differs.top100.n}곳(${pct(v.differs.top100.rate)}, ${ciText(v.differs.top100.ci95)})` : ""}. 대부분 일반 브라우저는 통과하는데 AI 봇으로 요청하면 403 등으로 막힌 경우입니다.
        </p>
      )}
      <h3 id="blocked-rate">AI 봇 요청이 막힌 비율(표본 {v.domains}곳 기준) <ShareLink anchor="blocked-rate" label="AI 봇 요청이 막힌 비율" /></h3>
      <div className="tablewrap">
        <table>
          <caption className="sr">봇별 응답</caption>
          <thead><tr><th scope="col">봇</th><th scope="col">차단 응답</th><th scope="col">판정 불가</th></tr></thead>
          <tbody>{v.perBot.map((b) => <tr key={b.token}><th scope="row">{b.token}</th><td>{pct(b.blocked.rate)} ({b.blocked.k}곳)</td><td>{pct(b.undetermined.rate)} ({b.undetermined.k}곳)</td></tr>)}</tbody>
        </table>
      </div>
      <h3>이 결과를 읽을 때 주의할 점</h3>
      <ul>
        {v.limitations.map((l) => <li key={l}>{plainUa(l)}</li>)}
        {v.hasdata && <li>참고: {plainUa(v.hasdata)}</li>}
      </ul>
      <p className="hint">측정 방법과 시뮬레이션 요청의 신원 표기는 <Link href="/about#ua-simulation">방법과 한계</Link>에 있습니다. 내 사이트의 결과는 <Link href="/">홈</Link>에서 점검해 보세요.</p>
      <SourceNote what="reading" label="선언 vs 실제 측정 표본(GenRank 브랜드와 인용 상위 도메인)" />
    </section>
  );
}
