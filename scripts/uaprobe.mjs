#!/usr/bin/env node
// '선언 vs 실제': robots.txt 선언과 AI UA 요청에 대한 서버의 실제 응답을 비교한다.
//   node scripts/uaprobe.mjs run       도메인 홈에 UA 4종(기준·GPTBot·ClaudeBot·PerplexityBot) 각 1회 GET (이어하기 가능)
//   node scripts/uaprobe.mjs analyze   진행 파일 → data/derived/ua-probe.json, stats.json(ua_probe), 콘솔 요약
// 규칙: 의존성 없음(node fetch), 헤더만 읽고 본문은 즉시 버림(저장 금지), 타임아웃 8초, 동시 4개,
//   도메인당 UA별 1회(총 4회, 리다이렉트 홉은 별도), 리다이렉트 최대 3회·http/https만·사설 IP 중단,
//   같은 도메인 요청 사이 지연, 429 받으면 그 도메인 중단. UA는 모두 ' GenRankCheck-Simulation (+...)' 접미로 정직하게 표기.
import fs from 'node:fs';
import path from 'node:path';
import dns from 'node:dns/promises';
import net from 'node:net';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROBE = path.join(ROOT, 'data', 'raw', 'probe');
const RAW = path.join(ROOT, 'data', 'raw', 'ua-probe');
const PROGRESS = path.join(RAW, 'progress.jsonl');
const DERIVED = path.join(ROOT, 'data', 'derived');
const SUFFIX = ' GenRankCheck-Simulation (+https://ai-readable-site-check.vercel.app/about#ua-simulation)';
const UAS = {
  baseline: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  gptbot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
  claudebot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
  perplexitybot: 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
};
const ORDER = ['baseline', 'gptbot', 'claudebot', 'perplexitybot'];
const BOTS = ORDER.slice(1);
const GAP_MS = 2000, TIMEOUT_MS = 8000, CONC = 4, MAX_REDIRECTS = 3;

// ---------- 요청 ----------
function isPrivate(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const v = ip.toLowerCase();
  if (v === '::1' || v === '::') return true;
  const m = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (m) return isPrivate(m[1]);
  return /^f[cd]/.test(v) || /^fe[89ab]/.test(v);
}
async function hostIsPublic(host) {
  if (net.isIP(host)) return !isPrivate(host);
  const addrs = await dns.lookup(host, { all: true });
  return addrs.length > 0 && addrs.every((a) => !isPrivate(a.address));
}
const classOf = (s) => (s >= 200 && s < 400 ? 'allow' : [401, 403, 429, 451].includes(s) || s >= 500 ? 'block' : 'other');

// 반환: {cls, status, hops, err?}  cls: allow|block|other|undetermined (헤더·본문은 저장하지 않음)
async function request(host, ua) {
  let url = `https://${host}/`;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const u = new URL(url);
    if (!['http:', 'https:'].includes(u.protocol)) return { cls: 'undetermined', status: 0, hops: hop, err: 'protocol' };
    try {
      if (!(await hostIsPublic(u.hostname))) return { cls: 'undetermined', status: 0, hops: hop, err: 'private_ip' };
    } catch { return { cls: 'undetermined', status: 0, hops: hop, err: 'dns' }; }
    let res;
    try {
      res = await fetch(url, { headers: { 'User-Agent': ua + SUFFIX, Accept: 'text/html,*/*;q=0.8' }, redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (e) {
      return { cls: 'undetermined', status: 0, hops: hop, err: e.name === 'TimeoutError' || e.name === 'AbortError' ? 'timeout' : 'conn' };
    }
    const status = res.status, loc = res.headers.get('location');
    try { await res.body?.cancel(); } catch { /* 본문은 읽지 않고 버림 */ }
    if ([301, 302, 303, 307, 308].includes(status) && loc && hop < MAX_REDIRECTS) {
      try { url = new URL(loc, url).toString(); } catch { return { cls: 'undetermined', status, hops: hop, err: 'bad_location' }; }
      continue;
    }
    return { cls: classOf(status), status, hops: hop };
  }
}

// ---------- 실행 ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function loadDone() {
  const done = new Map();
  if (fs.existsSync(PROGRESS))
    for (const l of fs.readFileSync(PROGRESS, 'utf8').split('\n')) if (l.trim()) { const j = JSON.parse(l); done.set(j.domain, j); }
  return done;
}
function hostList() {
  const hosts = [];
  for (const f of fs.readdirSync(PROBE).sort()) {
    const j = JSON.parse(fs.readFileSync(path.join(PROBE, f), 'utf8'));
    if (j.reachable) hosts.push(j.host);
  }
  // 같은 조직의 서브도메인이 몰리지 않게 고정 시드로 섞는다
  let s = 20261222;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  for (let i = hosts.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [hosts[i], hosts[k]] = [hosts[k], hosts[i]]; }
  return hosts;
}
async function run() {
  fs.mkdirSync(RAW, { recursive: true });
  const done = loadDone();
  const todo = hostList().filter((h) => !done.has(h));
  console.log(`[uaprobe] 대상 ${done.size + todo.length}개 중 남은 ${todo.length}개`);
  let i = 0, n = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: CONC }, async () => {
    while (i < todo.length) {
      const host = todo[i++];
      const rec = { domain: host, at: new Date().toISOString(), r: {} };
      for (const k of ORDER) {
        if (rec.stopped) { rec.r[k] = { cls: 'skipped', status: 0 }; continue; }
        if (k !== 'baseline') await sleep(GAP_MS);
        rec.r[k] = await request(host, UAS[k]);
        if (rec.r[k].status === 429) rec.stopped = '429';
      }
      fs.appendFileSync(PROGRESS, JSON.stringify(rec) + '\n');
      n++;
      if (n % 10 === 0) console.log(`[uaprobe] ${n}/${todo.length} (${Math.round((Date.now() - t0) / 1000)}s) ${new Date().toISOString()}`);
    }
  }));
  console.log('[uaprobe] 수집 완료');
}

