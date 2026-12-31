"use client";
import Link from "next/link";
import { useState } from "react";
import { shortName } from "./FootnoteMarks";
import { genrankCategoryUrl, genrankQuestionUrl } from "@/lib/genrank";
import { orderedLines, stamped, type Preview } from "@/lib/footnotes/preview";

/** robots.txt 한 줄을 켜고 끄면 이번 주 각주의 도장이 바로 바뀐다. */
export default function LinePreview({ p, asked = true }: { p: Preview; asked?: boolean }) {
  const lines = orderedLines(p.rows);
  // 처음부터 도장이 가장 많이 늘어나는 줄을 켜 둔다.
  const [on, setOn] = useState<ReadonlySet<string>>(() => new Set(lines[0].adds > 0 ? [lines[0].id] : []));
  const toggle = (id: string) => setOn((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const hit = p.rows.filter((r) => stamped(r, on)).length;
  const questions = [...new Set(p.rows.map((r) => r.slug))];
  return (
    <div className="linepreview" data-testid="line-preview">
      <p>{p.example ? <>{asked && "내 사이트는 이번 표본의 각주에 없어요. "}예로 <b>{p.host}</b> 사이트를 보여 드려요.</> : <><b>{p.host}</b>의 글이 실린 각주예요.</>}</p>
      <p className="lp-count" role="status" data-testid="preview-count">각주 {p.rows.length}곳 중 <b>{hit}곳</b>에 &lsquo;막았는데 실림&rsquo; 도장</p>
      <div className="lp-lines" role="group" aria-label="올려 볼 robots.txt 줄">
        {lines.map((l) => (
          <label key={l.id} data-on={on.has(l.id) || undefined}>
            <input type="checkbox" checked={on.has(l.id)} onChange={() => toggle(l.id)} />
            <span>{l.name}{l.id !== "train" && <small>각주 {l.count}곳</small>}</span>
          </label>
        ))}
      </div>
      {on.size > 0 && <pre className="lp-text" aria-label="켠 robots.txt 줄">{lines.filter((l) => on.has(l.id)).map((l) => l.text).join("\n\n")}</pre>}
      {on.has("train") && <p className="hint">학습용 봇만 막는 줄은 검색 각주의 도장을 바꾸지 않아요.</p>}
      <ul className="lp-list">
        {questions.map((slug) => {
          const rows = p.rows.filter((r) => r.slug === slug);
          return (
            <li key={slug}>
              <Link href={`/footnotes/${slug}`}>{rows[0].question}</Link>
              <span className="lp-chips">
                {[...rows.reduce((m, r) => { const k = `${shortName(r.modelId).replace("\n", " ")} ${stamped(r, on) ? "막았는데 실림" : "실림"}`; return m.set(k, { hit: stamped(r, on), n: (m.get(k)?.n ?? 0) + 1 }); }, new Map<string, { hit: boolean; n: number }>())].map(([label, c]) => <span key={label} className={c.hit ? "lp-hit" : undefined}>{label}{c.n > 1 ? ` ×${c.n}` : ""}</span>)}
              </span>
              <small><a href={genrankQuestionUrl(slug)} rel="noopener">원문: GenRank.com 이 질문</a>, <a href={genrankCategoryUrl(rows[0].categoryKey)} rel="noopener">{rows[0].categoryName} 순위</a>, <span style={{ whiteSpace: "nowrap" }}>{p.week} 주 답변</span></small>
            </li>
          );
        })}
      </ul>
      <p className="hint"><b>AI가 이 파일을 읽고 각주에서 뺀다는 뜻이 아니에요.</b> 이미 실린 각주에 그 규칙을 대 보면 어디가 &lsquo;막았는데 실림&rsquo;이 되는지 보여 줄 뿐이에요. 봇 묶음이 위처럼 적혀 있을 때를 본 것이고, 같은 봇 묶음이 이미 있으면 합쳐진 결과가 달라질 수 있어요.</p>
    </div>
  );
}
