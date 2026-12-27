import type { Footnote, Footnotes } from "./summary.ts";

/** 명부에 먼저 보일 사례: 사이트가 서로 다른 '막았는데 실림' 각주. */
export function cases(d: Footnotes, n = 3) {
  const out: { footnote: Footnote; modelId: string; slug: string; question: string; categoryKey: string; categoryName: string }[] = [];
  const all = d.sheets.flatMap((s) => s.answers.flatMap((a) => a.footnotes.filter((f) => f.door === "shut_but_cited").map((footnote) => ({ footnote, modelId: a.modelId, slug: s.slug, question: s.text, categoryKey: s.categoryKey, categoryName: s.categoryName }))));
  // 널리 알려진 모양(모든 봇 금지)과 AI 이름을 적은 금지를 번갈아 고른다.
  const everyone = all.filter((c) => c.footnote.rule?.startsWith("User-agent: *"));
  const named = all.filter((c) => !c.footnote.rule?.startsWith("User-agent: *"));
  for (let i = 0; out.length < n && i < all.length; i++) {
    for (const c of [everyone[i], named[i]]) if (c && out.length < n && !out.some((o) => o.footnote.domain === c.footnote.domain)) out.push(c);
  }
  return out;
}
