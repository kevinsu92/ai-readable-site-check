// 디자인 증거 캡처: 홈·열람 허가증을 320/390/768/1280 × 라이트/다크(prefers-color-scheme 에뮬레이션)로 docs/screens 에 저장하고 가로 넘침을 잰다.
//   BASE_URL=http://localhost:3000 node scripts/design-shots.mjs      (playwright-core 필요: npm i --no-save playwright-core)
import { chromium } from "playwright-core";
import fs from "node:fs";
import os from "node:os";
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const HOST = process.env.CHECK_HOST ?? "daangn.com";
const OUT = "docs/screens";
function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = `${os.homedir()}/Library/Caches/ms-playwright`;
  try { const d = fs.readdirSync(base).find((x) => x.startsWith("chromium-")); if (d) return `${base}/${d}/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`; } catch {}
  return undefined;
}
const browser = await chromium.launch({ executablePath: chromePath() });
fs.mkdirSync(OUT, { recursive: true });
const rows = [];
for (const scheme of ["light", "dark"]) {
  for (const w of [320, 390, 768, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w >= 768 ? 900 : 844 }, deviceScaleFactor: 2, colorScheme: scheme });
    const page = await ctx.newPage();
    for (const [name, path, wait] of [["home", "/", "form.checkform"], ["cert", `/check?domain=${HOST}`, ".cert"]]) {
      if (name === "cert") await page.waitForTimeout(13000); // 서버의 도메인당 분당 5회 제한을 넘지 않게 간격을 둔다
      await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
      await page.waitForSelector(wait, { timeout: 60000 });
      await page.waitForTimeout(300);
      const over = await page.evaluate((vw) => Math.max(0, document.documentElement.scrollWidth - vw), w);
      rows.push({ k: `${name} ${w} ${scheme}`, over });
      if (name === "cert") await page.evaluate(() => document.querySelector(".cert")?.scrollIntoView({ block: "start" })), await page.evaluate(() => window.scrollBy(0, -48));
      await page.screenshot({ path: `${OUT}/${name}-${w}-${scheme}.png` });
    }
    await ctx.close();
  }
}
await browser.close();
let bad = 0;
for (const r of rows) { console.log(`${r.over === 0 ? "ok " : "NG "} 넘침 ${r.over}px  ${r.k}`); if (r.over) bad++; }
process.exit(bad ? 1 : 0);
