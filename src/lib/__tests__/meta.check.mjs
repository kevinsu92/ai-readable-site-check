// 페이지별 메타(title·description·canonical·og:image)가 각각 고유하고 비어 있지 않은지 실제 응답으로 확인한다.
// 사용: 서버를 띄운 뒤 `BASE_URL=http://localhost:3000 npm run test:meta` (CI 는 build → start → 이 검사 순서)
import { brokenMeta } from "../meta-guard.ts";
const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const get = async (p) => {
  const r = await fetch(BASE + p);
  if (r.status !== 200) throw new Error(`${p} → HTTP ${r.status}`);
  return r.text();
};
const meta = (html, re) => (html.match(re) ?? [])[1]?.replace(/&amp;/g, "&").trim() ?? "";
const fn = JSON.parse((await import("node:fs")).readFileSync(new URL("../../../data/derived/footnotes.json", import.meta.url), "utf8")).sheets[0].slug;

const home = await get("/");
const sitemap = await get("/sitemap.xml");
const cat = (sitemap.match(/\/category\/([^<]+)</) ?? [])[1] ?? "";
const brand = (sitemap.match(/\/brand\/([^<]+)</) ?? [])[1];
const paths = ["/", "/check", "/preview", "/lost", "/same", "/first", "/draw", "/guard", "/gate", "/shelf", "/again", "/kept", "/kept/115de1da8cb7", "/write", "/generate", "/crawlers", "/categories", "/about", "/footnotes", "/footnotes/week/2026-12-20", `/footnotes/${fn}`, ...(cat ? [`/category/${cat}`] : []), ...(brand ? [`/brand/${brand}`] : [])];

