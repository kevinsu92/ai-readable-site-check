// /crawlers 의 인용 출처 지도가 쓰는 한 가지 사실. 숫자는 stats.json 에서만 온다.
// 막음에는 학습용 봇만 막은 곳도 들어가므로 '막았는데도 인용'처럼 쓰지 않는다.
import { citedHook, probeDate } from "./stats.ts";

export interface CitedFact { n: number; k: number; week: string; checked: string }

export function citedFact(): CitedFact | null {
  const h = citedHook();
  return h ? { n: h.robotsN, k: h.closed, week: h.when ?? "", checked: probeDate() } : null;
}

export const factLead = (f: CitedFact) =>
  `AI 답변이 많이 인용한 국내 ${f.n}곳 중 ${f.k}곳은 GPTBot, ClaudeBot, Google-Extended, PerplexityBot 가운데 하나 이상을 robots.txt로 막았어요.`;

export const factWhy = (f: CitedFact) =>
  `학습용 봇만 막은 곳도 들어 있고, 학습용 차단은 검색 인용을 막지 않아요. 인용은 ${f.week} 주, robots.txt 확인은 ${f.checked}예요.`;
