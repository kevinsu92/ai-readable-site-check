// 사이트맵의 모든 페이지와 몇 가지 예외 주소를 열어 title, description, OG 값에 undefined, null, NaN 이 없는지 본다.
//   BASE_URL=https://ai-readable-site-check.vercel.app node scripts/meta-sweep.mjs
// 브랜드 페이지는 처음 열 때 GenRank 를 부르므로(24시간 캐시) 간격을 둔다. 간격은 DELAY_MS 로 바꾼다.
import { brokenMeta } from "../src/lib/meta-guard.ts";

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const DELAY = Number(process.env.DELAY_MS ?? 3500);
const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const extra = ["/check?domain=daangn.com&probe=0", "/check?domain=patagonia.co.kr&probe=0", "/check?domain=not%20a%20domain", "/footnotes/week/abc", "/footnotes/week/2026-13-45", "/footnotes/none", "/brand/none-such-brand", "/category/none"];
const paths = [...new Set([...listed, ...extra])];
let bad = 0;
for (const [i, p] of paths.entries()) {
  try {
    const r = await fetch(BASE + p, { signal: AbortSignal.timeout(30000) });
    const found = brokenMeta(await r.text());
    if (found.length || r.status >= 500) { bad++; console.log("FAIL", r.status, p, found.join(" | ")); }
  } catch (e) { bad++; console.log("FAIL", p, e.name); }
  if (i % 25 === 24) console.log(`... ${i + 1}/${paths.length}`);
  await new Promise((r) => setTimeout(r, DELAY));
}
console.log(`${paths.length}쪽 확인, 문제 ${bad}쪽`);
process.exit(bad ? 1 : 0);
