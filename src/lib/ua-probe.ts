// UA별 실제 응답 실측("선언 vs 실제"): 같은 도메인의 홈페이지('/')를 일반 브라우저 UA(기준)와 AI 봇 UA 4종으로 각 1회씩 GET 해
// 상태 코드만 본다(본문은 받지 않고 버린다). robots.txt 가 선언한 것과 서버가 실제로 돌려주는 응답이 어긋나는 곳을 찾는다.
//
// 정직한 표기: 모든 요청의 UA 끝에 `GenRankCheck-Simulation (+배포주소/about#ua-simulation)` 을 붙인다. 이 점검은 AI 봇을
// '시뮬레이션'하는 것이며 실제 OpenAI·Anthropic·Perplexity 의 요청이 아니다. 호출 제한(도메인당·전체)과 24시간 캐시를 둔다.
import { allow } from "./rate-limit.ts";
import { safeGet, type FetchResult, type SafeGetOptions } from "./safe-fetch.ts";
import type { CrawlerState } from "./types.ts";

export const PROBE_TIMEOUT_MS = 6_000;

export interface ProbeAgent { token: string; label: string; ua: string }
// UA 문자열: GPTBot·OAI-SearchBot 은 OpenAI 문서(developers.openai.com/api/docs/bots), PerplexityBot 은 Perplexity 문서(docs.perplexity.ai/guides/bots)에
// 적힌 형식 그대로다(문서의 버전은 바뀔 수 있다). ClaudeBot 은 Anthropic 이 전체 문자열을 문서화하지 않아 서버 로그에서 흔히 관측되는 형식을 쓴다.
// 기준은 일반 브라우저.
export const PROBE_AGENTS: ProbeAgent[] = [
  { token: "browser", label: "일반 브라우저(기준)", ua: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36" },
  { token: "gptbot", label: "GPTBot", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.4; +https://openai.com/gptbot" },
  { token: "claudebot", label: "ClaudeBot", ua: "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)" },
  { token: "oai-searchbot", label: "OAI-SearchBot", ua: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot" },
  { token: "perplexitybot", label: "PerplexityBot", ua: "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)" },
];

export const simUa = (a: ProbeAgent, site: string) => `${a.ua} GenRankCheck-Simulation (+${site}/about#ua-simulation)`;

export type ProbeKind = "allowed" | "blocked" | "unknown";
export interface ProbeResult { status: number | null; kind: ProbeKind; error?: string }

/** 응답 코드 → 허용 / 차단(또는 챌린지) / 판정 불가. 403·401·451 은 차단·챌린지, 429·5xx·시간 초과·404 는 판정 불가. */
export function classifyStatus(status: number | null, error?: string): ProbeKind {
  if (status === null) return "unknown";
  if (status >= 200 && status < 400) return "allowed";
  if (status === 401 || status === 403 || status === 451) return "blocked";
  void error;
  return "unknown";
}

export interface ProbeRow {
  token: string;
  label: string;
  declared: CrawlerState | null; // robots.txt 가 선언한 것(없으면 null)
  actual: ProbeResult;
  /** 선언과 실제가 어긋나는 경우의 한 줄 설명(없으면 null) */
  mismatch: string | null;
}
export interface ProbeSummary {
  state: "done" | "skipped" | "rate_limited";
  at?: string;
  baseline?: ProbeResult;
  rows: ProbeRow[];
  note?: string;
}

/** 선언(robots) 대 실제(응답) 비교. 기준 응답(일반 브라우저)이 허용이 아니면 비교하지 않는다. */
export function compareDeclared(declared: CrawlerState | null, actual: ProbeResult, baseline: ProbeResult): string | null {
  if (declared === null || baseline.kind !== "allowed") return null;
  if ((declared === "open" || declared === "partial") && actual.kind === "blocked") return `robots.txt 는 허용인데 서버는 ${actual.status}로 막음`;
  if (declared === "closed" && actual.kind === "allowed") return `robots.txt 는 금지인데 서버는 ${actual.status}로 응답함(robots.txt 는 요청일 뿐 서버가 막는 것은 아님)`;
  return null;
}

type Getter = (host: string, path: string, o: SafeGetOptions) => Promise<FetchResult>;
const memo = new Map<string, { at: number; rows: { token: string; res: ProbeResult }[] }>();
const DAY = 86_400_000;

/** 5회(브라우저 1 + 봇 4) 병렬 실측. 도메인당 3회/분·전체 30회/분 제한, 24시간 캐시. */
export async function probeAgents(host: string, site: string, declared: Record<string, CrawlerState | null>, get: Getter = safeGet, now = Date.now()): Promise<ProbeSummary> {
  let hit = memo.get(host);
  if (!hit || now - hit.at > DAY) {
    if (!allow(`probe:${host}`, 3) || !allow("probe:all", 30)) return { state: "rate_limited", rows: [], note: "요청이 많아 UA 실측을 건너뛰었습니다. 잠시 뒤 다시 점검해 주세요." };
    const rows = await Promise.all(
      PROBE_AGENTS.map(async (a) => {
        const r = await get(host, "/", { userAgent: simUa(a, site), headersOnly: true, totalMs: PROBE_TIMEOUT_MS });
        return { token: a.token, res: { status: r.status, kind: classifyStatus(r.status, r.error), error: r.error } as ProbeResult };
      }),
    );
    hit = { at: now, rows };
    memo.set(host, hit);
    if (memo.size > 300) memo.delete(memo.keys().next().value as string);
  }
  const baseline = hit.rows.find((r) => r.token === "browser")!.res;
  const out: ProbeRow[] = PROBE_AGENTS.filter((a) => a.token !== "browser").map((a) => {
    const actual = hit!.rows.find((r) => r.token === a.token)!.res;
    const d = declared[a.token] ?? null;
    return { token: a.token, label: a.label, declared: d, actual, mismatch: compareDeclared(d, actual, baseline) };
  });
  const note = baseline.kind !== "allowed" ? "기준(일반 브라우저) 응답이 허용이 아니라서 봇과의 차이를 비교하지 않았습니다." : undefined;
  return { state: "done", at: new Date(hit.at).toISOString(), baseline, rows: out, note };
}

export function resetProbeMemo() { memo.clear(); }
