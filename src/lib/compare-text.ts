// 비교 문장 만들기(순수 함수, 단위 테스트 대상)
export interface CompareRow { id: string | null; name: string; rank: number | null; ready: number | null; you?: boolean }

/** 한 줄 문장. 단정하지 않고 숫자와 기준(이 표본·robots.txt)을 함께 쓴다. */
export function buildSentence(score: number, rows: CompareRow[], categoryName: string): string | undefined {
  const measured = rows.filter((r) => !r.you && r.ready !== null) as (CompareRow & { ready: number })[];
  if (measured.length < 3) return undefined;
  const below = measured.filter((r) => r.ready < score).length;
  const above = measured.filter((r) => r.ready > score).length;
  const avg = Math.round(measured.reduce((a, r) => a + r.ready, 0) / measured.length);
  const rel = below === measured.length ? "모든 곳보다 높습니다" : above === measured.length ? "모든 곳보다 낮습니다" : `${below}곳보다 높고 ${above}곳보다 낮습니다`;
  return `내 사이트 준비도 ${score}점은 ‘${categoryName}’ AI 추천 상위 10곳 중 사이트를 읽은 ${measured.length}곳(평균 ${avg}점) 가운데 ${rel}. (이 표본의 robots.txt 기준이며 브랜드를 평가하는 것이 아닙니다)`;
}

