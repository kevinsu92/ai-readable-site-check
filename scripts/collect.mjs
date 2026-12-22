#!/usr/bin/env node
// GenRank 수집 스크립트 (의존성 없음, Node 18+ 내장 fetch)
// 사용: node scripts/collect.mjs [--cap 700] [--categories 12] [--target 500] [--per-min 18]
// - 인기 카테고리 상위 브랜드 순위(rankings) → 중복 제거 → entities/{id}/overview 수집
// - data/raw/** 에 저장, 이미 있으면 건너뜀(재개 가능). 호출 수는 data/raw/_state.json에 KST 일자별로 누적해 상한 적용.
// - API 키는 .env의 GENRANK_API_KEY에서만 읽고 출력/로그에 남기지 않는다.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'data', 'raw');
const BASE = 'https://www.genrank.com/api/v2';
const LANG = 'ko';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), [])
);
const CAP = Number(args.cap ?? 700); // 하루 호출 상한(자체)
const N_CATS = Number(args.categories ?? 44);
const TARGET = Number(args.target ?? 500); // 사이트(reading)가 있는 브랜드 목표 수
const PER_MIN = Math.min(Number(args['per-min'] ?? 18), 20);
const GAP_MS = Math.ceil(60000 / PER_MIN);

// ---- .env (키는 메모리에만) ----
function loadKey() {
  if (process.env.GENRANK_API_KEY) return process.env.GENRANK_API_KEY;
  const txt = fs.readFileSync(path.join(ROOT, '.env'), 'utf8');
  const m = txt.match(/^GENRANK_API_KEY=(.+)$/m);
  if (!m) throw new Error('.env에 GENRANK_API_KEY가 없습니다');
  return m[1].trim();
}
const KEY = loadKey();

// ---- 상태(일일 호출 수) ----
const kstDay = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const STATE_PATH = path.join(RAW, '_state.json');
fs.mkdirSync(path.join(RAW, 'overview'), { recursive: true });
fs.mkdirSync(path.join(RAW, 'rankings'), { recursive: true });
let state = fs.existsSync(STATE_PATH) ? JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')) : { calls: {}, headers: null };
const saveState = () => fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
const today = kstDay();
state.calls[today] ??= 0;

let lastCall = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class Stop extends Error {}

async function api(pathAndQuery) {
  for (let attempt = 0; attempt < 5; attempt++) {
    if (state.calls[today] >= CAP) throw new Stop(`오늘 호출 상한 ${CAP}회 도달`);
    const wait = lastCall + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    state.calls[today]++; // 거절된 요청도 분당 집계되므로 보수적으로 모두 센다
    let res;
    try {
      res = await fetch(`${BASE}${pathAndQuery}`, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(30000) });
    } catch (e) {
      saveState();
      await sleep(5000);
      continue;
    }
    const h = (k) => res.headers.get(k);
    state.headers = {
      at: new Date().toISOString(),
      rateLimit: h('x-ratelimit-limit'),
      quotaDay: [h('x-quota-limit'), h('x-quota-remaining')],
      quotaMonth: [h('x-quota-month-limit'), h('x-quota-month-remaining')],
    };
    saveState();
    const remDay = Number(h('x-quota-remaining'));
    if (res.status === 429) {
      const body = await res.json().catch(() => ({}));
      if (body.code === 'QUOTA_EXCEEDED') throw new Stop('쿼터 소진(QUOTA_EXCEEDED): 중단');
      const ra = Number(h('retry-after') ?? 30);
      console.log(`429 RATE_LIMITED → ${ra}s 대기`);
      await sleep((ra + 1) * 1000);
      continue;
    }
    if (res.status === 503) {
      const ra = Number(h('retry-after') ?? 10);
      await sleep((ra + 1) * 1000);
      continue;
    }
    if (res.status === 401 || res.status === 403) throw new Stop(`인증 오류 ${res.status}`);
    const json = await res.json().catch(() => null);
    if (Number.isFinite(remDay) && remDay <= 20) throw new Stop(`X-Quota-Remaining=${remDay}: 안전 중단`);
    return { status: res.status, json };
  }
  throw new Stop('재시도 초과');
}

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const writeJson = (p, o) => fs.writeFileSync(p, JSON.stringify(o));

