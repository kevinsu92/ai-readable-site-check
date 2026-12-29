#!/usr/bin/env node
// 파생 통계 산출: data/raw/** → data/derived/{stats.json,dataset.json}
// 앱에는 파생 통계와 '표본에 든 브랜드'의 최소 필드만 내보낸다(원본 대량 재배포 금지).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW = path.join(ROOT, 'data', 'raw');
const OUT = path.join(ROOT, 'data', 'derived');
fs.mkdirSync(OUT, { recursive: true });
const rj = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const CORE = ['gptbot', 'claudebot', 'google-extended', 'perplexitybot']; // 핵심 AI 크롤러 4종
const SAMPLE_MIN = 5;

// ---- 로드 ----
const rankings = {}; // cat -> json
for (const f of fs.readdirSync(path.join(RAW, 'rankings'))) rankings[f.replace('.json', '')] = rj(path.join(RAW, 'rankings', f));
const catMeta = Object.fromEntries(rj(path.join(RAW, 'categories.json')).categories.map((c) => [c.key, c]));
const rankOf = new Map(); // id -> [{cat, rank, score, previous_rank, total}]
for (const [cat, j] of Object.entries(rankings))
  for (const x of j.rankings) {
    if (!rankOf.has(x.id)) rankOf.set(x.id, []);
    rankOf.get(x.id).push({ key: cat, rank: x.rank, score: x.score, previous_rank: x.previous_rank ?? null, total: j.total });
  }
const probeOf = (h) => { const p = path.join(RAW, 'probe', `${h}.json`); return fs.existsSync(p) ? rj(p) : null; };

const brands = []; let overviews = 0, noSite = 0, errors = 0;
for (const f of fs.readdirSync(path.join(RAW, 'overview'))) {
  const j = rj(path.join(RAW, 'overview', f));
  if (j._error) { errors++; continue; }
  overviews++;
  const e = j.entity;
  if (!e?.site?.host) { noSite++; continue; }
  const cats = rankOf.get(e.id) ?? [];
  if (!cats.length) continue;
  const best = cats.reduce((a, b) => (b.rank < a.rank ? b : a));
  brands.push({ id: e.id, slug: e.slug, name: e.name, type: e.type, host: e.site.host, cited_answers: e.site.cited_answers,
    reading: e.site.reading ?? null, probe: probeOf(e.site.host), cats, best });
}

// ---- 지표 ----
const wilson = (k, n) => {
  if (!n) return [null, null];
  const z = 1.96, p = k / n, d = 1 + z * z / n;
  const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)].map((x) => +x.toFixed(3));
};
const rate = (arr, pred) => { const n = arr.length, k = arr.filter(pred).length; return { n, k, rate: n ? +(k / n).toFixed(3) : null, ci95: wilson(k, n) }; };
const pr = (b) => b.probe && b.probe.reachable && b.probe.robots; // 직접 확인 가능한 robots 결과
const probed = (b) => b.probe?.reachable;
const robotsFound = (b) => pr(b)?.found === true;
const anyCoreClosed = (b) => robotsFound(b) && CORE.some((t) => b.probe.robots.crawlers[t] === 'closed');
const allCoreOpen = (b) => robotsFound(b) && CORE.every((t) => b.probe.robots.crawlers[t] === 'open');
const metrics = (arr) => {
  const P = arr.filter(probed);
  return {
    brands: arr.length, probed: P.length,
    robots_txt_found: rate(P, robotsFound),
    any_core_ai_crawler_closed: rate(P, anyCoreClosed),
    gptbot_closed: rate(P.filter(robotsFound), (b) => b.probe.robots.crawlers.gptbot === 'closed'),
    claudebot_closed: rate(P.filter(robotsFound), (b) => b.probe.robots.crawlers.claudebot === 'closed'),
    google_extended_closed: rate(P.filter(robotsFound), (b) => b.probe.robots.crawlers['google-extended'] === 'closed'),
    all_core_ai_open: rate(P, allCoreOpen),
    llms_txt: rate(P.filter((b) => b.probe.llms_txt !== null), (b) => b.probe.llms_txt),
    sitemap_xml: rate(P.filter((b) => b.probe.sitemap_xml !== null), (b) => b.probe.sitemap_xml),
    genrank_bot_blocked_status: rate(arr.filter((b) => b.reading), (b) => b.reading.status >= 400 || b.reading.status === 0),
  };
};
const band = (r) => (r <= 10 ? '1-10위' : r <= 30 ? '11-30위' : '31-100위');
const bands = ['1-10위', '11-30위', '31-100위'];
const byBand = Object.fromEntries(bands.map((bd) => [bd, metrics(brands.filter((b) => band(b.best.rank) === bd))]));

