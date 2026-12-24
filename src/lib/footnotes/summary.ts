export type Verdict = "paid" | "none_found" | "unreadable";
export type Reason = "video" | "robots" | "refused" | "error" | "thin" | "nonhtml";
export interface Footnote { url: string; domain: string; verdict: Verdict; quote?: string; reason?: Reason }
export interface Answer { modelId: string; names: { name: string; rank: number; inFootnotes: boolean | null }[]; footnotes: Footnote[] }
export interface QuestionSheet { slug: string; text: string; categoryKey: string; categoryName: string; answers: Answer[] }
export interface Footnotes { weekStart: string; checkedOn: string; models: Record<string, string>; sheets: QuestionSheet[] }

export const REASON_LABEL: Record<Reason, string> = {
  video: "영상이나 SNS", robots: "robots.txt가 막아 열지 않음", refused: "서버가 거절", error: "열다가 오류", thin: "본문이 거의 없음", nonhtml: "웹 문서가 아님",
};

export const hasPaid = (a: Answer) => a.footnotes.some((f) => f.verdict === "paid");
/** 도장 상태: 대가 표기가 있는 각주 / 못 찾음 / 각주가 없는 답변 */
export const marksOf = (s: QuestionSheet) => s.answers.map((a) => ({ id: a.modelId, state: hasPaid(a) ? ("paid" as const) : a.footnotes.length ? ("clear" as const) : ("none" as const) }));
export const paidAnswers = (s: QuestionSheet) => s.answers.filter(hasPaid).length;

/** 쪽수는 주소 기준 한 번씩, 비율의 분모는 읽을 수 있었던 쪽만 센다. */
export function summarize(sheets: QuestionSheet[]) {
  const pages = new Map<string, Footnote>();
  for (const s of sheets) for (const a of s.answers) for (const f of a.footnotes) pages.set(f.url, f);
  const all = [...pages.values()];
  const readable = all.filter((f) => f.verdict !== "unreadable").length;
  const answers = sheets.flatMap((s) => s.answers);
  return {
    questions: sheets.length,
    answers: answers.length,
    answersWithPaid: answers.filter(hasPaid).length,
    pages: all.length,
    readable,
    paid: all.filter((f) => f.verdict === "paid").length,
    robots: all.filter((f) => f.reason === "robots").length,
  };
}

export const share = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1)}%` : "0%");
