// '이 줄을 올리면' 미리보기: 이번 주에 실린 각주 주소에 robots.txt 규칙을 대 보면 어디에 '막았는데 실림' 도장이 찍히는지 계산한다.
// AI 가 그 파일을 읽고 각주를 뺀다는 뜻이 아니다.
import { familyOf, judgeDoor, type Family } from "./doors.ts";
import type { Footnotes } from "./summary.ts";

export interface PreviewRow { slug: string; question: string; categoryKey: string; categoryName: string; modelId: string; family: Family; url: string; already: boolean }
export interface Preview { host: string; example: boolean; week: string; rows: PreviewRow[] }

/** 켜고 끄는 줄. 검색용 봇 네 계열은 각주에 도장이 생기고, 학습용 봇 줄은 검색 각주를 바꾸지 않는다. */
export const PREVIEW_LINES: { id: Family | "train"; name: string; text: string }[] = [
  { id: "gpt", name: "GPT 검색 봇 막기", text: "User-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nDisallow: /" },
  { id: "claude", name: "Claude 검색 봇 막기", text: "User-agent: Claude-SearchBot\nUser-agent: Claude-User\nDisallow: /" },
  { id: "google", name: "구글 검색 봇 막기", text: "User-agent: Googlebot\nDisallow: /" },
  { id: "naver", name: "네이버 검색 봇 막기", text: "User-agent: Yeti\nDisallow: /" },
  { id: "train", name: "AI 학습 봇만 막기", text: "User-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nDisallow: /" },
];

const bareHost = (h: string) => h.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#].*$/, "").replace(/^www\./, "");
const pathOf = (url: string) => { const u = new URL(url); return u.pathname + u.search; };

/** 도메인별 각주. 회사 자신의 글과 레딧처럼 명부에서 뺀 것은 넣지 않는다. */
export function citedHosts(d: Footnotes): Map<string, PreviewRow[]> {
  const out = new Map<string, PreviewRow[]>();
  for (const s of d.sheets) for (const a of s.answers) for (const f of a.footnotes) {
    const family = familyOf(a.modelId);
    if (!family || f.door === "excluded") continue;
    const rows = out.get(f.domain) ?? out.set(f.domain, []).get(f.domain)!;
    rows.push({ slug: s.slug, question: s.text, categoryKey: s.categoryKey, categoryName: s.categoryName, modelId: a.modelId, family, url: f.url, already: f.door === "shut_but_cited" });
  }
  return out;
}

/** 표본에 없는 사이트를 위한 예: 같은 분야에서 어느 줄을 켜도 바뀌도록 여러 AI 에 실렸고, 도장 없이 많이 실린 곳. */
export function exampleHost(d: Footnotes, categoryKey?: string): string | null {
  const score = (rows: PreviewRow[]) => {
    const free = rows.filter((r) => !r.already && (!categoryKey || r.categoryKey === categoryKey));
    return [new Set(free.map((r) => r.family)).size, free.length];
  };
  const best = [...citedHosts(d)].map(([h, rows]) => [h, ...score(rows)] as const).filter(([, , n]) => n > 0).sort((a, b) => b[1] - a[1] || b[2] - a[2] || a[0].localeCompare(b[0]))[0];
  return best ? best[0] : categoryKey ? exampleHost(d) : null;
}

/** robots 를 주면(점검 결과) 지금 파일 기준으로, 없으면 명부를 만들 때 읽은 판정을 기준으로 한다. */
export function previewFor(d: Footnotes, host: string, opts: { categoryKey?: string; robots?: string | null } = {}): Preview | null {
  const all = citedHosts(d);
  const own = all.get(bareHost(host));
  const h = own ? bareHost(host) : exampleHost(d, opts.categoryKey);
  if (!h) return null;
  const robots = own ? opts.robots : undefined;
  const rows = all.get(h)!.map((r) => (typeof robots === "string" ? { ...r, already: judgeDoor(robots, r.family, pathOf(r.url)).door === "shut" } : r));
  return { host: h, example: !own, week: d.weekStart, rows };
}

export const stamped = (r: PreviewRow, on: ReadonlySet<string>) => r.already || on.has(r.family);

/** 켜면 도장이 많이 늘어나는 줄부터. 이 사이트 각주가 0곳인 줄과 학습 봇 줄은 뒤에 둔다. */
export function orderedLines(rows: PreviewRow[]) {
  return PREVIEW_LINES.map((l) => {
    const mine = rows.filter((r) => r.family === l.id);
    return { ...l, count: mine.length, adds: mine.filter((r) => !r.already).length };
  }).sort((a, b) => b.adds - a.adds || b.count - a.count || Number(a.id === "train") - Number(b.id === "train"));
}
