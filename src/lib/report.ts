// 점검 결과 → 사용자에게 보여 줄 총평·항목 체크리스트·'지금 할 일 1개'. 화면은 이 한 곳의 판정만 쓴다
// (항목 상태와 총평·할 일이 어긋나지 않게: 예전에는 robots 가 '일부'인데 '고칠 곳이 없어요'가 나왔다).
import { AI_CRAWLERS, joinFiles } from "./readiness.ts";
import type { CrawlerState } from "./types.ts";

export type Tone = "ok" | "warn" | "bad" | "na";
export interface Item { key: string; tone: Tone; text: string; state: "열림" | "주의" | "막힘" | "해당 없음" }
export interface Todo { key: "bot-block" | "server" | "https" | "robots" | "llms" | "sitemap" | "review" | "none"; text: string; file?: "robots" | "llms" }
export type Grade = "good" | "fair" | "poor" | "na";

export interface ReportInput {
  score: number | null;
  https: boolean;
  robots: { status: number | null; outcome: "ok" | "unavailable" | "unreachable" | "unknown"; unread?: boolean };
  perCrawler: { token: string; ua: string; state: CrawlerState | null; allowPaths?: string[] }[];
  sitemap: { found: boolean; listedInRobots: boolean; skipped?: boolean; unread?: boolean };
  llms: { found: boolean; exists?: boolean; skipped?: boolean; unread?: boolean };
  /** robots.txt 를 읽지 못해(429, 5xx) 다른 것을 요청하지 않았다 */
  noRules?: boolean;
  /** 우리가 받은 첫 화면(/). 2xx 가 아니면 읽힌다고 말하지 않는다. robots.txt 가 막아 요청하지 않았으면 null */
  homeFailed?: { status: number | null } | null;
  /** robots.txt 를 읽지 못해 첫 화면까지 아무것도 확인하지 못했다 */
  unjudged?: boolean;
  /** JavaScript 없이 읽히는 첫 화면 본문이 비어 있다 */
  emptyHome?: boolean;
  probe?: { state: string; baseline?: { kind: string; status: number | null }; rows: { label: string; actual: { status: number | null; kind: string }; mismatch: string | null }[] };
}
export interface Report { score: number | null; grade: Grade; label: string; blocked: boolean; items: Item[]; todo: Todo; fixesNeeded: boolean }

const ST: Record<Tone, Item["state"]> = { ok: "열림", warn: "주의", bad: "막힘", na: "해당 없음" };
const item = (key: string, tone: Tone, text: string): Item => ({ key, tone, text, state: ST[tone] });
const names = (xs: string[]) => (xs.length <= 3 ? xs.join(", ") : `${xs.slice(0, 3).join(", ")} 등`);

/** 허가증 등급명. '열람 불허'는 실제로 막은 것이 있을 때만 쓴다. */
export const permitName = (g: Grade, blocked: boolean) => (g === "good" ? "열람 허가" : g === "fair" ? "조건부 허가" : g === "na" ? "심사 보류" : blocked ? "열람 불허" : "보완 필요");

export function gradeOf(score: number | null, hasBad: boolean, blocked = false, missing: string[] = []): { grade: Grade; label: string } {
  if (score === null) return { grade: "na", label: "점검하지 못했어요" };
  let g: Grade = score >= 90 ? "good" : score >= 60 ? "fair" : "poor";
  if (hasBad && g === "good") g = "fair"; // 막힌 항목이 있으면 '잘 읽혀요'가 될 수 없다
  return { grade: g, label: g === "good" ? "잘 읽혀요" : g === "fair" ? "대체로 읽혀요" : blocked ? "막혀 있어요" : missing.length ? `${joinFiles(missing)} 없음` : "준비가 부족해요" };
}

