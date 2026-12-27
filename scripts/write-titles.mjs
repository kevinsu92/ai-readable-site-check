// 질문마다 Claude 와 GPT 가 각주로 단 글 제목을 모은다(/write 화면). 답 하나에서 같은 주소는 한 번만 센다.
import { platformOf } from "../src/lib/footnotes/platforms.ts";

const RENTED = (host) => platformOf(host) !== null || /(^|\.)instagram\.com$/.test(host);

export function writeTitles(weeks) {
  const q = {};
  let footnotes = 0, rented = 0;
  for (const list of weeks) for (const item of list) for (const r of item.data.responses) {
    if (!/^(anthropic|openai)\//.test(r.model_id)) continue;
    for (const c of new Map((r.citations ?? []).map((x) => [x.url, x])).values()) {
      if (!URL.canParse(c.url) || !/^https?:/i.test(c.url)) continue;
      footnotes++;
      const host = new URL(c.url).hostname.toLowerCase().replace(/^www\./, "");
      if (RENTED(host)) rented++;
      const e = (q[item.slug] ??= { slug: item.slug, text: item.data.question.text, seen: {} });
      if (c.title) (e.seen[c.url] ??= { title: c.title, url: c.url, host, n: 0 }).n++;
    }
  }
  return {
    from: weeks[0][0].data.week_start, week: weeks.at(-1)[0].data.week_start, footnotes, rented,
    // 여러 답에 거듭 달린 순서로 여섯 개. 같은 수면 주소 순서라 매번 같다.
    questions: Object.values(q).map(({ slug, text, seen }) => ({ slug, text, titles: Object.values(seen).sort((a, b) => b.n - a.n || a.url.localeCompare(b.url)).slice(0, 6) })),
  };
}
