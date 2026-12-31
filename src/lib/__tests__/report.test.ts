import test from "node:test";
import assert from "node:assert/strict";
import { AI_CRAWLERS } from "../readiness.ts";
import { buildReport, gradeOf, permitName, type ReportInput } from "../report.ts";
import { scoreLabel } from "../readiness.ts";

const all = (state: "open" | "partial" | "closed" | null) => AI_CRAWLERS.map((c) => ({ token: c.token, ua: c.ua, state }));
const base = (o: Partial<ReportInput> = {}): ReportInput => ({
  score: 100, https: true, robots: { status: 200, outcome: "ok" }, perCrawler: all("open"), sitemap: { found: true, listedInRobots: true }, llms: { found: true, exists: true },
  probe: { state: "done", baseline: { kind: "allowed", status: 200 }, rows: [{ label: "GPTBot", actual: { status: 200, kind: "allowed" }, mismatch: null }] }, ...o,
});

test("전부 정상이면 '잘 읽혀요'와 '고칠 것이 없어요'가 함께 나오고 항목은 모두 열림", () => {
  const r = buildReport(base());
  assert.equal(r.grade, "good");
  assert.equal(r.todo.key, "none");
  assert.ok(r.items.every((i) => i.tone === "ok"));
  assert.ok(r.items.length >= 5 && r.items.length <= 7);
});
test("robots 가 '일부'면 '고칠 곳이 없어요'가 나오지 않는다(예전 vercel.com 모순)", () => {
  const r = buildReport(base({ score: 92, perCrawler: all("partial").map((c, i) => (i < 2 ? c : { ...c, state: "open" as const })) }));
  const crawl = r.items.find((i) => i.key === "crawlers")!;
  assert.equal(crawl.tone, "warn");
  assert.match(crawl.text, /2종이 일부 경로를 제한/);
  assert.notEqual(r.todo.key, "none");
  assert.equal(r.fixesNeeded, true);
});
test("차단된 크롤러가 있으면 막힘 + 지금 할 일은 robots.txt 파일", () => {
  const r = buildReport(base({ score: 55, perCrawler: all("closed") }));
  assert.equal(r.items.find((i) => i.key === "crawlers")!.tone, "bad");
  assert.equal(r.todo.key, "bot-block");
  assert.equal(r.todo.file, "robots");
  assert.equal(r.grade, "poor");
});
test("robots 는 열려 있는데 서버가 403 으로 거절하면 파일이 아니라 서버 확인이 할 일", () => {
  const r = buildReport(base({ probe: { state: "done", baseline: { kind: "allowed", status: 200 }, rows: [{ label: "GPTBot", actual: { status: 403, kind: "blocked" }, mismatch: "x" }] } }));
  assert.equal(r.items.find((i) => i.key === "server")!.tone, "bad");
  assert.equal(r.todo.key, "server");
  assert.equal(r.todo.file, undefined);
  assert.notEqual(r.grade, "good");
});
test("RFC 9309: robots.txt 5xx 는 막힘", () => {
  const r = buildReport(base({ score: 40, robots: { status: 503, outcome: "unreachable" }, perCrawler: all("closed") }));
  assert.equal(r.items.find((i) => i.key === "robots")!.tone, "bad");
});
test("llms.txt 없음·형식 미흡·sitemap 없음의 할 일과 문구", () => {
  assert.equal(buildReport(base({ llms: { found: false, exists: false } })).todo.key, "llms");
  const w = buildReport(base({ llms: { found: false, exists: true } }));
  assert.match(w.items.find((i) => i.key === "llms")!.text, /형식이 덜 갖춰졌/);
  assert.equal(buildReport(base({ sitemap: { found: false, listedInRobots: false } })).todo.key, "sitemap");
});
test("시뮬레이션을 끄거나 기준 응답이 막혔으면 서버 항목은 해당 없음(판정하지 않음)", () => {
  assert.equal(buildReport(base({ probe: { state: "skipped", rows: [] } })).items.find((i) => i.key === "server")!.tone, "na");
  assert.equal(buildReport(base({ probe: { state: "done", baseline: { kind: "blocked", status: 403 }, rows: [] } })).items.find((i) => i.key === "server")!.tone, "na");
});
test("등급 경계와 상한: 막힌 항목이 있으면 90점이어도 '잘 읽혀요'가 아니다", () => {
  assert.equal(gradeOf(90, false).label, "잘 읽혀요");
  assert.equal(gradeOf(89, false).label, "대체로 읽혀요");
  assert.equal(gradeOf(59, false, true).label, "막혀 있어요");
  assert.equal(gradeOf(95, true).grade, "fair");
  assert.equal(gradeOf(null, false).grade, "na");
});

