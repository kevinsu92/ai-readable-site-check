"use client";
import { useEffect, useState } from "react";
import { reflectDay, monthDay } from "@/lib/date";
import { genrankQuestionUrl } from "@/lib/genrank";
import { brief } from "@/lib/footnotes/brief";
import { sinceSaved, type Cite, type QuestionWeek, type Saved } from "@/lib/footnotes/question-weeks";

const KEY = "aisite.watch.v1"; // 브라우저 안에만 저장(서버로 보내지 않음)
const CHIPS = [["baby-nursery-best-kids-desk-chair", "유아 책상 의자"], ["fashion-bags-best-general", "첫 명품백"], ["baby-nursery-best-baby-crib-2", "아기침대"]] as const;
const short = (w: QuestionWeek) => CHIPS.find(([s]) => s === w.slug)?.[1] ?? w.text;
const load = (): Saved | null => {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null; return s?.slug && Array.isArray(s.urls) ? s : null; } catch { return null; }
};
const fetchAll = async (): Promise<QuestionWeek[]> => { const r = await fetch("/api/questions"); if (!r.ok) throw new Error(String(r.status)); const list = await r.json(); if (!Array.isArray(list)) throw new Error("shape"); return list; };

/** 다시 온 사람에게 첫 화면 맨 위에서 맡겨 둔 질문의 변화를 말한다. */
export function QuestionBack() {
  const [say, setSay] = useState<{ name: string; text: string } | null>(null);
  useEffect(() => {
    const saved = load();
    if (!saved) return;
    fetchAll().then((all) => {
      const now = all.find((x) => x.slug === saved.slug);
      if (!now) return;
      const d = sinceSaved(saved, now);
      setSay({ name: short(now), text: d ? `지난번에 본 ${monthDay(saved.week)} 주 뒤로 새로 달린 글 ${d.fresh}, 빠진 글 ${d.gone}` : `${monthDay(now.week)} 주 뒤의 새 측정은 아직이에요` });
    }).catch(() => { /* 못 받으면 아래 칸이 그대로 보인다 */ });
  }, []);
  if (!say) return null;
  return <div className="revisit-top" data-testid="question-back"><p>맡겨 둔 질문 <b>{say.name}</b>: {say.text} <span className="tap"><a href="#question-watch">보기</a></span></p></div>;
}

function List({ head, total, items }: { head: string; total: number; items: Cite[] }) {
  return (
    <>
      <p className="qw-head">{head}</p>
      <ul className="qw-list">{[...items].sort((a, b) => Number(/[가-힣]/.test(b.title)) - Number(/[가-힣]/.test(a.title))).map((c) => <li key={c.title}>{c.title} <span className="hint">({c.host})</span></li>)}</ul>
      {total > items.length && <p className="hint">그 밖에 {total - items.length}개</p>}
    </>
  );
}

/** 다음 측정 주(일주일 뒤)를 반영하는 화요일 */
const nextCheck = (week: string) => monthDay(reflectDay(week));

