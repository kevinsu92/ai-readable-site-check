import { AI_CRAWLERS } from "./readiness.ts";

/** 의도 선택: 어떤 AI 크롤러를 들이고 막을지 한 번에 정한다 */
export type Intent = "search-only" | "allow-all" | "block-all";
export const INTENTS: { key: Intent; label: string; desc: string }[] = [
  { key: "search-only", label: "검색에는 노출, 학습에는 반대", desc: "AI 검색 봇과 사용자 요청 봇(OAI-SearchBot, Claude-SearchBot, PerplexityBot, ChatGPT-User)은 허용하고 학습용 봇(GPTBot, ClaudeBot, Google-Extended, CCBot, Bytespider)은 막습니다." },
  { key: "allow-all", label: "전부 허용", desc: "AI 크롤러 9종을 모두 허용합니다." },
  { key: "block-all", label: "전부 차단", desc: "AI 크롤러 9종을 모두 막습니다. 검색엔진(Googlebot 등)은 건드리지 않습니다." },
];
export function allowFor(intent: Intent): Record<string, boolean> {
  return Object.fromEntries(AI_CRAWLERS.map((c) => [c.token, intent === "allow-all" ? true : intent === "block-all" ? false : c.kind !== "train"]));
}
/** Cloudflare Content Signals Policy(2025-09-24)의 선호 신호. 법적 강제력이 없고 robots.txt 와 달리 접근을 막지 않는다. */
export const CONTENT_SIGNAL: Record<Intent, string> = {
  "search-only": "search=yes, ai-train=no",
  "allow-all": "search=yes, ai-input=yes, ai-train=yes",
  "block-all": "search=no, ai-input=no, ai-train=no",
};

export interface GenOptions {
  siteUrl: string; // https://example.com
  siteName: string;
  summary: string;
  allow: Record<string, boolean>; // token -> 허용 여부
  disallowPaths: string; // 줄바꿈 구분
  pages: { title: string; url: string; note: string }[];
  contentSignal?: string; // CONTENT_SIGNAL 의 값만 허용(고정 문자열)
}

/** 제어문자·개행(U+2028/2029 포함)을 공백으로 — 줄 주입 방지 */
export const oneLine = (s: string) => s.replace(/[\u0000-\u001f\u007f\u2028\u2029\u0085]+/g, " ").replace(/\s+/g, " ").trim();
const mdText = (s: string) => oneLine(s).replace(/[\[\]()<>]/g, "");

/** http/https URL 만 허용하고 origin 만 쓴다. 잘못된 값은 예시 도메인으로 대체 */
export function normalizeSite(url: string): string {
  const u = oneLine(url);
  if (!u) return "https://example.com";
  try {
    const x = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : `https://${u}`);
    if (x.protocol !== "http:" && x.protocol !== "https:") return "https://example.com";
    return x.origin;
  } catch {
    return "https://example.com";
  }
}
export const siteValid = (url: string) => {
  try {
    const u = oneLine(url);
    const x = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : `https://${u}`);
    return (x.protocol === "http:" || x.protocol === "https:") && x.hostname.includes(".");
  } catch {
    return false;
  }
};

export function buildRobots(o: GenOptions): string {
  const site = normalizeSite(o.siteUrl);
  const paths = o.disallowPaths.split(/[\r\n\u2028\u2029]+/).map((s) => oneLine(s).replace(/[\s#]/g, "")).filter(Boolean);
  const lines: string[] = ["# 생성: AI에게 읽히는 사이트인가 (GenRank.com 데이터 기반)", ""];
  for (const c of AI_CRAWLERS) {
    lines.push(`# ${c.operator}, ${c.purpose}`, `User-agent: ${c.ua}`, o.allow[c.token] ? "Allow: /" : "Disallow: /", "");
  }
  lines.push("User-agent: *");
  if (o.contentSignal && Object.values(CONTENT_SIGNAL).includes(o.contentSignal)) {
    lines.push("# Content-Signal: 선호 신호이며 법적 강제력이 없습니다(Cloudflare Content Signals Policy)", `Content-Signal: ${o.contentSignal}`);
  }
  if (paths.length) paths.forEach((p) => lines.push(`Disallow: ${p.startsWith("/") ? p : `/${p}`}`));
  else lines.push("Allow: /");
  if (o.siteUrl.trim()) lines.push("", `Sitemap: ${site}/sitemap.xml`);
  lines.push("");
  return lines.join("\n");
}

export function buildLlms(o: GenOptions): string {
  const site = normalizeSite(o.siteUrl);
  const out: string[] = [`# ${mdText(o.siteName) || "사이트 이름"}`, ""];
  if (oneLine(o.summary)) out.push(`> ${oneLine(o.summary)}`, "");
  const pages = o.pages.filter((p) => mdText(p.title) && oneLine(p.url));
  out.push("## 주요 페이지", "");
  if (!pages.length) out.push(`- [홈](${site}/): 대표 페이지`);
  for (const p of pages) {
    const raw = oneLine(p.url).replace(/[()<>\s]/g, "");
    let href = `${site}/`;
    try { href = new URL(raw, `${site}/`).protocol.startsWith("http") ? new URL(raw, `${site}/`).href : href; } catch { /* 잘못된 주소는 홈으로 */ }
    const note = mdText(p.note);
    out.push(`- [${mdText(p.title)}](${href})${note ? `: ${note}` : ""}`);
  }
  out.push("");
  return out.join("\n");
}
