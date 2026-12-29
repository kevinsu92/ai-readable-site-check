import { getFootnotes } from "@/lib/footnotes/data";
import { getIssues } from "@/lib/footnotes/weeks-data";
import { familyOf } from "@/lib/footnotes/doors";
import { genrankQuestionUrl } from "@/lib/genrank";
import { monthDay } from "@/lib/date";
import type { Example } from "@/components/AnswerGate";

/** 예시: 저장한 이번 주의 실제 답 셋. 지난 주들은 막은 글이 있었는지만 센다. 바깥 요청이 없다. */
export function examplesOf(): Example[] {
  const d = getFootnotes();
  const weeks = getIssues().list.map((i) => i.week);
  const all = d.sheets.flatMap((s) => s.answers.map((a) => {
    const f = familyOf(a.modelId);
    const notes = [...new Map(a.footnotes.filter((n) => n.doors).map((n) => [n.url, n])).values()];
    return { s, a, f, notes, shut: f ? notes.filter((n) => n.doors![f] === "shut").length : 0 };
  }));
  // AI 마다 하나: 닫아 둔 글이 많은 답. 구글은 닫은 글이 없으면 없는 대로 보여 준다
  return (["claude", "gpt", "google"] as const).flatMap((family) => {
    const x = all.filter((y) => y.f === family && y.notes.length >= 4 && y.notes.length <= 8).sort((p, q) => q.shut - p.shut)[0];
    if (!x) return [];
    const notes = [...x.notes].sort((p, q) => Number(q.doors![family] === "shut") - Number(p.doors![family] === "shut"));
    return [{
      family, week: monthDay(d.weekStart), question: x.s.text, source: genrankQuestionUrl(x.s.slug), readOn: monthDay(d.robotsReadOn),
      weeks: weeks.length,
      shutWeeks: weeks.filter((w) => w.cases.some((c) => c.slug === x.s.slug && familyOf(c.modelId) === family && c.doors[family] === "shut")).length,
      items: notes.map((n) => ({ url: n.url, host: n.domain.replace(/^www\./, ""), doors: n.doors!, excluded: {} })),
    }];
  });
}