export default function QuestionWatch({ first }: { first: QuestionWeek }) {
  const [now, setNow] = useState(first);
  const [all, setAll] = useState<QuestionWeek[] | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState("");

  const get = async () => { const list = all ?? (await fetchAll()); setAll(list); return list; };
  const choose = async (slug: string) => {
    try {
      const x = slug === first.slug ? first : (await get()).find((q) => q.slug === slug);
      if (x) { setNow(x); setMsg(""); }
    } catch { setMsg("질문 자료를 받지 못했어요. 잠시 뒤 다시 눌러 주세요."); }
  };
  useEffect(() => {
    const s = load();
    setSaved(s);
    // 맡긴 질문이 없으면 /write 에서 고른 질문을 먼저 보인다
    let writing: string | undefined;
    try { writing = JSON.parse(localStorage.getItem("aisite.write.v1") ?? "{}").slug; } catch { /* 저장소를 못 쓰면 건너뛴다 */ }
    const slug = s?.slug ?? writing;
    if (slug) void choose(slug);
    // 화면이 켜지기 전에 손으로 펼쳐 둔 경우
    if ((document.getElementById("question-watch") as HTMLDetailsElement | null)?.open) setOpen(true);
    const jump = () => { if (location.hash === "#question-watch") { setOpen(true); document.getElementById("question-watch")?.scrollIntoView(); } };
    jump();
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 질문 목록(/api/questions)은 칸을 펼칠 때 받는다. 접어 둔 동안에는 쓰는 곳이 없다.
  useEffect(() => {
    if (open) get().catch(() => { /* 목록 없이도 첫 질문은 보인다 */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function keep(on: boolean) {
    const v = on ? { slug: now.slug, week: now.week, urls: now.urls } : null;
    try {
      if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY);
      setSaved(v);
      setMsg(v ? "맡겼어요. 새 측정 주가 들어온 뒤 다시 열면 맨 위에 알려 드려요." : "이제 맡겨 둔 질문이 없어요.");
    } catch { setMsg("이 브라우저에서는 저장할 수 없어요."); }
  }
  const mine = saved?.slug === now.slug ? saved : null;
  const since = mine ? sinceSaved(mine, now) : null;

  return (
    <details className="qw" id="question-watch" data-testid="question-watch" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{saved ? "맡겨 둔 질문 보기" : `${short(first)} 답에 새 각주 ${first.fresh}개, 다음 확인 ${nextCheck(first.week)}`}</summary>
      <p data-testid="come-back">손님이 AI에게 물을 질문을 맡겨 두세요. 지난번 뒤 바뀐 각주를 보여 드려요. 다음은 {nextCheck(now.week)}이에요.</p>
      <div className="qw-row needs-js">
        {CHIPS.map(([slug, name]) => <button key={slug} type="button" className="ghost" aria-pressed={now.slug === slug} onClick={() => choose(slug)}>{name}</button>)}
      </div>
      {all && (
        <label className="qw-more needs-js"><span className="sr">다른 질문</span>
          <select value={CHIPS.some(([s]) => s === now.slug) ? "" : now.slug} onChange={(e) => e.target.value && choose(e.target.value)}>
            <option value="">다른 질문 고르기</option>
            {all.filter((x) => !CHIPS.some(([s]) => s === x.slug)).map((x) => <option key={x.slug} value={x.slug}>{x.text}</option>)}
          </select>
        </label>
      )}
      <p className="qw-head" data-testid="question-sum">{short(now)}: 새로 {now.fresh}, 빠짐 {now.gone} <a href={genrankQuestionUrl(now.slug)} rel="noopener">GenRank.com 원문</a></p>
      <p>&ldquo;{brief(now.text)}&rdquo; {monthDay(now.prevWeek)} 주에서 {monthDay(now.week)} 주 사이에 새로 달린 글 {now.fresh}, 빠진 글 {now.gone}, 남은 글 {now.kept}</p>
      {since && <p><b>맡긴 {monthDay(mine!.week)} 주 뒤로 새로 {since.fresh}, 빠짐 {since.gone}</b></p>}
      <List head="새로 달림" total={now.fresh} items={now.freshTop} />
      <List head="빠짐" total={now.gone} items={now.goneTop} />
      <div className="qw-row needs-js">
        <button type="button" data-testid="question-keep" onClick={() => keep(true)}>{mine && !since ? "맡겨 둠" : since ? "본 것으로 하기" : "이 질문 맡겨 두기"}</button>
        {mine && <button type="button" className="linkbtn" onClick={() => keep(false)}>그만 맡기기</button>}
      </div>
      <p role="status">{msg}</p>
      <p className="tap"><a href={genrankQuestionUrl(now.slug)} rel="noopener">GenRank.com 원문</a>, 각주에 달린 글이 바뀐 것이고 순위는 아니에요.</p>
    </details>
  );
}
