import EmptyState from "@/components/EmptyState";
import { monthDay, reflectDay } from "@/lib/date";
import AskGap from "./AskGap";
import Facade from "./Facade";
import WatchLinks from "./WatchLinks";
import Link from "next/link";
import type { ReactNode } from "react";
import { genrankCategoryUrl, genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import type { Mine, MineHit, Move } from "@/lib/footnotes/mine";
import keptDomains from "../../data/derived/kept-domains.json";

const SHOWN = 3;
const SUBJECT = { claude: "Claude가", gpt: "GPT가", google: "구글이", naver: "네이버가" } as const;

/** 같은 질문에 같은 AI가 이 사이트 글을 여러 개 실으면 한 줄로 묶는다. */
function group(hits: MineHit[], fresh: string[]) {
  const by = new Map<string, { h: MineHit; n: number; shut: number; isNew: boolean }>();
  for (const h of hits) {
    const k = `${h.slug}|${h.family}`;
    const g = by.get(k) ?? { h, n: 0, shut: 0, isNew: false };
    by.set(k, { h: g.h, n: g.n + 1, shut: g.shut + Number(h.shut), isNew: g.isNew || fresh.includes(h.key) });
  }
  return [...by.values()].sort((a, b) => Number(b.isNew) - Number(a.isNew) || b.shut - a.shut);
}

function Hit({ g }: { g: ReturnType<typeof group>[number] }) {
  const { h, n, shut } = g;
  return (
    <li>
      {g.isNew && <span className="new">새로</span>}
      {SUBJECT[h.family]} &lsquo;<Link href={`/footnotes/${h.slug}`}>{h.question}</Link>&rsquo; 답에 {n > 1 ? `글 ${n}개를 ` : ""}실었어요{shut ? `. 그중 ${shut}개는 그 AI에게 막아 둔 글이에요.` : "."}
      <small><a href={genrankQuestionUrl(h.slug)} rel="noopener">GenRank.com 질문: {h.question}</a>, <a href={genrankCategoryUrl(h.categoryKey)} rel="noopener">{h.categoryName} 순위</a></small>
    </li>
  );
}

/** 한 주 사이에 꺼지고 켜진 내 창. 처음 온 사람도 다음 주에 무엇이 달라지는지 여기서 본다. */
function Moved({ v, week, domain }: { v: Move; week: string; domain: string }) {
  const say = v.now
    ? v.gone || v.fresh ? [v.gone && `지난주 창 ${v.gone}개는 꺼졌${v.fresh ? "고" : "어요."}`, v.fresh && `${v.fresh}개가 새로 켜졌어요.`].filter(Boolean).join(" ") : "지난주 창이 그대로 켜져 있어요."
    : v.gone ? `지난주에 켜졌던 창 ${v.gone}개가 모두 꺼졌어요.` : "지난주에도 내 창은 없었어요.";
  return (
    <p className="mine-move" data-testid="mine-move">
      <b>{say}</b> {monthDay(reflectDay(week))}에 새 주와 다시 견줘요.{" "}
      {v.gone > 0 && <Link href={`/lost?site=${encodeURIComponent(domain)}&exact=1#mine`} prefetch={false}>꺼진 글 보기</Link>}
      <small>{!v.now && v.gone > 0 && v.all ? `지난주 각주에 있던 사이트 ${v.all.sites}곳 중 ${v.all.dark}곳이 이번 주에는 하나도 없어요. ` : ""}{v.gone > 0 && "빈 칸이 꺼진 창이에요. "}{monthDay(v.from)} 주와 견줬{v.now + v.gone > 0 ? "고 같은 글도 질문마다 따로 셌" : ""}어요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a></small>
    </p>
  );
}

/**
 * 결과 맨 위의 '이번 주 각주에 몇 번'. 0번이면 대신 실린 곳을 보여 준다.
 * 0번인 사이트는 횟수 두 줄(head)만 도장 위에 두고, 대신 실린 곳(rest)은 할 일 아래에 둔다.
 */
export default function MyFootnotes({ m, fresh, host, watch = true, only, door, plate }: { m: Mine; fresh: string[]; host: string; watch?: boolean; only?: "head" | "rest"; /** 창 아래 1층에 놓는 문 */ door?: ReactNode; /** 건물 바로 아래 문패 */ plate?: ReactNode }) {
  if (!m.answers) return only === "head" ? null : <EmptyState id="my-footnotes" />;
  const rows = group(m.hits, fresh);
  const domain = host.replace(/^www\./, "");
  const pages = new Set(m.hits.map((h) => h.url)).size;
  const down = new Set(m.hits.filter((h) => h.shut).map((h) => h.url)).size;
  // 휴대폰 주소처럼 세는 자리가 다르면 말하지 않는다
  const move = m.move && m.move.now > 0 === m.hits.length > 0 ? m.move : null;
  const stayed = (keptDomains as Record<string, number>)[domain];
  const list = (items: typeof rows) => <ul>{items.map((g) => <Hit key={g.h.key} g={g} />)}</ul>;
  return (
    <div className="mine" data-testid={only === "rest" ? "my-footnotes-rest" : "my-footnotes"}>
      {only !== "rest" && <p className="mine-h">{monthDay(m.week)} 주 AI 답 {m.answers}개의 각주를 살펴봤어요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a></p>}
      {only === "rest" ? null : m.hits.length === 0 ? (
        <>
        <p className="mine-zero">이 사이트가 실린 횟수 <b data-testid="mine-hits">0번</b></p>
        <div className="house"><Facade cols={16} parts={move?.gone ? [["dark", move.gone]] : [["unknown", 16]]} />{door}</div>
        <p className="mine-panes">{move?.gone ? "이번 주에는 켜진 내 창이 없어요" : "각주 건물에 내 창은 아직 없어요"}</p>
        {plate}
        </>
      ) : (
        <>
        <p className="mine-say"><span>AI 각주에 <b data-testid="mine-hits">{m.hits.length}번</b> 실렸고</span> <span>막아 둔 AI에 실린 건 <b className="shut">{m.shut}번</b>이에요.</span>{pages < m.hits.length && <small>{`서로 다른 글로는 ${pages}쪽이에요.`}</small>}</p>
        <div className="house"><Facade cols={16} parts={[["shut", down], ["lit", pages - down], ["dark", move?.gone ?? 0]]} />{door}</div>
        <p className="mine-panes">AI 답에 꽂힌 내 창 {pages}개{down ? `, 덧문 내린 창 ${down}개` : ", 덧문 내린 창은 없어요"}</p>
        {plate}
        </>
      )}
      {only !== "rest" && move && <Moved v={move} week={m.week} domain={domain} />}
      {only !== "rest" && stayed && <p className="tap"><Link href={`/kept#d-${domain}`}>12월 4주 내내 남은 글 {stayed}건, 기록 보기</Link></p>}
      {only !== "head" && <>
      {rows.length > 0 && list(rows.slice(0, SHOWN))}
      {rows.length > SHOWN && <details><summary>나머지 {rows.length - SHOWN}줄 더 보기</summary>{list(rows.slice(SHOWN))}</details>}
      {m.instead && !m.instead.top.length && <EmptyState id="instead-none" />}
      {!!m.asks?.length && <AskGap key={domain} asks={m.asks} host={domain} week={m.week} />}
      {m.instead && m.instead.top.length > 0 && (() => {
        const wins = <ul className="mine-wins">{m.instead.top.map((t) => <li key={t.domain}><span><b>{t.domain}</b> 답 {t.answers}개</span><Facade cols={16} parts={[["lit", t.answers]]} /></li>)}</ul>;
        const src = <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a>;
        return m.instead.category ? (
          <><p className="hint"><a href={genrankCategoryUrl(m.instead.category.key)} rel="noopener">GenRank.com {m.instead.category.name}</a> 질문에서는 {monthDay(m.week)} 주에 이곳들이 실렸어요.</p>{wins}</>
        ) : (
          // 내 분야가 아닌 큰 사이트 목록은 접어 둔다
          <details className="src-fold"><summary>전체 질문에서 많이 실린 곳</summary><p className="hint">이 분야의 질문은 표본에 없어요. {monthDay(m.week)} 주 전체 질문에서 많이 실린 곳은 이렇습니다. {src}</p>{wins}</details>
        );
      })()}
      {watch && <WatchLinks host={host} />}
      </>}
      {/* 표본이라는 말은 횟수 곁에 둔다. 0번인 사이트는 위(head)에만 적는다 */}
      {(m.hits.length ? only !== "head" : only !== "rest") && <p className="hint">질문 {m.questions}개만 뽑아 본 표본이에요.{m.hits.length === 0 && " AI가 이 사이트를 한 번도 안 썼다는 뜻은 아니에요."} <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>}
    </div>
  );
}
