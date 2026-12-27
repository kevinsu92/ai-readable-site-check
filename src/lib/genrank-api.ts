// GenRank.com API v2 서버 클라이언트. 서버 코드(서버 컴포넌트·라우트 핸들러)에서만 import 한다.
//
// 호출 대상(모두 GET, `Authorization: Bearer`, `language=ko`):
//   /categories/{key}/rankings   → 카테고리 순위·측정 주          (getRankings)
//   /entities/search             → 도메인·이름으로 브랜드 찾기      (searchEntities)
//   /entities/{id}/overview      → 순위·인용 출처·함께 언급·추세    (getOverview)
//   /categories/{key}/citations  → 카테고리 인용 도메인             (getCitations)
//   /sources                     → 전체 인용 출처 통계              (getSources)
//   /runs                        → 최신 완료 측정 주                (getRuns)
//
// 키는 process.env.GENRANK_API_KEY 에서만 읽는다(NEXT_PUBLIC 금지). 키는 어떤 로그·오류 메시지·응답에도 넣지 않는다.
// 키가 없거나 호출이 실패하면 호출한 쪽이 저장본(data/derived)으로 되돌아가도록 ApiFail 을 돌려준다(throw 하지 않음).

export const BASE = "https://www.genrank.com/api/v2";
export const LANGUAGE = "ko";

/**
 * 갱신 주기(초). 페이지는 ISR(`export const revalidate`)과 fetch 의 `next.revalidate` 로 이 주기마다 다시 읽는다.
 * GenRank 순위는 주 1회(일요일 KST 시작) 바뀌므로 6시간이면 새 주 측정이 나온 뒤 늦어도 6시간 안에 반영된다.
 * 브랜드 overview 는 브랜드 수(수백)만큼 호출이 늘기 때문에 하루 1회로 늦춘다.
 */
export const REVALIDATE = { rankings: 21_600, runs: 21_600, sources: 21_600, overview: 86_400, search: 86_400 } as const;

const TIMEOUT_MS = 8_000;
const LOCAL_CALLS_PER_MINUTE = 20; // 이 서버 인스턴스에서 GenRank 로 보내는 호출 상한
const DEFAULT_QUOTA_FLOOR = 150; // 일 잔여가 이 값 아래로 내려가면 호출을 멈추고 저장본을 쓴다

export type FailReason = "no_key" | "build_phase" | "timeout" | "rate_limited" | "quota_low" | "not_found" | "unauthorized" | "unavailable" | "network";
export interface ApiFail { ok: false; reason: FailReason; status?: number; retryAfter?: number; message: string }
export interface ApiOk<T> { ok: true; data: T; fetchedAt: string; notModified: boolean }
export type ApiResult<T> = ApiOk<T> | ApiFail;

