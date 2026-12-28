import fs from "node:fs";
import path from "node:path";
import { issues, type Week } from "./weekly.ts";

/** scripts/footnotes.mjs 가 저장한 주별 사례. 파일이 없으면 빈 목록. */
export function getIssues(): { robotsReadOn: string; list: ReturnType<typeof issues> } {
  try {
    const d = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "derived", "door-weeks.json"), "utf8")) as { robotsReadOn: string; weeks: Week[] };
    return { robotsReadOn: d.robotsReadOn, list: issues(d.weeks) };
  } catch {
    return { robotsReadOn: "", list: [] };
  }
}
