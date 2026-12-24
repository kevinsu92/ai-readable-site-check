import { hasPaid, REASON_LABEL, type Footnote, type QuestionSheet } from "@/lib/footnotes/summary";
import { Marks } from "./FootnoteList";

const LABEL = { paid: "대가 표기", none_found: "표기 못 찾음", unreadable: "열람 불가" } as const;

function Item({ f }: { f: Footnote }) {
  const paid = f.verdict === "paid";
  return (
    <li style={{ padding: "var(--s2) 0", borderTop: "1px dashed var(--line, #ddd4c4)", overflowWrap: "anywhere" }}>
      <span style={{ display: "inline-block", marginRight: "var(--s2)", padding: "0 6px", borderRadius: 4, fontSize: "var(--t-small)", fontWeight: 700, border: `1.5px solid ${paid ? "var(--stamp)" : "var(--mute)"}`, color: paid ? "var(--stamp)" : "var(--mute)" }}>{LABEL[f.verdict]}</span>
      <a href={f.url} rel="nofollow noopener">{f.domain}</a>
      {f.quote && <blockquote style={{ margin: "var(--s1) 0 0", paddingLeft: "var(--s2)", borderLeft: "3px solid var(--stamp)", fontSize: "var(--t-small)" }}>{f.quote}</blockquote>}
      {f.reason && <span style={{ fontSize: "var(--t-small)", color: "var(--mute)" }}> {REASON_LABEL[f.reason]}</span>}
    </li>
  );
}

/** 질문 하나의 검표지. 도장은 각주 글에만 찍고 브랜드 이름에는 찍지 않는다. */
export default function FootnoteSheet({ sheet, models }: { sheet: QuestionSheet; models: Record<string, string> }) {
  return (
    <div id="sheet">
      <p style={{ margin: "var(--s2) 0" }}><Marks marks={sheet.answers.map(hasPaid)} /></p>
      {sheet.answers.map((a) => {
        const paid = a.footnotes.filter((f) => f.verdict === "paid");
        const rest = a.footnotes.filter((f) => f.verdict !== "paid");
        return (
          <section key={a.modelId} style={{ borderTop: "2px solid var(--ink)", padding: "var(--s2) 0" }}>
            <h2 style={{ fontSize: 18, margin: "0 0 var(--s1)" }}>{models[a.modelId] ?? a.modelId}</h2>
            {a.names.length > 0 && (
              <ol style={{ margin: "0 0 var(--s2)", paddingLeft: "1.4em" }}>
                {a.names.map((n) => (
                  <li key={`${n.rank}-${n.name}`}>{n.name}{n.inFootnotes === false && <small style={{ color: "var(--mute)" }}> 각주에서 못 찾음</small>}</li>
                ))}
              </ol>
            )}
            {a.footnotes.length === 0 && <p className="hint">이 답변에는 각주가 없어요.</p>}
            {paid.length > 0 && <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>{paid.map((f) => <Item key={f.url} f={f} />)}</ul>}
            {rest.length > 0 && (
              <details>
                <summary>{paid.length ? "나머지 각주" : "각주"} {rest.length}개</summary>
                <ul style={{ listStyle: "none", padding: 0 }}>{rest.map((f) => <Item key={f.url} f={f} />)}</ul>
              </details>
            )}
          </section>
        );
      })}
    </div>
  );
}
