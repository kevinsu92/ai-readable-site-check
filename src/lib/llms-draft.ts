// 입력 도메인의 홈페이지(제목·소개 문장·메뉴 링크)에서 llms.txt 초안을 만든다. 예시 문구 대신 실제로 읽은 값을 쓰고,
// 소개 문장을 찾지 못하면 그 자리에 '채워 달라'는 안내 줄을 넣고 needsInput 으로 알린다.
import { boundTags } from "./bot-view.ts";
import { oneLine } from "./generate.ts";

export interface HomeMeta { title: string; description: string; siteName: string; links: { text: string; href: string }[] }

const ENT: Record<string, string> = { "&amp;": "&", "&quot;": '"', "&#39;": "'", "&#x27;": "'", "&lt;": "<", "&gt;": ">", "&nbsp;": " " };
const decode = (s: string) => s.replace(/&(amp|quot|lt|gt|nbsp|#39|#x27);/g, (m) => ENT[m] ?? m);
const clean = (s: string, max: number) => oneLine(decode(s)).replace(/[\[\]()<>]/g, "").slice(0, max).trim();

/** 홈페이지 HTML(앞부분)에서 제목·소개·사이트 이름·내부 링크를 뽑는다 */
export function parseHome(html: string, host: string): HomeMeta {
  const head = boundTags(html.slice(0, 200_000));
  const title = clean((head.match(/<title[^>]*>([^<]{1,300})<\/title>/i) ?? [])[1] ?? "", 80);
  const meta = (re: RegExp) => clean((head.match(re) ?? [])[1] ?? "", 200);
  const description = meta(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']{10,400})["']/i) || meta(/<meta[^>]+content=["']([^"']{10,400})["'][^>]*name=["']description["']/i) || meta(/<meta[^>]+property=["']og:description["'][^>]*content=["']([^"']{10,400})["']/i);
  const siteName = meta(/<meta[^>]+property=["']og:site_name["'][^>]*content=["']([^"']{1,80})["']/i);
  const links: { text: string; href: string }[] = [];
  const seen = new Set<string>();
  const re = /<a\s[^>]*href=["']([^"']{1,120})["'][^>]*>([^<]{2,40})<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(head)) && links.length < 5) {
    let path = m[1];
    const abs = path.match(/^https?:\/\/([^/]+)(\/.*)?$/i);
    if (abs) { if (abs[1].toLowerCase().replace(/^www\./, "") !== host.replace(/^www\./, "")) continue; path = abs[2] ?? "/"; }
    if (!path.startsWith("/") || path === "/" || path.startsWith("//") || /[?#]/.test(path)) continue;
    const text = clean(m[2], 30);
    if (!text || /^(로그인|회원가입|login|sign ?in|cart|장바구니)$/i.test(text) || seen.has(path)) continue;
    seen.add(path);
    links.push({ text, href: path });
  }
  return { title, description, siteName, links };
}

export const NEEDS_INPUT_LINE = "> (여기에 이 사이트가 무엇을 하는지 한 문장을 적어 주세요. 홈페이지에서 소개 문장을 찾지 못했습니다.)";

/** 초안 만들기: 실제로 읽은 값만 쓴다 */
export function buildLlmsDraft(host: string, home: HomeMeta | null, hasSitemap: boolean): { text: string; needsInput: boolean } {
  const site = `https://${host}`;
  const name = home?.siteName || home?.title.split(/[|\-–—·:]/)[0].trim() || host;
  const desc = home?.description ?? "";
  const lines: string[] = [`# ${name || host}`, "", desc ? `> ${desc}` : NEEDS_INPUT_LINE, "", "## 주요 페이지", ""];
  lines.push(`- [홈](${site}/)${home?.title ? `: ${home.title}` : ""}`);
  for (const l of home?.links ?? []) lines.push(`- [${l.text}](${site}${l.href})`);
  if (hasSitemap) lines.push(`- [사이트맵](${site}/sitemap.xml): 전체 페이지 목록`);
  lines.push("");
  return { text: lines.join("\n"), needsInput: !desc };
}
