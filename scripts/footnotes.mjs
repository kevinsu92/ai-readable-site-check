// AI 출입 명부: AI 답변이 각주로 단 주소의 사이트 robots.txt 만 읽고, 그 AI의 검색용 봇에게 열린 경로인지 판정한다.
// 각주 페이지 본문은 받지 않는다. 답변 원문은 저장하지 않는다(data/raw 는 git 에 넣지 않는다).
// 실행: node scripts/footnotes.mjs (이미 읽은 robots.txt 는 다시 읽지 않는다. 새로 읽으려면 --refresh)
// GenRank 응답(data/raw/footnotes/questions.json)이 없을 때만 API 를 부른다. 키는 .env 에서 메모리로만 읽고 출력하지 않는다.
import fs from "node:fs";
import { safeGet } from "../src/lib/safe-fetch.ts";
import { excludedReason, familyOf, FAMILIES, judgeAll, judgeDoor } from "../src/lib/footnotes/doors.ts";

const DIR = "data/raw/footnotes";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(DIR, { recursive: true });

async function collect() {
  const key = process.env.GENRANK_API_KEY || fs.readFileSync(".env", "utf8").match(/^GENRANK_API_KEY=["']?([^"'\r\n]+)/m)?.[1];
  if (!key) throw new Error("GENRANK_API_KEY 가 없습니다");
  const api = async (p, tries = 3) => {
    const r = await fetch(`https://www.genrank.com/api/v2${p}`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) });
    if (r.status === 429 && tries > 0) {
      const wait = Number(r.headers.get("retry-after") ?? 60);
      if (wait > 300) throw new Error("Retry-After 가 5분을 넘어 멈춥니다");
      await sleep((wait + 1) * 1000);
      return api(p, tries - 1);
    }
    if (!r.ok) throw new Error(`GenRank ${r.status} ${p}`);
    const left = r.headers.get("x-quota-remaining");
    if (left !== null && Number(left) < 150) throw new Error(`일 한도가 얼마 남지 않아 멈춥니다(남은 ${left})`);
    await sleep(3500);
    return r.json();
  };
  const cats = ["products-fashion-bags", "products-fashion-accessories", "products-baby-nursery", "products-sports-camping", "services-professional-it"];
  const raw = JSON.parse(fs.readFileSync("data/raw/categories.json", "utf8"));
  const extra = (Array.isArray(raw) ? raw : raw.categories).filter((c) => c.level === 3 && !cats.includes(c.key));
  for (let i = 7; cats.length < 14 && i < extra.length; i += Math.floor(extra.length / 10)) cats.push(extra[i].key);
  const out = [];
  for (const k of cats) {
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
const questions = fs.existsSync(saved) ? JSON.parse(fs.readFileSync(saved, "utf8")) : await collect();
const citeUrls = (r) => [...new Set((r.citations ?? []).map((c) => c.url))].filter((u) => URL.canParse(u) && /^https?:$/.test(new URL(u).protocol));

// 사이트(origin)마다 robots.txt 한 번. 4xx 와 HTML 응답은 규칙 없음(""), 5xx, 429, 연결 실패는 확인 못 함(null).
const origins = [...new Set(questions.flatMap((q) => q.data.responses.flatMap(citeUrls)).map((u) => new URL(u).origin))];
const ROBOTS = `${DIR}/robots.json`;
const robots = !process.argv.includes("--refresh") && fs.existsSync(ROBOTS) ? JSON.parse(fs.readFileSync(ROBOTS, "utf8")) : {};
const missing = origins.filter((o) => !robots[o]);
let next = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (next < missing.length) {
    const origin = missing[next++];
    const u = new URL(origin);
    const r = u.port ? { status: null, text: "" } : await safeGet(u.hostname, "/robots.txt", { scheme: u.protocol.slice(0, -1), maxBytes: 512 * 1024, anyCharset: true });
    const text = r.status === 200 ? (/<html[\s>]/i.test(r.text.slice(0, 500)) ? "" : r.text) : r.status !== null && r.status >= 400 && r.status < 500 && r.status !== 429 ? "" : null;
    robots[origin] = { text, status: r.status, readAt: new Date().toISOString() };
  }
}));
fs.writeFileSync(ROBOTS, JSON.stringify(robots));

const catList = JSON.parse(fs.readFileSync("data/raw/categories.json", "utf8"));
const catName = new Map((Array.isArray(catList) ? catList : catList.categories).map((c) => [c.key, c.name_ko]));
const bare = (h) => h.replace(/^www\./, "");
const models = {};
const hosts = {};
const sheets = questions.map((q) => {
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
          ...(j.door === "shut" && { blockedBots: j.blockedBots, rule: j.rule, ruleBot: j.ruleBot, robotsUrl: `${u.origin}/robots.txt`, robotsReadAt: bot.readAt }),
        };
      }),
    })),
  };
});
fs.writeFileSync("data/derived/footnotes.json", JSON.stringify({
  weekStart: questions[0].data.week_start,
  robotsReadOn: new Date(Math.max(...origins.map((o) => Date.parse(robots[o].readAt)))).toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }),
  models, hosts, sheets,
}));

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