export interface Deps {
  fetch?: typeof fetch;
  env?: Record<string, string | undefined>;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

const state = {
  etags: new Map<string, { etag: string; body: unknown }>(),
  calls: [] as number[],
  quota: { remaining: undefined as number | undefined, limit: undefined as number | undefined, at: 0 },
};
export function resetApiState() {
  state.etags.clear();
  state.calls = [];
  state.quota = { remaining: undefined, limit: undefined, at: 0 };
}

const fail = (reason: FailReason, message: string, extra: Partial<ApiFail> = {}): ApiFail => ({ ok: false, reason, message, ...extra });

/** 화면에 그대로 쓸 수 있는 사람 말 */
export function describeFailure(f: ApiFail): string {
  switch (f.reason) {
    case "no_key": return "지금은 GenRank에 연결하지 않고 저장해 둔 값을 보여 드려요.";
    case "build_phase": return "아직 GenRank에서 새로 읽지 않은 값이에요. 첫 방문 때 새 값으로 바뀌어요.";
    case "timeout": return "GenRank 응답이 늦어 저장해 둔 값을 보여 드려요. 잠시 뒤 다시 시도해 주세요.";
    case "rate_limited": return `지금 GenRank 조회가 많아 저장해 둔 값을 보여 드려요${f.retryAfter ? `(약 ${f.retryAfter}초 뒤 다시 읽어요)` : ""}.`;
    case "quota_low": return "오늘 GenRank 조회를 많이 해서 저장해 둔 값을 보여 드려요. 내일 다시 새로 읽어요.";
    case "not_found": return "GenRank에서 찾지 못했어요.";
    case "unauthorized": return "GenRank 연결에 문제가 있어 저장해 둔 값을 보여 드려요.";
    case "unavailable": return "GenRank가 잠시 응답하지 않아 저장해 둔 값을 보여 드려요.";
    default: return "GenRank에 연결하지 못해 저장해 둔 값을 보여 드려요.";
  }
}

function quotaFloor(env: Record<string, string | undefined>): number {
  const set = Number(env.GENRANK_QUOTA_FLOOR);
  if (Number.isFinite(set) && set >= 0) return set;
  const lim = state.quota.limit;
  return lim ? Math.min(DEFAULT_QUOTA_FLOOR, Math.round(lim * 0.15)) : DEFAULT_QUOTA_FLOOR; // 일 한도가 작은 키(100)는 15% 만 남겨 둔다
}

async function request<T>(path: string, params: Record<string, string | number | undefined>, revalidate: number, deps: Deps, atBuild: boolean): Promise<ApiResult<T>> {
  const env = deps.env ?? process.env;
  const key = env.GENRANK_API_KEY?.trim();
  if (!key) return fail("no_key", "GENRANK_API_KEY 가 설정되지 않았습니다.");
  // 형식이 다른 값(공백·한글·따옴표 등)이 들어 있으면 헤더를 만들 때 예외가 나므로 호출 전에 걸러 낸다. 값 자체는 어디에도 기록하지 않는다.
  if (!/^grk_[A-Za-z0-9_-]{8,}$/.test(key)) return fail("unauthorized", "GENRANK_API_KEY 형식이 올바르지 않습니다(grk_ 로 시작하는 영문과 숫자 키여야 합니다).");
  // 빌드 때는 호출 수가 적은 경로(순위·실행 현황, 빌드당 약 20회)만 읽는다. 브랜드별 overview·검색은 빌드에서 부르지 않고 첫 방문 때 읽는다.
  if (!atBuild && env.NEXT_PHASE === "phase-production-build" && env.GENRANK_FETCH_AT_BUILD !== "1") return fail("build_phase", "빌드 중에는 호출하지 않습니다.");

  const now = (deps.now ?? Date.now)();
  // 남은 수는 응답을 받아야 바뀐다. 한 시간이 지나면 한 번 다시 물어봐야 다음 날에도 저장본에 갇히지 않는다.
  const rem = state.quota.remaining;
  if (rem !== undefined && now - state.quota.at < 3_600_000 && rem < quotaFloor(env)) return fail("quota_low", `일 잔여 호출 ${rem}회가 기준 아래입니다.`);

  state.calls = state.calls.filter((t) => now - t < 60_000);
  if (state.calls.length >= LOCAL_CALLS_PER_MINUTE) return fail("rate_limited", "이 서버의 분당 호출 상한(20회)에 도달했습니다.", { retryAfter: 30 });
  state.calls.push(now);

  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries({ language: LANGUAGE, ...params })) if (v !== undefined) qs.set(k, String(v));
  // 테스트용 우회: 로컬 모의 서버(127.0.0.1/localhost)나 공식 주소만 허용해 키가 엉뚱한 곳으로 나가지 않게 한다.
  const override = env.GENRANK_API_BASE;
  const base = override && /^(https:\/\/www\.genrank\.com\/|http:\/\/(127\.0\.0\.1|localhost)[:/])/.test(override) ? override.replace(/\/$/, "") : BASE;
  const url = `${base}${path}?${qs}`;
  const cached = state.etags.get(url);
  const doFetch = deps.fetch ?? fetch;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));

  for (let attempt = 0; attempt < 2; attempt++) {
    let res: Response;
    try {
      res = await doFetch(url, {
        headers: { authorization: `Bearer ${key}`, accept: "application/json", ...(cached ? { "if-none-match": cached.etag } : {}) },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        // ISR: Next 데이터 캐시가 이 주기마다 다시 읽는다. (cache: "no-store" 는 페이지를 동적으로 만들므로 쓰지 않는다)
        next: { revalidate },
      } as RequestInit);
    } catch (e) {
      const name = (e as { name?: string }).name;
      // 운영 점검용 로그(키·헤더 값은 넣지 않는다): 오류 이름, 원인 코드, 경로만 남긴다.
      const cause = (e as { cause?: { code?: string; message?: string } }).cause;
      console.error("[genrank-api] fetch failed", { path, name, code: cause?.code, cause: cause?.message?.slice(0, 120), message: String((e as Error)?.message ?? "").slice(0, 120) });
      return name === "TimeoutError" || name === "AbortError" ? fail("timeout", "응답 시간 초과(8초)") : fail("network", "네트워크 오류");
    }

    const remaining = Number(res.headers.get("x-quota-remaining"));
    const limit = Number(res.headers.get("x-quota-limit"));
    if (Number.isFinite(remaining) && res.headers.get("x-quota-remaining") !== null) { state.quota.remaining = remaining; state.quota.at = now; }
    if (Number.isFinite(limit) && res.headers.get("x-quota-limit") !== null) state.quota.limit = limit;

    if (res.status === 304 && cached) return { ok: true, data: cached.body as T, fetchedAt: new Date(now).toISOString(), notModified: true };
    if (res.status === 429) {
      const ra = Number(res.headers.get("retry-after") ?? 30);
      if (attempt === 0 && ra <= 2) { await sleep(ra * 1000 + 100); continue; } // 짧은 대기만 한 번 재시도
      return fail("rate_limited", "GenRank 호출 한도(429)", { status: 429, retryAfter: Number.isFinite(ra) ? ra : 30 });
    }
    if (res.status === 401 || res.status === 403) return fail("unauthorized", `인증 거절(${res.status})`, { status: res.status });
    if (res.status === 404) return fail("not_found", "대상을 찾지 못했습니다(404)", { status: 404 });
    if (!res.ok) return fail("unavailable", `GenRank 응답 오류(${res.status})`, { status: res.status });

    let body: unknown;
    try { body = await res.json(); } catch { return fail("unavailable", "응답을 해석하지 못했습니다."); }
    const etag = res.headers.get("etag");
    if (etag) state.etags.set(url, { etag, body });
    return { ok: true, data: body as T, fetchedAt: new Date(now).toISOString(), notModified: false };
  }
  return fail("rate_limited", "GenRank 호출 한도(429)", { status: 429 });
}

