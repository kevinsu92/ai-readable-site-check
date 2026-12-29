// 검문 결과를 남에게 보낼 때의 그림과 글. 창의 상태와 개수만 받으므로 답의 글도 주소도 사이트 이름도 담길 수 없다.
import type { ShareCard, WindowState } from "./share-card.ts";

export function gateShare({ states, ai, week, origin }: { states: WindowState[]; ai: string; week?: string; origin: string }): { card: ShareCard; text: string } {
  const shut = states.filter((s) => s === "shut").length;
  const unknown = states.filter((s) => s === "unknown").length;
  // 예시를 보낼 때는 내 답이 아니라는 것을 맨 앞에 적는다
  const kicker = week ? `예시: ${week} 주 AI의 답` : "AI 답 검문";
  const title = `출처 ${states.length}곳 중 ${shut}곳은 ${ai}의 검색 봇에게 오지 말라고 적어 둔 글`;
  const rest = unknown ? ` ${unknown}곳은 확인하지 못했어요.` : "";
  const limit = "robots.txt 기준이에요. 읽었다는 뜻도 위반이라는 뜻도 아니에요.";
  const link = `${origin}/gate`;
  return {
    card: { kicker, title, rows: [], windows: states, ...(rest && { sentence: rest.trim() }), foot: [limit, ...(week ? ["각주 출처 GenRank.com"] : []), `내 답도 검문: ${link.replace(/^https?:\/\//, "")}`] },
    text: `${kicker}. ${title}이었어요.${rest} ${limit}${week ? " 각주 출처 GenRank.com." : ""}\n내 답도 검문: ${link}`,
  };
}
