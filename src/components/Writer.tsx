"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CopyBlock from "./CopyBlock";
import { blank, buildPage, pageUrl, ROBOTS_LINES, sitemapLine } from "@/lib/write-page";
import { genrankQuestionUrl, genrankSourcesUrl } from "@/lib/genrank";
import type { WriteData } from "@/lib/write";
import { monthDay } from "@/lib/date";


export default function Writer({ data }: { data: WriteData }) {
  const [body, setBody] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState(data.questions.find((x) => x.slug === "baby-nursery-best-kids-desk-chair")?.slug ?? data.questions[0]?.slug ?? "");
  const [address, setAddress] = useState("");
  const [original, setOriginal] = useState<"home" | "blog">("home");
  const [blog, setBlog] = useState("");
  const [answer, setAnswer] = useState("");
  const [made, setMade] = useState<{ html: string; url: URL | null; site: string; date: string; canShare: boolean } | null>(null);
  const [msg, setMsg] = useState("");
  const [failed, setFailed] = useState(false);
  // 담당자에게 보낸 뒤 며칠 뒤에 다시 열어도 쓰던 글이 남아 있게 이 브라우저에만 둔다.
  const [restored, setRestored] = useState(false);
  const touched = useRef(false);
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem("aisite.write.v1") ?? "{}") as Record<string, string>;
      if (!d.body && !d.title && !d.address && !d.answer) return;
      setBody(d.body ?? ""); setTitle(d.title ?? ""); setAddress(d.address ?? ""); setBlog(d.blog ?? ""); setAnswer(data.questions.some((x) => x.slug === d.slug) ? d.answer ?? "" : "");
      if (d.original === "blog") setOriginal("blog");
      setSlug((s) => (data.questions.some((x) => x.slug === d.slug) ? d.slug : s));
      setRestored(true);
    } catch { /* 저장소를 못 쓰면 빈 화면으로 시작한다 */ }
  }, [data]);
  // 첫 화면의 '써 볼 질문'에서 온 때에는 그 질문을 골라 둔다. 저장해 둔 글을 불러온 뒤에 적용한다.
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("q");
    if (q && data.questions.some((x) => x.slug === q)) setSlug(q);
  }, [data]);
  useEffect(() => {
    try {
      if (body || title || address || answer) localStorage.setItem("aisite.write.v1", JSON.stringify({ body, title, address, slug, original, blog, answer }));
      else if (touched.current) localStorage.removeItem("aisite.write.v1");
    } catch { /* 저장 못 해도 만들기는 된다 */ }
  }, [body, title, address, slug, original, blog, answer]);
  function clear() {
    try { localStorage.removeItem("aisite.write.v1"); } catch { /* 지울 것이 없다 */ }
    setBody(""); setTitle(""); setAddress(""); setBlog(""); setAnswer(""); setOriginal("home"); setMade(null); setRestored(false);
    document.getElementById("write-body")?.focus(); // 누른 단추가 사라지므로 초점을 첫 칸에 둔다
  }
  const q = data.questions.find((x) => x.slug === slug);
  const url = pageUrl(address);
  const blogUrl = pageUrl(blog);
  const name = made ? `post-${made.date}.html` : "";
  const file = () => new File([made!.html], name, { type: "text/html" });
  // 입력을 고치면 앞에 만든 파일은 낡았으므로 지운다.
  const edit = (set: (v: string) => void) => (e: { target: { value: string } }) => { touched.current = true; set(e.target.value); setMade(null); setMsg(""); setFailed(false); };

  useEffect(() => { if (made) document.querySelector("[data-testid=write-out]")?.scrollIntoView({ block: "start" }); }, [made]);

  function make() {
    if (blank(title) || blank(body)) {
      document.getElementById(blank(body) ? "write-body" : "write-title")?.focus();
      return setMsg("글과 제목을 먼저 적어 주세요.");
    }
    const date = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
    const own = url && (url.pathname !== "/" || url.search) ? url : null;
    const html = buildPage({ title, body, date, question: q?.text, source: q && genrankQuestionUrl(q.slug), answer, canonical: original === "blog" ? blogUrl : own });
    const canShare = !!navigator.canShare?.({ files: [new File([html], "post.html", { type: "text/html" })] });
    setMade({ html, url: original === "home" ? own : null, site: url?.hostname ?? "", date, canShare });
    setMsg((address.trim() && !url) || (original === "blog" && !blogUrl) ? "주소를 알아볼 수 없어 원본 표시 없이 만들었어요." : "");
  }
  function save() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file());
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(made!.html); setMsg("HTML을 복사했어요."); }
    catch { setMsg("복사하지 못했어요. 아래 내용을 직접 선택해 복사하세요."); }
  }
  // 담당자가 왜 올리는지 알 수 있게 고른 질문의 사실을 쪽지에 붙인다.
  const note = () => [
    q ? `손님 질문: ${q.text}\n${monthDay(data.from)}부터 ${monthDay(data.week)} 주까지 이 질문에 Claude와 GPT가 단 각주는 ${q.n}건이고, 네이버 블로그, 티스토리, 브런치, 유튜브, 인스타그램 각주는 ${q.rented}건이었어요.\n원문: ${genrankQuestionUrl(q.slug)} (출처: GenRank.com)` : "",
    made?.url ? `이 파일이 ${made.url.href} 주소로 열리게 올리고, 홈페이지에서 이 글로 가는 링크를 하나 걸어 주세요.` : "이 파일을 홈페이지에 올리고, 홈페이지에서 이 글로 가는 링크를 하나 걸어 주세요.",
    "robots.txt는 덮어쓰지 말고, 점검에서 닫혀 있을 때만 아래 줄을 더해 주세요.\n" + ROBOTS_LINES,
    made?.url ? `sitemap.xml은 덮어쓰지 말고 urlset 안에 한 줄만 더해 주세요.\n${sitemapLine(made.url, made.date)}` : "",
  ].filter(Boolean).join("\n\n");
  async function copyNote() {
    try { await navigator.clipboard.writeText(note()); setMsg("담당자에게 보낼 글을 복사했어요."); }
    catch { setFailed(true); setMsg("복사하지 못했어요. 아래 글을 직접 선택해 복사하세요."); }
  }
  async function share() {
    try {
      await navigator.share({ files: [file()], title: title.trim(), text: note() });
    } catch (e) {
      // InvalidStateError 는 공유 창이 이미 열려 있다는 뜻이다.
      if (!["AbortError", "InvalidStateError"].includes((e as Error).name)) setMsg("보내지 못했어요. 파일 저장을 눌러 첨부해 주세요.");
    }
  }

  return (
    <div className="gen">
      <form className="card" onSubmit={(e) => { e.preventDefault(); make(); }}>
        <h2 className="sr">글 붙여 넣고 한 벌 만들기</h2>
        {restored && <p className="hint">지난번에 쓰던 글을 불러왔어요. <button type="button" className="ghost" onClick={clear}>지우고 새로 쓰기</button></p>}
        <label>
          1. 블로그에 올릴 글을 붙여 넣으세요
          <textarea id="write-body" rows={6} value={body} onChange={edit(setBody)} placeholder="아이 책상 의자를 고를 때 먼저 볼 것을 적어요." />
        </label>
        <label>
          2. 손님이 AI에게 물을 법한 질문을 고르세요
          <select value={slug} onChange={(e) => { setSlug(e.target.value); setAnswer(""); setMade(null); setMsg(""); }}>
            {data.questions.map((x) => <option key={x.slug} value={x.slug}>{x.text}</option>)}
          </select>
        </label>
        {q && <p className="qpick" aria-hidden>&ldquo;{q.text}&rdquo;</p>}
        <p className="source">질문 {data.questions.length}개는 <a href={genrankSourcesUrl()} rel="noopener">GenRank.com</a>이 {monthDay(data.from)}부터 {monthDay(data.week)} 주까지 AI에게 물은 것이에요.</p>
        {q && (
          <div>
            <details className="src-fold" data-testid="write-refs"><summary>이 질문의 답에 달린 글 제목 {q.titles.length}개 보기</summary>
              <h3 className="write-q">&ldquo;{q.text}&rdquo; 답에 Claude와 GPT가 각주로 단 글</h3>
              <p className="hint">3주 동안 이 질문에 달린 각주는 {q.n}건이고 그중 네이버 블로그, 티스토리, 브런치, 유튜브, 인스타그램은 {q.rented}건이에요.</p>
              <ul>{q.titles.map((t) => <li key={t.url}>{t.title} <span className="hint">{`(${t.host}${t.weeks ? `, 12월 4주 중 ${t.weeks}주` : ""})`}</span></li>)}</ul>
              <p className="hint">추천 목록도 잘 쓰는 법도 아니에요. 그 답에 달렸던 글의 제목이에요.</p>
            </details>
            <p className="source tap"><a href={genrankQuestionUrl(q.slug)} rel="noopener">이 질문의 답과 각주, 출처: GenRank.com</a></p>
          </div>
        )}
        <label>
          이 질문에 대한 내 답 (비워도 돼요)
          <input value={answer} onChange={edit(setAnswer)} />
          <span className="hint">적으면 질문과 답이 파일 맨 위에 들어가요. GenRank가 AI에게 잰 질문이라 손님이 쓰는 말과 다를 수 있어요.</span>
        </label>
        <label>
          3. 내 글의 제목. 손님이 물은 것에 답하는 말로 적어 보세요
          <input id="write-title" value={title} onChange={edit(setTitle)} />
        </label>
        <label>
          4. 홈페이지에 올릴 주소 (몰라도 됩니다)
          <input value={address} onChange={edit(setAddress)} inputMode="url" autoComplete="off" placeholder="myshop.co.kr/menu" />
        </label>
        <details className="src-fold" open={original === "blog" || undefined}>
          <summary>원본은 {original === "home" ? "홈페이지 글" : "블로그 글"} (바꾸기)</summary>
        <fieldset>
          <legend>같은 글이 두 곳에 있을 때 검색에 먼저 알릴 원본</legend>
          <label className="check"><input type="radio" checked={original === "home"} onChange={() => { setOriginal("home"); setMade(null); }} />홈페이지 글</label>
          <label className="check"><input type="radio" checked={original === "blog"} onChange={() => { setOriginal("blog"); setMade(null); }} />블로그 글</label>
          {original === "blog" && <p className="hint">블로그를 원본으로 하면 검색이 AI에게 닫혀 있을 수 있는 쪽을 대표로 고를 수 있어요. 블로그 글 주소를 적어 주세요.</p>}
          {original === "blog" && <input aria-label="블로그 글 주소" value={blog} onChange={edit(setBlog)} inputMode="url" placeholder="blog.naver.com/내아이디/글번호" />}
        </fieldset>
        </details>
        <button type="submit" className={made ? "ghost" : undefined} data-testid="write-make">한 벌 만들기</button>
        <p className="hint">쓴 글은 이 브라우저 안에서만 처리하고 어디로도 보내지 않아요. 남의 글이나 손님 정보는 넣지 마세요. 검색 봇에게 문이 열려도 AI에 실릴지는 알 수 없어요.</p>
        <p className="errmsg" role="status">{made ? "" : msg}</p>
        <p className="sr" role="status">{made ? `${name} 파일을 만들었어요. 아래에서 저장하거나 복사할 수 있어요. ${msg}` : ""}</p>
      </form>

      {made && (
        <div className="outputs" data-testid="write-out">
          <h2 className="sr">만든 파일</h2>
          <section className="card">
            <div className="outhead">
              <h3>{name}</h3>
              <div>
                {made.canShare && <button type="button" onClick={share}>담당자에게 보내기</button>}{" "}
                <button type="button" className="ghost" onClick={save}>파일 저장</button>{" "}
                <button type="button" className="ghost" onClick={copy}>HTML 복사</button>{" "}
                <button type="button" className="ghost" onClick={copyNote}>담당자에게 보낼 글 복사</button>
              </div>
            </div>
            <p className="errmsg" role="status">{msg}</p>
            {failed && <pre tabIndex={0} aria-label="담당자에게 보낼 글">{note()}</pre>}
            <pre tabIndex={0} aria-label={`${name} 내용`}>{made.html}</pre>
          </section>
          <CopyBlock name="robots.txt" download={false} text={ROBOTS_LINES} hint="점검에서 문이 닫혀 있을 때만 더하세요. * 묶음에 Disallow 줄이 있으면 이 묶음에도 옮겨 적어야 합니다." />
          {made.url && <CopyBlock name="sitemap.xml" download={false} text={sitemapLine(made.url, made.date)} hint="이미 있는 파일은 덮어쓰지 말고 urlset 안에 한 줄만 더하세요. 검색에 반영되기까지는 하루 넘게 걸릴 수 있어요." />}
          {!made.url && original === "home" && <p className="hint">글이 열릴 주소를 끝까지 적으면(예: myshop.co.kr/menu) 원본 표시와 sitemap 줄도 만들어요.</p>}
          <p><Link className="btn ghost" href={made.site ? `/check?domain=${encodeURIComponent(made.site)}` : "/check"}>5. 올린 뒤 AI가 들어올 수 있는지 점검하기</Link></p>
        </div>
      )}
    </div>
  );
}
