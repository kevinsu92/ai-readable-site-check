import type { Door, Doors, Excluded, Family } from "./doors.ts";
import type { Mark, MarkState } from "./marks.ts";

export type FootnoteDoor = "shut_but_cited" | "open_cited" | "unknown" | "excluded";
export interface Footnote {
  url: string; domain: string; door: FootnoteDoor; doors?: Doors; excluded?: Excluded; trainingBlocked?: boolean;
  blockedBots?: string[]; rule?: string; ruleBot?: string; robotsUrl?: string; robotsReadAt?: string; namedAllowed?: string[];
}
export interface Answer { modelId: string; footnotes: Footnote[] }
export interface QuestionSheet { slug: string; text: string; categoryKey: string; categoryName: string; answers: Answer[] }
export interface Host { robotsUrl: string; readAt: string; root: Record<Family, Door> }
export interface Footnotes { weekStart: string; robotsReadOn: string; models: Record<string, string>; hosts: Record<string, Host>; sheets: QuestionSheet[] }

const isShut = (f: Footnote) => f.door === "shut_but_cited";
export const hasShut = (a: Answer) => a.footnotes.some(isShut);
export const shutAnswers = (s: QuestionSheet) => s.answers.filter(hasShut).length;

/** 답 하나의 도장: 막았는데 실림이 하나라도 있으면 그 상태, 아니면 열려 있고 실림, 각주가 없으면 none. */
export function answerState(footnotes: Footnote[]): MarkState {
  if (footnotes.some(isShut)) return "shut";
  if (footnotes.some((f) => f.door === "open_cited")) return "open";
  if (footnotes.some((f) => f.door === "unknown")) return "unknown";
  return footnotes.length ? "excluded" : "none";
}
export const marksOf = (s: QuestionSheet): Mark[] => s.answers.map((a) => ({ id: a.modelId, state: answerState(a.footnotes) }));

/** 쪽수는 주소 기준 한 번씩 센다. */
export function summarize(sheets: QuestionSheet[]) {
  const answers = sheets.flatMap((s) => s.answers);
  const uniq = (f: (x: Footnote) => boolean) => new Set(answers.flatMap((a) => a.footnotes.filter(f).map((x) => x.url))).size;
  const shutBy = (ok: (d: Doors) => boolean) => uniq((f) => isShut(f) && !!f.doors && ok(f.doors));
  return {
    // 막았는데 실린 쪽 가운데 네 계열 모두에게 닫힌 곳과, 구글에게는 열려 있는 곳
    shutForAll: shutBy((d) => Object.values(d).every((x) => x === "shut")),
    shutButGoogleOpen: shutBy((d) => d.google === "open"),
    questions: sheets.length,
    answers: answers.length,
    answersWithShut: answers.filter(hasShut).length,
    // 그중 막은 줄의 User-agent 가 * 이 아니라 그 검색 봇의 이름인 것이 하나라도 있는 답
    answersNamed: answers.filter((a) => a.footnotes.some((f) => isShut(f) && !!f.rule && !/^user-agent\s*:\s*\*/i.test(f.rule))).length,
    questionsWithShut: sheets.filter((s) => shutAnswers(s) > 0).length,
    pages: uniq(() => true),
    shutPages: uniq(isShut),
    unknownPages: uniq((f) => f.door === "unknown"),
    platformPages: uniq((f) => f.excluded === "platform"),
    redditPages: uniq((f) => f.excluded === "reddit"),
  };
}

/** 질문 하나의 각주 수. 주소 기준 한 번씩 세고, shut 은 답한 AI 의 검색 봇에게 막혀 있다고 적힌 글이다. */
export function sheetPages(s: QuestionSheet) {
  const all = s.answers.flatMap((a) => a.footnotes);
  return { urls: [...new Set(all.map((f) => f.url))], shut: new Set(all.filter(isShut).map((f) => f.url)).size };
}
