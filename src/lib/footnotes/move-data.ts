// 저장본으로 센 값. 큰 자료(lost.json)가 브라우저로 가지 않게 서버 쪽 check.ts 만 이 파일을 부른다.
import lost from "../../../data/derived/lost.json" with { type: "json" };
import before from "../../../data/derived/prev-week.json" with { type: "json" };
import { getFootnotes } from "./data.ts";
import type { Move } from "./mine.ts";
import { moveFor, wentDark } from "./move.ts";

let all: ReturnType<typeof wentDark> | undefined;
export function lastWeek(host: string): (Move & { all: { sites: number; dark: number } | null }) | null {
  const d = getFootnotes();
  const m = moveFor(d, host, before, lost);
  return m && { ...m, all: (all ??= wentDark(d, before, lost)) };
}
