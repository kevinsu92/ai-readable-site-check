// AI 출입 명부: AI 답변이 각주로 단 주소의 사이트 robots.txt 만 읽고, 그 AI의 검색용 봇에게 열린 경로인지 판정한다.
// 각주 페이지 본문은 받지 않는다. 답변 원문은 저장하지 않는다(data/raw 는 git 에 넣지 않는다).
// 실행: node scripts/footnotes.mjs (이미 읽은 robots.txt 는 다시 읽지 않는다. 새로 읽으려면 --refresh)
// GenRank 응답(data/raw/footnotes/questions.json)이 없을 때만 API 를 부른다. 키는 .env 에서 메모리로만 읽고 출력하지 않는다.
import { blogWeek } from "./blog-count.mjs";
import { writeTitles } from "./write-titles.mjs";
import { questionWeeks } from "../src/lib/footnotes/question-weeks.ts";
import { lost } from "../src/lib/footnotes/lost.ts";
import { firsts, same } from "../src/lib/footnotes/picks.ts";
import { forecastKeys, fromRaw } from "../src/lib/footnotes/forecast.ts";
import fs from "node:fs";
import { safeGet } from "../src/lib/safe-fetch.ts";
import { robotsText } from "../src/lib/robots-parse.ts";
import { excludedReason, familyOf, FAMILIES, judgeAll, judgeDoor, namedAllowed } from "../src/lib/footnotes/doors.ts";

const DIR = "data/raw/footnotes";
const lastBuilding = JSON.parse(fs.readFileSync("data/derived/building.json", "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(DIR, { recursive: true });

// 키는 여기서만 읽는다. 남은 호출이 기준(150, 일 한도가 작은 키는 15%) 아래면 더 부르지 않는다.
// 새 주를 받다가 멈추면 다음 실행이 이어 받게, 주간 실행에서는 받은 응답을 cache/{주}/ 에 둔다.
let api, cacheWeek = "", left = null, floor = 150;
function client() {
  if (api) return api;
  const key = process.env.GENRANK_API_KEY || fs.readFileSync(".env", "utf8").match(/^GENRANK_API_KEY=["']?([^"'\r\n]+)/m)?.[1];
  if (!key) throw new Error("GENRANK_API_KEY 가 없습니다");
  api = async (p, tries = 3) => {
    const cached = cacheWeek && `${DIR}/cache/${cacheWeek}/${encodeURIComponent(p)}.json`;
    if (cached && fs.existsSync(cached)) return JSON.parse(fs.readFileSync(cached, "utf8"));
    if (left !== null && left < floor) throw new Error(`일 한도가 얼마 남지 않아 멈춥니다(남은 ${left}, 기준 ${floor})`);
    const r = await fetch(`https://www.genrank.com/api/v2${p}`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) });
    if (r.status === 429 && tries > 0) {
      const wait = Number(r.headers.get("retry-after") ?? 60);
      if (wait > 300) throw new Error("Retry-After 가 5분을 넘어 멈춥니다");
      await sleep((wait + 1) * 1000);
      return api(p, tries - 1);
    }
    if (!r.ok) throw new Error(`GenRank ${r.status} ${p}`);
    const rest = r.headers.get("x-quota-day-remaining") ?? r.headers.get("x-quota-remaining"), limit = Number(r.headers.get("x-quota-limit"));
    if (rest !== null) left = Number(rest);
    if (limit > 0) floor = Math.min(150, Math.round(limit * 0.15));
    const body = await r.json();
    if (cached) {
      // 아직 새 주 답이 없는 질문이 있으면 두 주가 섞이지 않게 이번에는 갱신하지 않는다.
      if (p.includes("/results?") && !p.includes("week=") && body.week_start !== cacheWeek) throw new Error(`아직 ${cacheWeek} 주가 아닌 질문이 있어 멈춥니다(${p})`);
      fs.mkdirSync(`${DIR}/cache/${cacheWeek}`, { recursive: true });
      fs.writeFileSync(cached, JSON.stringify(body));
    }
    await sleep(3500);
    return body;
  };
  return api;
}

// 지난 주의 답변과 각주. 한 번 받은 주는 저장해 두고 다시 부르지 않는다.
async function collectWeek(week, current) {
  const file = `${DIR}/week-${week}.json`;
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  const out = [];
  for (const q of current) {
    const res = await client()(`/questions/${q.slug}/results?language=ko&week=${week}`);
    if (res.responses && res.week_start === week) out.push({ category: q.category, slug: q.slug, data: res });
  }
  if (out.length) fs.writeFileSync(file, JSON.stringify(out));
  return out;
}

async function collect() {
  const api = client();
  // 분야는 지난 건물의 층을 그대로 쓴다. 원문이 없는 새 환경(GitHub Actions)에서도 같은 14개를 고른다.
  const out = [];
  for (const k of lastBuilding.floors.map((f) => f.key)) {
    const list = await api(`/categories/${k}/questions?language=ko`);
    for (const q of (list.questions ?? []).filter((x) => x.status === "active").slice(0, 3)) {
      const res = await api(`/questions/${q.slug}/results?language=ko`);
      if (res.responses) out.push({ category: k, slug: q.slug, data: res });
    }
  }
  fs.writeFileSync(`${DIR}/questions.json`, JSON.stringify(out));
  return out;
}

const saved = `${DIR}/questions.json`;
// --weekly: 새 측정 주가 나왔을 때만 다시 받는다. 질문 하나를 물어 주가 그대로면 아무것도 바꾸지 않고 끝낸다.
if (process.argv.includes("--weekly")) {
  const probe = JSON.parse(fs.readFileSync("data/derived/footnotes.json", "utf8")).sheets[0].slug;
  const now = (await client()(`/questions/${probe}/results?language=ko`)).week_start;
  if (!now || now <= lastBuilding.week) {
    console.log(`새 측정 주가 없습니다(최근 ${lastBuilding.week}).`);
    process.exit(0);
  }
  cacheWeek = now;
  if (fs.existsSync(saved)) {
    const old = JSON.parse(fs.readFileSync(saved, "utf8"));
    const week = old[0]?.data.week_start;
    if (week && week < now) fs.renameSync(saved, `${DIR}/week-${week}.json`);
  }
  if (!process.argv.includes("--refresh")) process.argv.push("--refresh");
}
const questions = fs.existsSync(saved) ? JSON.parse(fs.readFileSync(saved, "utf8")) : await collect();
const citeUrls = (r) => [...new Set((r.citations ?? []).map((c) => c.url))].filter((u) => URL.canParse(u) && /^https?:$/.test(new URL(u).protocol));

// 비교할 지난 주. 11-29 는 측정 방법과 AI 구성이 달라 넣지 않는다.
const FIRST_WEEK = "2026-12-06";
const current = questions[0].data.week_start;
const weekBefore = (n) => new Date(Date.parse(current) - n * 7 * 86_400_000).toISOString().slice(0, 10);
const PAST = [2, 1].map(weekBefore).filter((w) => w >= FIRST_WEEK);
const past = [];
for (const week of PAST) past.push(await collectWeek(week, questions));
if (past.some((l) => !l.length)) { console.log("::warning::지난 주에 같은 질문의 답이 없어 갱신하지 않습니다"); process.exit(0); }

// 사이트(origin)마다 robots.txt 한 번. 4xx 와 HTML 응답은 규칙 없음(""), 5xx, 429, 연결 실패는 확인 못 함(null).
const origins = [...new Set([questions, ...past].flat().flatMap((q) => q.data.responses.flatMap(citeUrls)).map((u) => new URL(u).origin))];
const ROBOTS = `${DIR}/robots.json`;
const robots = !process.argv.includes("--refresh") && fs.existsSync(ROBOTS) ? JSON.parse(fs.readFileSync(ROBOTS, "utf8")) : {};
const missing = origins.filter((o) => !robots[o]);
let next = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (next < missing.length) {
    const origin = missing[next++];
    const u = new URL(origin);
    const r = u.port ? { status: null, text: "" } : await safeGet(u.hostname, "/robots.txt", { scheme: u.protocol.slice(0, -1), maxBytes: 512 * 1024, anyCharset: true });
    const text = robotsText(r.status, r.text);
    robots[origin] = { text, status: r.status, readAt: new Date().toISOString() };
  }
}));
fs.writeFileSync(ROBOTS, JSON.stringify(robots));