// ---------- 응답 타입(문서 v2.12 기준 필요한 필드만) ----------
export interface ApiReading { robots?: string; status?: number | null; crawlers?: Record<string, "open" | "closed" | "partial"> | null; sitemap?: boolean; llms_txt?: boolean; https?: boolean; read_at?: string }
export interface RankingsResponse { week_start: string; previous_week?: string; total: number; rankings: { id: string; slug: string; name: string; rank: number; score: number; previous_rank: number | null }[] }
export interface EntitySummary { id: string; slug: string; name: string; website?: string; categories?: { key: string; name_ko: string }[]; match?: { kind: string } }
export interface SearchResponse { entities: EntitySummary[] }
export interface OverviewResponse {
  entity: EntitySummary & { site?: { host: string; cited_answers?: number; reading?: ApiReading | null } | null };
  categories: { key: string; name_ko: string; rank: number; total: number; score: number; mentions_4w: number; questions: number }[];
  co_mentions: { id: string; slug: string; name: string; answers: number }[];
  sources: { domain: string; type: string; answers: number; questions: number; surfaces: number }[];
  trend: { category: { key: string; name_ko: string }; points: { week_start: string; rank: number; total: number }[] }[];
  runs: { week_start: string; scope: string; status: string; completed_at?: string }[];
  partial?: string[];
}
export interface RunsResponse { runs: { id: string; week_start: string; scope: string; language: string | null; status: "running" | "completed" | "failed"; completed_at?: string }[] }

// ---------- 호출 함수 ----------
export const getRankings = (key: string, deps: Deps = {}) => request<RankingsResponse>(`/categories/${encodeURIComponent(key)}/rankings`, { limit: 100 }, REVALIDATE.rankings, deps, true);
export const searchEntities = (q: { q?: string; domain?: string }, deps: Deps = {}) => request<SearchResponse>("/entities/search", { ...q, limit: 5 }, REVALIDATE.search, deps, false);
export const getOverview = (id: string, deps: Deps = {}) => request<OverviewResponse>(`/entities/${encodeURIComponent(id)}/overview`, {}, REVALIDATE.overview, deps, false);
export const getCitations = (key: string, deps: Deps = {}) => request<unknown>(`/categories/${encodeURIComponent(key)}/citations`, {}, REVALIDATE.sources, deps, true);
export interface SourcesResponse { week_start: string | null; domains: { domain: string; type: string; responses: number; questions: number }[] }
export const getSources = (deps: Deps = {}) => request<SourcesResponse>("/sources", { limit: 100 }, REVALIDATE.sources, deps, true);
export const getRuns = (deps: Deps = {}) => request<RunsResponse>("/runs", {}, REVALIDATE.runs, deps, true);

/** 최신 '완료된' 국내(ko·national) 측정 주 */
export function latestCompletedWeek(r: RunsResponse): string | null {
  const w = r.runs.filter((x) => x.status === "completed" && x.scope === "national" && (x.language === LANGUAGE || x.language === null)).map((x) => x.week_start).sort();
  return w.length ? w[w.length - 1] : null;
}
