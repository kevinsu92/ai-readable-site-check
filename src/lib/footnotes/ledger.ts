// 장부의 행과 홈 쪽지의 값. 전부 footnotes.json 에서 계산한다.
import { excludedReason, familyOf, FAMILIES, type Family } from "./doors.ts";
import type { Footnote, Footnotes } from "./summary.ts";

export const FAMILY_IDS = Object.keys(FAMILIES) as Family[];
export type CellState = "shut_cited" | "open_cited" | "shut" | "open" | "unknown" | "excluded";
export const CELL_TEXT: Record<CellState, string> = { shut_cited: "막았는데 실림", open_cited: "열려 있고 실림", shut: "막음", open: "열림", unknown: "확인 못 함", excluded: "명부에서 뺌" };

export interface LedgerRow {
  key: string; domain: string; path: string; robotsUrl: string; cells: Record<Family, CellState>;
  cited: string[]; slug: string; question: string; url?: string; rule?: string; blockedBots?: string[]; readAt?: string;
}
const nameOf: Record<Family, string> = { claude: "Claude", gpt: "GPT", google: "구글", naver: "네이버" };

function pathOf(url: string) {
  const u = new URL(url);
  let p = u.pathname + u.search;
  try { p = decodeURI(p); } catch { /* 깨진 인코딩은 그대로 둔다 */ }
  return p.length > 60 ? `${p.slice(0, 59)}…` : p;
}

/** 막았는데 실린 페이지가 앞에(쪽마다 한 행), 그 뒤에 나머지 사이트(첫 화면 기준 한 행). */
export function ledger(d: Footnotes): LedgerRow[] {
  // 사이트나 쪽이 처음 나온 질문. 장부의 줄에서 GenRank.com 원문으로 간다.
  const first = new Map<string, { slug: string; question: string }>();
  const pages = new Map<string, { f: Footnote; by: Set<Family> }>();
  const sites = new Map<string, Set<Family>>();
  for (const s of d.sheets) for (const a of s.answers) for (const f of a.footnotes) {
    const family = familyOf(a.modelId);
    if (!family || f.door === "excluded") continue;
    for (const k of [f.url, f.domain]) if (!first.has(k)) first.set(k, { slug: s.slug, question: s.text });
    (sites.get(f.domain) ?? sites.set(f.domain, new Set()).get(f.domain)!).add(family);
    if (f.door !== "shut_but_cited") continue;
    const p = pages.get(f.url) ?? pages.set(f.url, { f, by: new Set() }).get(f.url)!;
    p.by.add(family);
    // 근거 줄은 실제로 막힌 채 실은 AI 기준
    p.f = f;
  }
  const cellsFor = (domain: string, doors: Record<Family, "shut" | "open" | "unknown">, by: Set<Family>) =>
    Object.fromEntries(FAMILY_IDS.map((x) => [x, excludedReason(domain, x) ? "excluded" : by.has(x) && doors[x] !== "unknown" ? `${doors[x]}_cited` : doors[x]])) as Record<Family, CellState>;
  const cited = (by: Set<Family>) => FAMILY_IDS.filter((x) => by.has(x)).map((x) => nameOf[x]);
  const shutRows = [...pages.values()].map(({ f, by }): LedgerRow => ({
    key: f.url, url: f.url, ...first.get(f.url)!, domain: f.domain, path: pathOf(f.url), robotsUrl: f.robotsUrl ?? d.hosts[f.domain].robotsUrl,
    cells: cellsFor(f.domain, f.doors!, by), cited: cited(by), rule: f.rule, blockedBots: f.blockedBots, readAt: f.robotsReadAt,
  })).sort((a, b) => b.cited.length - a.cited.length || a.domain.localeCompare(b.domain));
  const withShut = new Set(shutRows.map((r) => r.domain));
  const rest = [...sites].filter(([domain]) => !withShut.has(domain)).map(([domain, by]): LedgerRow => ({
    key: domain, ...first.get(domain)!, domain, path: "첫 화면 기준", robotsUrl: d.hosts[domain].robotsUrl,
    // 각주 주소의 판정이 아니라 첫 화면 판정이라 '실림' 도장은 찍지 않고, 첫 화면이 열린 곳의 인용만 표시한다.
    cells: cellsFor(domain, d.hosts[domain].root, new Set([...by].filter((x) => d.hosts[domain].root[x] === "open"))),
    cited: cited(by),
  })).sort((a, b) => a.domain.localeCompare(b.domain));
  return [...shutRows, ...rest];
}

// 홈에는 사이트 이름을 쓰지 않는다. 사람이 robots.txt 를 확인한 사례의 업종만 적는다.
const HOME_CASES: [domain: string, label: string][] = [
  ["kakaobank.com", "어느 은행의 상품 안내 페이지"],
  ["portal.kfb.or.kr", "어느 금융 정보 포털의 페이지"],
  ["tvn.cjenm.com", "어느 방송사의 프로그램 페이지"],
];
export interface HomeCase { slug: string; label: string; who: string; categoryKey: string; categoryName: string; rule: string; allowed: string[] }
export function homeCase(d: Footnotes): HomeCase | null {
  for (const [domain, label] of HOME_CASES) for (const s of d.sheets) for (const a of s.answers) {
    const f = a.footnotes.find((x) => x.domain === domain && x.door === "shut_but_cited" && x.rule);
    if (f) return { slug: s.slug, label, who: nameOf[familyOf(a.modelId)!], categoryKey: s.categoryKey, categoryName: s.categoryName, rule: f.rule!, allowed: f.namedAllowed ?? [] };
  }
  return null;
}