const catName = new Map(lastBuilding.floors.map((f) => [f.key, f.name]));
const bare = (h) => h.replace(/^www\./, "");
function judge(list) {
  const models = {};
  const hosts = {};
  const sheets = list.map((q) => {
  for (const m of q.data.models) models[m.model_id] = m.name;
  return {
    slug: q.slug, text: q.data.question.text, categoryKey: q.category, categoryName: catName.get(q.category) ?? q.category,
    answers: q.data.responses.map((r) => ({
      modelId: r.model_id,
      footnotes: citeUrls(r).map((url) => {
        const u = new URL(url);
        const family = familyOf(r.model_id);
        const bot = robots[u.origin];
        const domain = bare(u.hostname);
        hosts[domain] ??= {
          robotsUrl: `${u.origin}/robots.txt`, readAt: bot.readAt,
          root: Object.fromEntries(Object.keys(FAMILIES).map((f) => [f, judgeDoor(bot.text, f, "/").door])),
        };
        const base = { url, domain };
        const excluded = excludedReason(u.hostname, family);
        if (excluded) return { ...base, door: "excluded", excluded };
        const j = judgeDoor(bot.text, family, u.pathname + u.search);
        return {
          ...base, door: j.door === "shut" ? "shut_but_cited" : j.door === "open" ? "open_cited" : "unknown",
          doors: judgeAll(bot.text, u.pathname + u.search),
          ...(j.trainingBlocked && { trainingBlocked: true }),
          ...(j.door === "shut" && { blockedBots: j.blockedBots, rule: j.rule, ruleBot: j.ruleBot, robotsUrl: `${u.origin}/robots.txt`, robotsReadAt: bot.readAt, namedAllowed: namedAllowed(bot.text, u.pathname + u.search) }),
        };
      }),
    })),
  };
});
  return { models, hosts, sheets };
}
const { models, hosts, sheets } = judge(questions);
fs.writeFileSync("data/derived/footnotes.json", JSON.stringify({
  weekStart: questions[0].data.week_start,
  robotsReadOn: new Date(Math.max(...origins.map((o) => Date.parse(robots[o].readAt)))).toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }),
  models, hosts, sheets,
}));

