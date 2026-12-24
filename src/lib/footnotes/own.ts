import { judgeAll, type Doors } from "./doors.ts";
import type { Footnotes } from "./summary.ts";

export interface DoorRow { sample: number; doors: Doors; cited: { slug: string; text: string }[] }

/** 점검한 도메인의 첫 화면(/) 네 문과, 이번 표본의 각주에 실린 질문. */
export function doorRow(d: Footnotes, host: string, robots: string | null): DoorRow {
  const bare = host.replace(/^www\./, "");
  const cited = d.sheets.filter((s) => s.answers.some((a) => a.footnotes.some((f) => f.domain === bare))).map((s) => ({ slug: s.slug, text: s.text }));
  return { sample: d.sheets.length, doors: judgeAll(robots, "/"), cited };
}
