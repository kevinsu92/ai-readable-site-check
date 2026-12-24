// 390px 모바일 화면 캡처 + 가로 넘침 측정. 사용법은 README '모바일 화면' 참고.
//   npm i --no-save playwright-core && npx playwright-core install chromium
//   npm run build && npm run start -- -p 3000   (다른 터미널)
//   BASE_URL=http://localhost:3000 node scripts/mobile-shots.mjs
// 가로 넘침(문서 너비 - 화면 너비)이 1px 이라도 있으면 종료 코드 1.
import { chromium } from "playwright-core";
import fs from "node:fs";
import os from "node:os";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const HOST = process.env.CHECK_HOST ?? "patagonia.co.kr";
const OUT = "docs/screens";
const W = 390;

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = `${os.homedir()}/Library/Caches/ms-playwright`;
  try {
    const d = fs.readdirSync(base).find((x) => x.startsWith("chromium-"));
    if (d) return `${base}/${d}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`;
  } catch {}
  return undefined; // playwright 기본 경로
}

const browser = await chromium.launch({ executablePath: chromePath() });
const page = await browser.newPage({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
fs.mkdirSync(OUT, { recursive: true });
const rows = [];
const measure = async (name) => {
  const over = await page.evaluate((w) => Math.max(0, document.documentElement.scrollWidth - w), W);
  rows.push({ name, over });
};

await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
await measure("/");
await page.screenshot({ path: `${OUT}/home-390.png` });

await page.goto(`${BASE}/check?domain=${HOST}`, { waitUntil: "networkidle" });
await page.waitForSelector("section.verdict", { timeout: 60000 });
await measure(`/check?domain=${HOST}`);
await page.waitForTimeout(800); // 점검이 끝나면 결과 도장이 첫 화면에 오도록 자동 스크롤된다
const top = await page.evaluate(() => Math.round(document.querySelector("[data-testid=check-result]").getBoundingClientRect().top));
console.log(`${top <= 80 ? "ok " : "NG "} 결과 도장 위쪽 위치 ${top}px (첫 화면 844px 안)`);
if (top > 80) rows.push({ name: "결과가 첫 화면 맨 위에 오지 않음", over: top });
await page.screenshot({ path: `${OUT}/result-firstscreen-390.png` });
// 배지 그림은 늦게 불러와서, 다 뜬 뒤에 찍는다
await page.evaluate(async () => { for (const i of document.images) { i.loading = "eager"; await i.decode().catch(() => {}); } });
await page.locator("section.verdict").screenshot({ path: `${OUT}/result-390.png` });

await page.evaluate(() => document.querySelectorAll("details.more").forEach((d) => (d.open = true)));
await page.locator("[data-testid=todo]").screenshot({ path: `${OUT}/todo-390.png` });
const cmp = page.locator("#compare-card");
if (await cmp.count()) { await measure(`${HOST} (자세히 열림)`); await cmp.screenshot({ path: `${OUT}/compare-390.png` }); }
else console.warn("비교 카드가 없어 compare-390.png 를 만들지 못했습니다.");

// 새 측정 주 알림: 지난 측정 전에 점검한 기록을 넣고 홈을 연다
await page.evaluate((host) => localStorage.setItem(
  Object.keys(localStorage)[0],
  JSON.stringify({ [host]: [{ at: "2026-12-01T00:00:00Z", score: 30, llms: false, sitemap: false, crawlers: {} }] }),
), HOST);
await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
const notice = page.locator("[data-testid=new-week]");
if (await notice.count()) { await measure("/ (새 측정 주 알림)"); await page.locator("[data-testid=revisit]").screenshot({ path: `${OUT}/newweek-390.png` }); console.log("ok  새 측정 주 알림과 다시 점검 버튼"); }
else rows.push({ name: "새 측정 주 알림이 없음", over: 1 });

for (const p of ["/categories", "/crawlers", "/generate", "/about", "/category/products-fashion-bags", "/footnotes", "/footnotes/week/2026-12-20", "/footnotes/telecom-mobile-best-general-3"]) {
  await page.goto(`${BASE}${p}`, { waitUntil: "networkidle" });
  await measure(p);
}
await browser.close();

let bad = 0;
for (const r of rows) { console.log(`${r.over === 0 ? "ok " : "NG "} ${W}px 가로 넘침 ${r.over}px  ${r.name}`); if (r.over > 0) bad++; }
process.exit(bad ? 1 : 0);