test("홈이 막힌 봇 중 일부 경로를 허용한 곳은 '전부 막힘'으로 단정하지 않고 허용 경로 수를 알린다", () => {
  const per = AI_CRAWLERS.map((c, i) => ({ token: c.token, ua: c.ua, state: "closed" as const, allowPaths: i < 3 ? ["/kr/local-profile/", "/wv/faqs"] : [] }));
  const r = buildReport(base({ score: 30, perCrawler: per }));
  const crawl = r.items.find((i) => i.key === "crawlers")!;
  assert.equal(crawl.tone, "bad");
  assert.match(crawl.text, new RegExp(`${AI_CRAWLERS.length}종 중 ${AI_CRAWLERS.length}종은 홈\\(/\\)이 막혀`));
  assert.match(crawl.text, /이 중 3종은 일부 경로만 허용해요\(예: \/kr\/local-profile\/, \/wv\/faqs\)/);
  const none = buildReport(base({ score: 30, perCrawler: all("closed") })).items.find((i) => i.key === "crawlers")!;
  assert.ok(!none.text.includes("일부 경로만 허용"));
});

test("막은 곳이 없으면 점수가 낮아도 '막혀 있어요'나 '열람 불허'라고 하지 않는다", () => {
  assert.equal(gradeOf(50, false, false, ["sitemap", "llms.txt"]).label, "sitemap과 llms.txt 없음");
  assert.equal(gradeOf(50, false, false).label, "준비가 부족해요");
  assert.equal(permitName("poor", false), "보완 필요");
  assert.equal(permitName("poor", true), "열람 불허");
});

test("배지 글자는 실제 차단이 있을 때만 '막혀 있음'", () => {
  const open = Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, "open" as const]));
  const base = { robots: "found" as const, robots_state: "found" as const, sitemap: false, llms_txt: false, https: true };
  assert.equal(scoreLabel(50, { ...base, crawlers: open }), "파일 없음");
  assert.equal(scoreLabel(50, { ...base, crawlers: { ...open, gptbot: "closed" } }), "막혀 있음");
  assert.equal(scoreLabel(50, { ...base, sitemap: true, llms_txt: true, crawlers: open }), "준비 부족");
});

test("llms.txt 를 429 로 못 읽으면 없다고 하지 않고 올리라고도 하지 않는다", () => {
  const r = buildReport(base({ llms: { found: false, exists: false, unread: true } }));
  assert.equal(r.items.find((i) => i.key === "llms")!.tone, "na");
  assert.notEqual(r.todo.key, "llms");
});

test("robots.txt 가 429 면 막아 두었다거나 만들라고 하지 않고 다시 점검하라고 한다", () => {
  const r = buildReport(base({ score: null, noRules: true, robots: { status: 429, outcome: "unknown" }, perCrawler: all(null), sitemap: { found: false, listedInRobots: false, unread: true }, llms: { found: false, unread: true }, probe: { state: "done", baseline: { kind: "not_sent", status: null }, rows: [] } }));
  assert.ok(r.items.every((i) => !i.text.includes("막아 두어")));
  assert.equal(r.todo.key, "server");
  assert.equal(r.grade, "na");
});
test("403 으로 거절하는 서버에 파일이 없다고 하지 않는다", () => {
  const r = buildReport(base({ score: 65, robots: { status: 403, outcome: "unavailable" }, sitemap: { found: false, listedInRobots: false, unread: true }, llms: { found: false, unread: true }, probe: { state: "done", baseline: { kind: "blocked", status: 403 }, rows: [] } }));
  assert.equal(r.label, "서버가 거절해 일부만 확인했어요");
  assert.ok(r.items.every((i) => !/(txt|xml)[이가] 없어요/.test(i.text)));
  assert.equal(r.todo.key, "server");
});
test("robots.txt 만 403 이면 '고칠 것이 없어요'가 아니라 서버 확인이 할 일", () => {
  assert.equal(buildReport(base({ robots: { status: 403, outcome: "unavailable" } })).todo.key, "server");
});

test("robots.txt 가 5xx 면 덧붙일 줄이 아니라 서버 오류를 먼저 고치라고 한다", () => {
  const r = buildReport(base({ score: 30, robots: { status: 503, outcome: "unreachable" }, perCrawler: all("closed") }));
  assert.equal(r.todo.text, "robots.txt 가 열리게 서버 오류를 먼저 고치기");
  assert.equal(r.todo.file, undefined);
});

test("읽지 못한 robots.txt 는 크롤러를 '막지 않아요'라고 적지 않는다", () => {
  const rep = buildReport({ score: 70, https: true, robots: { status: 403, outcome: "unavailable", unread: true }, perCrawler: [{ token: "GPTBot", ua: "GPTBot", state: "open" }], sitemap: { found: true, listedInRobots: false }, llms: { found: true } });
  assert.equal(rep.items.find((i) => i.key === "crawlers")?.state, "해당 없음");
});

test("검색 봇이 막혀 있으면 점수가 높아도 '읽혀요'라고 하지 않는다. 학습용 봇만 막으면 그대로", () => {
  const only = (kind: "train" | "other") => all("open").map((c) => (AI_CRAWLERS.find((x) => x.token === c.token)!.kind === "train") === (kind === "train") ? { ...c, state: "closed" as const } : c);
  const search = buildReport(base({ score: 91, perCrawler: only("other") }));
  assert.equal(search.grade, "fair");
  assert.equal(search.label, "검색 봇 일부를 막고 있어요");
  assert.equal(buildReport(base({ score: 91, perCrawler: only("train") })).label, "대체로 읽혀요");
});
