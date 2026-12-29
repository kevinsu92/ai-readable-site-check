import { aiName } from "@/lib/ai-name";
import type { Footnote, QuestionSheet } from "@/lib/footnotes/summary";
import { hasShut } from "@/lib/footnotes/summary";
import { kstDateTime } from "@/lib/date";
import FourDoors from "./FourDoors";
import { familyOf, type Family } from "@/lib/footnotes/doors";

const LABEL = { shut_but_cited: "막았는데 실림", open_cited: "열려 있고 실림", unknown: "확인 못 함", excluded: "명부에서 뺌" } as const;
const TAG = { shut_but_cited: "paid", open_cited: "none_found", unknown: "unreadable", excluded: "unreadable" } as const;
const WHY = { platform: "AI를 만든 회사 자신의 글", reddit: "레딧은 제휴가 발표된 곳" } as const;

function Item({ f, by, again }: { f: Footnote; by: Family | null; again?: boolean }) {
  return (
    <li>
      <span className={`fn-tag fn-tag-${TAG[f.door]}`}>{LABEL[f.door]}</span>
      <a href={f.url} rel="nofollow noopener">{f.domain}</a>
      {again && <span className="fn-why"> 지난주에도 달림</span>}
      {f.excluded && <span className="fn-why"> {WHY[f.excluded]}</span>}
      {f.doors && <FourDoors doors={f.doors} by={by} />}
      {f.trainingBlocked && f.door !== "shut_but_cited" && <span className="fn-why"> 학습은 거절</span>}
      {f.door === "shut_but_cited" && f.robotsUrl && (
        <details>
          <summary>robots.txt의 근거 줄</summary>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", margin: "var(--s1) 0", fontSize: 13 }}>{f.rule}</pre>
          <p className="fn-why">
            {f.blockedBots?.join(", ")}에게 이 주소의 경로가 막혀 있다고 적혀 있어요. {f.robotsReadAt ? `${kstDateTime(f.robotsReadAt)}에 읽었어요.` : ""}{" "}
            <a href={f.robotsUrl} target="_blank" rel="nofollow noopener">robots.txt 열기</a>
          </p>
        </details>
      )}
    </li>
  );
}

/** 질문 하나의 명부. 도장은 각주 주소에 찍는다. */
export default function FootnoteSheet({ sheet, models, again }: { sheet: QuestionSheet; models: Record<string, string>; again?: Set<string> }) {
  return (
    <div id="sheet" className="fn-paper">
      {sheet.answers.map((a) => {
        const shut = a.footnotes.filter((f) => f.door === "shut_but_cited");
        const rest = a.footnotes.filter((f) => f.door !== "shut_but_cited");
        return (
          <section key={a.modelId} className="fn-answer">
            <div className="fn-answer-head">
              <h2>{aiName(models[a.modelId] ?? a.modelId)}</h2>
              <span>{a.footnotes.length === 0 ? "각주 없음" : hasShut(a) ? `각주 ${a.footnotes.length}개 중 막았는데 실림 ${shut.length}개` : `각주 ${a.footnotes.length}개`}</span>
            </div>
            {shut.length > 0 && <ul className="fn-items">{shut.map((f) => <Item key={f.url} f={f} by={familyOf(a.modelId)} again={again?.has(`${a.modelId}|${f.url}`)} />)}</ul>}
            {rest.length > 0 && (
              <details>
                <summary>{shut.length ? `나머지 각주 ${rest.length}개` : "각주 주소 보기"}</summary>
                <ul className="fn-items">{rest.map((f) => <Item key={f.url} f={f} by={familyOf(a.modelId)} again={again?.has(`${a.modelId}|${f.url}`)} />)}</ul>
              </details>
            )}
          </section>
        );
      })}
    </div>
  );
}
