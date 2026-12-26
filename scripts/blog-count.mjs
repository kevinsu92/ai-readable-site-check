// 한 주의 원응답에서 네이버 블로그 각주를 센다. 채팅형 AI 와 검색창 AI(serpapi)를 나눈다.
const BLOG = new Set(["blog.naver.com", "m.blog.naver.com"]);
export function blogWeek(list) {
  const out = { week: list[0].data.week_start, chatAnswers: 0, chat: 0, search: 0 };
  for (const q of list) for (const r of q.data.responses) {
    const n = [...new Set((r.citations ?? []).map((c) => c.url))].filter((u) => URL.canParse(u) && BLOG.has(new URL(u).hostname)).length;
    if (r.model_id.startsWith("serpapi/")) out.search += n;
    else { out.chatAnswers++; out.chat += n; }
  }
  return out;
}