// 순위 vs 차단: 최고 순위가 높은(1-10) 브랜드와 나머지 비교 순열검정(차이=차단율)
function permTest(a, b, pred, iters = 20000) {
  const A = a.filter(probed).filter(robotsFound), B = b.filter(probed).filter(robotsFound);
  if (A.length < 5 || B.length < 5) return null;
  const all = [...A, ...B].map((x) => (pred(x) ? 1 : 0));
  const obs = A.filter(pred).length / A.length - B.filter(pred).length / B.length;
  let s = 1234567; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  let ge = 0;
  for (let i = 0; i < iters; i++) {
    for (let j = all.length - 1; j > 0; j--) { const k = Math.floor(rnd() * (j + 1)); [all[j], all[k]] = [all[k], all[j]]; }
    const ka = all.slice(0, A.length).reduce((x, y) => x + y, 0), kb = all.slice(A.length).reduce((x, y) => x + y, 0);
    if (Math.abs(ka / A.length - kb / B.length) >= Math.abs(obs) - 1e-12) ge++;
  }
  return { n_a: A.length, n_b: B.length, diff: +obs.toFixed(3), p_two_sided: +(ge / iters).toFixed(4) };
}
const top = brands.filter((b) => b.best.rank <= 10), rest = brands.filter((b) => b.best.rank > 10);
const tests = {
  top10_vs_rest_any_core_closed: permTest(top, rest, anyCoreClosed),
  top30_vs_rest_any_core_closed: permTest(brands.filter((b) => b.best.rank <= 30), brands.filter((b) => b.best.rank > 30), anyCoreClosed),
  top10_vs_rest_llms: null,
};
// 순위(최고 순위)와 llms/sitemap 보유의 단순 비교
const lt = (pred, key) => { const has = (b) => probed(b) && b.probe[key] !== null; const A = top.filter(has), B = rest.filter(has); return { top10: rate(A, pred), rest: rate(B, pred) }; };
tests.top10_vs_rest_llms_txt = lt((b) => b.probe.llms_txt, 'llms_txt');
tests.top10_vs_rest_sitemap = lt((b) => b.probe.sitemap_xml, 'sitemap_xml');

// 카테고리별(각 카테고리 내 등장 브랜드)
const byCat = Object.entries(rankings).map(([key]) => {
  const arr = brands.filter((b) => b.cats.some((c) => c.key === key));
  return { key, name: catMeta[key]?.name_ko ?? key, ...metrics(arr) };
}).filter((c) => c.probed >= SAMPLE_MIN).sort((a, b) => (b.any_core_ai_crawler_closed.rate ?? 0) - (a.any_core_ai_crawler_closed.rate ?? 0));

// 상위인데 문 닫은 브랜드: 카테고리 내 1-10위이며 핵심 AI 크롤러 중 하나 이상 closed
const closedTop = [];
for (const b of brands)
  for (const c of b.cats)
    if (c.rank <= 10 && anyCoreClosed(b)) {
      closedTop.push({ name: b.name, host: b.host, category: catMeta[c.key]?.name_ko ?? c.key, category_key: c.key, rank: c.rank,
        closed: CORE.filter((t) => b.probe.robots.crawlers[t] === 'closed') });
      break; // 브랜드당 한 줄(최고 순위 카테고리가 아니라 첫 매칭)
    }