// 주별 비교에는 막았는데 실린 사례만 남긴다.
const weeks = [...past, questions].map((list) => {
  const j = judge(list);
  const answers = j.sheets.flatMap((q) => q.answers.map((a) => ({ q, a })));
  const cases = answers.flatMap(({ q, a }) => a.footnotes.filter((f) => f.door === "shut_but_cited").map((f) => ({ slug: q.slug, text: q.text, modelId: a.modelId, url: f.url, domain: f.domain, doors: f.doors, rule: f.rule })));
  return {
    week: list[0].data.week_start, methodology: String(list[0].data.methodology_version), questions: list.length, answers: answers.length,
    answersWithShut: answers.filter(({ a }) => a.footnotes.some((f) => f.door === "shut_but_cited")).length, cases,
  };
});
// 다시 받지 않은 더 오래된 주는 앞서 저장한 값을 그대로 둔다.
const older = JSON.parse(fs.readFileSync("data/derived/door-weeks.json", "utf8")).weeks.filter((w) => w.week < weeks[0].week);
fs.writeFileSync("data/derived/door-weeks.json", JSON.stringify({ robotsReadOn: JSON.parse(fs.readFileSync("data/derived/footnotes.json", "utf8")).robotsReadOn, weeks: [...older, ...weeks] }));
// 주별 네이버 블로그 각주 수. 다시 받지 않은 오래된 주는 앞서 저장한 값을 그대로 둔다.
const counted = [...past, questions].map(blogWeek);
const BLOG_FILE = "data/derived/blog-weeks.json";
const olderBlog = fs.existsSync(BLOG_FILE) ? JSON.parse(fs.readFileSync(BLOG_FILE, "utf8")).filter((w) => w.week < counted[0].week) : [];
fs.writeFileSync(BLOG_FILE, JSON.stringify([...olderBlog, ...counted]));
fs.writeFileSync("data/derived/write.json", JSON.stringify(writeTitles([...past, questions])));
if (past.length) {
  fs.writeFileSync("data/derived/question-weeks.json", JSON.stringify(questionWeeks(past.at(-1), questions)));
  fs.writeFileSync("data/derived/prev-week.json", JSON.stringify({ week: past.at(-1)[0].data.week_start, keys: forecastKeys(fromRaw(past.at(-1))) }) + "\n");
  const { robotsReadOn } = JSON.parse(fs.readFileSync("data/derived/footnotes.json", "utf8"));
  fs.writeFileSync("data/derived/lost.json", JSON.stringify(lost(past.at(-1), questions, robots, robotsReadOn)));
  fs.writeFileSync("data/derived/firsts.json", JSON.stringify(firsts([...past, questions])) + "\n");
}
fs.writeFileSync("data/derived/same.json", JSON.stringify(same(questions)) + "\n");
console.log(weeks.map((w) => `${w.week} v${w.methodology} 답 ${w.answersWithShut}/${w.answers}, 쪽 ${new Set(w.cases.map((c) => c.url)).size}, 질문 ${w.questions}`).join("\n"));

const answers = sheets.flatMap((s) => s.answers.map((a) => ({ ...a, slug: s.slug })));
const uniq = (f) => new Set(answers.flatMap((a) => a.footnotes.filter(f).map((x) => x.url))).size;
const shutAnswers = answers.filter((a) => a.footnotes.some((f) => f.door === "shut_but_cited"));
console.log(JSON.stringify({
  answers: answers.length, answersWithCitations: answers.filter((a) => a.footnotes.length).length, origins: origins.length,
  pages: uniq(() => true), shutPages: uniq((f) => f.door === "shut_but_cited"), unknownPages: uniq((f) => f.door === "unknown"),
  excludedPlatform: uniq((f) => f.excluded === "platform"), excludedReddit: uniq((f) => f.excluded === "reddit"),
  answersWithShut: shutAnswers.length, questionsWithShut: new Set(shutAnswers.map((a) => a.slug)).size,
  shutPagesByFamily: Object.fromEntries(Object.keys(FAMILIES).map((f) => [f, new Set(answers.filter((a) => familyOf(a.modelId) === f).flatMap((a) => a.footnotes.filter((x) => x.door === "shut_but_cited").map((x) => x.url))).size])),
  answersByFamily: Object.fromEntries(Object.keys(FAMILIES).map((f) => [f, [shutAnswers.filter((a) => familyOf(a.modelId) === f).length, answers.filter((a) => familyOf(a.modelId) === f).length]])),
}, null, 1));
