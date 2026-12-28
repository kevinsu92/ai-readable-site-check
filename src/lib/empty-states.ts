// 보여 줄 것이 없을 때 화면에 적는 말을 한곳에 모은다. 화면은 <EmptyState id="…"> 로만 쓴다(empty-states.test.ts 가 확인).
export const EMPTY = {
  "crawler-stats": () => "이번 주 크롤러별 집계가 아직 없어요. GenRank의 새 주 측정이 반영되면 채워져요.",
  "brand-site": () => "이 사이트는 아직 읽지 못했어요. GenRank는 월 1회 측정해요.",
  "brand-no-website": () => "GenRank에 등록된 웹사이트가 없어요.",
  "brand-citations": () => "이 브랜드를 AI 답변이 인용한 출처 기록이 아직 0건이에요. 새로 쌓이면 이 자리에 나와요.",
  "brand-citations-unread": () => "지금은 인용 출처 기록을 GenRank에서 읽지 못했어요. 원문에서 확인해 주세요.",
  "brand-ranks": () => "이번 주 카테고리 순위에 오른 기록이 없어요.",
  "category-sample": () => "이번 주 이 카테고리의 순위 표본이 0곳이에요. 새 주 측정이 반영되면 채워져요.",
  "category-data": () => "카테고리 데이터를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.",
  "category-search": (q = "") => `‘${q}’에 맞는 카테고리가 없어요. 검색어를 줄이거나 필터를 풀어 보세요.`,
  "brand-search": (q = "") => `‘${q}’에 맞는 브랜드가 없어요. 철자를 줄이거나 아래 카테고리에서 찾아보세요.`,
  "cited-search": () => "조건에 맞는 도메인이 0곳이에요. 검색어를 줄이거나 필터를 풀어 보세요.",
  "question-search": () => "맞는 질문이 없어요. 다른 낱말로 검색해 보세요.",
  "chart-sample": () => "표본이 5곳 미만이라 차트를 그리지 않아요.",
  "week-group": () => "이 묶음에 해당하는 글이 이번 주에는 없어요.",
  "footnotes-none": () => "아직 명부가 없어요. 각주를 robots.txt와 대조한 결과가 만들어지면 여기에 보여 드려요.",
  "my-footnotes": () => "이번 주 각주 자료가 아직 없어서 실린 횟수는 보여 드리지 못해요.",
  "instead-none": () => "대신 실린 곳도 이번 표본에는 없어요.",
} satisfies Record<string, (q?: string) => string>;

export type EmptyId = keyof typeof EMPTY;
