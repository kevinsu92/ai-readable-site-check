// AI 답변의 각주를 열어 대가 표기를 센다. 각 사이트의 robots.txt 를 먼저 보고, 막혀 있으면 열지 않는다.
// 실행: node scripts/footnotes.mjs          (GenRank 호출, 키는 .env 에서 메모리로만 읽고 출력하지 않는다)
//       node scripts/footnotes.mjs --dry    (저장해 둔 질문 응답으로 각주만 다시 연다)
// 원문 답변과 페이지 본문은 저장하지 않는다(data/raw 는 git 에 넣지 않는다).
import fs from "node:fs";
import { safeGet } from "../src/lib/safe-fetch.ts";
import { parseRobots, pathAllowed } from "../src/lib/robots-parse.ts";
import { findDisclosure, visibleText } from "../src/lib/footnotes/disclosure.ts";
import { inFootnotes, nameVariants, normName } from "../src/lib/footnotes/name-match.ts";

const DIR = "data/raw/footnotes";
const BOT = "GenRankFootnoteCheck";
const UA = `${BOT}/1.0 (+https://ai-readable-site-check.vercel.app/about; reads cited pages once, obeys robots.txt)`;
const DRY = process.argv.includes("--dry");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(DIR, { recursive: true });

let client = null;
function genrank() {
  if (client) return client;
  const key = process.env.GENRANK_API_KEY || fs.readFileSync(".env", "utf8").match(/^GENRANK_API_KEY=["']?([^"'\r\n]+)/m)?.[1];
  if (!key) throw new Error("GENRANK_API_KEY 가 없습니다");
  let remaining = null;
  fs.mkdirSync(`${DIR}/api`, { recursive: true });
  const api = async (p, tries = 3) => {
    const cache = `${DIR}/api/${p.replace(/[^a-z0-9-]+/gi, "_")}.json`;
    if (fs.existsSync(cache)) return JSON.parse(fs.readFileSync(cache, "utf8"));
    const r = await fetch(`https://www.genrank.com/api/v2${p}`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) });
    remaining = Number(r.headers.get("x-quota-remaining") ?? remaining);
    if (r.status === 429 && tries > 0) {
      const wait = Number(r.headers.get("retry-after") ?? 60);
      console.log(`429: ${wait}초 기다립니다(남은 한도 ${remaining})`);
      if (wait > 300) throw new Error("Retry-After 가 5분을 넘어 멈춥니다");
      await sleep((wait + 1) * 1000);
      return api(p, tries - 1);
    }
    if (!r.ok) throw new Error(`GenRank ${r.status} ${p}`);
    if (remaining !== null && remaining < 150) throw new Error(`일 한도가 얼마 남지 않아 멈춥니다(남은 ${remaining})`);
    const body = await r.json();
    fs.writeFileSync(cache, JSON.stringify(body));
    await sleep(3500);
    return body;
  };
  return (client = api);
}

async function collect() {
  const api = genrank();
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
  console.log(`GenRank: 질문 ${out.length}개`);
  return out;
}

const hay = new Map();
const robotsCache = new Map();
const nextAt = new Map();
async function politely(host) {
  const at = Math.max(Date.now(), nextAt.get(host) ?? 0);
  nextAt.set(host, at + 1000);
  await sleep(at - Date.now());
}
function robotsFor(url) {
  if (!robotsCache.has(url.host)) {
    robotsCache.set(url.host, (async () => {
      await politely(url.host);
      const r = await safeGet(url.hostname, "/robots.txt", { scheme: url.protocol.slice(0, -1), userAgent: UA });
      // RFC 9309: 4xx 는 제한 없음, 5xx 와 연결 실패는 전면 금지로 본다.
      if (r.status === 200) return parseRobots(r.text).groups;
      return r.status !== null && r.status >= 400 && r.status < 500 ? [] : null;
    })());
  }
  return robotsCache.get(url.host);
}
async function allowed(url) {
  const groups = await robotsFor(url);
  return groups !== null && pathAllowed(groups, BOT, url.pathname + url.search);
}

async function open(raw) {
  const fail = (reason) => ({ verdict: "unreadable", reason });
  let url;
  try { url = new URL(raw); } catch { return fail("error"); }
  if (!/^https?:$/.test(url.protocol) || url.port) return fail("error");
  if (/(^|\.)(youtube\.com|youtu\.be|instagram\.com|tiktok\.com|facebook\.com|x\.com|twitter\.com)$/.test(url.hostname)) return fail("video");
  if (url.hostname === "cafe.naver.com" || url.hostname === "m.cafe.naver.com") return fail("thin");
  if (!(await allowed(url))) return fail("robots");
  // 네이버 블로그의 PC 주소는 본문 없는 틀이라 모바일 주소를 연다. 원래 주소와 모바일 주소의 robots.txt 를 둘 다 지킨다.
  if (url.hostname === "blog.naver.com") url.hostname = "m.blog.naver.com";
  let robotsStopped = false;
  await politely(url.host);
  const r = await safeGet(url.hostname, url.pathname + url.search, {
    scheme: url.protocol.slice(0, -1), userAgent: UA, maxBytes: 3_000_000, totalMs: 20_000, anyCharset: true,
    beforeHop: async (u) => { const ok = await allowed(u); if (!ok) robotsStopped = true; return ok; },
  });
  if (robotsStopped) return fail("robots");
  if (r.status === null) return fail("error");
  if ([401, 403, 429, 451].includes(r.status)) return fail("refused");
  if (r.status !== 200) return fail("error");
  if (r.contentType && !/html|text/i.test(r.contentType)) return fail("nonhtml");
  const text = visibleText(r.text);
  if (text.replace(/\s/g, "").length < 800 || (text.match(/�/g)?.length ?? 0) > 20) return fail("thin");
  hay.set(raw, normName(`${text} ${r.text.slice(0, 800_000)}`)); // 이름 확인용. 메모리에만 두고 저장하지 않는다.
  const quote = findDisclosure(text);
  return quote ? { verdict: "paid", quote } : { verdict: "none_found" };
}