async function main() {
  console.log(`오늘(KST ${today}) 누적 호출 ${state.calls[today]}/${CAP}, 간격 ${GAP_MS}ms`);

  // 1) 카테고리 목록
  const catPath = path.join(RAW, 'categories.json');
  if (!fs.existsSync(catPath)) {
    const r = await api(`/categories?language=${LANG}&limit=1000`);
    if (r.status !== 200) throw new Error(`categories ${r.status}`);
    writeJson(catPath, r.json);
  }
  const cats = readJson(catPath).categories;
  const parents = new Set(cats.map((c) => c.parent_key).filter(Boolean));
  // 인기 = 브랜드 수 많은 '리프' 카테고리(상위 롤업 중복 방지). 사람·장소 등 사이트 없는 유형은 제외하고
  // products/services/software만, 같은 중분류(key 앞 2토막)에서는 최대 3개로 다양성 확보.
  const perGroup = {};
  const picked = cats
    .filter((c) => !parents.has(c.key) && /^(products|services|software|content|places|organizations)-/.test(c.key) && c.brands >= 60)
    .sort((a, b) => b.brands - a.brands || b.questions - a.questions)
    .filter((c) => {
      const g = c.key.split('-').slice(0, 2).join('-');
      perGroup[g] = (perGroup[g] ?? 0) + 1;
      return perGroup[g] <= 2;
    })
    .slice(0, N_CATS);
  console.log('카테고리:', picked.map((c) => `${c.key}(${c.brands})`).join(', '));

  // 2) 카테고리별 상위 100 순위
  const rankIndex = new Map(); // id -> [{cat, rank, total}]
  for (const c of picked) {
    const p = path.join(RAW, 'rankings', `${c.key}.json`);
    if (!fs.existsSync(p)) {
      const r = await api(`/categories/${encodeURIComponent(c.key)}/rankings?language=${LANG}&limit=100`);
      if (r.status !== 200) {
        console.log(`rankings ${c.key} → ${r.status} 건너뜀`);
        continue;
      }
      writeJson(p, r.json);
    }
    const j = readJson(p);
    for (const x of j.rankings) {
      if (!rankIndex.has(x.id)) rankIndex.set(x.id, { slug: x.slug, name: x.name, cats: [] });
      rankIndex.get(x.id).cats.push({ cat: c.key, rank: x.rank, total: j.total });
    }
  }
  console.log(`중복 제거 후 고유 브랜드 ${rankIndex.size}개`);

  // 3) overview. 웹사이트가 저장된 엔티티는 소수라(파일럿: 20개 중 1개) 호출 낭비를 줄이기 위해
  //  - 상품명처럼 보이는 이름(숫자 포함·3어절 이상)은 건너뛰고
  //  - 카테고리별 '사이트 보유 적중률'을 실시간 학습해 적중률 높은 카테고리의 후보를 먼저 호출한다.
  //  (표본이 카테고리별로 불균등해지므로 분석은 카테고리·순위권으로 층화/표시한다)
  const safe = (id) => id.replace(/[^a-zA-Z0-9._-]/g, '_');
  const ovPath = (id) => path.join(RAW, 'overview', `${safe(id)}.json`);
  const looksLikeProduct = (n) => /\d/.test(n) || n.trim().split(/\s+/).length >= 3;
  const hash = (s) => crypto.createHash('sha1').update(s).digest('hex');
  const stat = {}; // cat -> {n, hit}
  let have = 0;
  const done = new Set();
  for (const [id, info] of rankIndex) {
    if (!fs.existsSync(ovPath(id))) continue;
    done.add(id);
    const hit = !!readJson(ovPath(id)).entity?.site?.reading;
    if (hit) have++;
    for (const c of info.cats) { const t = (stat[c.cat] ??= { n: 0, hit: 0 }); t.n++; if (hit) t.hit++; }
  }
  const cand = [...rankIndex.keys()].filter((id) => !done.has(id) && !looksLikeProduct(rankIndex.get(id).name));
  const prio = (id) => Math.max(...rankIndex.get(id).cats.map((c) => { const t = stat[c.cat] ?? { n: 0, hit: 0 }; return (t.hit + 0.5) / (t.n + 3); }));
  console.log(`후보 ${cand.length}개(상품명형 제외), 이미 확보한 reading 보유 ${have}/${TARGET}`);
  while (have < TARGET && cand.length) {
    cand.sort((a, b) => prio(b) - prio(a) || (hash(a) < hash(b) ? -1 : 1));
    const id = cand.shift();
    const r = await api(`/entities/${encodeURIComponent(id)}/overview?language=${LANG}`);
    if (r.status !== 200) { writeJson(ovPath(id), { _error: r.status, entity: { id } }); continue; }
    writeJson(ovPath(id), r.json);
    const hit = !!r.json.entity?.site?.reading;
    if (hit) have++;
    for (const c of rankIndex.get(id).cats) { const t = (stat[c.cat] ??= { n: 0, hit: 0 }); t.n++; if (hit) t.hit++; }
    if (state.calls[today] % 25 === 0)
      console.log(`호출 ${state.calls[today]}/${CAP} · reading 보유 ${have}/${TARGET} · 일잔여 ${state.headers?.quotaDay?.[1]}`);
  }
  // 순위 색인 저장(분석용)
  writeJson(path.join(RAW, 'rank_index.json'), Object.fromEntries(rankIndex));
  console.log(`완료: reading 보유 ${have}, 오늘 호출 ${state.calls[today]}/${CAP}, 월잔여 ${state.headers?.quotaMonth?.[1]}`);
}

main().catch((e) => {
  if (e instanceof Stop) console.log('중단:', e.message);
  else console.error('오류:', e.message);
  saveState();
  process.exitCode = e instanceof Stop ? 0 : 1;
});
