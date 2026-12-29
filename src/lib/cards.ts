/** 주소마다 다른 공유 카드의 글. /card/{이름} 이 그린다. */
export const CARDS: Record<string, { kicker: string; title: string; note: string; big?: string; stamps?: string }> = {
  check: { kicker: "내 사이트 점검", title: "AI가 들어올 수 있을까", note: "GPTBot과 ClaudeBot에게 열려 있는지 바로 확인" },
  write: { kicker: "글을 올리기 전에", title: "한 벌 더 만들기", note: "블로그 글을 AI가 들어올 수 있는 내 홈페이지에도" },
  kept: { kicker: "AI 각주", title: "4주 개근", note: "네 번 모두 같은 AI의 답에 달린 글", big: "4주", stamps: "네 번 모두" },
  again: { kicker: "AI 각주", title: "또 그 자리에 막은 글", note: "같은 질문, 같은 AI의 답에 4주 이상 이어서", big: "4주", stamps: "또 막은 글" },
  shelf: { kicker: "내 책장", title: "AI에게 닫아 둔 칸", note: "자주 보는 곳을 고르면 덧문이 내려와요" },
  gate: { kicker: "AI 답 검문소", title: "출처의 문부터", note: "복사한 AI 답을 붙이면 닫아 둔 글이 보여요" },
  same: { kicker: "같은 글, 다른 1위", title: "각주는 같고 1위는 달랐어요", note: "두 AI가 함께 단 글과 맨 앞에 부른 이름" },
  first: { kicker: "1위에 불 켜기", title: "내가 믿는 곳, AI도 1위일까", note: "이름을 고르면 맨 앞에 부른 답에 불이 켜져요" },
  draw: { kicker: "출처의 수명 그리기", title: "출처 100개, 3주 뒤 몇 개?", note: "답을 보기 전에 창을 켜고 끄며 먼저 그려 보세요" },
  guard: { kicker: "하루 문지기", title: "AI 봇, 들일까 돌려보낼까", note: "실제 robots.txt 한 줄을 읽고 정해 보세요" },
  lost: { kicker: "분실물 보관소", title: "각주에서 빠진 글", note: "한 주 만에 AI 각주에서 빠진 글을 맡아 둬요" },
  preview: { kicker: "미리보기", title: "이 줄을 올리면", note: "robots.txt 한 줄에 각주의 도장이 바뀌어요" },
  generate: { kicker: "생성기", title: "robots.txt 만들기", note: "허용할 AI 봇을 고르면 llms.txt까지" },
  crawlers: { kicker: "크롤러별 현황", title: "누가 더 막혀 있을까", note: "AI 크롤러별 허용과 차단 표본 집계" },
  categories: { kicker: "카테고리", title: "분야별 열림 점수", note: "AI 추천 상위권과 하위권 비교" },
  about: { kicker: "방법과 한계", title: "이 수치를 읽는 법", note: "표본과 계산식, 선행 연구" },
};

export const cardImage = (page: string) => [{ url: `/card/${page}`, width: 1200, height: 630, alt: CARDS[page]?.title ?? "AI 출입 명부" }];
