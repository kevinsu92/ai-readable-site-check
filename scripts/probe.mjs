#!/usr/bin/env node
// 공개 사이트 직접 확인: 도메인당 robots.txt 를 먼저 읽고, 허용된 경우에만 llms.txt 와 sitemap.xml 을 1회씩 GET 한다.
// 이름은 GenRankCheck (safe-fetch 기본 User-Agent), 타임아웃 8초, 동시 4개, 리다이렉트 최대 3회(옮겨 간 곳의 robots.txt 도 확인).
// robots.txt 원문은 저장하지 않고 파싱 결과만 data/raw/probe/{host}.json 에 저장(이미 있으면 건너뜀).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { safeGet } from '../src/lib/safe-fetch.ts';
import { createGate } from '../src/lib/robots-gate.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OV = path.join(ROOT, 'data', 'raw', 'overview');
const OUT = path.join(ROOT, 'data', 'raw', 'probe');
fs.mkdirSync(OUT, { recursive: true });
export const TOKENS = ['gptbot', 'chatgpt-user', 'oai-searchbot', 'claudebot', 'claude-web', 'anthropic-ai',
  'google-extended', 'perplexitybot', 'bytespider', 'ccbot', 'applebot-extended', 'cohere-ai'];

const isHtml = (r) => /html/i.test(r.contentType) || /^\s*<(!doctype|html)/i.test(r.text);

// robots.txt 파싱: 토큰별 open|closed|partial (해당 그룹이 없으면 * 그룹, 없으면 open)
export function parseRobots(text) {
  const groups = []; let cur = null, lastWasUA = false;
  for (const raw of text.split(/\r\n|\r|\n/)) {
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

// robots.txt 를 먼저 읽고, 우리에게 허용한 파일만 연다. 막혀 있거나 robots.txt 를 읽지 못하면 요청하지 않고 null 로 남긴다.
async function probe(host) {
  const p = path.join(OUT, `${host}.json`);
  if (fs.existsSync(p)) return;
  const res = { host, probed_at: new Date().toISOString() };
  const rb = await safeGet(host, '/robots.txt');
  if (rb.status === 200 && !isHtml(rb) && rb.text.trim()) res.robots = { found: true, ...parseRobots(rb.text) };
  else res.robots = { found: false, status: rb.status ?? 0, err: rb.error ?? null };
  const gate = createGate();
  gate.seed(`https://${host}`, rb);
  const lt = await gate.get(host, '/llms.txt', { maxBytes: 4096 });
  res.llms_txt = lt.error === 'robots' ? null : lt.status === 200 && !isHtml(lt) && lt.text.trim().length > 0;
  const sm = await gate.get(host, '/sitemap.xml', { maxBytes: 4096 });
  res.sitemap_xml = sm.error === 'robots' ? null : sm.status === 200 && /<(urlset|sitemapindex)/i.test(sm.text);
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
