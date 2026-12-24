import { hasPaid, REASON_LABEL, type Footnote, type QuestionSheet } from "@/lib/footnotes/summary";

const LABEL = { paid: "대가 표기", none_found: "표기 못 찾음", unreadable: "열람 불가" } as const;

function Item({ f }: { f: Footnote }) {
  return (
    <li>
      <span className={`fn-tag fn-tag-${f.verdict}`}>{LABEL[f.verdict]}</span>
      <a href={f.url} rel="nofollow noopener">{f.domain}</a>
      {f.quote && <blockquote>“{f.quote}”</blockquote>}
      {f.reason && <span className="fn-why"> {REASON_LABEL[f.reason]}</span>}
    </li>
  );
}

/** 질문 하나의 검표지. 도장은 각주 글에만 찍고 브랜드 이름에는 찍지 않는다. */
export default function FootnoteSheet({ sheet, models }: { sheet: QuestionSheet; models: Record<string, string> }) {
  return (
    <div id="sheet" className="fn-paper">
      {sheet.answers.map((a) => {
        const paid = a.footnotes.filter((f) => f.verdict === "paid");
        const rest = a.footnotes.filter((f) => f.verdict !== "paid");
        return (
          <section key={a.modelId} className="fn-answer">
            <div className="fn-answer-head">
              <h2>{models[a.modelId] ?? a.modelId}</h2>
              <span>{a.footnotes.length === 0 ? "각주 없음" : hasPaid(a) ? `각주 ${a.footnotes.length}개 중 대가 표기 ${paid.length}개` : `각주 ${a.footnotes.length}개, 표기 못 찾음`}</span>
            </div>
            {a.names.length > 0 && (
              <ol>
                {a.names.map((n) => (
                  <li key={`${n.rank}-${n.name}`}>{n.name}{n.inFootnotes === false && <small> 각주에서 못 찾음</small>}</li>
                ))}
              </ol>
            )}
            {paid.length > 0 && <ul className="fn-items">{paid.map((f) => <Item key={f.url} f={f} />)}</ul>}
            {rest.length > 0 && (
              <details>
                <summary>{paid.length ? "나머지 각주" : "각주"} {rest.length}개</summary>
                <ul className="fn-items">{rest.map((f) => <Item key={f.url} f={f} />)}</ul>
              </details>
            )}
          </section>
        );
      })}
    </div>
  );
}
