// '하루 문지기': 최근 주에 실제로 각주가 달린 글의 막은 줄(robots.txt)을 문패로, 그 글을 부른 AI의 봇을 손님으로 놓는다.
// 자료는 door-weeks.json 하나다. 문을 연 손님은 같은 글이 그 봇에게 열려 있다고 판정한 경우만 쓴다. 사이트 이름은 적지 않는다.
import { FAMILIES, familyOf, type Family } from "./doors.ts";
import type { Week, WeekCase } from "./weekly.ts";

export interface Guest { family: Family; bot: string; ai: string; sign: string; path: string; answer: "in" | "out"; why: string; /** 돌려보내야 했는데 각주로 달린 글의 질문 */ slug?: string; question?: string }

const BOT: Record<Family, string> = { claude: FAMILIES.claude.search[0], gpt: FAMILIES.gpt.search[0], google: FAMILIES.google.search[0], naver: FAMILIES.naver.search[0] };
const agentOf = (c: WeekCase) => (c.rule ?? "").match(/user-agent\s*:\s*(\S+)/i)?.[1] ?? "";
const ruleOf = (c: WeekCase) => (c.rule ?? "").match(/disallow\s*:\s*(\S+)/i)?.[1] ?? "";
/** 주소의 첫 칸까지만 보인다. 뒤까지 적으면 어느 글인지 드러난다 */
const shortPath = (url: string) => { try { const p = new URL(url).pathname.split("/").filter(Boolean); return p.length > 1 ? `/${p[0]}/…` : "/…"; } catch { return "/…"; } };

export function guests(week: Week): Guest[] {
  const shut = week.cases.filter((c) => { const f = familyOf(c.modelId); return !!f && c.doors[f] === "shut" && !!agentOf(c) && !!ruleOf(c); });
  const used = new Set<string>();
  const take = (ok: (c: WeekCase) => boolean) => { const c = shut.find((x) => !used.has(x.slug) && ok(x)); if (c) used.add(c.slug); return c; };
  const named = (c: WeekCase) => agentOf(c) === BOT[familyOf(c.modelId)!];
  const out = (c: WeekCase | undefined): Guest[] => {
    if (!c) return [];
    const f = familyOf(c.modelId)!, all = agentOf(c) === "*", rule = ruleOf(c);
    const what = rule === "/" ? "어디에도" : `${rule}로 시작하는 곳에는`;
    return [{ family: f, bot: BOT[f], ai: FAMILIES[f].label, sign: c.rule ?? "", path: shortPath(c.url), answer: "out", why: all ? `별표(*)는 모든 봇이에요. ${what} 오지 말라고 적혀 있어요.` : `${BOT[f]}을 이름으로 불러 ${what} 오지 말라고 적었어요.`, slug: c.slug, question: c.text }];
  };
  const inn = (c: WeekCase | undefined, f: Family): Guest[] => (c && c.doors[f] === "open" ? [{ family: f, bot: BOT[f], ai: FAMILIES[f].label, sign: c.rule ?? "", path: shortPath(c.url), answer: "in", why: `이 줄은 ${agentOf(c)}만 불러요. ${BOT[f]}에게는 열려 있어요.` }] : []);
  const a = take(named);
  const star = take((c) => agentOf(c) === "*" && ruleOf(c) === "/");
  const part = take((c) => agentOf(c) === "*" && /^\/[a-z]+\/$/i.test(ruleOf(c)));
  const b = shut.find((c) => named(c) && c !== a && !used.has(c.slug)) ;
  return [...out(a), ...inn(a, "google"), ...out(star), ...inn(b, "naver"), ...out(part)];
}
