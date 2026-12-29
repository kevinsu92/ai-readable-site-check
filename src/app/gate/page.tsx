import type { Metadata } from "next";
import Link from "next/link";
import AnswerGate, { type Example } from "@/components/AnswerGate";
import { pageMeta } from "@/lib/page-meta";
import { getFootnotes } from "@/lib/footnotes/data";
import { getIssues } from "@/lib/footnotes/weeks-data";
import { familyOf } from "@/lib/footnotes/doors";
import { genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import { monthDay } from "@/lib/date";

export const metadata: Metadata = pageMeta("/gate");

/** 예시: 저장한 이번 주의 실제 답 셋. 지난 주들은 막은 글이 있었는지만 센다. 바깥 요청이 없다. */
function examplesOf(): Example[] {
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

export default function GatePage() {
  const examples = examplesOf();
  return (
    <>
      <h1>AI가 준 답, 출처의 문부터 확인해요</h1>
      <p className="glead">AI 답을 복사해 붙이면, 그 AI에게 <em>오지 말라고</em> 적어 둔 글을 출처로 댔는지 그 자리에서 보여 줘요.</p>
      {examples.length ? <AnswerGate examples={examples} /> : <p>견본으로 보여 줄 각주가 없어요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a></p>}
      <p className="hint">답의 글은 이 브라우저에만 남고 서버에는 주소만 보내요. 서버는 그 사이트의 robots.txt만 읽고 저장하지 않아요. <Link href="/footnotes">매주 AI 답의 각주를 맞춰 본 출입 명부</Link>, 출처 <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a></p>
    </>
  );
}