let bad = 0;
const seenT = new Map(), seenD = new Map(), seenI = new Map();
const ok = (c, msg) => { if (!c) { bad++; console.log("FAIL", msg); } };
for (const p of paths) {
  const h = await get(p);
  const title = meta(h, /<title>([^<]*)<\/title>/);
  const desc = meta(h, /<meta name="description" content="([^"]*)"/);
  const canon = meta(h, /<link rel="canonical" href="([^"]*)"/);
  const ogimg = meta(h, /<meta property="og:image" content="([^"]*)"/);
  const ogtitle = meta(h, /<meta property="og:title" content="([^"]*)"/);
  ok(brokenMeta(h).length === 0, `${p}: 채우지 못한 값이 보임 (${brokenMeta(h).join(" | ")})`);
  ok(title.length >= 8, `${p}: title 비어 있음/너무 짧음 (${title})`);
  ok(desc.length >= 40, `${p}: description 비어 있음/너무 짧음 (${desc.length}자)`);
  ok(ogimg.length > 0, `${p}: og:image 없음`);
  ok(ogtitle.length > 0, `${p}: og:title 없음`);
  ok(canon.length > 0, `${p}: canonical 없음`);
  ok(!seenT.has(title), `${p}: title 이 ${seenT.get(title)} 와 같음 (${title})`);
  ok(!seenD.has(desc), `${p}: description 이 ${seenD.get(desc)} 와 같음`);
  const img = ogimg.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  ok(!seenI.has(img), `${p}: og:image 가 ${seenI.get(img)} 와 같음 (${img})`);
  ok((await fetch(BASE + ogimg.replace(/^https?:\/\/[^/]+/, "").replace(/&amp;/g, "&"))).headers.get("content-type")?.startsWith("image/"), `${p}: og:image 가 그림으로 열리지 않음`);
  seenT.set(title, p); seenD.set(desc, p); seenI.set(img, p);
  console.log(`${bad ? "…" : "ok"}  ${p}  | ${title.slice(0, 50)} | og:image ${ogimg ? "있음" : "없음"}`);
}
// 홈의 첫 HTML(JS 실행 전)에 도메인 입력창·점검 버튼·예시 링크가 서버 렌더링되어 있어야 한다(+JS 없이 /check 로 이동하는 form).
const form = home.match(/<form[^>]*action="\/check"[^>]*>/);
ok(!!form && /method="get"/.test(form[0]), "홈: <form action=\"/check\" method=\"get\"> 가 첫 HTML 에 없음");
ok(/<input[^>]*name="domain"/.test(home), "홈: 도메인 입력(name=domain)이 첫 HTML 에 없음");
ok(/data-testid="check-submit"/.test(home), "홈: 점검 버튼이 첫 HTML 에 없음");
const examples = home.match(/href="\/check\?domain=[^"]+"/g) ?? [];
ok(examples.length >= 2, `홈: 예시 도메인 링크(a href=/check?domain=…) ${examples.length}개 (2개 이상 필요)`);
ok(!/점검 입력창을 불러오는 중/.test(home), "홈: 입력창 대신 '불러오는 중' 폴백만 있음");
console.log(`ok  홈 첫 HTML: form + input[name=domain] + 점검 버튼 + 예시 링크 ${examples.length}개`);
// JS 없이 /check?domain=잘못된값 → 서버가 오류 안내를 HTML 에 넣는다(네트워크 접속 없이 검증 가능한 경로)
const bad1 = await get("/check?domain=" + encodeURIComponent("not a domain"));
ok(/올바른 도메인이 아니에요/.test(bad1), "/check?domain=잘못된값: 서버 렌더 오류 안내가 없음");
console.log("ok  /check?domain=잘못된값 → 서버 렌더 오류 안내");
// AI 봇 시뮬레이션 고지(입력창 옆)와 /about#ua-simulation, 선행 연구 절이 있어야 한다.
ok(/AI 봇 접속은 robots.txt가 허용할 때만/.test(home) && /about#ua-simulation/.test(home), "홈: 시뮬레이션 요청 고지와 /about#ua-simulation 링크가 첫 HTML 에 없음");
// UX: 홈은 짧아야 한다 — H2 3개 이하, 본문 310어절 이하(접힌 목록은 제목만 셈), 결과 영역(aria-live)과 근거 한 줄이 있어야 한다.
const h2s = (home.match(/<h2[ >]/g) ?? []).length;
const bodyText = home.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<header[\s\S]*?<\/header>/g, " ").replace(/<footer[\s\S]*?<\/footer>/g, " ").replace(/<details[^>]*>\s*(<summary[\s\S]*?<\/summary>)[\s\S]*?<\/details>/g, "$1").replace(/<!--[\s\S]*?-->/g, "").replace(/<\/?(?:b|em)(?: [^>]*)?>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
// 굵은 글씨 뒤의 조사("12개"+"가")는 한 말이고, 태그 사이에 남은 마침표 하나는 말이 아니다.
const words = bodyText.split(" ").filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
ok(h2s <= 3, `홈: h2 ${h2s}개 (3개 이하여야 함)`);
ok(words <= 310, `홈: 본문 ${words}어절 (310어절 이하여야 함)`);
ok(/data-testid="result-region"/.test(home) && /aria-live="polite"/.test(home), "홈: 결과 영역(aria-live)이 첫 HTML 에 없음");
ok(/data-testid="example-case"/.test(home) && /data-testid="fresh"/.test(home), "홈: 실제 사례 한 줄과 이번 주 새 창 수가 첫 HTML 에 없음");
ok(/data-testid="come-back"/.test(home) && /지난번/.test(home) && /data-testid="question-watch"/.test(home), "홈: 다시 오면 보이는 것이 첫 HTML 에 없음");
const noHost = await (await fetch(BASE + "/check?domain=no-such-host.invalid")).text();
ok(/property="og:url" content="[^"]*check\?domain=no-such-host/.test(noHost) && /name="description" content="no-such-host\.invalid/.test(noHost), "/check?domain: og:url 또는 도메인별 설명이 없음");
ok(/data-testid="domain-input"|<input/.test(await (await fetch(BASE + "/generate")).text()), "/generate: 서버 HTML 에 입력칸이 없음");
ok(/data-testid="building"/.test(home) && /각주로 든 글 [\d,]+(<!-- -->)?쪽이 창 하나씩/.test(home.replace(/<!-- -->/g, "")), "홈: 각주 건물의 수치 문장이 첫 HTML 에 없음");
ok(/data-testid="findline"/.test(home), "홈: 근거 한 줄(findline)이 없음");
ok(!/GenRank API|호출 여유|sources-all|status 200|\/entities\/search|ISR/.test(home), "홈: 개발자 용어가 화면에 남아 있음");
ok(!/placeholder="example\.com"/.test(home), "홈: example.com placeholder 가 남아 있음");
console.log(`ok  홈 길이: h2 ${h2s}개 · 본문 ${words}어절 · 결과 영역·근거 한 줄 있음 · 개발자 용어 없음`);
// 보안 헤더(MDN Observatory 권고): CSP·nosniff·Referrer-Policy·X-Frame-Options·Permissions-Policy·HSTS
const hr = await fetch(BASE + "/");
const hh = (k) => hr.headers.get(k) ?? "";
ok(/default-src 'self'/.test(hh("content-security-policy")) && /frame-ancestors 'none'/.test(hh("content-security-policy")) && /object-src 'none'/.test(hh("content-security-policy")), "보안 헤더: CSP(default-src 'self', frame-ancestors 'none', object-src 'none')가 없음");
ok(hh("x-content-type-options") === "nosniff", "보안 헤더: X-Content-Type-Options: nosniff 없음");
ok(hh("referrer-policy") === "strict-origin-when-cross-origin", "보안 헤더: Referrer-Policy 없음");
ok(hh("x-frame-options") === "DENY", "보안 헤더: X-Frame-Options: DENY 없음");
ok(/camera=\(\)/.test(hh("permissions-policy")), "보안 헤더: Permissions-Policy 없음");
ok(/max-age=\d+/.test(hh("strict-transport-security")), "보안 헤더: Strict-Transport-Security 없음");
console.log("ok  보안 헤더 6종(CSP·nosniff·Referrer-Policy·X-Frame-Options·Permissions-Policy·HSTS)");
// robots.txt 를 지키는 수집 방법 안내
ok(/id="collection"/.test(await get("/about")), "/about: 수집 방법 절(#collection)이 없음");
const about = await get("/about");
ok(/id="ua-simulation"/.test(about), "/about: #ua-simulation 절이 없음");
const refLinks = (about.match(/<li id="ref-[^"]+"><a href="https:\/\/[^"]+"/g) ?? []).length;
ok(refLinks >= 15, `/about: 선행 연구 링크 ${refLinks}개 (15개 이상 필요)`);
console.log(`ok  시뮬레이션 고지(홈) , /about#ua-simulation, 선행 연구 ${refLinks}건`);
const done = await get("/check?domain=patagonia.co.kr&probe=0");
ok(["todo", "todo-copy", "prompt-copy"].every((id) => done.includes(`data-testid="${id}"`)) && />다운로드</.test(done), "/check 결과: 지금 할 일 카드와 복사, 다운로드, 프롬프트 버튼이 첫 HTML 에 없음");
console.log(bad ? `\n실패 ${bad}건` : `\n${paths.length}개 페이지 메타 고유·완비`);
process.exit(bad ? 1 : 0);
