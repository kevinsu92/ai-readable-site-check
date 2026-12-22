import { AI_CRAWLERS } from "./readiness.ts";

export interface GenOptions {
  siteUrl: string; // https://example.com
  siteName: string;
  summary: string;
  allow: Record<string, boolean>; // token -> 허용 여부
  disallowPaths: string; // 줄바꿈 구분
  pages: { title: string; url: string; note: string }[];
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
    lines.push(`# ${c.operator} · ${c.purpose}`, `User-agent: ${c.ua}`, o.allow[c.token] ? "Allow: /" : "Disallow: /", "");
  }
  lines.push("User-agent: *");
  if (paths.length) paths.forEach((p) => lines.push(`Disallow: ${p.startsWith("/") ? p : `/${p}`}`));
  else lines.push("Allow: /");
  lines.push("", `Sitemap: ${site}/sitemap.xml`, "");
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
