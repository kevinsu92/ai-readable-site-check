// AI 봇이 JavaScript 를 실행하지 않고 HTML 만 읽었을 때 보이는 글자를 뽑는다.
// 입력은 safe-fetch 가 이미 200KB 로 자른 문자열이다. 닫히지 않는 '<' 가 많으면 `<[^>]*>` 꼴 정규식이 길이의 제곱만큼 걸리므로 boundTags 를 먼저 거친다.

export interface BotView {
  title: string;
  description: string;
  h1: string[];
  headings: string[]; // h2·h3
  preview: string; // 본문 앞부분
  textChars: number; // 보이는 글자 수(공백 정리 후)
  links: number;
  jsonLd: number; // application/ld+json 개수
  noscriptChars: number;
  scripts: number;
  scriptShare: number; // 스크립트 글자가 HTML 전체에서 차지하는 비율(0~1)
  htmlChars: number;
}

export type BotSuspicion =
  | { level: "ok" }
  | { level: "suspect" | "empty"; reason: string };

const PREVIEW_CHARS = 300;
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,6});/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : " ";
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}

const MAX_TAG = 8000;
/** MAX_TAG 안에 '>' 가 없는 '<' 는 태그의 시작이 아니므로 공백으로 바꾼다. 한 번만 훑는다. */
export function boundTags(html: string): string {
  let gt = -1;
  return html.replace(/</g, (lt, i: number) => {
    if (gt < i) { gt = html.indexOf(">", i); if (gt < 0) gt = Infinity; }
    return gt - i > MAX_TAG ? " " : lt;
  });
}

const squash = (s: string) => decodeEntities(s.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}…` : s);

function blocks(html: string, tag: string): string[] {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)(?:<\\/${tag}>|$)`, "gi");
  const out: string[] = [];
  for (const m of html.matchAll(re)) { out.push(m[1]); if (out.length >= 200) break; }
  return out;
}

function metaContent(html: string, key: "name" | "property", val: string): string {
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const k = new RegExp(`${key}\\s*=\\s*["']${val}["']`, "i");
    if (!k.test(tag)) continue;
    const c = tag.match(/content\s*=\s*"([^"]*)"|content\s*=\s*'([^']*)'/i);
    if (c) return squash(c[1] ?? c[2] ?? "");
  }
  return "";
}

export function extractBotView(source: string): BotView {
  const html = boundTags(source);
  const scriptBlocks = blocks(html, "script");
  const jsonLd = [...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>/gi)].length;
  const scriptChars = scriptBlocks.reduce((a, b) => a + b.length, 0);
  const noscript = blocks(html, "noscript").map(squash).join(" ");
  const title = squash(blocks(html, "title")[0] ?? "");

  let body = html.replace(/<!--[\s\S]*?(?:-->|$)/g, " ");
  const bodyOpen = body.search(/<body\b/i);
  if (bodyOpen >= 0) body = body.slice(bodyOpen);
  else body = body.replace(/<head\b[\s\S]*?(?:<\/head>|$)/gi, " ");
  for (const t of ["script", "style", "noscript", "template", "svg", "iframe"]) {
    body = body.replace(new RegExp(`<${t}\\b[\\s\\S]*?(?:<\\/${t}>|$)`, "gi"), " ");
  }
  const text = squash(body);
  const hs = (tag: string) => blocks(body, tag).map(squash).filter(Boolean).slice(0, 8).map((x) => clip(x, 80));
  return {
    title: clip(title, 120),
    description: clip(metaContent(html, "name", "description"), 200),
    h1: hs("h1").slice(0, 3),
    headings: [...hs("h2"), ...hs("h3")].slice(0, 8),
    preview: clip(text, PREVIEW_CHARS),
    textChars: text.length,
    links: [...body.matchAll(/<a\b[^>]*\bhref\s*=/gi)].length,
    jsonLd,
    noscriptChars: noscript.length,
    scripts: scriptBlocks.length,
    scriptShare: html.length ? Math.round((scriptChars / html.length) * 100) / 100 : 0,
    htmlChars: html.length,
  };
}

/** 단정하지 않는다: ‘의심’과 근거 수치만 낸다. */
export function judgeBotView(v: BotView): BotSuspicion {
  const share = Math.round(v.scriptShare * 100);
  if (v.textChars < 50) {
    return { level: "empty", reason: `JavaScript 없이 읽히는 본문 글자가 ${v.textChars}자뿐이에요(HTML 중 스크립트 ${share}%, 스크립트 ${v.scripts}개).` };
  }
  if (v.textChars < 300 && (v.scriptShare >= 0.5 || v.scripts >= 5)) {
    return { level: "suspect", reason: `읽히는 본문 글자가 ${v.textChars}자로 적고 HTML 중 스크립트가 ${share}%(${v.scripts}개)예요. 내용 대부분을 JavaScript 로 그리는 사이트일 수 있어요.` };
  }
  return { level: "ok" };
}