for (const b of brands) {
  if (!(b.reading && (b.reading.status >= 400 || b.reading.status === 0))) continue;
  if (closedTop.some((x) => x.host === b.host)) continue;
  const c = b.cats.filter((x) => x.rank <= 10).sort((p, q) => p.rank - q.rank)[0];
  if (c) closedTop.push({ name: b.name, host: b.host, category: catMeta[c.key]?.name_ko ?? c.key, category_key: c.key, rank: c.rank, closed: [], reason: `서버가 GenRank 수집봇에 응답 거부(status ${b.reading.status || '연결실패'})` });
}
closedTop.sort((a, b) => a.rank - b.rank);

// 접근 차단형(서버가 GenRankBot에 403/429): robots와 별개의 닫힘
const serverBlocked = brands.filter((b) => b.reading && (b.reading.status >= 400 || b.reading.status === 0))
  .map((b) => ({ name: b.name, host: b.host, status: b.reading.status, best_rank: b.best.rank })).sort((a, b) => a.best_rank - b.best_rank);

// 교차 검증: GenRank reading vs 직접 확인
const both = brands.filter((b) => b.reading && b.probe?.reachable);
const cv = { n_both: both.length, robots_found_mismatch: 0, llms_txt_mismatch: 0, sitemap_mismatch: 0, crawler_state_compared: 0, closed_vs_notclosed_mismatch: 0, open_vs_partial_definition_diff: 0, genrank_unreadable_or_blocked: 0 };
for (const b of both) {
  const gr = b.reading;
  if (gr.robots !== 'found') { cv.genrank_unreadable_or_blocked++; }
  if ((gr.robots === 'found') !== robotsFound(b) && gr.robots !== 'unreadable') cv.robots_found_mismatch++;
  if (gr.status === 200) {
    if (b.probe.llms_txt !== null && gr.llms_txt !== b.probe.llms_txt) cv.llms_txt_mismatch++;
    if (b.probe.sitemap_xml !== null && gr.sitemap !== b.probe.sitemap_xml) cv.sitemap_mismatch++;
  }
  if (gr.robots === 'found' && gr.crawlers && robotsFound(b))
    for (const t of CORE) if (gr.crawlers[t]) { cv.crawler_state_compared++; const x = gr.crawlers[t], y = b.probe.robots.crawlers[t]; if ((x === 'closed') !== (y === 'closed')) cv.closed_vs_notclosed_mismatch++; else if (x !== y) cv.open_vs_partial_definition_diff++; }
}

const reads = brands.filter((b) => b.reading).map((b) => b.reading.read_at).sort();
const wk = Object.values(rankings)[0];
const probedDates = brands.filter((b) => b.probe).map((b) => b.probe.probed_at).sort();

