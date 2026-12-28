"use client";
import { DoorSlot } from "./DoorSlot";
import { genrankSourcesUrl } from "@/lib/genrank";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CopyBlock from "./CopyBlock";
import { addOneDay, addOneMonth, kstDate, kstDateTime } from "@/lib/date";
import { doorChanges, mergeSnapshot, parseHist, type Snap } from "@/lib/history";
import MyFootnotes from "./MyFootnotes";
import WatchLinks from "./WatchLinks";
import PlatformRecord from "./PlatformRecord";
import { platformOf } from "@/lib/footnotes/platforms";
import ShareImage from "./ShareImage";
import { resultCard } from "@/lib/result-card";
import type { Mine } from "@/lib/footnotes/mine";
import { Stamp3 } from "./Stamp";
import { Badge } from "./Badge";
import { AI_CRAWLERS, CRAWLER_LABEL } from "@/lib/readiness";
import type { Stamps } from "@/lib/readiness";
import { CONTENT_SIGNAL, allowFor, buildLlms, type Intent } from "@/lib/generate";
import { mergeRobots } from "@/lib/robots-merge";
import IntentPicker from "./IntentPicker";
import TodoActions from "./TodoActions";
import FourDoors, { DOORS_NOTE } from "./FourDoors";
import type { DoorRow } from "@/lib/footnotes/own";
import type { Preview } from "@/lib/footnotes/preview";
import LinePreview from "./LinePreview";
import BadgeEmbed from "./BadgeEmbed";
import { buildHeadline } from "@/lib/headline";
import FindingDetail, { type RawResp } from "./FindingDetail";
import { buildAgentPrompt } from "@/lib/guide";
import type { ProbeSummary } from "@/lib/ua-probe";
import type { BotView, BotSuspicion } from "@/lib/bot-view";
import type { CrawlerState } from "@/lib/types";
import type { Verdict } from "@/lib/verdict";
import { permitName, type Report } from "@/lib/report";
import { typeLabel } from "@/lib/labels";

