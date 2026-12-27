import type { Footnotes } from "./summary.ts";

/** 같은 질문에서 여러 AI 가 함께 단 주소가 얼마나 되는지 센다. */
export function overlap(d: Footnotes): { pages: number; single: number } {
  let pages = 0, single = 0;
  for (const s of d.sheets) {
    const who = new Map<string, Set<string>>();
    for (const a of s.answers) for (const f of a.footnotes) (who.get(f.url) ?? who.set(f.url, new Set()).get(f.url)!).add(a.modelId);
    pages += who.size;
    single += [...who.values()].filter((x) => x.size === 1).length;
  }
  return { pages, single };
}
