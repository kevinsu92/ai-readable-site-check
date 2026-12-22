// 페이지별 메타(title·description·canonical·og:image)가 각각 고유하고 비어 있지 않은지 실제 응답으로 확인한다.
// 사용: 서버를 띄운 뒤 `BASE_URL=http://localhost:3000 npm run test:meta` (CI 는 build → start → 이 검사 순서)
const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const get = async (p) => {
  const r = await fetch(BASE + p);
  if (r.status !== 200) throw new Error(`${p} → HTTP ${r.status}`);
  return r.text();
};
const meta = (html, re) => (html.match(re) ?? [])[1]?.replace(/&amp;/g, "&").trim() ?? "";

const home = await get("/");
const cat = encodeURI((home.match(/href="\/category\/([^"]+)"/) ?? [])[1] ?? "");
const brandSlug = (await get("/crawlers").catch(() => "")) && (home.match(/href="\/brand\/([^"]+)"/) ?? [])[1];
const sitemap = await get("/sitemap.xml");
const brand = brandSlug ?? (sitemap.match(/\/brand\/([^<]+)</) ?? [])[1];
const paths = ["/", "/check", "/generate", "/crawlers", "/about", ...(cat ? [`/category/${cat}`] : []), ...(brand ? [`/brand/${brand}`] : [])];

let bad = 0;
const seenT = new Map(), seenD = new Map();
const ok = (c, msg) => { if (!c) { bad++; console.log("FAIL", msg); } };
for (const p of paths) {
  const h = await get(p);
  const title = meta(h, /<title>([^<]*)<\/title>/);
  const desc = meta(h, /<meta name="description" content="([^"]*)"/);
  const canon = meta(h, /<link rel="canonical" href="([^"]*)"/);
  const ogimg = meta(h, /<meta property="og:image" content="([^"]*)"/);
  const ogtitle = meta(h, /<meta property="og:title" content="([^"]*)"/);
  ok(title.length >= 8, `${p}: title 비어 있음/너무 짧음 (${title})`);
  ok(desc.length >= 40, `${p}: description 비어 있음/너무 짧음 (${desc.length}자)`);
  ok(ogimg.length > 0, `${p}: og:image 없음`);
  ok(ogtitle.length > 0, `${p}: og:title 없음`);
  ok(canon.length > 0, `${p}: canonical 없음`);
  ok(!seenT.has(title), `${p}: title 이 ${seenT.get(title)} 와 같음 (${title})`);
  ok(!seenD.has(desc), `${p}: description 이 ${seenD.get(desc)} 와 같음`);
  seenT.set(title, p); seenD.set(desc, p);
  console.log(`${bad ? "…" : "ok"}  ${p}  | ${title.slice(0, 50)} | og:image ${ogimg ? "있음" : "없음"}`);
}
console.log(bad ? `\n실패 ${bad}건` : `\n${paths.length}개 페이지 메타 고유·완비`);
process.exit(bad ? 1 : 0);
