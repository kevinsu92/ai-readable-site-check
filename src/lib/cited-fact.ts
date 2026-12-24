// 홈 첫 줄, 허가증 판정 줄, /crawlers 가 같이 쓰는 한 가지 사실. 숫자는 stats.json 에서만 온다.
// 인용 집계와 robots.txt 확인은 시점이 다르고 인과를 말할 수 없으므로 항상 함께 적는다.
import { citedHook, probeDate } from "./stats.ts";

export interface CitedFact { n: number; k: number; week: string; checked: string }

export function citedFact(): CitedFact | null {
  const h = citedHook();
  return h ? { n: h.robotsN, k: h.closed, week: h.when ?? "", checked: probeDate() } : null;
}

export const factLead = (f: CitedFact) =>
  `AI 답변이 많이 인용한 국내 ${f.n}곳 중 ${f.k}곳은 AI 크롤러를 robots.txt로 막아 두었는데도 인용 상위에 있어요.`;

export const factWhy = (f: CitedFact) =>
  `이유는 알 수 없고 인과도 아니에요. 인용은 ${f.week} 주, robots.txt 확인은 ${f.checked}로 시점이 달라요. 막음은 핵심 4종 중 하나 이상의 전체 차단이에요.`;

export const factPeers = (f: CitedFact) =>
  `국내 인용 상위 ${f.n}곳 중에서도 ${f.k}곳은 막아 두었는데 인용 상위에 있었어요(${f.week} 주 집계, robots.txt 확인 ${f.checked}).`;
