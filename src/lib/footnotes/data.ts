import fs from "node:fs";
import path from "node:path";
import type { Footnotes } from "./summary.ts";

// 빌드 전에 scripts/footnotes.mjs 가 만든 저장본. 이용자 요청 때는 GenRank 도 남의 사이트도 부르지 않는다.
let cache: Footnotes | null = null;
export function getFootnotes(): Footnotes {
  if (cache) return cache;
  const p = path.join(process.cwd(), "data", "derived", "footnotes.json");
  cache = fs.existsSync(p) ? (JSON.parse(fs.readFileSync(p, "utf8")) as Footnotes) : { weekStart: "", robotsReadOn: "", models: {}, hosts: {}, sheets: [] };
  return cache;
}