// ---- AI 인용 출처 도메인 분석 (인용 횟수 가중) ----
const SRCDIR = path.join(RAW, 'sources');
let sourceStats = null;
if (fs.existsSync(SRCDIR)) {
  const norm = (d) => String(d).toLowerCase().replace(/^www\./, '');
  const files = fs.readdirSync(SRCDIR).filter((f) => f.endsWith('.json'));
  const union = new Map(); // host -> {type, responses(all 기준, 없으면 null), files}
  const allF = files.includes('sources-all.json') ? rj(path.join(SRCDIR, 'sources-all.json')) : null;
  for (const f of files) for (const d of rj(path.join(SRCDIR, f)).domains ?? []) {
    const h = norm(d.domain); if (!union.has(h)) union.set(h, { host: h, type: d.type ?? null, responses: null });
  }
  const weighted = [];
  for (const d of allF?.domains ?? []) { const h = norm(d.domain); weighted.push({ host: h, type: d.type, responses: d.responses, probe: probeOf(h) }); }
  const mk = (arr, w) => {
    const P = arr.filter((x) => x.probe?.reachable);
    const robotsOk = P.filter((x) => x.probe.robots.found);
    const closed = (x) => CORE.some((t) => x.probe.robots.crawlers[t] === 'closed');
    const wsum = (xs) => xs.reduce((a, x) => a + (w ? x.responses : 1), 0);
    const share = (xs, pred) => { const tot = wsum(P); return tot ? +(wsum(xs.filter(pred)) / tot).toFixed(3) : null; };
    const blocked403 = (x) => !x.probe.robots.found && [401, 403, 429].includes(x.probe.robots.status);
    return {
      domains: arr.length, probed: P.length, robots_found: rate(P, (x) => x.probe.robots.found),
      any_core_ai_crawler_closed_of_robots_found: rate(robotsOk, closed),
      gptbot_closed: rate(robotsOk, (x) => x.probe.robots.crawlers.gptbot === 'closed'),
      claudebot_closed: rate(robotsOk, (x) => x.probe.robots.crawlers.claudebot === 'closed'),
      google_extended_closed: rate(robotsOk, (x) => x.probe.robots.crawlers['google-extended'] === 'closed'),
      perplexitybot_closed: rate(robotsOk, (x) => x.probe.robots.crawlers.perplexitybot === 'closed'),
      robots_403_429: rate(P, blocked403), llms_txt: rate(P.filter((x) => x.probe.llms_txt !== null), (x) => x.probe.llms_txt), sitemap_xml: rate(P.filter((x) => x.probe.sitemap_xml !== null), (x) => x.probe.sitemap_xml),
      ...(w ? { citation_weighted: {
        closed_core_share_of_probed: share(P, (x) => x.probe.robots.found && closed(x)),
        robots_403_429_share_of_probed: share(P, blocked403),
        llms_txt_share: share(P.filter((x) => x.probe.llms_txt !== null), (x) => x.probe.llms_txt), sitemap_share: share(P.filter((x) => x.probe.sitemap_xml !== null), (x) => x.probe.sitemap_xml) } } : {}),
    };
  };
  const byType = {};
  for (const x of weighted) (byType[x.type ?? 'other'] ??= []).push(x);
  const unionArr = [...union.values()].map((x) => ({ ...x, probe: probeOf(x.host) }));
  sourceStats = {
    note: 'sources-all(국내 질문 전체) 상위 100 도메인의 인용 응답 수(responses)로 가중. union은 national·regional·all·카테고리 인용 도메인 합집합(비가중).',
    top100_weighted: mk(weighted, true),
    union_unweighted: mk(unionArr, false),
    by_type_top100: Object.fromEntries(Object.entries(byType).map(([t, a]) => [t, { ...mk(a, true) }])),
    week_start: allF?.week_start ?? null,
    top100_domains: weighted.map((x) => {
      const pb = x.probe, rb = pb?.robots;
      const state = !pb?.reachable ? 'unreadable' : rb.found ? 'found' : rb.status === 404 ? 'none' : 'unreadable';
      const cs = state === 'found' ? CORE.map((t) => rb.crawlers[t]) : [];
      const scope = state === 'none' ? 'none' : state === 'unreadable' ? 'unknown'
        : cs.some((v) => v === 'closed') ? 'full' : cs.some((v) => v === 'partial') ? 'partial' : 'none';
      return { domain: x.host, answers: x.responses, type: x.type ?? null, robots_state: state,
        core_blocked: cs.filter((v) => v === 'closed').length, scope, checked_at: pb?.probed_at ?? null };
    }),
    scope_definition: "scope: full=핵심 AI 크롤러 4종(gptbot·claudebot·google-extended·perplexitybot) 중 하나 이상이 'Disallow: /'(루트 전체 차단, Allow: / 없음); partial=전체 차단은 없으나 4종 중 하나 이상에 특정 경로만 Disallow; none=robots.txt 없음(404) 또는 4종 모두 차단 없음; unknown=robots.txt를 읽지 못함(403/429/연결실패). core_blocked=4종 중 'full'로 막힌 수.",
    closed_core_share_excluding_naver: (() => {
      const FAM = /(^|\.)(naver\.com|naver\.net|nate\.com|daum\.net|kakao\.com)$/;
      const rows = weighted.filter((x) => !FAM.test(x.host) && x.probe?.reachable);
      const isClosed = (x) => x.probe.robots.found && CORE.some((t) => x.probe.robots.crawlers[t] === 'closed');
      const found = rows.filter((x) => x.probe.robots.found);
      const wTot = rows.reduce((a, x) => a + x.responses, 0), wCl = rows.filter(isClosed).reduce((a, x) => a + x.responses, 0);
      return {
        family_definition: '뺀 곳(서로 다른 회사의 국내 포털) = 호스트가 naver.com, naver.net, nate.com, daum.net, kakao.com 이거나 그 하위 도메인(blog/cafe/map/kin/product.shopping.naver.com 포함). tistory.com은 제외.',
        excluded_domains: weighted.filter((x) => FAM.test(x.host)).length,
        weighted: { share: wTot ? +(wCl / wTot).toFixed(3) : null, domains: rows.length, closed_domains: rows.filter(isClosed).length, answers_closed: wCl, answers_total: wTot },
        unweighted: rate(found, isClosed),
        method: '가중=sources-all(국내 질문 전체) 인용 응답 수(answers) 가중, 분모=직접 확인 가능한 도메인 전체(robots.txt 없음·읽기 실패 포함, 차단 아님으로 계산). 비가중=robots.txt가 확인된 도메인 중 핵심 4종 중 하나 이상 full 차단 비율(Wilson 95% CI). 단일 UA·단일 시점(2026-12-22 KST).',
      };
    })(),
    top_closed: weighted.filter((x) => x.probe?.robots?.found && CORE.some((t) => x.probe.robots.crawlers[t] === 'closed'))
      .sort((a, b) => b.responses - a.responses).slice(0, 15).map((x) => ({ host: x.host, type: x.type, responses: x.responses, closed: CORE.filter((t) => x.probe.robots.crawlers[t] === 'closed') })),
  };
}

