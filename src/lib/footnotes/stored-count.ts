import { mineFor } from "./mine.ts";
import { platformOf } from "./platforms.ts";
import type { Footnotes } from "./summary.ts";

export interface StoredCount { week: string; answers: number; hits: number; pages: number }

/** 사이트를 읽기 전에 낼 수 있는 값만. 막아 둔 글 수는 방금 읽은 robots.txt 에 따라 달라져 넣지 않는다. */
export function storedCount(d: Footnotes, host: string): StoredCount | null {
  if (platformOf(host)) return null;
  const m = mineFor(d, host);
  return m.answers ? { week: m.week, answers: m.answers, hits: m.hits.length, pages: new Set(m.hits.map((h) => h.url)).size } : null;
}
