// AI 여섯 곳의 문 도장. 색만으로 구분하지 않고 AI 이름, 기호, 읽어 주는 글을 함께 둔다. 브랜드에는 찍지 않는다.
import type { Mark, MarkState } from "@/lib/footnotes/marks";
export type { Mark, MarkState };

const SHORT: Record<string, string> = {
  "anthropic/claude-haiku-5.5": "Claude", "google/gemini-3.5-flash-lite": "Gemini", "openai/gpt-6-luna": "GPT",
  "serpapi/google-ai-overview": "구글\n개요", "serpapi/naver-ai-mode": "네이버\n탭", "serpapi/naver-ai-overview": "네이버\n브리핑",
};
export const shortName = (id: string) => SHORT[id] ?? id.split("/").pop()!;
const SIGN: Record<MarkState, string> = { shut: "실림", open: "○", closed: "막음", free: "열림", unknown: "?", excluded: "–", none: "–" };
export const STATE_TEXT: Record<MarkState, string> = { shut: "막았는데 실림", open: "열려 있고 실림", closed: "막음", free: "열림", unknown: "확인 못 함", excluded: "명부에서 뺌", none: "각주 없음" };
// 도장 모양은 디자인의 세 가지(채움, 테두리, 점선)를 그대로 쓴다.
const LOOK: Record<MarkState, string> = { shut: "paid", open: "clear", closed: "clear", free: "clear", unknown: "none", excluded: "none", none: "none" };

export function Marks({ marks }: { marks: Mark[] }) {
  return (
    <span className="fn-marks" role="img" aria-label={marks.map((m) => `${shortName(m.id).replace("\n", " ")} ${STATE_TEXT[m.state]}`).join(", ")}>
      {marks.map((m) => (
        <span key={m.id} className={`fn-mark fn-mark-${LOOK[m.state]}`} aria-hidden="true">
          <span className="fn-mark-ai">{shortName(m.id)}</span>
          <b>{SIGN[m.state]}</b>
        </span>
      ))}
    </span>
  );
}

export function Legend({ states = ["shut", "open", "closed", "free"] }: { states?: MarkState[] }) {
  return (
    <ul className="fn-legend" aria-label="도장 읽는 법">
      {states.map((s) => (
        <li key={s}><span className={`fn-mark fn-mark-${LOOK[s]}`} aria-hidden="true"><b>{SIGN[s]}</b></span>{STATE_TEXT[s]}{s === "closed" || s === "free" ? "(인용 없음)" : ""}</li>
      ))}
    </ul>
  );
}