const stats = {
  generated_at: new Date().toISOString(),
  source: 'GenRank.com (language=ko). robots/llms/sitemap는 공개 사이트 직접 GET 결과와 교차 검증',
  sample: { overviews_collected: overviews, without_website: noSite, api_errors: errors, brands_with_site: brands.length,
    probed_reachable: brands.filter(probed).length, with_genrank_reading: brands.filter((b) => b.reading).length,
    categories_collected: Object.keys(rankings).length, week_start: wk.week_start, methodology_version: wk.methodology_version,
    genrank_reading_measured: [reads[0]?.slice(0, 10), reads.at(-1)?.slice(0, 10)], direct_probe_dates: [probedDates[0]?.slice(0, 10), probedDates.at(-1)?.slice(0, 10)] },
  overall: metrics(brands), by_rank_band: byBand, tests, by_category: byCat,
  limitations: [
    '브랜드 표본은 GenRank가 웹사이트를 저장한 엔티티(조회 635개 중 약 26%)만 포함: 대형·공식 사이트가 있는 브랜드로 쏠림(선택 편향).',
    '상품명형 이름(숫자 포함·3어절 이상)을 제외하고 카테고리별 사이트 보유 적중률이 높은 후보를 먼저 호출해 카테고리·순위 표본이 균등 추출이 아님.',
    '카테고리는 브랜드 수 많은 리프 중 중분류당 최대 2개, 순위는 카테고리 상위 100위까지만 수집.',
    '순위 주 2026-12-20(메소돌로지 7.2) 단일 시점. GenRank reading은 월 1회 측정(2026-12-21), 직접 확인은 2026-12-22 KST 단일 시점.',
    'robots.txt 파싱은 User-agent 그룹과 Disallow/Allow 단순 규칙(와일드카드·경로 우선순위 미반영). closed=루트 전체 차단, partial=일부 경로 차단. GenRank의 open은 partial을 포함하므로 open/partial 불일치는 정의 차이.',
    '직접 확인은 단일 UA(GenRankReadinessResearch/1.0)·단일 시도: 서버 403/타임아웃은 확인불가로 처리, WAF가 UA별로 다르게 응답할 수 있음.',
    '인용 가중은 국내 질문 전체 인용 응답 수 기준 상위 100개 도메인, 네이버 계열이 가중치의 약 35%. 가중 비율의 신뢰구간은 산출하지 않음.',
    '순위 vs 크롤러 허용의 상관은 인과가 아님. 표본이 작아 구간이 넓음.',
  ],
  closed_but_top10: closedTop, cited_sources: sourceStats, server_blocked_genrankbot: serverBlocked, cross_validation: cv,
};
fs.writeFileSync(path.join(OUT, 'stats.json'), JSON.stringify(stats, null, 2));

