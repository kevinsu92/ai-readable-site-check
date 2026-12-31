// 휴대폰 화면 검사. 320px 과 390px 에서 가로 넘침이 0 이고 누르는 곳의 높이가 44px 이상인지 실제 브라우저로 잰다.
// 사용: 서버를 띄운 뒤 `BASE_URL=http://localhost:3000 npm run test:mobile` (컴퓨터에 설치된 Chrome 을 쓴다)
// 문장 속에 섞인 링크는 뺀다(WCAG 2.5.8 의 inline 예외).
import { chromium } from "playwright-core";
const fn = JSON.parse((await import("node:fs")).readFileSync(new URL("../../../data/derived/footnotes.json", import.meta.url), "utf8")).sheets[0].slug;

const BASE = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const PATHS = ["/", "/check", "/check?domain=patagonia.co.kr&probe=0", "/preview", "/lost", "/lost?site=blog.naver.com", "/same", "/same?site=blog.naver.com", "/first", "/draw", "/guard", "/first?q=fashion-bags-best-general&n=0", "/gate", "/first?q=fashion-bags-best-work-bags&n=0", "/shelf", "/again", "/kept", "/kept/115de1da8cb7", "/write", "/footnotes", "/footnotes/week/2026-12-20", `/footnotes/${fn}`, "/generate", "/crawlers", "/categories", "/category/products-fashion-bags", "/about"];
const sitemap = await (await fetch(BASE + "/sitemap.xml")).text();
const brand = sitemap.match(/\/brand\/([^<]+)</)?.[1];
if (brand) PATHS.push(`/brand/${brand}`);

function measure() {
  const problems = [];
  // 휴대폰 흉내(isMobile)에서는 내용이 넘치면 innerWidth 도 함께 넓어진다. 늘어나지 않는 clientWidth 와 견준다
  const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (over > 0) problems.push(`가로 넘침 ${over}px`);
  const inline = (a) => {
    const block = a.closest("p,li,dd,td,small,figcaption");
    return !!block && block.textContent.replace(/\s/g, "").length > a.textContent.replace(/\s/g, "").length + 1;
  };
  for (const el of document.querySelectorAll('a[href],button,summary,select,input:not([type=hidden]),textarea')) {
    const target = el.matches("input[type=checkbox],input[type=radio]") ? el.closest("label") ?? el : el;
    const r = target.getBoundingClientRect();
    if (!r.width || !r.height || !el.checkVisibility() || el.closest(".sr,.skip")) continue;
    if (el.tagName === "A" && inline(el)) continue;
    // 보이는 상자보다 누르는 곳을 넓힌 ::after 는 그 높이로 친다
    const after = getComputedStyle(target, "::after");
    const height = Math.max(r.height, after.position === "absolute" && after.content !== "none" ? parseFloat(after.height) || 0 : 0);
    if (height < 43.5) problems.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute("name") || "").trim().slice(0, 24)}" 높이 ${Math.round(height)}px`);
  }
  return problems;
}

const browser = await chromium.launch({ channel: "chrome" });
let bad = 0;
for (const width of [320, 390]) {
  const page = await (await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true })).newPage();
  for (const path of PATHS) {
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    const problems = [...new Set(await page.evaluate(measure))];
    // 홈은 밀지 않고도 제목, 주소 입력창, 확인 단추가 보여야 한다(바로 쓰기). 320px 은 640px 안, 390px 은 844px 안에 예시와 방문객 고르기까지, 건물은 그 아래에서 시작한다
    if (path === "/") {
      const limit = width === 320 ? 640 : 844;
      for (const sel of ["h1", "#dom", "[data-testid=check-submit]", width === 390 ? "[data-testid=example-domain]" : null, width === 390 ? ".bld-who" : null].filter(Boolean)) {
        const box = await page.locator(sel).first().boundingBox();
        if (!box || box.y + box.height > limit) problems.push(`첫 화면(${limit}px) 밖: ${sel} (끝 ${Math.round(box ? box.y + box.height : -1)})`);
      }
      const svg = await page.locator(".bld svg").boundingBox();
      const dom = await page.locator("#dom").boundingBox();
      if (!svg || !dom || dom.y > svg.y) problems.push("주소 입력창이 건물보다 위에 있어야 함");
    }
    bad += problems.length;
    console.log(`${problems.length ? "FAIL" : "ok  "} ${width}px ${path}${problems.length ? `\n     ${problems.join("\n     ")}` : ""}`);
  }
}
// 긴 주소의 점검 결과. 결과 뒤에 늦게 붙는 단추까지 그려야 넘침이 보인다. 점검 응답은 저장해 둔 것을 돌려줘 남의 사이트를 부르지 않는다
{
  const result = (await import("node:fs")).readFileSync(new URL("./fixtures/check-long-host.json", import.meta.url), "utf8");
  const host = JSON.parse(result).host;
  for (const width of [320, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true });
    await context.route("**/api/check?*", (r) => r.fulfill({ contentType: "application/json", body: result }));
    const page = await context.newPage();
    await page.goto(BASE + "/check", { waitUntil: "networkidle" });
    await page.fill("#dom", host);
    await page.click("[data-testid=check-submit]");
    await page.locator("[data-testid=bench-mine]").waitFor({ state: "attached", timeout: 15_000 });
    await page.waitForTimeout(800);
    // 넘친 적이 있으면 휴대폰은 화면 폭을 넓힌 채로 남는다
    const wide = await page.evaluate(() => Math.max(document.documentElement.scrollWidth, window.innerWidth));
    const problems = wide > width ? [`가로 넘침 ${wide - width}px`] : [];
    bad += problems.length;
    console.log(`${problems.length ? "FAIL" : "ok  "} ${width}px /check 긴 주소 결과${problems.length ? `\n     ${problems.join("\n     ")}` : ""}`);
    await context.close();
  }
}
await browser.close();
console.log(bad ? `\n실패 ${bad}건` : `\n${PATHS.length}개 화면과 긴 주소 결과 × 320px, 390px: 가로 넘침 0, 44px 미만 0`);
process.exit(bad ? 1 : 0);
