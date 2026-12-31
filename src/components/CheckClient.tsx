"use client";
import { DoorSlot } from "./DoorSlot";
import { genrankSourcesUrl } from "@/lib/genrank";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { doorsSay } from "@/lib/footnotes/doors-say";
import { recheckIcs, type LastSeen } from "@/lib/recheck-ics";
import type { StoredCount } from "@/lib/footnotes/stored-count";
import CopyBlock from "./CopyBlock";
import { addOneMonth, kstDate, kstDateTime, monthDay, reflectDay } from "@/lib/date";
import { doorChanges, mergeSnapshot, parseHist, type Snap } from "@/lib/history";
import MyFootnotes from "./MyFootnotes";
import WatchLinks from "./WatchLinks";
import PlatformRecord from "./PlatformRecord";
import { platformOf } from "@/lib/footnotes/platforms";
import ShareImage from "./ShareImage";
import { resultCard } from "@/lib/result-card";
import { Stamp3 } from "./Stamp";
import { AI_CRAWLERS, CRAWLER_LABEL } from "@/lib/readiness";
import { CONTENT_SIGNAL, allowFor, type Intent } from "@/lib/generate";
import { mergeRobots } from "@/lib/robots-merge";
import IntentPicker from "./IntentPicker";
import TodoActions from "./TodoActions";
import ResultCopy from "./ResultCopy";
import ThumbBar from "./ThumbBar";
import FourDoors, { DOORS_NOTE } from "./FourDoors";
import LinePreview from "./LinePreview";
import BadgeEmbed from "./BadgeEmbed";
import { buildHeadline } from "@/lib/headline";
import FindingDetail from "./FindingDetail";
import { buildAgentPrompt } from "@/lib/guide";
import type { CrawlerState } from "@/lib/types";
import { permitName } from "@/lib/report";
import type { CheckResult } from "@/lib/check";
import type { CitedDomain } from "@/lib/stats";
import { VerdictBody, CompareCard, ProbeSection, CompareLine, BotViewSection, CertRank, ProbeLine } from "./CheckSections";