// ---------- 분석 ----------
function wilson(k, n, z = 1.96) {
  if (!n) return null;
  const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
  return [+(c - h).toFixed(3), +(c + h).toFixed(3)];
}
const rate = (k, n) => ({ n, k, rate: n ? +(k / n).toFixed(3) : null, ci95: wilson(k, n) });
const NAVER = /(^|\.)(naver\.com|naver\.net|nate\.com|daum\.net|kakao\.com)$/;

function declared(probe, bot) {
  const r = probe.robots;
  if (r.found) return r.crawlers[bot] === 'closed' ? 'block' : 'allow';   // partial(경로 일부만 금지)은 허용으로 본다
  if (r.status >= 400 && r.status < 500 && r.status !== 429) return 'allow'; // robots.txt 없음(RFC 9309: 4xx=제한 없음)
  return null; // 읽지 못함(403/429/연결실패/HTML 응답) → 교차표 제외
}
function analyze() {
  const done = loadDone();
  const top = JSON.parse(fs.readFileSync(path.join(DERIVED, 'stats.json'), 'utf8')).cited_sources.top100_domains;
  const answers = new Map(top.map((d) => [d.domain, d.answers]));
  const rows = [];
  for (const f of fs.readdirSync(PROBE)) {
    const p = JSON.parse(fs.readFileSync(path.join(PROBE, f), 'utf8'));
    const rec = done.get(p.host);
    if (rec) rows.push({ p, rec, domain: p.host, inTop: answers.has(p.host), w: answers.get(p.host) ?? 0 });
  }
  const sampled = rows.length;
  const baseCls = (x) => x.rec.r.baseline.cls;
  const cell = (d, a) => (d === 'allow' ? (a === 'allow' ? 'allow_allow' : 'allow_block') : a === 'allow' ? 'block_allow' : 'block_block');

  // 교차표: 봇×도메인 쌍. 실제 응답이 allow/block 로 판정된 쌍만. mode: 'all' | 'baseline_allowed'
  function crosstab(subset, bots, mode, weighted) {
    const c = { allow_allow: 0, allow_block: 0, block_allow: 0, block_block: 0 };
    let excluded_undetermined = 0, excluded_other = 0, excluded_no_decl = 0, excluded_baseline = 0;
    for (const x of subset) for (const b of bots) {
      const d = declared(x.p, b);
      if (!d) { excluded_no_decl++; continue; }
      const a = x.rec.r[b];
      if (a.cls === 'undetermined' || a.cls === 'skipped') { excluded_undetermined++; continue; }
      if (a.cls === 'other') { excluded_other++; continue; }
      if (mode === 'baseline_allowed' && baseCls(x) !== 'allow') { excluded_baseline++; continue; }
      c[cell(d, a.cls)] += weighted ? x.w : 1;
    }
    const n = c.allow_allow + c.allow_block + c.block_allow + c.block_block;
    const dAllow = c.allow_allow + c.allow_block, dBlock = c.block_allow + c.block_block;
    const out = { n, cells: c,
      declared_allow_actual_block: rate(c.allow_block, dAllow),
      declared_block_actual_allow: rate(c.block_allow, dBlock),
      agree: rate(c.allow_allow + c.block_block, n) };
    if (!weighted) out.excluded = { no_robots_declaration: excluded_no_decl, undetermined: excluded_undetermined, other_4xx: excluded_other, baseline_not_allowed: excluded_baseline };
    else for (const k of ['declared_allow_actual_block', 'declared_block_actual_allow', 'agree']) delete out[k].ci95;
    return out;
  }
  const tabs = (subset, weighted = false) => {
    const o = {};
    for (const mode of ['all', 'baseline_allowed']) {
      o[mode] = { pooled_3bots: crosstab(subset, BOTS, mode, weighted) };
      for (const b of BOTS) o[mode][b] = crosstab(subset, [b], mode, weighted);
    }
    return o;
  };

  // 도메인 수준 요약
  const bs = { allow: 0, block: 0, other: 0, undetermined: 0 };
  for (const x of rows) bs[baseCls(x)]++;
  const aiClsCount = {};
  for (const b of BOTS) { aiClsCount[b] = { allow: 0, block: 0, other: 0, undetermined: 0, skipped: 0 }; for (const x of rows) aiClsCount[b][x.rec.r[b].cls]++; }
  const stopped429 = rows.filter((x) => x.rec.stopped === '429').length;
  const respRates = {};
  for (const b of BOTS) { const n = rows.length; respRates[b] = { blocked: rate(aiClsCount[b].block, n), undetermined: rate(aiClsCount[b].undetermined + aiClsCount[b].skipped, n) }; }
  const anyUndet = rows.filter((x) => ORDER.some((k) => ['undetermined', 'skipped'].includes(x.rec.r[k].cls))).length;

  // ③ 기준 UA 와 AI UA 응답이 다른 도메인 (기준·해당 UA 모두 판정된 경우만)
  function diffShare(subset, weighted) {
    let n = 0, k = 0, kUaOnly = 0, kBaseBlockedAiAllowed = 0, status_diff = 0, w = 0, wk = 0;
    for (const x of subset) {
      const b0 = x.rec.r.baseline;
      if (['undetermined', 'skipped'].includes(b0.cls)) continue;
      const ais = BOTS.map((b) => x.rec.r[b]).filter((r) => !['undetermined', 'skipped'].includes(r.cls));
      if (!ais.length) continue;
      n++; w += x.w;
      const diff = ais.some((r) => r.cls !== b0.cls);
      if (diff) { k++; wk += x.w; }
      if (ais.some((r) => r.status !== b0.status)) status_diff++;
      if (b0.cls === 'allow' && ais.some((r) => r.cls === 'block')) kUaOnly++;
      if (b0.cls === 'block' && ais.some((r) => r.cls === 'allow')) kBaseBlockedAiAllowed++;
    }
    const o = { class_differs_any_ai_ua: rate(k, n), status_code_differs_any_ai_ua: rate(status_diff, n),
      baseline_allowed_but_some_ai_ua_blocked: rate(kUaOnly, n), baseline_blocked_but_some_ai_ua_allowed: rate(kBaseBlockedAiAllowed, n) };
    if (weighted) return { weighted_share_class_differs: w ? +(wk / w).toFixed(3) : null, answers_total: w };
    return o;
  }
  const topRows = rows.filter((x) => x.inTop), naverEx = topRows.filter((x) => !NAVER.test(x.domain));
  const anyDecl = (x, d) => BOTS.some((b) => declared(x.p, b) === d);

  const ua_probe = {
    note: '선언(robots.txt) vs 실제(AI UA 홈 요청 응답). 단일 위치(한국 내 가정용 PC)·단일 시점·UA만 바꾼 요청(IP는 그대로). 응답 헤더·본문 미저장. 도메인별 결과는 ua-probe.json(도메인·분류·상태코드만).',
    method: {
      measured_on: new Date().toISOString().slice(0, 10),
      uas: '기준=일반 Chrome UA, GPTBot/1.2·ClaudeBot/1.0·PerplexityBot/1.0 공식 UA 문자열. 모두 뒤에 " GenRankCheck-Simulation (+https://ai-readable-site-check.vercel.app/about#ua-simulation)" 접미를 붙여 시뮬레이션임을 밝힘.',
      requests: '도메인 홈 GET, UA당 1회(도메인당 4회, 리다이렉트 홉 별도), 리다이렉트 ≤3회·http/https만·사설 IP 중단, 타임아웃 8초, 동시 4개, 도메인 내 요청 간 2초, 429 시 해당 도메인 중단, 본문 미읽음.',
      classes: 'allow=2xx/3xx, block=401/403/429/451/5xx, undetermined=타임아웃·연결실패·DNS 실패·사설 IP 리다이렉트, other=그 외 4xx(예: 400/404; 교차표에서 제외하되 개수 보고).',
      declaration: '선언 금지=해당 봇(없으면 *) 그룹이 Disallow: / (partial=일부 경로만 금지는 허용으로 취급). robots.txt 404/410 등 4xx=허용. robots.txt를 못 읽은 도메인(403/429/연결실패/HTML 응답)은 교차표에서 제외.',
      cross_modes: 'all=판정된 모든 쌍, baseline_allowed=기준 UA가 허용(2xx/3xx)인 도메인만(전면 차단 WAF 때문이 아니라 UA 때문일 가능성이 큰 쌍). 쌍은 봇×도메인이라 같은 도메인의 3개 봇은 독립이 아님(CI는 참고).',
      sample_frame: 'data/raw/probe 에서 직접 확인이 가능했던(reachable) 도메인. robots.txt 확인 단계에서 전부 실패한 도메인은 제외.',
    },
    sample: { domains_probed: sampled, top100_in_sample: topRows.length, stopped_429: stopped429, domains_with_any_undetermined: anyUndet },
    baseline_response: Object.fromEntries(Object.entries(bs).map(([k, v]) => [k, rate(v, sampled)])),
    ai_ua_response_counts: aiClsCount,
    ai_ua_response_rates: respRates,
    crosstab_all_sample: tabs(rows),
    crosstab_top100_unweighted: tabs(topRows),
    crosstab_top100_weighted_by_answers: tabs(topRows, true),
    crosstab_top100_weighted_excluding_naver_family: tabs(naverEx, true),
    baseline_vs_ai_differs: { all_sample: diffShare(rows, false), top100: diffShare(topRows, false), top100_weighted: diffShare(topRows, true) },
    domain_level_any_of_3_bots: {
      declared_block_any: rate(rows.filter((x) => anyDecl(x, 'block')).length, rows.filter((x) => BOTS.every((b) => declared(x.p, b))).length),
    },
    reference_hasdata: 'HasData(벤더, 2026-10-26 갱신)는 GPTBot UA로 robots 금지 592곳 중 234곳(39.5%)이 200을 돌려줬다고 보고. 표본·방법(UA 접미 여부, IP, 도메인 선정)이 달라 직접 비교 불가 — 참고용.',
    limitations: [
      '단일 위치·단일 시점: 한 곳(가정용 IP)에서 한 번 측정. 지역·시간에 따라 응답이 달라질 수 있음.',
      'UA만 바꾼 요청: 많은 WAF·봇 관리는 UA가 아니라 IP 대역·역DNS(공식 봇 IP 검증)·TLS/행동 지문으로 판정하므로, 진짜 GPTBot/ClaudeBot/PerplexityBot의 실제 응답과 다를 수 있음(UA만 위장하면 오히려 막히는 사이트도, 진짜 봇은 통과시키는 사이트도 있음).',
      '홈페이지(/) 한 경로만 확인: 하위 경로·API·기사 페이지의 정책은 다를 수 있음.',
      '판정 불가(타임아웃·연결실패)와 기타 4xx는 교차표에서 제외 — 비율은 판정된 쌍 기준이며 제외 건수는 excluded 에 표기.',
      'HTTP 200이어도 챌린지 페이지·빈 본문·로그인 벽일 수 있음(본문은 읽지 않음) → 허용 판정은 하한이 아닌 상한에 가까운 낙관적 값.',
      '표본은 GenRank에 웹사이트가 저장된 브랜드와 인용 상위 도메인으로 쏠려 있어 웹 전체로 일반화할 수 없음.',
    ],
  };

  // 산출 파일: 도메인·분류·상태코드만
  const domains = rows.map((x) => ({ domain: x.domain, ...Object.fromEntries(ORDER.map((k) => [k, { class: x.rec.r[k].cls, status: x.rec.r[k].status }])) }))
    .sort((a, b) => a.domain.localeCompare(b.domain));
  fs.writeFileSync(path.join(DERIVED, 'ua-probe.json'), JSON.stringify({ generated_at: new Date().toISOString(), ua_suffix: SUFFIX.trim(), domains }, null, 1));
  const sp = path.join(DERIVED, 'stats.json');
  const st = JSON.parse(fs.readFileSync(sp, 'utf8'));
  st.ua_probe = ua_probe; // 기존 필드는 그대로 두고 추가만
  fs.writeFileSync(sp, JSON.stringify(st, null, 2));
  console.log(JSON.stringify({
    sampled, baseline: bs, ai: aiClsCount, stopped429,
    all_baseline_allowed_pooled: ua_probe.crosstab_all_sample.baseline_allowed.pooled_3bots,
    all_all_pooled: ua_probe.crosstab_all_sample.all.pooled_3bots,
    top100_unw: ua_probe.crosstab_top100_unweighted.baseline_allowed.pooled_3bots,
    top100_w: ua_probe.crosstab_top100_weighted_by_answers.baseline_allowed.pooled_3bots,
    diff: ua_probe.baseline_vs_ai_differs,
  }, null, 1));
}

const mode = process.argv[2];
if (mode === 'run') await run();
else if (mode === 'analyze') analyze();
else console.log('usage: node scripts/uaprobe.mjs run|analyze');
