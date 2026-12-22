#!/usr/bin/env node
// 공개 사이트 직접 확인: 도메인당 robots.txt / llms.txt / sitemap.xml 각 1회 GET (재요청 없음).
// UA 'GenRankReadinessResearch/1.0', 타임아웃 8초, 동시 4개, 리다이렉트 최대 3회.
// robots.txt 원문은 저장하지 않고 파싱 결과만 data/raw/probe/{host}.json 에 저장(이미 있으면 건너뜀).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OV = path.join(ROOT, 'data', 'raw', 'overview');
const OUT = path.join(ROOT, 'data', 'raw', 'probe');
fs.mkdirSync(OUT, { recursive: true });
const UA = 'GenRankReadinessResearch/1.0';
export const TOKENS = ['gptbot', 'chatgpt-user', 'oai-searchbot', 'claudebot', 'claude-web', 'anthropic-ai',
  'google-extended', 'perplexitybot', 'bytespider', 'ccbot', 'applebot-extended', 'cohere-ai'];

async function get(url, max = 262144) {
  let u = url;
  for (let hop = 0; hop <= 3; hop++) {
    const ctl = AbortSignal.timeout(8000);
    const res = await fetch(u, { headers: { 'User-Agent': UA, Accept: '*/*' }, redirect: 'manual', signal: ctl });
    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get('location');
      if (!loc) return { status: res.status, body: '', ct: '' };
      u = new URL(loc, u).toString();
      continue;
    }
    const ct = res.headers.get('content-type') ?? '';
    const reader = res.body?.getReader();
    let body = '', got = 0;
    const dec = new TextDecoder();
    while (reader) {
      const { done, value } = await reader.read();
      if (done) break;
      got += value.length;
      body += dec.decode(value, { stream: true });
      if (got >= max) { await reader.cancel(); break; }
    }
    return { status: res.status, body, ct };
  }
  return { status: 0, body: '', ct: '', err: 'redirects' };
}
const isHtml = (r) => /html/i.test(r.ct) || /^\s*<(!doctype|html)/i.test(r.body);

// robots.txt 파싱: 토큰별 open|closed|partial (해당 그룹이 없으면 * 그룹, 없으면 open)
export function parseRobots(text) {
  const groups = []; let cur = null, lastWasUA = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') {
      if (!cur || !lastWasUA) { cur = { uas: [], rules: [] }; groups.push(cur); }
      cur.uas.push(v.toLowerCase()); lastWasUA = true;
    } else if (k === 'disallow' || k === 'allow') {
      if (cur) cur.rules.push([k, v]);
      lastWasUA = false;
    } else lastWasUA = false;
  }
  const state = (g) => {
    if (!g) return 'open';
    const dis = g.rules.filter(([k, v]) => k === 'disallow' && v !== '');
    if (!dis.length) return 'open';
    const root = dis.some(([, v]) => v === '/');
    const allowRoot = g.rules.some(([k, v]) => k === 'allow' && (v === '/' || v === ''));
    if (root && !allowRoot) return 'closed';
    return 'partial';
  };
  const star = groups.find((g) => g.uas.includes('*'));
  const out = {};
  for (const t of TOKENS) out[t] = state(groups.find((g) => g.uas.includes(t)) ?? star);
  return { crawlers: out, has_star_group: !!star, has_sitemap_directive: /^\s*sitemap\s*:/im.test(text) };
}

async function probe(host) {
  const p = path.join(OUT, `${host}.json`);
  if (fs.existsSync(p)) return;
  const base = `https://${host}`;
  const res = { host, probed_at: new Date().toISOString() };
  const safe = async (fn) => { try { return await fn(); } catch (e) { return { status: 0, body: '', ct: '', err: e.name }; } };
  const rb = await safe(() => get(`${base}/robots.txt`));
  if (rb.status === 200 && !isHtml(rb) && rb.body.trim()) res.robots = { found: true, ...parseRobots(rb.body) };
  else res.robots = { found: false, status: rb.status, err: rb.err ?? null };
  const lt = await safe(() => get(`${base}/llms.txt`, 4096));
  res.llms_txt = lt.status === 200 && !isHtml(lt) && lt.body.trim().length > 0;
  const sm = await safe(() => get(`${base}/sitemap.xml`, 4096));
  res.sitemap_xml = sm.status === 200 && /<(urlset|sitemapindex)/i.test(sm.body);
  res.reachable = [rb, lt, sm].some((r) => r.status > 0);
  fs.writeFileSync(p, JSON.stringify(res));
}

const hosts = [];
for (const f of fs.readdirSync(OV)) {
  const j = JSON.parse(fs.readFileSync(path.join(OV, f), 'utf8'));
  const h = j.entity?.site?.host;
  if (h && !hosts.includes(h)) hosts.push(h);
}
// AI 인용 출처 도메인(sources.mjs 산출)도 같은 규칙으로 확인
const SRC = path.join(ROOT, 'data', 'raw', 'sources');
if (fs.existsSync(SRC))
  for (const f of fs.readdirSync(SRC)) {
    const j = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8'));
    for (const d of j.domains ?? []) {
      const h = String(d.domain ?? '').toLowerCase().replace(/^www\./, '');
      if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h) && !hosts.includes(h)) hosts.push(h);
    }
  }
const todo = hosts.filter((h) => !fs.existsSync(path.join(OUT, `${h}.json`)));
console.log(`도메인 ${hosts.length}개 중 신규 ${todo.length}개 확인`);
let i = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (i < todo.length) await probe(todo[i++]);
}));
console.log('완료');
