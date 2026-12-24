import { excludedReason, familyOf } from "./doors.ts";
import type { Mark, MarkState } from "./marks.ts";
import { answerState, type Footnote, type Footnotes } from "./summary.ts";

export interface RosterRow { domain: string; robotsUrl: string; marks: Mark[]; shut: number; cited: number }

/** 사이트마다 AI별 도장 하나씩. 인용한 AI 는 각주 판정을, 아닌 AI 는 첫 화면(/) 판정을 쓴다. */
export function roster(d: Footnotes, modelIds: string[] = Object.keys(d.models)): RosterRow[] {
  const byCell = new Map<string, Footnote[]>();
  for (const s of d.sheets) for (const a of s.answers) for (const f of a.footnotes) {
    const key = `${f.domain} ${a.modelId}`;
    (byCell.get(key) ?? byCell.set(key, []).get(key)!).push(f);
  }
  return Object.entries(d.hosts).map(([domain, host]) => {
    let cited = 0;
    const marks = modelIds.map((id): Mark => {
      const family = familyOf(id)!;
      const own = byCell.get(`${domain} ${id}`);
      if (excludedReason(domain, family)) return { id, state: "excluded" };
      if (own) { cited++; return { id, state: answerState(own) }; }
      const root = host.root[family];
      const state: MarkState = root === "shut" ? "closed" : root === "open" ? "free" : "unknown";
      return { id, state };
    });
    return { domain, robotsUrl: host.robotsUrl, marks, shut: marks.filter((m) => m.state === "shut").length, cited };
  }).sort((a, b) => b.shut - a.shut || b.cited - a.cited || a.domain.localeCompare(b.domain));
}

/** 첫 화면에 보일 사례: 사이트가 서로 다른 '막았는데 실림' 각주. */
export function cases(d: Footnotes, n = 3) {
  const out: { footnote: Footnote; modelId: string; slug: string; question: string }[] = [];
  const all = d.sheets.flatMap((s) => s.answers.flatMap((a) => a.footnotes.filter((f) => f.door === "shut_but_cited").map((footnote) => ({ footnote, modelId: a.modelId, slug: s.slug, question: s.text }))));
  // 널리 알려진 모양(모든 봇 금지)과 AI 이름을 적은 금지를 번갈아 고른다.
  const everyone = all.filter((c) => c.footnote.rule?.startsWith("User-agent: *"));
  const named = all.filter((c) => !c.footnote.rule?.startsWith("User-agent: *"));
  for (let i = 0; out.length < n && i < all.length; i++) {
    for (const c of [everyone[i], named[i]]) if (c && out.length < n && !out.some((o) => o.footnote.domain === c.footnote.domain)) out.push(c);
  }
  return out;
}
