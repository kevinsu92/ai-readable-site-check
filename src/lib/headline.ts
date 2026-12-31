// 허가증 맨 위 한 줄: 점검 결과(홈 차단 여부)에 GenRank 의 인용 기록을 나란히 놓는다. 점수 계산은 건드리지 않는다.
// 상관을 나란히 보인 것일 뿐이므로 '막아서 덜/더 인용' 같은 인과 표현을 쓰지 않는다.

export interface HeadlineInput {
  closed: number; // 홈(/)이 막힌 AI 크롤러 수
  total: number; // 점검한 AI 크롤러 종 수
  judged: boolean; // 크롤러 판정 가능 여부
  serverBlocked: boolean; // 서버가 AI 봇 요청을 거절
  partial: number; // 일부 경로를 제한한 크롤러 수
  state: "found" | "not_found" | "unknown"; // GenRank 조회 상태
  live?: boolean;
  liveAnswers?: number | null; // 최근 4주 인용 답변 수(실시간)
  saved?: { responses: number; week: string | null } | null; // 인용 상위 도메인 목록에 있을 때
  footnotes?: number; // 저장한 각주 표본에 실린 횟수
  homeUnread?: boolean; // 홈 요청이 거절되거나 실패해 robots.txt 로만 판정
  robotsUnread?: boolean; // robots.txt 를 읽지 못했다(403, 넘어가기 반복). 규칙으로는 열림이지만 확인한 것은 아니다
}

export interface Headline { text: string; note: string | null }

export const HEADLINE_NOTE = "AI가 인용한 기록과 robots.txt는 확인한 시점이 달라요.";

const n = (x: number) => x.toLocaleString("ko-KR");

export function buildHeadline(i: HeadlineInput): Headline {
  const count = i.liveAnswers && i.liveAnswers > 0 ? { n: i.liveAnswers, when: "브랜드 기록, 최근 4주" } : i.saved && i.saved.responses > 0 ? { n: i.saved.responses, when: i.saved.week ? `${i.saved.week} 주 인용 출처 집계` : "저장해 둔 인용 출처 집계" } : null;
  // 홈을 받지 못했으면 열림은 robots.txt 에 적힌 말일 뿐이다
  const byRule = i.homeUnread ? "robots.txt 로는 " : "";
  const access = !i.judged
    ? "AI 크롤러 허용 여부는 판정하지 못했어요"
    : i.closed > 0
      ? `홈이 AI 크롤러 ${i.total}종 중 ${i.closed}종에 막혀 있어요`
      : i.serverBlocked
        ? "robots.txt 는 열려 있지만 서버가 AI 봇 요청을 거절해요"
        : i.robotsUnread
          ? "robots.txt 를 읽지 못해 막는 줄은 확인하지 못했어요"
          : i.partial > 0
          ? `${byRule}${byRule ? "홈이" : "홈은"} 열려 있고 AI 크롤러 ${i.partial}종은 일부 경로를 제한해요`
          : `${byRule}AI 크롤러에 열려 있어요`;
  // 각주 횟수가 위에 있으면 세는 법이 다른 브랜드 기록 수를 겹쳐 말하지 않는다
  if (count && !i.footnotes) {
    const blocked = i.judged && (i.closed > 0 || i.serverBlocked);
    return {
      text: blocked ? `GenRank 집계에서 AI 답변이 ${n(count.n)}건(${count.when}) 인용한 사이트인데 ${access}.` : `GenRank 집계에서 AI 답변이 ${n(count.n)}건(${count.when}) 인용한 사이트이고, ${access}.`,
      note: HEADLINE_NOTE,
    };
  }
  // 위에 각주 횟수가 보이는데 '인용 기록이 없다'고 하면 서로 어긋난다
  if (i.footnotes) return { text: `각주 표본에 ${n(i.footnotes)}번 실린 사이트${i.judged && (i.closed > 0 || i.serverBlocked) ? "인데" : "이고,"} ${access}.`, note: HEADLINE_NOTE };
  // 인용 0건이 확인된 경우(실시간 조회)만 '기록 없음', 조회를 못 했으면 '확인하지 못했어요'
  const none = i.state === "not_found" || (i.state === "found" && i.live && i.liveAnswers === 0);
  return { text: `${none ? "GenRank 인용 기록이 없어요." : "GenRank 인용 기록은 확인하지 못했어요."} ${access}.`, note: null };
}
