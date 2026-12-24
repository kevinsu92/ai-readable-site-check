// 문패 시험대: 붙여 넣은 robots.txt 를 브라우저 안에서 판정한다. 외부 요청은 없다.
import { FAMILIES, judgeDoor, type Family, type Doors } from "./doors.ts";

export const MAX_ROBOTS = 500 * 1024;
export const PRESETS = [
  { name: "검색 포털만 들이기", text: "User-agent: Googlebot\nAllow: /\n\nUser-agent: Yeti\nAllow: /\n\nUser-agent: *\nDisallow: /" },
  { name: "AI 학습만 거절하기", text: "User-agent: GPTBot\nDisallow: /\n\nUser-agent: ClaudeBot\nDisallow: /\n\nUser-agent: Google-Extended\nDisallow: /\n\nUser-agent: *\nAllow: /" },
  { name: "모두 들이기", text: "User-agent: *\nAllow: /" },
] as const;

export function bench(input: string, path: string) {
  const cut = new TextEncoder().encode(input).length > MAX_ROBOTS;
  const text = cut ? new TextDecoder().decode(new TextEncoder().encode(input).slice(0, MAX_ROBOTS)) : input;
  const p = path.trim().startsWith("/") ? path.trim() : `/${path.trim()}`;
  const each = (Object.keys(FAMILIES) as Family[]).map((f) => [f, judgeDoor(text, f, p)] as const);
  return {
    cut,
    doors: Object.fromEntries(each.map(([f, j]) => [f, j.door])) as Doors,
    lines: each.filter(([, j]) => j.door === "shut" && j.rule).map(([f, j]) => ({ family: f, label: FAMILIES[f].label, bot: j.ruleBot!, rule: j.rule! })),
  };
}