const questions = DRY ? JSON.parse(fs.readFileSync(`${DIR}/questions.json`, "utf8")) : await collect();
const answers = questions.flatMap((q) => q.data.responses.map((r) => ({ slug: q.slug, urls: [...new Set((r.citations ?? []).map((c) => c.url))] })));
const urls = [...new Set(answers.flatMap((a) => a.urls))];
const result = {};
let next = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (next < urls.length) { const u = urls[next++]; result[u] = { ...(await open(u)), checkedAt: new Date().toISOString() }; }
}));
fs.writeFileSync(`${DIR}/verdicts.json`, JSON.stringify(result));

// 추천 이름이 각주에 있는지. 못 찾은 이름만 GenRank 별칭을 읽어 한 번 더 본다.
const names = (r) => (r.entities ?? []).filter((e) => e.role === "answer").sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));
const citeUrls = (r) => [...new Set((r.citations ?? []).map((c) => c.url))];
const found = (r, e, aliases) => inFootnotes(citeUrls(r).map((u) => hay.get(u) ?? null), nameVariants(e.name, aliases));
const aliases = new Map();
const missing = new Set();
for (const q of questions) for (const r of q.data.responses) for (const e of names(r)) if (found(r, e, []) === false) missing.add(e.id);
console.log(`별칭을 확인할 이름 ${missing.size}개`);
for (const id of missing) {
  const b = await genrank()(`/entities/${id}?language=ko`);
  aliases.set(id, ((b.entity ?? b).aliases ?? []).map((a) => (typeof a === "string" ? a : a.name)).filter(Boolean));
}

const catList = JSON.parse(fs.readFileSync("data/raw/categories.json", "utf8"));
const catName = new Map((Array.isArray(catList) ? catList : catList.categories).map((c) => [c.key, c.name_ko]));
const models = {};
for (const q of questions) for (const m of q.data.models) models[m.model_id] = m.name;
fs.writeFileSync("data/derived/footnotes.json", JSON.stringify({
  weekStart: questions[0].data.week_start,
  checkedOn: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" }),
  models,
  sheets: questions.map((q) => ({
    slug: q.slug, text: q.data.question.text, categoryKey: q.category, categoryName: catName.get(q.category) ?? q.category,
    answers: q.data.responses.map((r) => ({
      modelId: r.model_id,
      names: names(r).map((e) => ({ name: e.name, rank: e.rank, inFootnotes: found(r, e, aliases.get(e.id)) })),
      footnotes: citeUrls(r).filter((u) => /^https?:\/\//i.test(u)).map((u) => ({
        url: u, domain: new URL(u).hostname.replace(/^www\./, ""), verdict: result[u].verdict, quote: result[u].quote, reason: result[u].reason,
      })),
    })),
  })),
}));

const v = Object.values(result);
const count = (f) => v.filter(f).length;
const pct = (a, b) => (b ? `${((a / b) * 100).toFixed(1)}%` : "-");
const readable = count((x) => x.verdict !== "unreadable");
const paid = count((x) => x.verdict === "paid");
const reasons = {};
for (const x of v) if (x.reason) reasons[x.reason] = (reasons[x.reason] ?? 0) + 1;
const withCit = answers.filter((a) => a.urls.length);
const paidAnswers = answers.filter((a) => a.urls.some((u) => result[u].verdict === "paid"));
const allRead = withCit.filter((a) => a.urls.every((u) => result[u].verdict !== "unreadable"));
const qs = new Set(answers.map((a) => a.slug));
console.log(JSON.stringify({
  questions: qs.size, answers: answers.length, answersWithCitations: withCit.length,
  footnotePages: urls.length, readable, readableShare: pct(readable, urls.length), unreadableReasons: reasons,
  paidPages: paid, paidShareOfReadable: pct(paid, readable),
  answersWithPaid: paidAnswers.length, answersWithPaidShare: pct(paidAnswers.length, answers.length),
  questionsWithPaid: new Set(paidAnswers.map((a) => a.slug)).size,
  answersAllFootnotesRead: allRead.length,
}, null, 1));
