import { test } from "node:test";
import assert from "node:assert/strict";
import { extractBotView, judgeBotView, decodeEntities } from "../bot-view.ts";
import { parseHome } from "../llms-draft.ts";
import { validateLlms } from "../llms-validate.ts";

const FULL = `<!doctype html><html><head><title>우리 가게 &amp; 카페</title><meta name="description" content="서울 연남동 카페">
<script type="application/ld+json">{"@type":"Cafe"}</script><style>body{color:red}</style></head>
<body><h1>연남동 카페</h1><p>${"원두를 직접 볶습니다. ".repeat(40)}</p><h2>메뉴</h2><a href="/menu">메뉴</a><a href="/loc">오시는 길</a>
<script>console.log("x")</script><noscript>자바스크립트를 켜 주세요</noscript></body></html>`;

const cpuMsSince = (before: NodeJS.CpuUsage) => process.cpuUsage(before).user / 1000;

test("본문·제목·헤딩·링크·JSON-LD 를 JS 없이 뽑는다", () => {
  const v = extractBotView(FULL);
  assert.equal(v.title, "우리 가게 & 카페");
  assert.equal(v.description, "서울 연남동 카페");
  assert.deepEqual(v.h1, ["연남동 카페"]);
  assert.deepEqual(v.headings, ["메뉴"]);
  assert.equal(v.links, 2);
  assert.equal(v.jsonLd, 1);
  assert.ok(v.textChars > 300);
  assert.ok(!v.preview.includes("console.log") && !v.preview.includes("color:red"));
  assert.ok(v.noscriptChars > 0);
  assert.equal(judgeBotView(v).level, "ok");
});

test("JS 로만 그리는 빈 껍데기는 ‘의심’ 또는 ‘비어 보임’ 으로 근거 수치와 함께 판정한다", () => {
  const spa = `<html><head><title>앱</title></head><body><div id="root"></div>${'<script src="/a.js"></script>'.repeat(3)}<script>${"x".repeat(5000)}</script></body></html>`;
  const v = extractBotView(spa);
  const j = judgeBotView(v);
  assert.equal(j.level, "empty");
  assert.match((j as { reason: string }).reason, /\d+자/);
  const mid = extractBotView(`<body><p>${"가".repeat(120)}</p>${"<script>a</script>".repeat(6)}</body>`);
  assert.equal(judgeBotView(mid).level, "suspect");
});

test("닫히지 않은 태그·주석·거대한 입력에도 빠르게 끝난다", () => {
  const before = process.cpuUsage();
  const nasty = "<script>" + "<a ".repeat(60000) + "<!-- " + "<div>".repeat(40000);
  const v = extractBotView(nasty);
  assert.ok(cpuMsSince(before) < 2000);
  assert.equal(v.textChars, 0);
});

test("엔티티 해석은 범위 밖 숫자를 공백으로 바꾼다", () => {
  assert.equal(decodeEntities("a&#x110000;b&nbsp;c&amp;d"), "a b c&d");
});

test("닫히지 않는 꺾쇠나 대괄호가 가득해도 금방 끝난다", () => {
  const before = process.cpuUsage();
  for (const unit of ["<", "<a ", "<meta ", "<script "]) {
    const html = unit.repeat(200_000 / unit.length);
    extractBotView(html);
    parseHome(html, "a.test");
  }
  validateLlms(200, "# t\n" + "[".repeat(520_000));
  validateLlms(200, "# t\n" + "[a](/".repeat(100_000));
  // 길이의 제곱으로 돌아가면 수십 초가 걸리는 입력이다. 벽시계는 바쁜 컴퓨터에서 몇 배로 늘어 CPU 시간으로 잰다.
  assert.ok(cpuMsSince(before) < 8000);
});
