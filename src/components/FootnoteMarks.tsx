// AI 여섯 곳의 도장. 색만으로 구분하지 않고 AI 이름, 기호, 읽어 주는 글을 함께 둔다. 브랜드에는 찍지 않는다.
export type MarkState = "paid" | "clear" | "none";
export interface Mark { id: string; state: MarkState }

const SHORT: Record<string, string> = {
  "anthropic/claude-haiku-5.5": "Claude", "google/gemini-3.5-flash-lite": "Gemini", "openai/gpt-6-luna": "GPT",
  "serpapi/google-ai-overview": "구글\n개요", "serpapi/naver-ai-mode": "네이버\n탭", "serpapi/naver-ai-overview": "네이버\n브리핑",
};
export const shortName = (id: string) => SHORT[id] ?? id.split("/").pop()!;
const SIGN: Record<MarkState, string> = { paid: "표기", clear: "○", none: "–" };
export const STATE_TEXT: Record<MarkState, string> = { paid: "대가 표기가 있는 각주", clear: "대가 표기를 못 찾음", none: "각주 없음" };

export function Marks({ marks }: { marks: Mark[] }) {
  return (
    <span className="fn-marks" role="img" aria-label={marks.map((m) => `${shortName(m.id).replace("\n", " ")} ${STATE_TEXT[m.state]}`).join(", ")}>
      {marks.map((m) => (
        <span key={m.id} className={`fn-mark fn-mark-${m.state}`} aria-hidden="true">
          <span className="fn-mark-ai">{shortName(m.id)}</span>
          <b>{SIGN[m.state]}</b>
        </span>
      ))}
    </span>
  );
}

export function Legend() {
  return (
    <ul className="fn-legend" aria-label="도장 읽는 법">
      {(["paid", "clear", "none"] as const).map((s) => (
        <li key={s}><span className={`fn-mark fn-mark-${s}`} aria-hidden="true"><b>{SIGN[s]}</b></span>{STATE_TEXT[s]}</li>
      ))}
    </ul>
  );
}
