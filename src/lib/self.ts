import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GET as llmsGet } from "@/app/llms.txt/route";
import { SITE_URL } from "./genrank.ts";
import { judge, parseRobots } from "./robots-parse.ts";
import { AI_CRAWLERS, fixes, readiness, stamps } from "./readiness.ts";
import type { CrawlerState, Reading } from "./types.ts";

/** 이 사이트의 robots.txt·sitemap·llms.txt 를 /check 와 같은 판정 로직으로 빌드 때 점검한다. */
export async function selfCheck() {
  const r = robots();
  const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
  const text = rules
    .map((x) => {
      const ua = Array.isArray(x.userAgent) ? x.userAgent : [x.userAgent ?? "*"];
      const list = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []);
      return [...ua.map((u) => `User-agent: ${u}`), ...list(x.allow).map((p) => `Allow: ${p}`), ...list(x.disallow).map((p) => `Disallow: ${p}`)].join("\n");
    })
    .join("\n\n") + `\n\nSitemap: ${r.sitemap}\n`;
  const parsed = parseRobots(text);
  const crawlers = Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, judge(parsed.groups, c.ua)])) as Record<string, CrawlerState>;
  const llms = (await llmsGet().text()).trim();
  const reading: Reading = {
    robots: "found",
    status: 200,
    crawlers,
    sitemap: sitemap().length > 0 && parsed.sitemaps.length > 0,
    llms_txt: llms.startsWith("#") && /https?:\/\//.test(llms),
    https: SITE_URL.startsWith("https://"),
  };
  return { reading, score: readiness(reading), stamps: stamps(reading), todo: fixes(reading), host: SITE_URL.replace(/^https?:\/\//, "") };
}