// ---- dataset.json (src/lib/types.ts 계약) ----
// robots_state(추가 필드, 하위호환): found | none(robots.txt 없음=전부 허용) | unreadable(읽지 못함)
// 규칙: GenRank reading.robots 문자열 그대로. 서버 403/429/연결실패(status>=400 또는 0)면 'unreadable'.
//       단, 직접 확인에서 robots.txt가 404였으면 그 사이트엔 파일이 없는 것이므로 'none'.
const robotsState = (b) => {
  const r = b.reading; if (!r) return null;
  const direct404 = b.probe?.robots && b.probe.robots.found === false && b.probe.robots.status === 404;
  let st = r.robots === 'found' || r.robots === 'none' || r.robots === 'unreadable' ? r.robots : 'unreadable';
  if (r.status >= 400 || r.status === 0) st = 'unreadable';
  if (st !== 'found' && direct404) st = 'none';
  return st;
};
const toReading = (b) => { const r = b.reading; return r && ({ robots: r.robots === 'found', robots_state: robotsState(b), crawlers: r.crawlers ?? {}, sitemap: !!r.sitemap, llms_txt: !!r.llms_txt, https: !!r.https }); };
const outBrands = brands.map((b) => ({ id: b.id, slug: b.slug, name: b.name, host: b.host, reading: toReading(b),
  categories: b.cats.map((c) => ({ key: c.key, rank: c.rank, total: c.total, previous_rank: c.previous_rank })) }));
const ids = new Set(brands.map((b) => b.id));
const categories = Object.entries(rankings).map(([key, j]) => ({ key, name: catMeta[key]?.name_ko ?? key, total: j.total,
  rankings: j.rankings.filter((x) => ids.has(x.id)).map((x) => ({ id: x.id, rank: x.rank, score: x.score, previous_rank: x.previous_rank ?? null })) })).filter((c) => c.rankings.length > 0);
const fp = path.join(OUT, 'findings.json');
const findings = fs.existsSync(fp) ? rj(fp) : [];
const dataset = { meta: { week_start: wk.week_start, methodology_version: wk.methodology_version, language: 'ko', generated_at: stats.generated_at,
  reading_measured: `${reads[0]?.slice(0, 10)} ~ ${reads.at(-1)?.slice(0, 10)}`, sample: false }, categories, brands: outBrands, findings };
fs.writeFileSync(path.join(OUT, 'dataset.json'), JSON.stringify(dataset));
console.log(JSON.stringify({ sample: stats.sample, overall: stats.overall, by_rank_band: byBand, tests, cv, closedTop: closedTop.length, serverBlocked: serverBlocked.length }, null, 1));