const weekText = (w?: string | null) => { const m = w?.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일 주` : w ?? ""; };
const KEY = "aisite.check.v1"; // 브라우저 안에만 저장(서버로 보내지 않음)
export const loadHist = (): Record<string, Snap[]> => {
  try { return parseHist(localStorage.getItem(KEY)); } catch { return {}; } // 저장소를 못 쓰는 브라우저
};
const NAME: Record<string, string> = Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, c.ua]));

function diffText(prev: Snap, r: CheckResult): string[] {
  const out: string[] = [];
  if (prev.score !== null && r.score !== null && prev.score !== r.score) out.push(`준비도가 ${prev.score}점에서 ${r.score}점으로 ${r.score > prev.score ? "올랐어요" : "내렸어요"}`);
  const llms = r.stamps.llms === "unknown" ? null : r.llms.found, sitemap = r.stamps.sitemap === "unknown" ? null : r.sitemap.found || r.sitemap.listedInRobots;
  if (prev.llms != null && llms !== null && prev.llms !== llms) out.push(`llms.txt ${r.llms.found ? "추가됨" : "사라짐"}`);
  if (prev.sitemap != null && sitemap !== null && prev.sitemap !== sitemap) out.push(`sitemap ${r.sitemap.found || r.sitemap.listedInRobots ? "추가됨" : "사라짐"}`);
  const nowChars = r.botView?.state === "done" ? r.botView.view.textChars : null;
  if (typeof prev.botChars === "number" && nowChars !== null && prev.botChars !== nowChars) out.push(`AI 봇이 읽는 글자가 ${prev.botChars.toLocaleString("ko-KR")}자에서 ${nowChars.toLocaleString("ko-KR")}자로 바뀌었어요`);
  for (const c of r.perCrawler) {
    const was = prev.crawlers[c.token];
    if (was && c.state && was !== c.state) out.push(`${NAME[c.token]}: ${CRAWLER_LABEL[was as CrawlerState]}였다가 이제 ${CRAWLER_LABEL[c.state]}`);
  }
  return out;
}

export const icsFor = (host: string, origin: string, monthly: boolean, last?: LastSeen | null) => recheckIcs({ host, origin, monthly, today: kstDate(new Date()), last });

const SCOPE_TEXT = (d: CitedDomain) =>
  d.scope === "full" ? `핵심 AI 크롤러 4종 중 ${d.core_blocked}종을 사이트 전체 차단${d.closed.length ? `(${d.closed.map((x) => CORE[x] ?? x).join(", ")})` : ""}`
  : d.scope === "partial" ? "전체 차단은 없고 일부 경로만 제한" : d.scope === "none" ? "AI 봇도 허용(robots.txt 가 없거나 차단 없음)" : "robots.txt 를 읽지 못해 확인 불가";
const CORE: Record<string, string> = { gptbot: "GPTBot", claudebot: "ClaudeBot", "google-extended": "Google-Extended", perplexitybot: "PerplexityBot" };
/** 허가증에 보이는 순위의 측정 주. 순위가 없는 사이트에는 주도 없다(인용 출처 집계 주를 대신 쓰지 않는다). */
const rankWeek = (r: CheckResult) => (r.verdict?.state !== "found" ? null : (r.verdict.source === "live" ? r.genrankLive?.week : r.savedWeek) ?? null);
type State = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string; retryable: boolean; field?: boolean } | { kind: "done"; r: CheckResult };

// 서버가 첫 HTML 에 입력창·예시 링크를 그대로 렌더링한다(useSearchParams 를 쓰지 않는다). JS 가 없으면 form 이 /check?domain= 으로 이동하고,
// /check 페이지는 서버에서 점검 결과를 렌더링해 initialResult 로 넘긴다. JS 가 있으면 같은 form 이 제자리에서 결과를 보여 준다(점진적 향상).
const ROBOTS_NOTE = {
  merged: "지금 파일의 규칙은 남기고 AI 봇 묶음만 바꾼 robots.txt예요. 올리기 전에 지금 파일과 한 번 비교해 주세요.",
  new: "지금은 robots.txt가 없어 새로 만든 파일이에요. 사이트 최상위에 올리면 돼요.",
  append: "원문을 읽지 못해 합치지 못했어요. 파일을 덮어쓰지 말고 아래 줄만 덧붙이세요. 모든 봇(*)에게 막아 둔 경로가 있으면 이 묶음에도 같은 Disallow를 적어 주세요.",
};

export default function CheckClient({ watch, embedded = false, initialDomain = "", initialQuery = "", initialResult = null, initialError = null, initialRetryable = false, selfHost = "", building = null, nextWeek = "" }: { watch?: React.ReactNode; building?: React.ReactNode; embedded?: boolean; initialDomain?: string; initialQuery?: string; initialResult?: CheckResult | null; initialError?: string | null; initialRetryable?: boolean; selfHost?: string; nextWeek?: string; }) {
  const [domain, setDomain] = useState(initialDomain);
  const [state, setState] = useState<State>(initialResult ? { kind: "done", r: initialResult } : initialError ? { kind: "error", message: initialError, retryable: initialRetryable } : { kind: "idle" });
  const ran = useRef(initialResult || initialError ? initialDomain : "");
  const inputRef = useRef<HTMLInputElement>(null);
  // 누른 사람이 있는 점검만 결과 제목으로 초점을 옮긴다(링크로 열었을 때는 옮기지 않는다)
  const focusResult = useRef(false);
  const [diff, setDiff] = useState<{ at: string; lines: string[] } | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [shareMsg, setShareMsg] = useState("");
  const [skipProbe, setSkipProbe] = useState(false);
  const seq = useRef(0);
  // 사이트를 읽는 5~10초보다 먼저 보이는 저장 자료의 횟수
  const [stored, setStored] = useState<(StoredCount & { host: string }) | null>(null);

  const [again, setAgain] = useState<{ score: number | null } | null>(null);
  async function run(d: string, before: { score: number | null } | null = null, off = skipProbe) {
    const my = ++seq.current;
    setAgain(before);
    setState({ kind: "loading" });
    setStored(null);
    fetch(`/api/mine?domain=${encodeURIComponent(d)}`).then((res) => (res.ok ? res.json() : null)).then((j) => {
      if (my === seq.current && typeof j?.hits === "number") setStored({ ...j, host: d.replace(/^([a-z]+:)?\/\//i, "").split(/[/?#]/)[0] });
    }).catch(() => { /* 먼저 보이는 값일 뿐이라 없어도 점검은 이어진다 */ });
    try {
      // 서버 한도(40초)를 넘겨도 답이 없으면 끊고 다시 시도를 내놓는다
      const res = await fetch(`/api/check?domain=${encodeURIComponent(d)}${off ? "&probe=0" : ""}`, { signal: AbortSignal.timeout(45_000) });
      const j = await res.json().catch(() => null);
      if (my !== seq.current) return;
      // 중간 장비가 200 으로 다른 것을 돌려주는 경우까지 결과 모양으로 가린다
      // 적은 주소가 틀린 것은 입력칸 바로 아래에 말하고 초점을 돌려놓는다
      if (res.status === 400 && j?.error === "bad_domain") { setState({ kind: "error", message: j.message, retryable: false, field: true }); inputRef.current?.focus(); }
      else if (!res.ok || !Array.isArray(j?.perCrawler)) setState({ kind: "error", message: j?.message ?? "점검하지 못했어요.", retryable: res.ok || res.status >= 429 });
      else setState({ kind: "done", r: j });
    } catch {
      if (my === seq.current) setState({ kind: "error", message: "네트워크 문제로 점검하지 못했어요. 연결을 확인하고 다시 시도해 주세요.", retryable: true });
    }
  }
  useEffect(() => { setRecent(Object.keys(loadHist()).slice(-5).reverse()); }, []);
  // 결과가 나오면 지난번과 비교한 뒤 이번 결과를 브라우저에 저장
  useEffect(() => {
    if (state.kind !== "done") return;
    const r = state.r;
    const h = loadHist();
    const genrank = r.verdict?.state === "found" && r.verdict.url ? { url: r.verdict.url, name: r.verdict.name ?? r.host, week: rankWeek(r) } : null;
    const merged = mergeSnapshot(h[r.host] ?? [], { at: r.checkedAt, genrank, score: r.score, llms: r.stamps.llms === "unknown" ? null : r.llms.found, botChars: r.botView?.state === "done" ? r.botView.view.textChars : null, sitemap: r.stamps.sitemap === "unknown" ? null : r.sitemap.found || r.sitemap.listedInRobots, doors: r.doors?.doors, cited: r.mine?.hits.map((x) => x.key), crawlers: Object.fromEntries(r.perCrawler.map((c) => [c.token, c.state])) });
    const was = merged.previous ? doorChanges(merged.previous, r.doors?.doors, r.mine?.hits.map((x) => x.key)) : null;
    const newHits = was?.fresh.length ? [`각주 ${was.fresh.length}곳이 새로 실렸어요`] : [];
    setFresh(was?.fresh ?? []);
    window.dispatchEvent(new CustomEvent("aisite:checked", { detail: { host: r.host, doors: r.doors?.doors, robots: r.robotsText } }));
    setDiff(merged.previous ? { at: merged.previous.at, lines: [...(was?.lines ?? []), ...newHits, ...diffText(merged.previous, r)] } : null);
    const list = merged.list;
    delete h[r.host];
    h[r.host] = list;
    try { localStorage.setItem(KEY, JSON.stringify(h)); } catch { /* 저장 불가(사생활 모드 등)는 무시 */ }
    setRecent(Object.keys(h).slice(-5).reverse());
    // 점검이 끝나면 결과 도장(점수·판정)이 보이게 옮긴다. 휴대폰은 늘, 넓은 화면은 결과 머리가 화면 밖이거나 아래쪽일 때만.
    setTimeout(() => {
      const el = document.querySelector("[data-testid=check-result]");
      const top = el?.getBoundingClientRect().top ?? 0;
      if (window.innerWidth <= 640 || top < 0 || top > window.innerHeight * 0.6) el?.scrollIntoView({ block: "start" });
      // 입력창이 사라지면서 초점이 문서 처음으로 떨어지지 않게 한다
      if (focusResult.current) { focusResult.current = false; document.getElementById("res")?.focus({ preventScroll: true }); }
    }, 60);
  }, [state]);
  // 결과 아래에서 다시 점검하면 입력창과 진행 안내가 건물 안으로 돌아간다. 화면 밖이면 그곳으로 옮긴다.
  useEffect(() => {
    if (state.kind !== "loading") return;
    const box = inputRef.current?.getBoundingClientRect();
    if (box && (box.top < 0 || box.bottom > window.innerHeight)) inputRef.current?.scrollIntoView({ block: "center" });
  }, [state]);
  async function share(host: string) {
    const url = `${location.origin}/check?domain=${encodeURIComponent(host)}`;
    // 먼저 링크를 복사해 결과가 항상 눈에 보이는 메시지로 남게 하고, 공유 시트가 있는 기기(휴대전화)에서는 이어서 연다.
    try {
      await navigator.clipboard.writeText(url);
      setShareMsg(`링크를 복사했어요: ${url}`);
    } catch {
      setShareMsg(`복사하지 못했어요. 이 주소를 직접 복사하세요: ${url}`);
    }
    if (navigator.share) navigator.share({ title: `${host} AI 크롤러 점검`, url }).catch(() => {});
    setTimeout(() => setShareMsg(""), 6000);
  }
  const [monthly, setMonthly] = useState(false);
  const moreRef = useRef<HTMLDetailsElement>(null);
  /** 접힌 '봇별 판정' 접이를 열고 해당 항목으로 이동(요약 줄의 링크용) */
  function openMore(id: string) {
    if (moreRef.current) moreRef.current.open = true;
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }
  const [intent, setIntent] = useState<Intent | null>(null);
  const [signal, setSignal] = useState(true);
  /** 달력 일정에 적을 지난 값. 0번이면 결과에서 지금 골라 둔 질문을 적는다 */
  function lastSeen(r: CheckResult): LastSeen | null {
    if (!r.mine?.answers || platformOf(r.host)) return null;
    const slug = document.querySelector<HTMLSelectElement>("[data-testid=ask-gap] select")?.value;
    const q = r.mine.asks?.find((x) => x.slug === slug) ?? r.mine.asks?.[0];
    return { when: `${monthDay(r.mine.week)} 주`, hits: r.mine.hits.length, pages: new Set(r.mine.hits.map((x) => x.url)).size, question: q && { slug: q.slug, text: q.text } };
  }
  function downloadIcs(r: CheckResult) {
    const host = r.host;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([icsFor(host, location.origin, monthly, lastSeen(r))], { type: "text/calendar;charset=utf-8" }));
    a.download = `recheck-${host}.ics`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  useEffect(() => {
    // 주소가 기준이다. probe=0 을 이어받고, 뒤로가기로 예전 서버 결과가 살아나면 주소의 도메인을 다시 점검한다.
    const q = new URLSearchParams(location.search);
    const off = q.get("probe") === "0";
    if (off) setSkipProbe(true);
    const d = q.get("domain") || initialDomain;
    if (d && !((initialResult || initialError) && d === initialQuery)) {
      ran.current = d;
      setDomain(d);
      run(d, null, off);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 주소를 공유 링크와 같게 맞춘다. 새 기록으로 쌓아야 뒤로 가기가 사이트를 벗어나지 않고 입력 화면으로 돌아온다. */
  function visit(d: string) {
    const url = `/check?domain=${encodeURIComponent(d)}${skipProbe ? "&probe=0" : ""}`;
    if (location.pathname + location.search !== url) window.history.pushState(null, "", url);
  }

  useEffect(() => {
    const back = () => {
      if (location.pathname !== "/" && location.pathname !== "/check") return;
      const q = new URLSearchParams(location.search);
      const d = q.get("domain") ?? "";
      if (d === ran.current) return;
      ran.current = d;
      if (d) { setDomain(d); run(d, null, q.get("probe") === "0"); return; }
      seq.current++;
      setState({ kind: "idle" });
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function runExample(d: string) {
    setDomain(d);
    ran.current = d;
    focusResult.current = true;
    visit(d);
    run(d);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const d = domain.trim();
    if (!d) {
      seq.current++;
      setStored(null);
      setState({ kind: "error", message: "도메인을 입력해 주세요. 예: myshop.co.kr", retryable: false, field: true });
      inputRef.current?.focus();
      return;
    }
    ran.current = d;
    focusResult.current = true;
    visit(d);
    run(d);
  }

  const r = state.kind === "done" ? state.r : null;
  const blocked = r ? r.perCrawler.filter((c) => c.state === "closed").map((c) => c.token) : [];
  const site = r ? `https://${r.host}` : "";
  const llmsFix = r ? r.llmsDraft.text : "";
  const rep = r?.report;
  // 의도를 고르지 않으면 검색과 사용자 요청 봇만 열고 학습용 봇은 그대로 둔다.
  const fix = r && r.robots.outcome !== "unreachable" ? mergeRobots(r.robotsText ?? null, intent ? allowFor(intent) : Object.fromEntries(AI_CRAWLERS.filter((c) => c.kind !== "train").map((c) => [c.token, true])), { sitemap: rep && (rep.todo.key === "sitemap" || rep.items.some((i) => i.key === "sitemap" && i.tone === "ok")) ? `${site}/sitemap.xml` : undefined, contentSignal: intent && signal ? CONTENT_SIGNAL[intent] : undefined }) : null;
  const robotsFix = fix?.text ?? "";
  const robotsNote = !fix ? "" : fix.mode === "append" ? ROBOTS_NOTE.append : fix.mode === "new" ? ROBOTS_NOTE.new : ROBOTS_NOTE.merged;
  const certWeek = r ? weekText(rankWeek(r)) : "";
  const serverBad = !!rep?.items.some((i) => i.key === "server" && i.tone === "bad");

  const examples = (
      state.kind === "idle" && (
        <p className="examples">
          {embedded ? "예시:" : "내 사이트 전에 결과부터 보려면:"}{" "}
          {([...(selfHost ? [[selfHost, "이 사이트"]] : []), ["genrank.com", "GenRank"]] as const).map(([d, n]) => (
            <a key={d} href={`/check?domain=${d}`} className="btn ghost" data-testid="example-domain" onClick={(e) => { e.preventDefault(); runExample(d); }}><span>{embedded ? n : `${n} 점검 결과 보기`}</span><small>{d}</small></a>
          ))}
          {nextWeek && <a className="next-week" href="#question-watch" onClick={() => { const d = document.getElementById("question-watch"); if (d instanceof HTMLDetailsElement) d.open = true; }}>{nextWeek}에 새 주</a>}
        </p>
      )
  );

  // 첫 화면에서는 입력칸 아래에 예시만 두고 질문 맡기기와 봇 접속 안내는 건물 아래로 내린다
  const inBuilding = !r && embedded && !!building;
  const extras = (
      <>
        {watch}
        <details className="simnote">
          <summary>AI 봇 접속 끄기</summary>
          <p id="dom-h" className="hint">robots.txt, llms.txt, sitemap, 첫 화면을 읽고 저장하지 않아요.</p>
          <p className="hint probe-notice" data-testid="probe-notice">
            AI 봇 접속은 robots.txt가 허용할 때만 해요. 브라우저와 AI 봇 이름으로 첫 화면을 최대 6번 요청해요. <a href="/about#ua-simulation">방식 설명</a>{" "}
            <label className="check"><input type="checkbox" form="checkform" name="probe" value="0" checked={skipProbe} onChange={(e) => setSkipProbe(e.target.checked)} /> <span>AI 봇 접속 끄기</span></label>
          </p>
        </details>
      </>
  );

  const formEl = (
      <form id="checkform" className="checkform" action="/check" method="get" onSubmit={submit}>
        <label htmlFor="dom">{embedded ? "내 사이트 주소" : "내 사이트 도메인"}</label>
        <div className="row">
          <input id="dom" name="domain" data-testid="domain-input" ref={inputRef} aria-invalid={state.kind === "error"} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder={embedded ? "도메인만 적어도 돼요" : "내 쇼핑몰이나 블로그 주소"} inputMode="url" autoComplete="off" aria-describedby={state.kind === "error" && state.field ? "dom-err dom-h" : "dom-h"} />
          <button type="submit" data-testid="check-submit" disabled={state.kind === "loading"}>{state.kind === "loading" ? "점검 중…" : embedded ? "확인" : "점검하기"}</button>
        </div>
        {state.kind === "error" && state.field && <p className="field-error" id="dom-err" role="alert">{state.message}</p>}
        {embedded && examples}
        {!(inBuilding && !r) && extras}
      </form>
  );

  const status = (
    <>
      <div aria-live="polite">
        {(state.kind === "loading" || (state.kind === "error" && !!stored?.hits)) && stored && (
          <p className="stored" data-testid="stored-count"><b>{stored.host}</b>: {monthDay(stored.week)} 주 AI 답 {stored.answers}개의 각주에 <b>{stored.hits}번</b> 실렸어요{stored.pages < stored.hits ? ` (서로 다른 글 ${stored.pages}쪽)` : ""}. <span className="hint">저장해 둔 표본이에요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a></span></p>
        )}
        {state.kind === "loading" && <p className="hint" aria-busy="true">파일 세 개를 읽고 AI 봇에게 어떻게 답하는지 확인하고 있어요(보통 5~10초).</p>}
        {state.kind === "error" && !state.field && (
          <div className="empty" role="alert">
            <h2>점검하지 못했어요</h2>
            <p>{state.message}</p>
            {state.retryable && <button type="button" onClick={() => { focusResult.current = true; run(domain.trim()); }}>다시 시도</button>}
          </div>
        )}
      </div>

      {state.kind === "loading" && (
        <div className="skel" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
      )}
    </>
  );
  // 홈은 입력창과 진행 안내를 건물 안(그림 바로 아래)에 넣는다

  return (
    <>
      {r || inBuilding ? null : formEl}
      {/* 각주 건물: 결과가 없으면 입력창을 품고 먼저 나오고, 결과가 있으면 결과 뒤에 둔다 */}
      {!r && (inBuilding ? <DoorSlot.Provider value={<>{formEl}{status}</>}>{building}</DoorSlot.Provider> : building)}
      {!r && inBuilding && <div className="after-bld">{extras}</div>}

      {!embedded && recent.length > 0 && state.kind === "idle" && (
        <p className="hint">최근 점검: {recent.map((h, i) => <span key={h}>{i ? ", " : ""}<Link href={`/check?domain=${encodeURIComponent(h)}`}>{h}</Link></span>)}</p>
      )}
      {!embedded && examples}
      {!inBuilding && status}
      <p className="sr" role="status">{state.kind === "done" ? `${state.r.host} 점검이 끝났어요. 아래에 결과가 있어요.` : ""}</p>
      <div data-testid="result-region">
      {r && (
        <section className="verdict" data-testid="check-result" aria-labelledby="res">
          <div className="cert">
            <div className="cert-head">
              <span className="cert-tab">열람 허가증</span>
              <span className="cert-when">{certWeek && <span>GenRank 순위 측정 주 {certWeek}</span>}<span>점검 {kstDateTime(r.checkedAt)}</span>{reflectDay(r.mine?.week ?? r.savedWeek) >= kstDate(r.checkedAt) && <span>다음 자료 반영 {monthDay(reflectDay(r.mine?.week ?? r.savedWeek))}</span>}</span>
            </div>
            {/* 긴 주소는 낱말 가운데가 아니라 점과 줄표 뒤에서 끊는다 */}
            <h2 className={r.host.length > 20 ? "vhost long" : "vhost"} id="res" tabIndex={-1}>{r.host.split(/(?<=[.-])/).map((part, i) => <Fragment key={i}>{i > 0 && <wbr />}{part}</Fragment>)}</h2>
            {again && <p className="since" role="status">방금 다시 읽었어요. {r.score === null ? "이번에는 점수를 매기지 못했어요." : again.score === r.score ? `점수는 ${r.score}점 그대로예요.` : `점수는 ${again.score ?? "—"}점에서 ${r.score}점이 됐어요.`}</p>}
            {diff && (
              <aside className="since" aria-label="지난번 점검과 비교" data-testid="since-last">
                <h3>지난번({kstDate(diff.at)})과 달라진 것</h3>
                {diff.lines.length ? <ul>{diff.lines.map((l) => <li key={l}>{l}</li>)}</ul> : <p>네 문과 점검 항목, 실린 각주가 지난번 그대로예요.</p>}
              </aside>
            )}
            {/* 내 건물 한 채: 창(각주) 아래 1층에 네 문(검색 봇), 그 아래 문패(판정). 각주 수를 셀 수 없는 곳은 문만 있는 1층을 보인다 */}
            {(() => {
              const door = r.doors && <div className="house-door"><FourDoors doors={r.doors.doors} big /></div>;
              const plate = (
                <>
                  <div className={`vgrade ${rep!.grade}`} data-testid="grade">
                    <b className="gname">{permitName(rep!.grade, rep!.blocked)}</b><span className="vlabel">{rep!.label}{r.score !== null && <> <small className="vscore">{r.score}점</small></>}</span>
                  </div>
                  {r.doors && (
                    <div data-testid="check-doors">
                      <p className="doors-say">{doorsSay(r.doors.doors)}</p>
                      {embedded && building && <p><a className="btn ghost" href="#my-building">각주 건물 옥상에 단 내 창 보기</a></p>}
                      {r.score !== null && r.score < 70 && Object.values(r.doors.doors).every((d) => d === "open") && <p className="hint">위의 네 문은 검색용 봇만 본 결과예요. 도장 점수는 봇 9종의 경로 제한과 llms.txt, sitemap까지 봐서 더 낮게 나왔어요.</p>}
                      <details className="doors-why"><summary>이 네 문은 사이트 첫 화면(/)에 검색용 봇이 들어올 수 있는지를 보여 줘요</summary><p className="hint">위 판정은 학습용 봇까지 9종과 서버 응답도 함께 봐서 네 문이 열려 있어도 낮게 나올 수 있어요. {DOORS_NOTE}</p></details>
                    </div>
                  )}
                </>
              );
              return r.mine?.answers && !platformOf(r.host)
                ? <MyFootnotes m={r.mine} fresh={fresh} host={r.host} watch={false} only={r.mine.hits.length ? undefined : "head"} door={door} plate={plate} />
                : <>{r.mine && !platformOf(r.host) && <MyFootnotes m={r.mine} fresh={fresh} host={r.host} only="head" />}{door && <div className="house">{door}</div>}{plate}</>;
            })()}
          </div>
          {platformOf(r.host) ? <PlatformRecord platform={platformOf(r.host)!} /> : (
            <TodoActions text={rep!.todo.text} file={rep!.todo.file} fileText={rep!.todo.file === "llms" ? llmsFix : robotsFix} note={rep!.todo.file === "robots" ? robotsNote : undefined} changes={rep!.todo.file === "robots" && fix?.mode === "merged" ? { added: fix.added ?? "", removed: fix.removed ?? [] } : undefined} fileName={rep!.todo.file === "robots" && fix?.mode === "append" ? "robots-add.txt" : undefined} needsInput={r.llmsDraft.needsInput}
            onRecheck={() => { focusResult.current = true; run(r.host, { score: r.score }); }}
            prompt={rep!.fixesNeeded ? buildAgentPrompt({ host: r.host, score: r.score, label: rep!.label, items: rep!.items, todo: rep!.todo.text, robotsFix, robotsMode: fix?.mode, llmsFix, needsLlmsInput: r.llmsDraft.needsInput }) : null} />
          )}
          <section className="cert-more" aria-label="GenRank 각주에서 본 이 사이트">
            {!!r.mine?.hits.length && !platformOf(r.host) && <><h3 className="ch-h">다음 주에 다시 받기</h3><WatchLinks host={r.host} /></>}
            {r.mine && !(r.mine.hits.length && !platformOf(r.host)) && !["naverblog", "youtube"].includes(platformOf(r.host) ?? "") && <MyFootnotes m={r.mine} fresh={fresh} host={r.host} only={platformOf(r.host) ? undefined : "rest"} />}
            {r.doors && <h3 className="ch-h">결과 보내기</h3>}
            {r.doors && <p className="share-row"><ShareImage name={`check-${r.host}`} label="이 결과를 그림으로 공유" card={resultCard(r.host, r.doors.doors, r.mine)} /></p>}
            {r.doors && <ResultCopy key={r.host} host={r.host} doors={r.doors.doors} day={monthDay(kstDate(r.checkedAt))} todo={rep!.fixesNeeded ? rep!.todo.text : undefined} noFile={!rep!.todo.file} />}
            {(() => {
              const v = r.verdict;
              const h = buildHeadline({
                closed: r.perCrawler.filter((c) => c.state === "closed").length, total: r.perCrawler.length, judged: r.perCrawler.some((c) => c.state !== null),
                serverBlocked: serverBad, homeUnread: r.raw.home.status === null || r.raw.home.status >= 400, robotsUnread: r.robots.unread, partial: r.perCrawler.filter((c) => c.state === "partial").length,
                state: v?.state ?? "unknown", footnotes: r.mine?.hits.length, live: v?.source === "live", liveAnswers: v?.source === "live" ? v.citedAnswers : null,
                saved: r.cited?.exact ? { responses: r.cited.exact.responses, week: r.cited.week } : null,
              });
              return (
                <p className="cert-headline" data-testid="headline" style={{ margin: "var(--s2) 0 0", fontSize: 16, fontWeight: 600, lineHeight: 1.6 }}>
                  {h.text}
                  {h.note && <small style={{ display: "block", fontWeight: 400, fontSize: "var(--t-small)", color: "var(--mute)" }}>{h.note}{!(v?.source === "live" && v.citedAnswers) && <> <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></>}</small>}
                </p>
              );
            })()}
          </section>
          <details className="evidence">
            <summary>이렇게 판정한 근거</summary>
            <div className="cert-right" data-testid="summary-genrank"><CertRank v={r.verdict} week={certWeek} footnoted={!!r.mine?.hits.length} /></div>
            {r.verdict?.state === "found" && r.genrankReading && r.genrankReading.score !== null && r.genrankReading.score !== r.score && (
              <p className="hint" data-testid="cert-reading">브랜드 페이지의 {r.genrankReading.score}점은 GenRank가 {r.genrankReading.readAt ? `${kstDate(r.genrankReading.readAt)}에 ` : "따로 "}읽은 값이고, 위 {r.score}점은 방금 직접 읽은 값이에요.</p>
            )}
            <div className="cert-stamps"><Stamp3 stamps={r.stamps} labels /></div>
          <ul className="sumlines" data-testid="summary-lines">
            <li data-testid="summary-compare"><CompareLine c={r.compare} score={r.score} verdict={r.verdict} onOpen={() => openMore("compare-card")} /></li>
            {r.botView?.state === "done" && r.botView.judge.level !== "ok" && (
              <li data-testid="summary-botview"><b>{r.botView.judge.level === "empty" ? "AI 봇에게 비어 보이는 사이트일 수 있어요." : "JavaScript를 실행해야 보이는 내용이 많을 수 있어요."}</b>{" "}<button type="button" className="linkbtn" onClick={() => openMore("botview-section")}>봇이 읽는 글자 보기</button></li>
            )}
            <li data-testid="summary-probe"><ProbeLine p={r.probe} onOpen={() => openMore("probe-section")} /></li>
          </ul>
          <ul className="checklist" data-testid="checklist">
            {rep!.items.map((i) => (
              <li key={i.key} className={i.tone}><span className="txt">{i.text}<FindingDetail k={i.key} title={i.text} raw={r.raw} serverRows={i.key === "server" && r.probe?.state === "done" ? [r.probe.baseline ? `일반 브라우저 ${r.probe.baseline.status ?? "응답 없음"}` : "", ...r.probe.rows.map((x) => `${x.label} ${x.actual.status ?? "응답 없음"}`)].filter(Boolean) : undefined} /></span> <b className="st">{i.state}</b></li>
            ))}
          </ul>
          </details>
          {r.preview && !platformOf(r.host) && (
            <details className="evidence" id="preview">
              <summary>이 줄을 robots.txt에 넣으면 각주 표시가 어떻게 바뀌는지</summary>
              <LinePreview key={r.host} p={r.preview} />
            </details>
          )}
          {!platformOf(r.host) && (
          <details className="fixcode">
            <summary>고칠 파일({fix ? "robots.txt, llms.txt" : "llms.txt"}) 모두 보기</summary>
            {fix && <><IntentPicker intent={intent} onIntent={setIntent} signal={signal} onSignal={setSignal} />
            <p className="hint">{intent ? "고른 의도대로 만든 안입니다." : "따로 고르지 않으면 막혀 있는 검색용 봇만 열고 학습용 봇은 그대로 둬요."} {robotsNote} 막고 싶은 곳은 <Link href={`/generate?site=${encodeURIComponent(r.host)}&block=${blocked.join(",")}&fix=0`}>생성기</Link>에서 고르세요.</p></>}
            <div className="gen">
              {fix && <CopyBlock name={fix.mode === "append" ? "robots-add.txt" : "robots.txt"} text={robotsFix} hint={fix.mode === "append" ? "덮어쓰지 말고 기존 파일 끝에 덧붙이세요" : `${site}/robots.txt`} />}
              <CopyBlock name="llms.txt" text={llmsFix} hint={r.llmsDraft.needsInput ? "소개 문장 한 줄을 채운 뒤 올리세요" : `${site}/llms.txt`} />
            </div>
          </details>
          )}
          <p className="vmeta">점검 {kstDateTime(r.checkedAt)} <button type="button" className="linkbtn" data-testid="share-link" onClick={() => share(r.host)}>결과 링크 복사</button> {shareMsg || "결과는 서버에 남기지 않고 점검 이력만 이 브라우저에 저장해요."}</p>

          <details className="more" ref={moreRef}>
            <summary>봇별 판정, GenRank 정보, 공유 카드, 배지</summary>
            <div className="tablewrap">
              <table>
                <caption className="sr">AI 크롤러별 판정</caption>
                <thead><tr><th scope="col">크롤러</th><th scope="col">운영</th><th scope="col">robots.txt에 적힌 것</th></tr></thead>
                <tbody>
                  {r.perCrawler.map((c) => (
                    <tr key={c.token}>
                      <td>{c.ua}</td><td>{c.operator}</td>
                      <td>{c.state && !r.robots.unread ? <span className={`pill pill-${c.state}`}>{c.state === "open" ? "✓ " : c.state === "closed" ? "✕ " : "◐ "}{c.state === "closed" ? "홈 차단" : CRAWLER_LABEL[c.state]}</span> : "판정 불가"}{!r.robots.unread && c.state === "closed" && c.allowPaths && c.allowPaths.length > 0 && <small style={{ display: "block", color: "var(--mute)" }}>일부 경로 허용 {c.allowPaths.length}개(예: {c.allowPaths.slice(0, 2).join(", ")})</small>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {r.robots.rfcNote && <p className="hint" data-testid="rfc-note">{r.robots.rfcNote}.</p>}
            {r.robots.truncated && <p className="hint">robots.txt 가 500KiB 를 넘어 앞부분만 해석했습니다.</p>}
            {!platformOf(r.host) && <BadgeEmbed host={r.host} />}
            <BotViewSection b={r.botView} />
            <ProbeSection p={r.probe} />
            {r.portalBots && r.portalBots.length > 0 && (
              <p data-testid="portal-bots"><b>한국 포털과 검색 봇 (robots.txt 기준)</b>: {r.portalBots.map((b) => `${b.label} ${b.state ? CRAWLER_LABEL[b.state] : "판정 불가"}`).join(", ")}</p>
            )}
            <p className="hint" data-testid="check-basis">
              {kstDateTime(r.checkedAt)}에 이 서버가 직접 읽은 값입니다. sitemap은 /sitemap.xml이 열리고 페이지 주소 목록이 들어 있을 때 ‘있음’(직접 열리지 않아도 robots.txt가 안내하면 ‘안내됨’), llms.txt는 /llms.txt가 열리고 제목과 링크 목록 형식일 때 ‘있음’으로 봅니다.
              {r.llms.note ? ` llms.txt: ${r.llms.note}.` : r.llms.found ? ` llms.txt: 형식 정상(링크 ${r.llms.links ?? 0}개).` : ""} 다만 AI 봇이 llms.txt를 읽는다는 근거는 약해요. Ahrefs가 2026년 6월에 도메인 13.7만 곳을 살펴보니 이 파일의 97%는 한 번도 요청된 적이 없었어요.
            </p>
            <CompareCard c={r.compare} score={r.score} verdict={r.verdict} />
            <aside className="card" aria-label="GenRank 연결" data-testid="genrank-card">
              <h3>{r.verdict?.state === "found" ? `GenRank.com에서 찾은 ${r.host}` : "GenRank.com 연결"}</h3>
              <VerdictBody v={r.verdict} g={r.genrankLive} host={r.host} savedWeek={r.savedWeek} />
              {r.verdict?.state === "found" && r.genrankReading && r.genrankReading.score !== null && (
                <p className="hint" data-testid="score-basis">
                  지금 이 서버가 직접 읽은 점수는 {r.score}점이고, GenRank가 {r.genrankReading.readAt ? `${kstDate(r.genrankReading.readAt)}에 ` : ""}읽은 사이트 기준으로는 {r.genrankReading.score}점이에요.
                  두 점수는 같은 방식으로 AI 크롤러 9종을 계산했어요. 읽은 때와 방법이 달라서 robots.txt 응답은 서로 다를 수 있어요.
                </p>
              )}
              {r.cited?.exact ? (
                <p>
                  <b>AI 답변에서 많이 인용되는 상위 출처입니다.</b> {r.cited.exact.host}: 인용 응답 {r.cited.exact.responses.toLocaleString("ko-KR")}건{r.cited.week ? `(${r.cited.week} 주 집계)` : ""}. 위의 각주 횟수와는 따로 센 GenRank 집계예요.{" "}
                  {r.cited.exact.scope === "none" ? "인용되며 " : ""}{r.cited.exact.scope === "unknown" ? "" : "robots.txt 기준 "}{SCOPE_TEXT(r.cited.exact)}{r.cited.exact.probed_at ? ` (${r.cited.exact.probed_at} KST 확인)` : ""}. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a>
                </p>
              ) : r.cited?.related.length ? (
                <p>이 도메인의 하위 주소가 인용 상위 출처에 있습니다: {r.cited.related.map((d) => `${d.host}(인용 ${d.responses.toLocaleString("ko-KR")}건${d.scope === "full" ? ", AI 크롤러 전체 차단" : ""})`).join(", ")}. robots.txt 기준{r.cited.week ? `, ${r.cited.week} 주 집계` : ""}. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>
              ) : r.cited ? (
                <p className="hint">{r.cited.listed === "closed-only" ? "AI 크롤러를 차단한 인용 상위 출처 목록에는 없습니다. 인용 여부 자체는 GenRank.com에서 확인하세요." : "GenRank 인용 상위 100개 도메인에는 없습니다."}</p>
              ) : null}
              <p className="source"><a href={r.verdict?.state === "found" && r.verdict.url ? r.verdict.url : genrankSourcesUrl()} rel="noopener">{r.verdict?.state === "found" ? `원문: GenRank.com ${r.verdict.name}` : "Source: GenRank.com"}</a></p>
            </aside>
            <figure className="sharecard">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/og?domain=${encodeURIComponent(r.host)}${r.probe && r.probe.state !== "skipped" ? "&probe=1" : ""}`} alt={`${r.host} 점검 결과 공유 카드`} width={1200} height={630} loading="lazy" />
              <figcaption>이 카드를 공유하면 받는 사람에게 {r.host}의 열림 점수와 표시 세 칸이 보여요.</figcaption>
              <div className="actions">
                <button type="button" className="ghost" onClick={() => downloadIcs(r)}>한 달 뒤({addOneMonth(kstDate(new Date()))}) 재점검 일정(.ics)</button>
                <label className="check"><input type="checkbox" checked={monthly} onChange={(e) => setMonthly(e.target.checked)} /> 매달 반복</label>
              </div>
            </figure>
          </details>
        </section>
      )}
      </div>
      {r && <details className="recheck"><summary>다른 도메인 점검하기</summary>{formEl}</details>}
      {r ? <ThumbBar key={r.host} host={r.host} todo={!platformOf(r.host) && rep!.fixesNeeded} note={shareMsg.startsWith("링크를") ? "링크를 복사했어요." : shareMsg} onShare={() => share(r.host)} input={inputRef} />
        : inBuilding && <ThumbBar input={inputRef} />}
      {r && building}
    </>
  );
}