export function buildReport(r: ReportInput): Report {
  const items: Item[] = [];
  const n = AI_CRAWLERS.length;

  const noFile = !r.robots.unread && (r.robots.status === null || [200, 404, 410].includes(r.robots.status));

  // 1 robots.txt
  if (r.robots.outcome === "ok") items.push(item("robots", "ok", "robots.txt가 있어요"));
  else if (r.robots.outcome === "unavailable") items.push(item("robots", "warn", noFile ? "robots.txt가 없어요. 없어도 괜찮지만 AI 봇을 들일지 적어 두면 좋아요" : r.robots.status === null || r.robots.status < 400 ? "robots.txt 가 계속 다른 주소로 넘어가 읽지 못했어요. 규칙이 없는 것으로 셈했어요" : `robots.txt 요청에 ${r.robots.status} 응답이 와서 규칙이 없는 것으로 봤어요`));
  else if (r.robots.outcome === "unreachable") items.push(item("robots", "bad", "robots.txt가 서버 오류(5xx)를 내서 AI 크롤러가 전부 막힌 것으로 취급돼요"));
  else items.push(item("robots", "na", r.robots.status === 429 ? "robots.txt 요청에 429(요청이 너무 많음)가 와서 읽지 못했어요" : "robots.txt를 읽지 못했어요"));

  // 2 AI 크롤러(선언)
  const states = r.perCrawler.map((c) => ({ ua: c.ua, state: c.state, allow: c.allowPaths ?? [] }));
  const closed = states.filter((c) => c.state === "closed").map((c) => c.ua);
  const partial = states.filter((c) => c.state === "partial").map((c) => c.ua);
  if (r.robots.unread || states.every((c) => c.state === null)) items.push(item("crawlers", "na", "AI 크롤러 허용 여부를 판정하지 못했어요"));
  else if (closed.length) {
    // '/'(홈)이 막혀 있어도 일부 경로를 허용해 둔 경우는 따로 알린다(전부 막았다고 단정하지 않는다)
    const withAllow = states.filter((c) => c.state === "closed" && c.allow.length > 0);
    const ex = [...new Set(withAllow.flatMap((c) => c.allow))].slice(0, 2).join(", ");
    items.push(item("crawlers", "bad", `AI 크롤러 ${n}종 중 ${closed.length}종은 홈(/)이 막혀 있어요(${names(closed)})${withAllow.length ? `. 이 중 ${withAllow.length}종은 일부 경로만 허용해요(예: ${ex})` : ""}`));
  }
  else if (partial.length) items.push(item("crawlers", "warn", `AI 크롤러 ${n}종 중 ${partial.length}종이 일부 경로를 제한해요(${names(partial)})`));
  else items.push(item("crawlers", "ok", `AI 크롤러 ${n}종을 막지 않아요`));

  // 3 sitemap
  if (r.sitemap.found) items.push(item("sitemap", "ok", "sitemap.xml이 열려요"));
  else if (r.sitemap.listedInRobots) items.push(item("sitemap", "ok", "robots.txt가 sitemap 위치를 안내해요"));
  else if (r.sitemap.skipped) items.push(item("sitemap", "na", "robots.txt가 막아 두어 sitemap.xml은 요청하지 않았어요"));
  else if (r.sitemap.unread) items.push(item("sitemap", "na", r.noRules ? "robots.txt를 읽지 못해 sitemap.xml은 요청하지 않았어요" : "sitemap.xml을 지금은 읽지 못해 있는지 모릅니다. 점수에는 절반만 셈했어요"));
  else items.push(item("sitemap", "warn", "sitemap.xml이 없어요"));

  // 4 llms.txt
  if (r.llms.skipped) items.push(item("llms", "na", "robots.txt가 막아 두어 llms.txt는 요청하지 않았어요"));
  else if (r.llms.unread) items.push(item("llms", "na", r.noRules ? "robots.txt를 읽지 못해 llms.txt는 요청하지 않았어요" : "llms.txt를 지금은 읽지 못해 있는지 모릅니다. 점수에는 절반만 셈했어요"));
  else if (r.llms.found) items.push(item("llms", "ok", "llms.txt가 있어요"));
  else if (r.llms.exists) items.push(item("llms", "warn", "llms.txt는 있는데 제목과 링크 목록 형식이 덜 갖춰졌어요"));
  else items.push(item("llms", "warn", "llms.txt가 없어요"));

  // 5 서버의 실제 응답(AI 봇 UA)
  const p = r.probe;
  let serverBlocked: string[] = [];
  if (!p || p.state !== "done") items.push(item("server", "na", "AI 봇 이름으로 접속해 보지는 않았어요"));
  else if (p.baseline?.kind === "not_sent" || (p.rows.length > 0 && p.rows.every((x) => x.actual.kind === "not_sent"))) items.push(item("server", "na", r.noRules ? "robots.txt를 읽지 못해 AI 봇 이름으로 요청하지 않았어요" : "robots.txt가 막아 두어 AI 봇 이름으로 요청하지 않았어요"));
  else if (p.baseline?.kind === "blocked") items.push(item("server", "na", `서버가 일반 브라우저 이름의 요청도 거절해요(${p.baseline.status}). AI 봇만 막는 것인지는 알 수 없어요${p.baseline.status === 403 ? ". 이 점검 서버의 주소만 막았을 수도 있어요" : ""}`));
  else if (p.baseline?.kind !== "allowed") items.push(item("server", "na", `일반 브라우저 이름의 요청에 ${p.baseline?.status ? `${p.baseline.status} 응답이 와서` : "응답이 없어서"} AI 봇 응답을 비교하지 못했어요`));
  else {
    serverBlocked = p.rows.filter((x) => x.actual.kind === "blocked").map((x) => `${x.label} ${x.actual.status}`);
    if (serverBlocked.length) items.push(item("server", "bad", `서버가 AI 봇 요청을 거절해요(${names(serverBlocked)})`));
    else if (p.rows.some((x) => x.actual.kind === "unknown")) items.push(item("server", "warn", "일부 AI 봇 요청은 응답을 판정하지 못했어요(429나 5xx, 시간 초과)"));
    else items.push(item("server", "ok", "서버가 AI 봇 요청을 거절하지 않아요"));
  }

  // 6 https
  items.push(item("https", r.https ? "ok" : "bad", r.https ? "https로 접속돼요" : "https로 접속되지 않아요"));

  const hasBad = items.some((i) => i.tone === "bad");
  // https 가 아닌 것은 문제지만 '차단'은 아니다.
  const blocked = items.some((i) => i.tone === "bad" && ["robots", "crawlers", "server"].includes(i.key));
  const missing = [
    r.robots.outcome === "unavailable" && noFile && "robots.txt",
    !r.sitemap.found && !r.sitemap.listedInRobots && !r.sitemap.skipped && !r.sitemap.unread && "sitemap",
    !r.llms.exists && !r.llms.found && !r.llms.skipped && !r.llms.unread && "llms.txt",
  ].filter((x): x is string => !!x);
  // 서버가 점검 요청을 거절했고 막은 규칙은 없으면, 읽힌다고도 막혔다고도 말하지 않는다.
  const refused = !blocked && p?.state === "done" && p.baseline?.kind === "blocked";
  // 판정하지 못한 것은 점수 대신 못 봤다고 말한다. 막은 규칙을 찾았으면 그 판정은 남긴다.
  const rejected = !!r.homeFailed && [401, 403, 451].includes(r.homeFailed.status ?? 0);
  // 429 는 사이트의 잘못이 아니라 지금 요청이 몰렸다는 답이다
  const busy = r.robots.status === 429 || r.homeFailed?.status === 429;
  const unseen = blocked ? null : busy ? "요청이 많다고 거절해 못 봤어요" : r.unjudged ? "robots.txt를 읽지 못해 판정하지 못했어요" : refused || rejected ? "서버가 거절해 일부만 확인했어요" : r.homeFailed ? "첫 화면을 읽지 못해 일부만 확인했어요" : null;
  const graded = unseen ? { grade: "na" as const, label: unseen } : gradeOf(r.score, hasBad, blocked, missing);
  // 학습용 봇만 막은 것은 고칠 일이 아니라 의도를 확인할 일이다.
  const searchClosed = r.perCrawler.some((c) => c.state === "closed" && AI_CRAWLERS.some((x) => x.token === c.token && x.kind !== "train"));
  // 점수가 높아도 검색 봇이나 서버가 막고 있으면 바로 아래 네 문, 항목과 어긋나게 '읽혀요'라고 하지 않는다.
  const empty = !!r.emptyHome && (graded.grade === "good" || graded.grade === "fair");
  const grade: Grade = empty ? "fair" : graded.grade;
  const label = grade !== "fair" ? graded.label : searchClosed ? "검색 봇 일부를 막고 있어요" : serverBlocked.length ? "서버가 AI 봇 일부를 거절해요" : empty ? "AI 봇에게 비어 보일 수 있어요" : graded.label;

  // 지금 할 일 1개: 가장 큰 문제 순
  let todo: Todo;
  const byKey = Object.fromEntries(items.map((i) => [i.key, i]));
  // 파일이 서버 오류로 안 열리면 줄을 더해도 낫지 않는다
  if (r.robots.outcome === "unreachable") todo = { key: "server", text: "robots.txt 가 열리게 서버 오류를 먼저 고치기" };
  else if (byKey.robots.tone === "bad" || searchClosed) todo = { key: "bot-block", text: "검색용 AI 봇을 여는 줄을 robots.txt에 더하기", file: "robots" };
  else if (byKey.server.tone === "bad") todo = { key: "server", text: "서버의 방화벽이나 CDN이 AI 봇 요청을 거절하는지 확인하기" };
  else if (busy) todo = { key: "server", text: "나중에 다시 점검하기" };
  else if (r.robots.outcome === "unknown") todo = { key: "server", text: "잠시 뒤 다시 점검하기. 계속 같으면 서버의 요청 제한 설정 확인하기" };
  else if (p?.baseline?.kind === "blocked") todo = { key: "server", text: "서버나 방화벽이 자동 요청을 거절하는지 확인하기" };
  else if (r.homeFailed) todo = { key: "server", text: "첫 화면이 정상으로 열리는지 확인하기" };
  else if (byKey.https.tone === "bad") todo = { key: "https", text: "https로 접속되게 설정하기" };
  else if (byKey.robots.tone === "warn" && noFile) todo = { key: "robots", text: "robots.txt를 만들어 AI 크롤러를 들일지 적어 두기", file: "robots" };
  else if (byKey.llms.tone === "warn") todo = { key: "llms", text: r.llms.exists ? "llms.txt에 제목과 링크 목록 채우기" : "llms.txt 올리기(소개 한 줄과 주요 페이지)", file: "llms" };
  else if (byKey.sitemap.tone === "warn") todo = { key: "sitemap", text: "sitemap.xml을 만들고 robots.txt에 Sitemap 줄 넣기", file: "robots" };
  else if (r.emptyHome) todo = { key: "review", text: "첫 화면 본문이 JavaScript 없이도 보이게 하기" };
  else if (byKey.crawlers.tone === "bad") todo = { key: "review", text: "학습용 봇만 막혀 있어요. 의도한 것인지 확인하기" };
  else if (byKey.crawlers.tone === "warn") todo = { key: "review", text: "일부 경로 제한이 의도한 것인지 확인하기" };
  else if (byKey.server.tone === "warn") todo = { key: "review", text: "응답이 불안정한 AI 봇 요청이 없는지 잠시 뒤 다시 점검하기" };
  else if (r.sitemap.unread || r.llms.unread) todo = { key: "review", text: "읽지 못한 파일이 있어요. 잠시 뒤 다시 점검하기" };
  else if (byKey.robots.tone === "warn") todo = { key: "server", text: "robots.txt 요청이 거절되는 이유를 서버 설정에서 확인하기" };
  else todo = { key: "none", text: "고칠 것이 없어요. 한 달 뒤 다시 점검해 보세요." };

  return { score: grade === "na" ? null : r.score, grade, label, blocked, items, todo, fixesNeeded: todo.key !== "none" && todo.text !== "나중에 다시 점검하기" };
}
