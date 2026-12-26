import { useState, useSyncExternalStore } from "react";
import EmptyState from "@/components/EmptyState";
import Link from "next/link";
import { genrankCategoryUrl, genrankQuestionUrl } from "@/lib/genrank";
import type { Mine, MineHit } from "@/lib/footnotes/mine";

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

function Hit({ g, week }: { g: ReturnType<typeof group>[number]; week: string }) {
  const { h, n, shut } = g;
  return (
    <li>
      {g.isNew && <span className="new">새로</span>}
      {SUBJECT[h.family]} &lsquo;<Link href={`/footnotes/${h.slug}`}>{h.question}</Link>&rsquo; 답에 {n > 1 ? `글 ${n}개를 ` : ""}실었어요{shut ? `. 그중 ${shut}개는 그 AI에게 막아 둔 글이에요.` : "."}
      <small><a href={genrankQuestionUrl(h.slug)} rel="noopener">GenRank.com 이 질문</a>, <a href={genrankCategoryUrl(h.categoryKey)} rel="noopener">{h.categoryName} 순위</a>, {week} 주</small>
    </li>
  );
}

/** 결과 맨 위의 '이번 주 각주에 몇 번'. 0번이면 대신 실린 곳을 보여 준다. */
export default function MyFootnotes({ m, fresh, host }: { m: Mine; fresh: string[]; host: string }) {
  // 배포 주소 환경변수는 서버에만 있다. 화면을 맞추는 동안은 서버와 브라우저가 같은 값(빈 글)을 쓰고, 그다음 지금 연 주소를 붙인다.
  const origin = useSyncExternalStore(() => () => {}, () => location.origin, () => "");
  const [copied, setCopied] = useState(false);
  const feed = `${origin}/watch/${encodeURIComponent(host.replace(/^www\./, ""))}`;
  if (!m.answers) return <EmptyState id="my-footnotes" />;
  const rows = group(m.hits, fresh);
  const list = (items: typeof rows) => <ul>{items.map((g) => <Hit key={g.h.key} g={g} week={m.week} />)}</ul>;
  return (
    <div className="mine" data-testid="my-footnotes">
      <p className="mine-h">이번 주 AI 답 {m.answers}개의 각주를 살펴보니</p>
      {m.hits.length === 0 ? <p className="mine-zero">이 사이트가 실린 횟수 <b data-testid="mine-hits">0번</b></p> : (
        <dl className="mine-num">
          <div><dt>이 사이트가 실린 횟수</dt><dd data-testid="mine-hits">{m.hits.length}번</dd></div>
          <div><dt>그중 그 AI에게 막아 둔 글</dt><dd>{m.shut}번</dd></div>
        </dl>
      )}
      {rows.length > 0 && list(rows.slice(0, SHOWN))}
      {rows.length > SHOWN && <details><summary>나머지 {rows.length - SHOWN}줄 더 보기</summary>{list(rows.slice(SHOWN))}</details>}
      {m.instead && !m.instead.top.length && <EmptyState id="instead-none" />}
      {m.instead && m.instead.top.length > 0 && (
        <>
          <p className="hint">{m.instead.category ? <><a href={genrankCategoryUrl(m.instead.category.key)} rel="noopener">GenRank.com {m.instead.category.name}</a> 질문에서는 이곳들이 실렸어요.</> : <>이 분야의 질문은 표본에 없어요. 전체 질문에서 많이 실린 곳은 이렇습니다.</>}</p>
          <p className="mine-top">{m.instead.top.map((t) => <span key={t.domain}><b>{t.domain}</b> 답 {t.answers}개</span>)}</p>
        </>
      )}
      <div className="watch" data-testid="watch">
        <a className="btn ghost" href={feed.replace(/^https?:/, "webcal:")}>매주 결과를 내 달력에 받기</a>
        <button type="button" className="ghost" onClick={() => { navigator.clipboard?.writeText(feed).then(() => setCopied(true), () => {}); }}>{copied ? "주소를 복사했어요" : "구독 주소 복사"}</button>
        <details><summary>단추가 안 열리면 주소로 추가해요</summary><p className="hint">&lsquo;다른 캘린더&rsquo;의 &lsquo;URL로 추가&rsquo;에 이 주소를 붙여 넣으세요. <a href={feed}>{feed}</a></p></details>
      </div>
      <p className="hint">질문 {m.questions}개만 뽑아 본 표본이에요.{m.hits.length === 0 && " AI가 이 사이트를 한 번도 안 썼다는 뜻은 아니에요."} <a href="https://www.genrank.com" rel="noopener">출처: GenRank.com</a></p>
    </div>
  );
}