const pct1 = (x: number) => `${Math.round(x * 1000) / 10}%`;
const weekText = (w?: string | null) => { const m = w?.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}일 주` : w ?? ""; };
const KEY = "aisite.check.v1"; // 브라우저 안에만 저장(서버로 보내지 않음)
export const loadHist = (): Record<string, Snap[]> => {
  try { return parseHist(localStorage.getItem(KEY)); } catch { return {}; } // 저장소를 못 쓰는 브라우저
};
const NAME: Record<string, string> = Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, c.ua]));

function diffText(prev: Snap, r: Result): string[] {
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

export function icsFor(host: string, origin: string, monthly: boolean): string {
  const start = addOneMonth(kstDate(new Date())); // 달력 기준 한 달 뒤(KST)
  const compact = (ymd: string) => ymd.replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI readable site check//KO", "BEGIN:VEVENT", `UID:${host}-${Date.now()}@ai-readable-site-check`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${compact(start)}`, `DTEND;VALUE=DATE:${compact(addOneDay(start))}`, `SUMMARY:AI 크롤러 재점검: ${host}`,
    ...(monthly ? ["RRULE:FREQ=MONTHLY"] : []),
    `DESCRIPTION:${host}의 robots.txt가 바뀌었는지 다시 점검: ${origin}/check?domain=${encodeURIComponent(host)}`, `URL:${origin}/check?domain=${encodeURIComponent(host)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}

interface Result {
  host: string;
  checkedAt: string;
  savedWeek?: string;
  perCrawler: { token: string; ua: string; operator: string; state: CrawlerState | null; allowPaths?: string[] }[];
  robots: { status: number | null; found: boolean; missing: boolean; unreadable: boolean; rfcNote?: string; truncated?: boolean };
  llms: { found: boolean; status: number | null; exists?: boolean; links?: number; note?: string };
  sitemap: { found: boolean; listedInRobots: boolean; note?: string };
  score: number | null;
  stamps: Stamps;
  fixes: string[];
  genrank: { slug: string; name: string; url: string; categories: { key: string; rank: number; total: number }[] } | null;
  genrankLive?: GenrankLive;
  report: Report;
  doors?: DoorRow;
  preview?: Preview | null;
  mine?: Mine;
  robotsText?: string | null;
  llmsDraft: { text: string; needsInput: boolean };
  probe?: ProbeSummary;
  raw?: Record<"robots" | "llms" | "sitemap" | "home", RawResp>;
  botView?: { state: "done"; status: number; view: BotView; judge: BotSuspicion } | { state: "skipped" | "unavailable"; status: number | null; note: string };
  portalBots?: { label: string; state: CrawlerState | null }[];
  verdict?: Verdict;
  genrankReading?: { score: number | null; readAt: string | null; source: "live" | "saved" } | null;
  compare?: Compare;
  cited: { exact: CitedRow | null; related: CitedRow[]; listed: "all" | "closed-only"; week: string | null } | null;
}
interface GenrankLive {
  state: "found" | "not_found" | "unavailable"; message?: string; reason?: string; week?: string | null;
  entity?: { id: string; slug: string; name: string; citedAnswers: number | null };
  categories?: { key: string; name: string; rank: number; total: number }[];
  sources?: { domain: string; type: string; answers: number }[];
  coMentions?: { name: string; slug: string; answers: number }[];
  trend?: { category: string; points: { week_start: string; rank: number }[] } | null;
}
interface Compare {
  state: "ok" | "no_category" | "unavailable"; message?: string;
  category?: { key: string; name: string; total?: number }; week?: string | null;
  rows: { id: string | null; name: string; rank: number | null; ready: number | null; you?: boolean }[];
  sentence?: string; sample: { n: number; lowerPct: number } | null;
}
interface CitedRow { host: string; type: string; responses: number; closed: string[]; scope: "full" | "partial" | "none" | "unknown"; core_blocked: number; probed_at?: string }
const SCOPE_TEXT = (d: CitedRow) =>
  d.scope === "full" ? `핵심 AI 크롤러 4종 중 ${d.core_blocked}종을 사이트 전체 차단${d.closed.length ? `(${d.closed.map((x) => CORE[x] ?? x).join(", ")})` : ""}`
  : d.scope === "partial" ? "전체 차단은 없고 일부 경로만 제한" : d.scope === "none" ? "AI 봇도 허용(robots.txt 가 없거나 차단 없음)" : "robots.txt 를 읽지 못해 확인 불가";
const CORE: Record<string, string> = { gptbot: "GPTBot", claudebot: "ClaudeBot", "google-extended": "Google-Extended", perplexitybot: "PerplexityBot" };
/** 허가증에 보이는 순위의 측정 주. 순위가 없는 사이트에는 주도 없다(인용 출처 집계 주를 대신 쓰지 않는다). */
const rankWeek = (r: Result) => (r.verdict?.state !== "found" ? null : (r.verdict.source === "live" ? r.genrankLive?.week : r.savedWeek) ?? null);
type State = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string; retryable: boolean } | { kind: "done"; r: Result };

// 서버가 첫 HTML 에 입력창·예시 링크를 그대로 렌더링한다(useSearchParams 를 쓰지 않는다). JS 가 없으면 form 이 /check?domain= 으로 이동하고,
// /check 페이지는 서버에서 점검 결과를 렌더링해 initialResult 로 넘긴다. JS 가 있으면 같은 form 이 제자리에서 결과를 보여 준다(점진적 향상).
const ROBOTS_NOTE = {
  merged: "지금 파일의 규칙은 남기고 AI 봇 묶음만 바꾼 robots.txt예요. 올리기 전에 지금 파일과 한 번 비교해 주세요.",
  new: "지금은 robots.txt가 없어 새로 만든 파일이에요. 사이트 최상위에 올리면 돼요.",
  append: "원문을 읽지 못해 합치지 못했어요. 파일을 덮어쓰지 말고 아래 줄만 덧붙이세요. 모든 봇(*)에게 막아 둔 경로가 있으면 이 묶음에도 같은 Disallow를 적어 주세요.",
};

export default function CheckClient({ watch, embedded = false, initialDomain = "", initialQuery = "", initialResult = null, initialError = null, selfHost = "", building = null }: { watch?: React.ReactNode; building?: React.ReactNode; embedded?: boolean; initialDomain?: string; initialQuery?: string; initialResult?: Result | null; initialError?: string | null; selfHost?: string; }) {
  const [domain, setDomain] = useState(initialDomain);
  const [state, setState] = useState<State>(initialResult ? { kind: "done", r: initialResult } : initialError ? { kind: "error", message: initialError, retryable: false } : { kind: "idle" });
  const ran = useRef(initialResult || initialError ? initialDomain : "");
  const inputRef = useRef<HTMLInputElement>(null);
  const [diff, setDiff] = useState<{ at: string; lines: string[] } | null>(null);
  const [fresh, setFresh] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [shareMsg, setShareMsg] = useState("");
  const [skipProbe, setSkipProbe] = useState(false);
  const seq = useRef(0);

  const [again, setAgain] = useState<{ score: number | null } | null>(null);
  async function run(d: string, before: { score: number | null } | null = null, off = skipProbe) {
    const my = ++seq.current;
    setAgain(before);
    setState({ kind: "loading" });
    try {
      const res = await fetch(`/api/check?domain=${encodeURIComponent(d)}${off ? "&probe=0" : ""}`);
      const j = await res.json().catch(() => null);
      if (my !== seq.current) return;
      if (!res.ok || !j) setState({ kind: "error", message: j?.message ?? "점검하지 못했어요.", retryable: res.status >= 429 || res.status === 0 });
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
    window.dispatchEvent(new CustomEvent("aisite:checked", { detail: { host: r.host, doors: r.doors?.doors } }));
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
  /** 접힌 '자세히 보기'를 열고 해당 항목으로 이동(요약 줄의 링크용) */
  function openMore(id: string) {
    if (moreRef.current) moreRef.current.open = true;
    setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }
  const [intent, setIntent] = useState<Intent | null>(null);
  const [signal, setSignal] = useState(true);
  function downloadIcs(host: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([icsFor(host, location.origin, monthly)], { type: "text/calendar;charset=utf-8" }));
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

  function runExample(d: string) {
    setDomain(d);
    ran.current = d;
    window.history.replaceState(null, "", `/check?domain=${encodeURIComponent(d)}${skipProbe ? "&probe=0" : ""}`); // 공유 링크와 같은 주소로 맞춘다
    run(d);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const d = domain.trim();
    if (!d) {
      setState({ kind: "error", message: "도메인을 입력해 주세요. 예: myshop.co.kr", retryable: false });
      inputRef.current?.focus();
      return;
    }
    ran.current = d;
    window.history.replaceState(null, "", `/check?domain=${encodeURIComponent(d)}${skipProbe ? "&probe=0" : ""}`); // 공유 링크와 같은 주소로 맞춘다
    run(d);
  }

  const r = state.kind === "done" ? state.r : null;
  const blocked = r ? r.perCrawler.filter((c) => c.state === "closed").map((c) => c.token) : [];
  const site = r ? `https://${r.host}` : "";
  const llmsFix = r ? r.llmsDraft.text : "";
  const rep = r?.report;
  // 의도를 고르지 않으면 검색과 사용자 요청 봇만 열고 학습용 봇은 그대로 둔다.
  const fix = r ? mergeRobots(r.robotsText ?? null, intent ? allowFor(intent) : Object.fromEntries(AI_CRAWLERS.filter((c) => c.kind !== "train").map((c) => [c.token, true])), { sitemap: rep && (rep.todo.key === "sitemap" || rep.items.some((i) => i.key === "sitemap" && i.tone === "ok")) ? `${site}/sitemap.xml` : undefined, contentSignal: intent && signal ? CONTENT_SIGNAL[intent] : undefined }) : null;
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
        </p>
      )
  );

  const formEl = (
      <form className="checkform" action="/check" method="get" onSubmit={submit}>
        <label htmlFor="dom">{embedded ? "배포 전날, AI 각주에 내 글이 실렸는지 확인" : "내 사이트 도메인"}</label>
        <div className="row">
          <input id="dom" name="domain" data-testid="domain-input" ref={inputRef} aria-invalid={state.kind === "error"} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder={embedded ? "내 사이트 주소" : "내 쇼핑몰이나 블로그 주소"} inputMode="url" autoComplete="off" aria-describedby="dom-h" />
          <button type="submit" data-testid="check-submit" disabled={state.kind === "loading"}>{state.kind === "loading" ? "점검 중…" : embedded ? "확인" : "점검하기"}</button>
        </div>
        {watch}
        {embedded && examples}
        <details className="simnote">
          <summary>AI 봇 접속은 robots.txt가 허용할 때만 (끌 수 있어요)</summary>
          <p id="dom-h" className="hint">robots.txt, llms.txt, sitemap, 첫 화면을 읽고 저장하지 않아요.</p>
          <p className="hint probe-notice" data-testid="probe-notice">
            브라우저와 AI 봇 이름으로 첫 화면을 최대 6번 요청해요. <a href="/about#ua-simulation">방식 설명</a>{" "}
            <label className="check"><input type="checkbox" name="probe" value="0" checked={skipProbe} onChange={(e) => setSkipProbe(e.target.checked)} /> <span>AI 봇 접속 끄기</span></label>
          </p>
        </details>
      </form>
  );

  const status = (
    <>
      <div aria-live="polite">
        {state.kind === "loading" && <p className="hint" aria-busy="true">파일 세 개를 읽고 AI 봇에게 어떻게 답하는지 확인하고 있어요(보통 5~10초).</p>}
        {state.kind === "error" && (
          <div className="empty" role="alert">
            <h2>점검하지 못했어요</h2>
            <p>{state.message}</p>
            {state.retryable && <button type="button" onClick={() => run(domain.trim())}>다시 시도</button>}
          </div>
        )}
      </div>

      {state.kind === "loading" && (
        <div className="skel" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
      )}
    </>
  );
  // 홈은 입력창과 진행 안내를 건물 안(그림 바로 아래)에 넣는다
  const inBuilding = !r && embedded && !!building;

  return (
    <>
      {r || inBuilding ? null : formEl}
      {/* 각주 건물: 결과가 없으면 입력창을 품고 먼저 나오고, 결과가 있으면 결과 뒤에 둔다 */}
      {!r && (inBuilding ? <DoorSlot.Provider value={<>{formEl}{status}</>}>{building}</DoorSlot.Provider> : building)}

      {!embedded && recent.length > 0 && state.kind === "idle" && (
        <p className="hint">최근 점검: {recent.map((h, i) => <span key={h}>{i ? ", " : ""}<Link href={`/check?domain=${encodeURIComponent(h)}`}>{h}</Link></span>)}</p>
      )}
      {!embedded && examples}
      {embedded && state.kind === "idle" && <p className="lp-entry"><Link href="/preview">robots.txt 한 줄 켜 보기</Link></p>}
      {!inBuilding && status}
      <p className="sr" role="status">{state.kind === "done" ? `${state.r.host} 점검이 끝났어요. 아래에 결과가 있어요.` : ""}</p>
      <div data-testid="result-region">
      {r && (
        <section className="verdict" data-testid="check-result" aria-labelledby="res">
          <div className="cert">
            <div className="cert-head">
              <span className="cert-tab">열람 허가증</span>
              <span className="cert-when">{certWeek && <span>GenRank 순위 측정 주 {certWeek}</span>}<span>점검 {kstDateTime(r.checkedAt)}</span></span>
            </div>
            <h2 className="vhost" id="res">{r.host}</h2>
            {again && <p className="since" role="status">방금 다시 읽었어요. 점수는 {again.score === r.score ? `${r.score ?? "—"}점 그대로예요.` : `${again.score ?? "—"}점에서 ${r.score ?? "—"}점이 됐어요.`}</p>}
            {diff && (
              <aside className="since" aria-label="지난번 점검과 비교" data-testid="since-last">
                <h3>지난번({kstDate(diff.at)})과 달라진 것</h3>
                {diff.lines.length ? <ul>{diff.lines.map((l) => <li key={l}>{l}</li>)}</ul> : <p>네 문과 점검 항목, 실린 각주가 지난번 그대로예요.</p>}
              </aside>
            )}
            {/* 점수 도장보다 이번 주 각주 횟수와 막아 둔 글을 먼저 보인다 */}
            {r.mine && !platformOf(r.host) && (r.mine.hits.length ? <MyFootnotes m={r.mine} fresh={fresh} host={r.host} watch={false} /> : <MyFootnotes m={r.mine} fresh={fresh} host={r.host} only="head" />)}
            <div className={`vgrade ${rep!.grade}`} data-testid="grade">
              <span className="vscore">{r.score ?? "—"}</span>
              <span className="gtext"><b className="gname">{permitName(rep!.grade, rep!.blocked)}</b><span className="vlabel">{rep!.label}</span></span>
            </div>
            {r.doors && (
              <div data-testid="check-doors">
                <FourDoors doors={r.doors.doors} big />
                {embedded && building && <p><a className="btn ghost" href="#my-building">각주 건물 옥상에 단 내 창 보기</a></p>}
                {r.score !== null && r.score < 70 && Object.values(r.doors.doors).every((d) => d === "open") && <p className="hint">위의 네 문은 검색용 봇만 본 결과예요. 도장 점수는 봇 9종의 경로 제한과 llms.txt, sitemap까지 봐서 더 낮게 나왔어요.</p>}
                <details className="doors-why"><summary>이 네 문은 사이트 첫 화면(/)에 검색용 봇이 들어올 수 있는지를 보여 줘요</summary><p className="hint">위 판정은 학습용 봇까지 9종과 서버 응답도 함께 봐서 네 문이 열려 있어도 낮게 나올 수 있어요. {DOORS_NOTE}</p></details>
              </div>
            )}
          </div>
          {platformOf(r.host) ? <PlatformRecord platform={platformOf(r.host)!} /> : (
            <TodoActions text={rep!.todo.text} file={rep!.todo.file} fileText={rep!.todo.file === "llms" ? llmsFix : robotsFix} note={rep!.todo.file === "robots" ? robotsNote : undefined} changes={rep!.todo.file === "robots" && fix?.mode === "merged" ? { added: fix.added ?? "", removed: fix.removed ?? [] } : undefined} fileName={rep!.todo.file === "robots" && fix?.mode === "append" ? "robots-add.txt" : undefined} needsInput={r.llmsDraft.needsInput}
            onRecheck={() => run(r.host, { score: r.score })}
            prompt={rep!.fixesNeeded ? buildAgentPrompt({ host: r.host, score: r.score, label: rep!.label, items: rep!.items, todo: rep!.todo.text, robotsFix, robotsMode: fix?.mode, llmsFix, needsLlmsInput: r.llmsDraft.needsInput }) : null} />
          )}
          <section className="cert-more" aria-label="GenRank 각주에서 본 이 사이트">
            {!!r.mine?.hits.length && !platformOf(r.host) && <WatchLinks host={r.host} />}
            {r.mine && !(r.mine.hits.length && !platformOf(r.host)) && !["naverblog", "youtube"].includes(platformOf(r.host) ?? "") && <MyFootnotes m={r.mine} fresh={fresh} host={r.host} only={platformOf(r.host) ? undefined : "rest"} />}
            {r.doors && <p className="share-row"><ShareImage name={`check-${r.host}`} label="이 결과를 그림으로 공유" card={resultCard(r.host, r.doors.doors, r.mine)} /></p>}
            {(() => {
              const v = r.verdict;
              const h = buildHeadline({
                closed: r.perCrawler.filter((c) => c.state === "closed").length, total: r.perCrawler.length, judged: r.perCrawler.some((c) => c.state !== null),
                serverBlocked: serverBad, partial: r.perCrawler.filter((c) => c.state === "partial").length,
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
            <div className="cert-right" data-testid="summary-genrank"><CertRank v={r.verdict} week={certWeek} footnoted={!!r.mine?.hits.length} /></div>
            {r.verdict?.state === "found" && r.genrankReading && r.genrankReading.score !== null && r.genrankReading.score !== r.score && (
              <p className="hint" data-testid="cert-reading">브랜드 페이지의 {r.genrankReading.score}점은 GenRank가 {r.genrankReading.readAt ? `${kstDate(r.genrankReading.readAt)}에 ` : "따로 "}읽은 값이고, 위 {r.score}점은 방금 직접 읽은 값이에요.</p>
            )}
          </section>
          <details className="evidence">
            <summary>이렇게 판정한 근거</summary>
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
              <li key={i.key} className={i.tone}><span className="txt">{i.text}<FindingDetail k={i.key} raw={r.raw} serverRows={i.key === "server" && r.probe?.state === "done" ? [r.probe.baseline ? `일반 브라우저 ${r.probe.baseline.status ?? "응답 없음"}` : "", ...r.probe.rows.map((x) => `${x.label} ${x.actual.status ?? "응답 없음"}`)].filter(Boolean) : undefined} /></span> <b className="st">{i.state}</b></li>
            ))}
          </ul>
          </details>
          {r.preview && !platformOf(r.host) && (
            <details className="evidence" id="preview">
              <summary>이 줄을 robots.txt에 넣으면 각주 표시가 어떻게 바뀌는지</summary>
              <LinePreview key={r.host} p={r.preview} />
            </details>
          )}
          {!platformOf(r.host) && <BadgeEmbed host={r.host} />}
          {!platformOf(r.host) && (
          <details className="fixcode">
            <summary>고칠 파일(robots.txt, llms.txt) 모두 보기</summary>
            <IntentPicker intent={intent} onIntent={setIntent} signal={signal} onSignal={setSignal} />
            <p className="hint">{intent ? "고른 의도대로 만든 안입니다." : "따로 고르지 않으면 막혀 있는 검색용 봇만 열고 학습용 봇은 그대로 둬요."} {robotsNote} 막고 싶은 곳은 <Link href={`/generate?site=${encodeURIComponent(r.host)}&block=${blocked.join(",")}&fix=0`}>생성기</Link>에서 고르세요.</p>
            <div className="gen">
              <CopyBlock name={fix?.mode === "append" ? "robots-add.txt" : "robots.txt"} text={robotsFix} hint={fix?.mode === "append" ? "덮어쓰지 말고 기존 파일 끝에 덧붙이세요" : `${site}/robots.txt`} />
              <CopyBlock name="llms.txt" text={llmsFix} hint={r.llmsDraft.needsInput ? "소개 문장 한 줄을 채운 뒤 올리세요" : `${site}/llms.txt`} />
            </div>
          </details>
          )}
          <p className="vmeta">점검 {kstDateTime(r.checkedAt)} <button type="button" className="linkbtn" data-testid="share-link" onClick={() => share(r.host)}>결과 링크 복사</button> {shareMsg || "결과는 서버에 남기지 않고 점검 이력만 이 브라우저에 저장해요."}</p>

          <details className="more" ref={moreRef}>
            <summary>자세히 보기 (봇별 판정, GenRank 정보, 공유 카드)</summary>
            <div className="tablewrap">
              <table>
                <caption className="sr">AI 크롤러별 판정</caption>
                <thead><tr><th scope="col">크롤러</th><th scope="col">운영</th><th scope="col">robots.txt에 적힌 것</th></tr></thead>
                <tbody>
                  {r.perCrawler.map((c) => (
                    <tr key={c.token}>
                      <td>{c.ua}</td><td>{c.operator}</td>
                      <td>{c.state ? <span className={`pill pill-${c.state}`}>{c.state === "open" ? "✓ " : c.state === "closed" ? "✕ " : "◐ "}{c.state === "closed" ? "홈 차단" : CRAWLER_LABEL[c.state]}</span> : "판정 불가"}{c.state === "closed" && c.allowPaths && c.allowPaths.length > 0 && <small style={{ display: "block", color: "var(--mute)" }}>일부 경로 허용 {c.allowPaths.length}개(예: {c.allowPaths.slice(0, 2).join(", ")})</small>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {r.robots.rfcNote && <p className="hint" data-testid="rfc-note">{r.robots.rfcNote}.</p>}
            {r.robots.truncated && <p className="hint">robots.txt 가 500KiB 를 넘어 앞부분만 해석했습니다.</p>}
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
              <VerdictBody v={r.verdict} g={r.genrankLive} host={r.host} />
              {r.verdict?.state === "found" && r.genrankReading && r.genrankReading.score !== null && (
                <p className="hint" data-testid="score-basis">
                  지금 이 서버가 직접 읽은 점수는 {r.score}점이고, GenRank가 {r.genrankReading.readAt ? `${kstDate(r.genrankReading.readAt)}에 ` : ""}읽은 사이트 기준으로는 {r.genrankReading.score}점이에요.
                  두 점수는 같은 방식으로 AI 크롤러 9종을 계산했어요. 읽은 때와 방법이 달라서 robots.txt 응답은 서로 다를 수 있어요.
                </p>
              )}
              {r.cited?.exact ? (
                <p>
                  <b>AI 답변에서 많이 인용되는 상위 출처입니다.</b> {r.cited.exact.host}: 인용 응답 {r.cited.exact.responses.toLocaleString("ko-KR")}건{r.cited.week ? `(${r.cited.week} 주 집계)` : ""}.{" "}
                  {r.cited.exact.scope === "none" ? "인용되며 " : ""}robots.txt 기준 {SCOPE_TEXT(r.cited.exact)}{r.cited.exact.probed_at ? ` (${r.cited.exact.probed_at} KST 확인)` : ""}.
                </p>
              ) : r.cited?.related.length ? (
                <p>이 도메인의 하위 주소가 인용 상위 출처에 있습니다: {r.cited.related.map((d) => `${d.host}(인용 ${d.responses.toLocaleString("ko-KR")}건${d.scope === "full" ? ", AI 크롤러 전체 차단" : ""})`).join(", ")}. robots.txt 기준.</p>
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
                <button type="button" className="ghost" onClick={() => downloadIcs(r.host)}>한 달 뒤({addOneMonth(kstDate(new Date()))}) 재점검 일정(.ics)</button>
                <label className="check"><input type="checkbox" checked={monthly} onChange={(e) => setMonthly(e.target.checked)} /> 매달 반복</label>
              </div>
            </figure>
          </details>
        </section>
      )}
      </div>
      {r && <details className="recheck"><summary>다른 도메인 점검하기</summary>{formEl}</details>}
      {r && building}
    </>
  );
}

// 출처 유형 한글 이름은 labels.ts 한 곳에서 관리한다

/** 브랜드 판정(verdict) 한 곳에서만 문구를 만든다: 같은 사이트에 상반된 문장이 나오지 않는다 */
function VerdictBody({ v, g, host }: { v?: Verdict; g?: GenrankLive; host: string }) {
  if (!v) return null;
  if (v.state === "found") {
    const live = v.source === "live" && g?.state === "found";
    return (
      <>
        <p><b>{host}</b> 는 GenRank.com 에 <a href={v.url} rel="noopener">{v.name}</a> 으로 등록된 브랜드입니다{live && g?.week ? ` (측정 ${g.week} 주)` : v.source === "saved" ? " (저장해 둔 표본 기준)" : ""}.</p>
        {v.categories.length > 0 && <p>AI 추천 순위: {v.categories.slice(0, 3).map((c) => <span key={c.key}><a href={`https://www.genrank.com/ko-kr/c/${encodeURIComponent(c.key)}`} rel="noopener">{c.name}</a> {c.rank}위/{c.total}곳 </span>)}</p>}
        {live && v.citedAnswers != null && <p>GenRank 브랜드 기록으로는 최근 4주 동안 AI 답변 <b>{v.citedAnswers.toLocaleString("ko-KR")}건</b>이 이 사이트를 출처로 인용했습니다. 이번 주 각주를 센 횟수와는 세는 법이 달라요.</p>}
        {live && g?.trend && g.trend.points.length > 1 && <p>4주 순위 추세({g.trend.category}): {g.trend.points.map((p) => `${p.rank}위`).join(", ")}</p>}
        {live && g?.sources && g.sources.length > 0 && <p>이 브랜드를 답할 때 AI가 인용한 출처: {g.sources.map((x) => `${x.domain}(${typeLabel(x.type)}, ${x.answers}건)`).join(", ")}</p>}
        {live && g?.coMentions && g.coMentions.length > 0 && <p>함께 언급된 브랜드: {g.coMentions.map((x) => x.name).join(", ")}</p>}
        {!live && <p className="hint">{g?.message ?? "GenRank에서 새로 읽지 못해 저장해 둔 순위를 보여 드려요."}</p>}
      </>
    );
  }
  if (v.state === "not_found") return <p>GenRank 순위에 등록된 사이트가 아닙니다(등록 웹사이트 기준 검색, 결과 없음).</p>;
  return <p className="hint">{v.message ?? "GenRank 조회를 하지 못했습니다."} GenRank 브랜드인지 확인하지 못했고, 저장 표본에도 이 도메인은 없습니다.</p>;
}

/** 같은 카테고리 AI 추천 상위 10곳과 준비도를 한 목록에 놓고, 한 문장으로 요약한다 */
function CompareCard({ c, score, verdict }: { c?: Compare; score: number | null; verdict?: Verdict }) {
  if (!c || score === null) return null;
  return (
    <aside className="card" id="compare-card" aria-label="같은 카테고리 비교" data-testid="compare-card">
      <h3>같은 카테고리 상위 브랜드와 비교</h3>
      {c.state === "ok" && c.category ? (
        <>
          {c.sentence ? <p><b>{c.sentence}</b></p> : <p className="hint">상위 10곳 중 사이트를 읽은 곳이 3곳 미만이라 문장으로 요약하지 않습니다.</p>}
          {c.rows.every((r) => r.you || r.ready === null) ? <p className="hint">상위 10곳은 아직 이 앱이 읽지 않아 표를 만들지 않았어요.</p> : <div className="comparetable">
            <table>
              <caption className="sr">{c.category.name} AI 추천 상위 10곳과 내 사이트의 열림 점수</caption>
              <thead><tr><th scope="col">순위</th><th scope="col">사이트</th><th scope="col">열림 점수</th></tr></thead>
              <tbody>
                {[...c.rows].sort((a, b) => (a.you ? 0 : 1) - (b.you ? 0 : 1) || (a.rank ?? 99) - (b.rank ?? 99)).map((r) => (
                  <tr key={r.id ?? "you"} className={r.you ? "self" : undefined}>
                    <td>{r.you ? "나" : r.rank}</td>
                    <th scope="row">{r.name}{r.you ? " (점검한 사이트)" : ""}</th>
                    <td>{r.ready === null ? "측정 전" : `${r.ready}점`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>}
          <p className="source"><a href={`https://www.genrank.com/ko-kr/c/${encodeURIComponent(c.category.key)}`} rel="noopener">원문: GenRank.com {c.category.name} 순위</a>{c.week ? `, ${c.week} 주 측정` : ""}. 열림 점수는 이 앱이 robots.txt와 llms.txt, sitemap으로 계산한 값이라 GenRank 점수와는 다릅니다.</p>
        </>
      ) : c.state === "no_category" ? (
        <p>{verdict?.state === "found" ? "이 브랜드의 카테고리 정보가 없어 카테고리 비교는 하지 않습니다." : verdict?.state === "unknown" ? "지금은 GenRank 순위를 확인하지 못했어요. 나중에 다시 점검해 주세요." : "GenRank 순위에 등록된 사이트가 아니어서 카테고리 비교는 하지 않습니다."}</p>
      ) : (
        <p className="hint">{c.message ?? "카테고리 비교를 하지 못했습니다."}</p>
      )}
      {c.sample && <p data-testid="sample-standing">저장 표본 {c.sample.n}곳(GenRank가 사이트를 읽은 브랜드) 중 <b>{c.sample.lowerPct}%</b>보다 준비도가 높습니다. <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>}
    </aside>
  );
}

const KIND_LABEL = { allowed: "허용", blocked: "차단 또는 확인 요구", unknown: "판정 불가", not_sent: "요청하지 않음" } as const;
const DECL_LABEL: Record<string, string> = { open: "허용", partial: "일부 경로 제한", closed: "금지" };

/** 선언(robots.txt) 대 실제(UA별 응답 코드) — 불일치를 따로 강조한다 */
function ProbeSection({ p }: { p?: ProbeSummary }) {
  if (!p || p.state === "skipped") return <p className="hint">AI 봇으로 요청한 응답은 확인하지 않았습니다(robots.txt 선언만 점검).</p>;
  if (p.state === "rate_limited") return <p className="hint" role="status">{p.note}</p>;
  const mism = p.rows.filter((r) => r.mismatch);
  return (
    <section id="probe-section" aria-label="선언 대 실제 응답" data-testid="probe-section">
      <h3>AI 봇 이름으로 홈페이지를 요청한 응답</h3>
      <p className="hint">일반 브라우저 요청은 {p.baseline?.status ?? "응답 없음"}{p.baseline ? ` (${KIND_LABEL[p.baseline.kind]})` : ""}였어요. {p.at ? `${kstDateTime(p.at)}에 ` : ""}robots.txt가 허용한 봇 이름으로만 접속해 서버가 뭐라고 답하는지 확인했어요. 이 결과는 24시간 동안 그대로 보여 드려요. robots.txt가 막아 둔 봇으로는 요청하지 않아요.</p>
      {mism.length > 0 ? (
        <div className="empty" role="status" style={{ textAlign: "left" }} data-testid="probe-mismatch">
          <b>robots.txt는 허용인데 서버가 거절했어요</b>
          <ul>{mism.map((m) => <li key={m.token}><b>{m.label}</b>: {m.mismatch}</li>)}</ul>
        </div>
      ) : p.baseline?.kind === "allowed" ? <p>robots.txt에서 허용한 봇을 서버가 거절한 경우는 없었어요.</p> : null}
      <div className="tablewrap">
        <table>
          <caption className="sr">AI 봇별 robots.txt 선언과 실제 응답</caption>
          <thead><tr><th scope="col">봇</th><th scope="col">robots.txt 선언</th><th scope="col">실제 응답</th></tr></thead>
          <tbody>
            {p.rows.map((r) => (
              <tr key={r.token}>
                <th scope="row">{r.label}</th>
                <td>{r.declared ? DECL_LABEL[r.declared] : "선언 없음"}</td>
                <td>{r.actual.kind === "not_sent" ? "robots.txt가 막아 두어 요청하지 않았어요" : `${r.actual.status ?? "응답 없음"}, ${KIND_LABEL[r.actual.kind]}`}{r.mismatch ? " (선언과 달라요)" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {p.note && <p className="hint">{p.note}</p>}
      <p className="hint">‘차단 또는 확인 요구’는 서버가 접근을 거절한 응답이에요. ‘판정 불가’는 오류가 났거나 요청이 너무 잦았거나 시간이 넘은 경우예요. 그래서 허용으로도 차단으로도 세지 않아요.</p>
    </section>
  );
}

/** 결과 위쪽에 바로 보이는 한 줄 요약 ①: 같은 카테고리 상위와의 비교(집계 문장, 브랜드 이름 없음) */
function CompareLine({ c, score, verdict, onOpen }: { c?: Compare; score: number | null; verdict?: Verdict; onOpen: () => void }) {
  const src = c?.state === "ok" && c.category ? <> <a href={`https://www.genrank.com/ko-kr/c/${encodeURIComponent(c.category.key)}`} rel="noopener">원문: GenRank.com {c.category.name}</a>{c.week ? `, ${c.week} 주 측정` : ""}</> : null;
  if (!c || score === null) return <>같은 카테고리 비교는 점수를 계산하지 못해 하지 않았어요.</>;
  if (c.state === "ok" && c.category) {
    const others = c.rows.filter((x) => !x.you && x.ready !== null) as { ready: number }[];
    if (others.length >= 3) {
      const avg = Math.round(others.reduce((a, x) => a + x.ready, 0) / others.length);
      return (
        <>
          <b>같은 카테고리({c.category.name}) 상위 {others.length}곳 평균 {avg}점, 이 사이트 {score}점</b>{". "}
          <button type="button" className="linkbtn" data-testid="open-compare" onClick={onOpen}>비교 표 보기</button>{src}
        </>
      );
    }
    const known = c.rows.filter((x) => !x.you && x.ready !== null).slice(0, 3);
    return (
      <>
        <b>같은 카테고리({c.category.name}) 상위 10곳 중 사이트를 읽은 곳이 {known.length}곳뿐이라 평균은 내지 않아요.</b>{" "}
        {known.length > 0 ? `비교할 수 있는 곳: ${known.map((x) => `${x.name} ${x.ready}점`).join(", ")}, 이 사이트 ${score}점. ` : `이 사이트 ${score}점은 비교할 곳이 아직 없어요. `}
        나머지는 GenRank가 월 1회 사이트를 읽으면 채워져요. <button type="button" className="linkbtn" onClick={onOpen}>비교 표에서 순위 보기</button>{src}
      </>
    );
  }
  if (c.state === "no_category") return <>{verdict?.state === "found" ? "이 브랜드의 카테고리 정보가 없어 카테고리 비교는 없어요." : verdict?.state === "unknown" ? "지금은 GenRank 순위를 확인하지 못했어요. 나중에 다시 점검해 주세요." : "GenRank 순위에 등록된 사이트가 아니라 카테고리 비교는 없어요."}</>;
  return <>{c.message ?? "카테고리 비교를 하지 못했어요."}</>;
}

/** 사람이 보는 화면 vs AI 봇이 JavaScript 없이 읽는 글자 */
function BotViewSection({ b }: { b?: Result["botView"] }) {
  if (!b) return null;
  if (b.state !== "done") return <section id="botview-section" aria-label="AI 봇이 읽는 글자" data-testid="botview-section"><h3>AI 봇이 보는 내 홈페이지</h3><p className="hint">{b.note}</p></section>;
  const v = b.view;
  const j = b.judge;
  return (
    <section id="botview-section" aria-label="AI 봇이 읽는 글자" data-testid="botview-section">
      <h3>AI 봇이 보는 내 홈페이지</h3>
      <p>
        <b data-testid="bot-chars">AI 봇이 읽는 글자 {v.textChars.toLocaleString("ko-KR")}자</b>
        . 링크는 {v.links}개이고 구조화 데이터(JSON-LD)는 {v.jsonLd ? `${v.jsonLd}개` : "없어요"}. 스크립트가 HTML의 {Math.round(v.scriptShare * 100)}%를 차지해요.
      </p>
      {j.level !== "ok" && (
        <div className="empty" role="status" style={{ textAlign: "left" }} data-testid="botview-warn">
          <p><b>{j.level === "empty" ? "AI 봇에게 비어 보이는 사이트일 수 있어요." : "JavaScript 로만 그려지는 내용이 많을 수 있어요."}</b> {j.reason}</p>
          <p className="hint">꼭 그렇다는 뜻은 아니에요. 사람 눈에는 글이 가득해도 JavaScript를 실행하지 않고 HTML만 읽으면 위의 글자밖에 안 보여요. Vercel 의 2024년 12월 17일 글에 따르면 당시 GPTBot, ClaudeBot, PerplexityBot은 JavaScript를 실행하지 않았고 Gemini와 AppleBot은 실행했어요(지금은 다를 수 있어요). 중요한 소개 문장과 상품명, 가격은 HTML 안에 글자로 넣어 두면 어떤 봇이든 읽을 수 있어요.</p>
        </div>
      )}
      <dl className="botview">
        <dt>제목</dt><dd>{v.title || "없음"}</dd>
        <dt>설명(meta description)</dt><dd>{v.description || "없음"}</dd>
        <dt>큰 제목(h1)</dt><dd>{v.h1.length ? v.h1.join(" / ") : "없음"}</dd>
        {v.headings.length > 0 && (<><dt>소제목(h2, h3)</dt><dd>{v.headings.join(" / ")}</dd></>)}
        <dt>noscript 안내</dt><dd>{v.noscriptChars ? `${v.noscriptChars.toLocaleString("ko-KR")}자` : "없음"}</dd>
        <dt>본문 앞부분</dt><dd>{v.preview || "읽히는 글자가 없어요"}</dd>
      </dl>
      <p className="hint">GPTBot 이름으로 홈페이지를 한 번 요청해 받은 HTML(최대 200KB)에서 글자를 뽑았어요. JavaScript 는 실행하지 않았고 서버에는 저장하지 않아요. AI 봇 접속을 끄면 이 요청도 보내지 않아요. 요청 끝에는 ‘GenRankCheck-Simulation’ 표시가 붙어요.</p>
    </section>
  );
}

/** 허가증의 GenRank 칸: 순위 숫자와 원문 링크를 같은 칸에 둔다(브랜드로 등록된 경우에만) */
function CertRank({ v, week, footnoted }: { v?: Verdict; week: string; footnoted: boolean }) {
  if (v?.state === "unknown") return <p className="cr-none">지금은 GenRank 순위를 확인하지 못했어요. 나중에 다시 점검해 주세요.</p>;
  if (!v || v.state !== "found") return <p className="cr-none">GenRank.com 브랜드 순위에 등록된 사이트가 아니어서 순위는 없어요.</p>;
  const c = v.categories[0];
  const live = v.source === "live";
  return (
    <>
      <p className="cr-k">GenRank.com {c ? `${c.name} 순위` : "순위"}</p>
      {c && <p className="cr-v"><b>{c.rank}위</b> / {c.total}곳</p>}
      {/* 위에 이번 주 각주 횟수가 있으면 세는 법이 다른 수를 나란히 두지 않는다 */}
      {!footnoted && live && v.citedAnswers != null && <p className="cr-s">브랜드 기록으로는 최근 4주 AI 답변 <b>{v.citedAnswers.toLocaleString("ko-KR")}건</b>이 인용</p>}
      <p className="cr-src"><a href={v.url} rel="noopener">원문: GenRank.com{/^genrank/i.test(v.name ?? "") ? "" : ` ${v.name ?? ""}`}</a>{week ? `, ${week} 측정` : ""}{live ? "" : " (저장해 둔 값)"}</p>
    </>
  );
}

/** 한 줄 요약 ②: AI 봇 UA 응답이 robots.txt 선언과 같은지 */
function ProbeLine({ p, onOpen }: { p?: ProbeSummary; onOpen: () => void }) {
  if (!p || p.state === "skipped") return <>AI 봇으로 요청한 응답은 확인하지 않았어요(AI 봇 접속을 껐어요).</>;
  if (p.state === "rate_limited") return <>AI 봇으로 요청한 응답은 요청이 많아 확인하지 못했어요. 잠시 뒤 다시 점검해 보세요.</>;
  if (p.baseline?.kind === "not_sent") return <>robots.txt가 막아 두었거나 읽지 못해 홈페이지를 요청하지 않았어요.</>;
  if (p.baseline?.kind !== "allowed") return <>서버가 일반 브라우저 요청도 허용하지 않아 AI 봇 응답을 비교하지 못했어요.</>;
  const sent = p.rows.filter((x) => x.actual.kind !== "not_sent");
  const held = p.rows.length - sent.length;
  const refused = sent.filter((x) => x.mismatch).length;
  return (
    <>
      <b>{sent.length === 0 ? `robots.txt가 막아 둔 ${held}종 이름으로는 요청하지 않았어요` : refused ? `허용해 둔 봇 ${sent.length}종 중 ${refused}종을 서버가 거절해요` : `요청한 AI 봇 ${sent.length}종을 서버가 거절하지 않았어요`}</b>
      {held && sent.length ? `. robots.txt가 막아 둔 ${held}종은 요청하지 않았어요.` : "."}{" "}
      <button type="button" className="linkbtn" data-testid="open-probe" onClick={onOpen}>봇별 응답 보기</button>
    </>
  );
}
