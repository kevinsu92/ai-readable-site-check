#!/usr/bin/env node
// AI 인용 출처 도메인 수집: /sources (scope national|regional|all, 상위 100) + 대표 카테고리 /citations (상위 50).
// 호출 수는 data/raw/_state.json 에 합산(일 상한 --cap). 이미 저장된 파일은 건너뜀.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'data', 'raw');
const OUT = path.join(RAW, 'sources'); fs.mkdirSync(OUT, { recursive: true });
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, r) => (x.startsWith('--') ? [...a, [x.slice(2), r[i + 1]]] : a), []));
const CAP = Number(args.cap ?? 700), CATS = Number(args.cats ?? 6);
const KEY = process.env.GENRANK_API_KEY; if (!KEY) throw new Error('GENRANK_API_KEY 환경변수 필요');
const STATE = path.join(RAW, '_state.json');
const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const st = JSON.parse(fs.readFileSync(STATE, 'utf8')); st.calls[day] ??= 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let last = 0;
async function api(q) {
  for (let a = 0; a < 4; a++) {
    if (st.calls[day] >= CAP) throw new Error('일 호출 상한 도달');
    const w = last + 3400 - Date.now(); if (w > 0) await sleep(w);
    last = Date.now(); st.calls[day]++;
    const res = await fetch(`https://www.genrank.com/api/v2${q}`, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(30000) });
    st.headers = { at: new Date().toISOString(), quotaDay: [res.headers.get('x-quota-limit'), res.headers.get('x-quota-remaining')], quotaMonth: [res.headers.get('x-quota-month-limit'), res.headers.get('x-quota-month-remaining')] };
    fs.writeFileSync(STATE, JSON.stringify(st, null, 2));
    if (res.status === 429) { const b = await res.json().catch(() => ({})); if (b.code === 'QUOTA_EXCEEDED') throw new Error('QUOTA_EXCEEDED'); await sleep((Number(res.headers.get('retry-after') ?? 30) + 1) * 1000); continue; }
    if (res.status === 503) { await sleep(11000); continue; }
    if (res.status !== 200) throw new Error(`HTTP ${res.status} ${q}`);
    return res.json();
  }
  throw new Error('재시도 초과');
}
const save = async (name, q) => { const p = path.join(OUT, `${name}.json`); if (!fs.existsSync(p)) fs.writeFileSync(p, JSON.stringify(await api(q))); };
for (const sc of ['national', 'regional', 'all']) await save(`sources-${sc}`, `/sources?language=ko&scope=${sc}&limit=100`);
// 대표 카테고리: 수집한 rankings 중 브랜드 수 많은 서로 다른 중분류
const keys = fs.readdirSync(path.join(RAW, 'rankings')).map((f) => f.replace('.json', ''));
const seen = new Set(), pick = [];
for (const k of keys) { const g = k.split('-').slice(0, 2).join('-'); if (!seen.has(g) && pick.length < CATS) { seen.add(g); pick.push(k); } }
for (const k of pick) await save(`citations-${k}`, `/categories/${encodeURIComponent(k)}/citations?language=ko&limit=50`);
console.log('완료, 오늘 호출', st.calls[day], '잔여', st.headers?.quotaDay?.[1]);
