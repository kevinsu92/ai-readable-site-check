// 한 주의 원응답에서 글을 올려 두는 곳(네이버 블로그 등)의 각주를 AI 별로 센다. 답 하나에서 같은 주소는 한 번만 센다.
import { platformOf, PLATFORMS } from "../src/lib/footnotes/platforms.ts";

export function blogWeek(list) {
  const out = { week: list[0].data.week_start, chatAnswers: 0, chat: 0, search: 0, platforms: Object.fromEntries(Object.keys(PLATFORMS).map((k) => [k, {}])) };
  for (const q of list) for (const r of q.data.responses) {
    const search = r.model_id.startsWith("serpapi/");
    if (!search) out.chatAnswers++;
    for (const url of new Set((r.citations ?? []).map((c) => c.url))) {
      const p = URL.canParse(url) && platformOf(new URL(url).hostname);
      if (!p) continue;
      out.platforms[p][r.model_id] = (out.platforms[p][r.model_id] ?? 0) + 1;
      if (p === "naverblog") out[search ? "search" : "chat"]++;
    }
  }
  return out;
}
