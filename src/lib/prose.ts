// data/derived 의 설명 문장을 화면에 낼 때 읽기 좋게 다듬는다. 데이터 파일과 수치는 바꾸지 않는다.
// 표에 없는 새 문장은 그대로 지나간다.
const PHRASES: [string, string][] = [
  ["포함: 대형·공식 사이트가 있는 브랜드로 쏠림(선택 편향)", "포함해서 대형 공식 사이트가 있는 브랜드로 쏠려 있음(선택 편향)"],
  ["(숫자 포함·3어절 이상)", "(숫자가 들어가거나 3어절 이상)"],
  ["카테고리·순위 표본이", "카테고리와 순위 표본이"],
  ["(와일드카드·경로 우선순위 미반영)", "(와일드카드와 경로 우선순위는 반영하지 않음)"],
  ["·단일 시도: 서버 403/타임아웃은", "로 한 번만 시도: 서버 403/타임아웃은"],
  ["(GPTBot·ClaudeBot·Google-Extended·PerplexityBot)", "(GPTBot, ClaudeBot, Google-Extended, PerplexityBot)"],
  ["llms.txt·sitemap 보유율", "llms.txt와 sitemap 보유율"],
  ["학습·수집 허용", "학습이나 수집 허용"],
  ["명품·글로벌 브랜드", "명품과 글로벌 브랜드"],
  ["표본 작음·인과 불명", "표본이 작아 인과는 알 수 없음"],
  ["단일 UA·단일 시점", "UA 하나로 한 시점"],
  ["기준=일반 Chrome UA, GPTBot/1.2·ClaudeBot/1.0·PerplexityBot/1.0", "기준은 일반 Chrome UA이고, GPTBot/1.2와 ClaudeBot/1.0, PerplexityBot/1.0의"],
  ["http/https만·사설 IP 중단", "http/https만 따라가며 사설 IP면 중단"],
  ["타임아웃·연결실패·DNS 실패", "타임아웃, 연결 실패, DNS 실패"],
  ["타임아웃·연결실패", "타임아웃과 연결 실패"],
  ["DNS 실패·사설 IP", "DNS 실패, 사설 IP"],
  ["리다이렉트 ≤3회·http/https", "리다이렉트 3회 이하이고 http/https"],
  ["(blog/cafe/map/kin/product.shopping.naver.com 포함). tistory.com은 제외.", "(blog/cafe/map/kin/product.shopping.naver.com 포함)이며 tistory.com은 제외합니다."],
  ["단일 위치·단일 시점:", "한 위치, 한 시점:"],
  ["지역·시간에 따라", "지역이나 시간에 따라"],
  ["WAF·봇 관리는", "WAF나 봇 관리 도구는"],
  ["IP 대역·역DNS(공식 봇 IP 검증)·TLS/행동 지문", "IP 대역, 역DNS(공식 봇 IP 검증), TLS나 행동 지문"],
  ["GPTBot/ClaudeBot/PerplexityBot의", "GPTBot, ClaudeBot, PerplexityBot의"],
  ["하위 경로·API·기사 페이지", "하위 경로와 API, 기사 페이지"],
  ["교차표에서 제외 — 비율은", "교차표에서 제외. 비율은"],
  ["챌린지 페이지·빈 본문·로그인 벽", "챌린지 페이지, 빈 본문, 로그인 벽"],
  ["(본문은 읽지 않음) → 허용 판정은", "(본문은 읽지 않음). 그래서 허용 판정은"],
  ["표본·방법(UA 접미 여부, IP, 도메인 선정)이 달라 직접 비교 불가 — 참고용", "표본과 방법(UA 접미 여부, IP, 도메인 선정)이 달라 직접 비교할 수 없는 참고용"],
];

export const tidy = (s: string) => PHRASES.reduce((t, [a, b]) => t.split(a).join(b), s);

export function tidyDeep<T>(v: T): T {
  if (typeof v === "string") return tidy(v) as T;
  if (Array.isArray(v)) return v.map(tidyDeep) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tidyDeep(x)])) as T;
  return v;
}
