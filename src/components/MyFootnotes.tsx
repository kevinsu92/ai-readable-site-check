import EmptyState from "@/components/EmptyState";
import { monthDay } from "@/lib/date";
import WatchLinks from "./WatchLinks";
import Link from "next/link";
import { genrankCategoryUrl, genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import type { Mine, MineHit } from "@/lib/footnotes/mine";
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
      <small><a href={genrankQuestionUrl(h.slug)} rel="noopener">GenRank.com 이 질문</a>, <a href={genrankCategoryUrl(h.categoryKey)} rel="noopener">{h.categoryName} 순위</a></small>
    </li>
  );
}

/**
 * 결과 맨 위의 '이번 주 각주에 몇 번'. 0번이면 대신 실린 곳을 보여 준다.
 * 0번인 사이트는 횟수 두 줄(head)만 도장 위에 두고, 대신 실린 곳(rest)은 할 일 아래에 둔다.
 */
export default function MyFootnotes({ m, fresh, host, watch = true, only }: { m: Mine; fresh: string[]; host: string; watch?: boolean; only?: "head" | "rest" }) {
  if (!m.answers) return only === "head" ? null : <EmptyState id="my-footnotes" />;
  const rows = group(m.hits, fresh);
  const domain = host.replace(/^www\./, "");
  const pages = new Set(m.hits.map((h) => h.url)).size;
  const stayed = (keptDomains as Record<string, number>)[domain];
  const list = (items: typeof rows) => <ul>{items.map((g) => <Hit key={g.h.key} g={g} />)}</ul>;
  return (
    <div className="mine" data-testid={only === "rest" ? "my-footnotes-rest" : "my-footnotes"}>
      {only !== "rest" && <p className="mine-h">{monthDay(m.week)} 주 AI 답 {m.answers}개의 각주를 살펴봤어요. <a href={genrankSourcesUrl()} rel="noopener">GenRank.com 원문</a></p>}
      {only === "rest" ? null : m.hits.length === 0 ? <p className="mine-zero">이 사이트가 실린 횟수 <b data-testid="mine-hits">0번</b></p> : (
        <dl className="mine-num">
          <div><dt>이 사이트가 실린 횟수</dt><dd data-testid="mine-hits">{m.hits.length}번</dd>{pages < m.hits.length && <dd className="mine-pages">{`서로 다른 글 ${pages}쪽`}</dd>}</div>
          <div><dt>그중 그 AI에게 막아 둔 글</dt><dd>{m.shut}번</dd></div>
        </dl>
      )}
      {only !== "rest" && stayed && <p className="tap"><Link href={`/kept#d-${domain}`}>12월 4주 내내 남은 글 {stayed}건, 기록 보기</Link></p>}
      {only !== "head" && <>
      {rows.length > 0 && list(rows.slice(0, SHOWN))}
      {rows.length > SHOWN && <details><summary>나머지 {rows.length - SHOWN}줄 더 보기</summary>{list(rows.slice(SHOWN))}</details>}
      {m.instead && !m.instead.top.length && <EmptyState id="instead-none" />}
      {m.instead && m.instead.top.length > 0 && (
        <>
          <p className="hint">{m.instead.category ? <><a href={genrankCategoryUrl(m.instead.category.key)} rel="noopener">GenRank.com {m.instead.category.name}</a> 질문에서는 {monthDay(m.week)} 주에 이곳들이 실렸어요.</> : <>이 분야의 질문은 표본에 없어요. 전체 질문에서 많이 실린 곳은 이렇습니다.</>}</p>
          <p className="mine-top">{m.instead.top.map((t) => <span key={t.domain}><b>{t.domain}</b> 답 {t.answers}개</span>)}</p>
        </>
      )}
      {watch && <WatchLinks host={host} />}
      </>}
      {/* 표본이라는 말은 횟수 곁에 둔다. 0번인 사이트는 위(head)에만 적는다 */}
      {(m.hits.length ? only !== "head" : only !== "rest") && <p className="hint">질문 {m.questions}개만 뽑아 본 표본이에요.{m.hits.length === 0 && " AI가 이 사이트를 한 번도 안 썼다는 뜻은 아니에요."} <a href={genrankSourcesUrl()} rel="noopener">출처: GenRank.com</a></p>}
    </div>
  );
}
