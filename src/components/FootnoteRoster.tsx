"use client";
import { useState } from "react";
import { Marks, shortName } from "./FootnoteMarks";
import type { RosterRow } from "@/lib/footnotes/roster";

const PAGE = 40;

/** 사이트별 명부. 휴대폰에서도 표를 눕히지 않고 사이트마다 도장 한 줄로 쌓는다. */
export default function FootnoteRoster({ rows, models }: { rows: RosterRow[]; models: string[] }) {
  const [ai, setAi] = useState("");
  const [onlyShut, setOnlyShut] = useState(true);
  const [limit, setLimit] = useState(PAGE);
  const shown = rows.filter((r) => !onlyShut || r.marks.some((m) => m.state === "shut" && (!ai || m.id === ai)));
  return (
    <section aria-labelledby="roster-h">
      <h2 id="roster-h">사이트별 명부</h2>
      <p>
        <label htmlFor="roster-ai">AI 고르기 </label>
        <select id="roster-ai" value={ai} onChange={(e) => { setAi(e.target.value); setLimit(PAGE); }}>
          <option value="">모든 AI</option>
          {models.map((id) => <option key={id} value={id}>{shortName(id).replace("\n", " ")}</option>)}
        </select>
      </p>
      <p><label><input type="checkbox" checked={onlyShut} onChange={(e) => { setOnlyShut(e.target.checked); setLimit(PAGE); }} /> 막았는데 실린 곳만 보기</label></p>
      <p role="status" className="hint">{shown.length}곳</p>
      <ol className="fn-rows">
        {shown.slice(0, limit).map((r) => (
          <li key={r.domain}>
            <a href={r.robotsUrl} rel="nofollow noopener"><b>{r.domain}</b></a>
            <Marks marks={ai ? r.marks.filter((m) => m.id === ai) : r.marks} />
          </li>
        ))}
      </ol>
      {shown.length > limit && <button type="button" className="ghost" onClick={() => setLimit(limit + PAGE)}>더 보기</button>}
    </section>
  );
}
