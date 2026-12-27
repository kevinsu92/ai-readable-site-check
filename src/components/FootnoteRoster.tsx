"use client";
import { useState } from "react";
import DoorIcon from "./DoorIcon";
import { genrankQuestionUrl } from "@/lib/genrank";
import { CELL_TEXT, FAMILY_IDS, type CellState, type LedgerRow } from "@/lib/footnotes/ledger";

const FIRST = 6; // 휴대폰에서 명부가 너무 길어지지 않게 처음에는 몇 줄만 편다
const PAGE = 40;
const HEADS = { claude: "Claude", gpt: "GPT", google: "구글", naver: "네이버" } as const;
const LEGEND: CellState[] = ["shut_cited", "open_cited", "shut", "open", "unknown"];

/** 명부 장부. 휴대폰에서도 네 칸을 유지하고 사이트 이름은 칸 위 줄에 쓴다. */
export default function FootnoteRoster({ rows, week }: { rows: LedgerRow[]; week: string }) {
  const [onlyShut, setOnlyShut] = useState(true);
  const [limit, setLimit] = useState(FIRST);
  const shown = onlyShut ? rows.filter((r) => r.rule) : rows;
  const pick = (v: boolean) => { setOnlyShut(v); setLimit(FIRST); };
  return (
    <section aria-labelledby="roster-h">
      <h2 id="roster-h">출입 장부</h2>
      <div className="ltools" role="group" aria-label="명부 거르기">
        <button type="button" aria-pressed={onlyShut} onClick={() => pick(true)}>막았는데 실린 글만</button>
        <button type="button" aria-pressed={!onlyShut} onClick={() => pick(false)}>전체</button>
      </div>
      <ul className="llegend" aria-label="도장 읽는 법">{LEGEND.map((s) => <li key={s}><DoorIcon state={s} />{CELL_TEXT[s]}</li>)}</ul>
      <p role="status" className="hint">{onlyShut ? `${shown.length}쪽` : `${shown.length}줄`}</p>
      <table className="ledger">
        <caption className="sr">각주에 실린 글마다 AI 네 곳이 들어올 수 있는지 적은 표</caption>
        <thead><tr>{FAMILY_IDS.map((f) => <th key={f} scope="col">{HEADS[f]}</th>)}</tr></thead>
        {shown.slice(0, limit).map((r, i) => (
          <tbody key={r.key}>
            <tr className="who">
              <th scope="rowgroup" colSpan={4}>
                <span className="no" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <a href={r.url ?? r.robotsUrl} rel="nofollow noopener"><b>{r.domain}</b></a>
                <small>{r.path}</small>
                <small>{r.cited.join(", ")} 답에 실림, {week} 주</small>
                <small><a href={genrankQuestionUrl(r.slug)} rel="noopener">GenRank.com 질문: {r.question}</a></small>
              </th>
            </tr>
            <tr className="cells">{FAMILY_IDS.map((f) => <td key={f} data-state={r.cells[f]}><DoorIcon state={r.cells[f]} /><span className="sr">{HEADS[f]} {CELL_TEXT[r.cells[f]]}</span></td>)}</tr>
            {r.rule && (
              <tr className="why">
                <td colSpan={4}>
                  <details>
                    <summary>robots.txt의 근거 줄</summary>
                    <pre>{r.rule}</pre>
                    <p>{r.blockedBots?.join(", ")}에게 막혀 있다고 적혀 있어요. {r.readAt?.slice(0, 10)}에 읽었어요. <a href={r.robotsUrl} target="_blank" rel="nofollow noopener">robots.txt 열기</a></p>
                  </details>
                </td>
              </tr>
            )}
          </tbody>
        ))}
      </table>
      {shown.length > limit && <button type="button" className="ghost" onClick={() => setLimit(limit + PAGE)}>나머지 {shown.length - limit}{onlyShut ? "쪽" : "줄"} 더 보기</button>}
    </section>
  );
}
