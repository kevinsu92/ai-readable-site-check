import fs from "node:fs";
import { tidyDeep } from "./prose.ts";
import path from "node:path";
import sample from "../data/sample.json" with { type: "json" };
import type { Brand, Category, Dataset } from "./types.ts";
import { crawlerStateOf, readiness, robotsState } from "./readiness.ts";

// 저장본(주 1회 수집·분석) 읽기. 서버 컴포넌트에서만 실행된다. GenRank API 를 직접 읽는 코드는 live.ts·genrank-api.ts 이고,
// 거기서 실패하면 이 저장본으로 되돌아간다.
// 우선순위: data/derived/dataset.json → src/data/sample.json(가상 샘플)
let cache: Dataset | null = null;

export function getDataset(): Dataset {
  if (cache) return cache;
  const p = path.join(process.cwd(), "data", "derived", "dataset.json");
  if (fs.existsSync(p)) {
    cache = JSON.parse(fs.readFileSync(p, "utf8")) as Dataset;
  } else {
    cache = sample as unknown as Dataset;
  }
  // 변환 규칙: 읽지 못하거나 없으면 crawlers={} 로 온다 → null. 구분은 reading.robots_state
  for (const b of cache.brands) {
    const r = b.reading;
    if (r && r.crawlers && Object.keys(r.crawlers).length === 0) r.crawlers = null;
  }
  return cache;
}

// 순위 0건 카테고리는 목록·정적 경로·sitemap 모두에서 뺀다(빈 페이지 방지).
export const getCategories = (): Category[] => getDataset().categories.filter((c) => c.rankings.length > 0);
export const getCategory = (key: string) => getCategories().find((c) => c.key === key);
export const getBrands = (): Brand[] => getDataset().brands;
export const getBrand = (slug: string) => getBrands().find((b) => b.slug === slug);
const byId = () => new Map(getBrands().map((b) => [b.id, b]));
export const brandById = (id: string) => byId().get(id);

export function categoryRows(key: string) {
  const c = getCategory(key);
  if (!c) return [];
  const m = byId();
  return c.rankings
    .map((r) => ({ ...r, brand: m.get(r.id) }))
    .filter((r): r is typeof r & { brand: Brand } => !!r.brand)
    .map((r) => ({ ...r, ready: readiness(r.brand.reading) }));
}

/** 카테고리별 요약: 상위 1/3 vs 하위 1/3 의 평균 준비도 (측정된 브랜드만) */
export function categorySummary(key: string, rowsIn?: ReturnType<typeof categoryRows>) {
  const rows = rowsIn ?? categoryRows(key);
  const measured = rows.filter((r) => r.ready !== null);
  const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null);
  const third = Math.max(1, Math.floor(measured.length / 3));
  return {
    rows: rows.length,
    measured: measured.length,
    topAvg: avg(measured.slice(0, third).map((r) => r.ready as number)),
    bottomAvg: avg(measured.slice(-third).map((r) => r.ready as number)),
    llms: measured.filter((r) => r.brand.reading?.llms_txt).length,
  };
}

export function overallStats() {
  const brands = getBrands();
  const measured = brands.filter((b) => b.reading);
  const open = measured.filter((b) => readiness(b.reading)! >= 80).length;
  return {
    brands: brands.length,
    measured: measured.length,
    openShare: measured.length ? Math.round((open / measured.length) * 100) : null,
    llmsShare: measured.length
      ? Math.round((measured.filter((b) => b.reading!.llms_txt).length / measured.length) * 100)
      : null,
  };
}

const bare = (h: string) => h.toLowerCase().replace(/^www\./, "");
/** 점검한 도메인이 GenRank 데이터의 브랜드 사이트와 같으면 그 브랜드를 돌려준다 */
export function findBrandByHost(host: string): Brand | undefined {
  const h = bare(host);
  return getBrands().find((b) => b.host && (bare(b.host) === h || h.endsWith("." + bare(b.host))));
}

import { statsFindings, type ShownFinding } from "./stats.ts";
/** dataset.findings(있으면 우선) → 없으면 stats.json 으로 조립. 표본·신뢰구간·측정일을 basis 로 함께 돌려준다. */
export function getFindings(): ShownFinding[] {
  const f = tidyDeep(getDataset().findings ?? []);
  if (!f.length) return statsFindings();
  return f.map((x) => ({
    id: x.id, value: x.value, label: x.label, detail: x.detail,
    basis: [x.n !== undefined ? `n=${x.n}` : "", x.ci95 ? `95% 신뢰구간 ${Math.round(x.ci95[0] * 100)}~${Math.round(x.ci95[1] * 100)}%` : "", x.measured ? `측정 ${x.measured}` : "", x.limit ?? ""].filter(Boolean).join(", "),
  }));
}

/** 모든 측정 브랜드를 (카테고리 내 최고 순위, 도장) 점으로 — /categories 차트용 */
export function allPoints() {
  return getBrands()
    .filter((b) => b.reading && b.categories.length)
    .map((b) => ({ rank: Math.min(...b.categories.map((c) => c.rank)), name: b.name, reading: b.reading! }));
}

/** 표본이 작은 카테고리(브랜드 3개 미만)는 얇은 페이지 — noindex 하고 sitemap 에서 뺀다 */
export const THIN_MIN = 3;
export const isThinCategory = (key: string) => (getCategory(key)?.rankings.length ?? 0) < THIN_MIN;

/** 크롤러별 집계: GenRank reading 이 있는 브랜드만 */
export function crawlerTable(tokens: string[]) {
  // 판독 불가(unreadable)는 제외, robots.txt 가 없는 사이트(none)는 AI 전부 허용으로 센다
  const measured = getBrands().filter((b) => b.reading && robotsState(b.reading) !== "unreadable");
  return tokens.map((t) => {
    const c = { open: 0, partial: 0, closed: 0, unknown: 0 };
    for (const b of measured) {
      const st = crawlerStateOf(b.reading, t);
      if (!st) c.unknown++;
      else c[st]++;
    }
    return { token: t, n: measured.length, ...c };
  });
}
