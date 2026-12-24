import { familyOf, judgeDoor } from "./doors.ts";
import type { Mark } from "./marks.ts";
import type { Footnotes } from "./summary.ts";

export interface DoorRow { marks: Mark[]; cited: { slug: string; text: string }[] }

/** 점검한 도메인의 문: 첫 화면(/)이 AI별 검색용 봇에게 열려 있는지와, 이번 표본의 각주에 실린 질문. */
export function doorRow(d: Footnotes, host: string, robots: string | null): DoorRow {
  const bare = host.replace(/^www\./, "");
  const marks = Object.keys(d.models).map((id): Mark => {
    const door = judgeDoor(robots, familyOf(id)!, "/").door;
    return { id, state: door === "shut" ? "closed" : door === "open" ? "free" : "unknown" };
  });
  const cited = d.sheets.filter((s) => s.answers.some((a) => a.footnotes.some((f) => f.domain === bare))).map((s) => ({ slug: s.slug, text: s.text }));
  return { marks, cited };
}
