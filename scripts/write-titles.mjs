// 질문마다 Claude 와 GPT 가 각주로 단 글 제목을 모은다(/write 화면). 답 하나에서 같은 주소는 한 번만 센다.
import { platformOf } from "../src/lib/footnotes/platforms.ts";

const RENTED = (host) => platformOf(host) !== null || /(^|\.)instagram\.com$/.test(host);

// 같은 제목은 하나, 한 사이트는 두 개까지. 여덟 글자가 안 되는 제목("Pricing" 등)은 뺀다.
function pick(list) {
  const titles = new Set(), hosts = {};
  return list.sort((a, b) => b.n - a.n || a.url.localeCompare(b.url)).filter((t) => {
    const key = t.title.replace(/\s+/g, " ").trim().toLowerCase();
    if (t.title.trim().length < 8 || titles.has(key) || (hosts[t.host] ?? 0) >= 2) return false;
    titles.add(key); hosts[t.host] = (hosts[t.host] ?? 0) + 1;
    return true;
  }).slice(0, 6);
}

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
      const e = (q[item.slug] ??= { slug: item.slug, text: item.data.question.text, n: 0, rented: 0, seen: {} });
      e.n++;
      if (RENTED(host)) e.rented++;
      // 그림 글자가 깨져 네모로 남은 것은 지운다.
      const title = (c.title ?? "").replace(/[\u25A0\u25A1\uFFFD]|\p{Co}/gu, "").replace(/\s+/g, " ").trim();
      if (title) (e.seen[c.url] ??= { title, url: c.url, host, n: 0 }).n++;
    }
  }
  return {
    from: weeks[0][0].data.week_start, week: weeks.at(-1)[0].data.week_start, footnotes, rented,
    // 여러 답에 거듭 달린 순서로 여섯 개. 같은 수면 주소 순서라 매번 같다.
    questions: Object.values(q).map(({ slug, text, n, rented, seen }) => ({ slug, text, n, rented, titles: pick(Object.values(seen)) })),
  };
}
