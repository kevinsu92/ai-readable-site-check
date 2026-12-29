// 붙여 넣은 글을 HTML 로 옮길 때 모든 글자를 이스케이프한다. 주소는 http(s) 만 받는다.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** "myshop.co.kr/menu" 처럼 적어도 받는다. http(s) 가 아니거나 점 없는 이름이면 null. */
export function pageUrl(input: string): URL | null {
  const s = input.trim();
  if (!s || /\s/.test(s) || /^[a-z][a-z0-9+.-]*:(?!\/\/|\d)/i.test(s)) return null;
  const full = /^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`;
  if (!URL.canParse(full)) return null;
  const u = new URL(full);
  return /^https?:$/.test(u.protocol) && u.hostname.includes(".") && !u.username && !u.password && !/^[\d.]+$/.test(u.hostname) ? u : null;
}

// 눈에 안 보이는데 파일을 망치는 글자(제어, 방향 바꿈, 짝 없는 대리 코드). 이모지를 잇는 U+200D 는 남긴다.
const clean = (s: string) => s.replace(/\r\n?/g, "\n")
  .replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200B\u2028\u2029\u202A-\u202E\u2066-\u2069\uFEFF]/g, "")
  .replace(/\p{Surrogate}/gu, "");

/** 눈에 보이는 글자가 하나도 없으면 빈 글이다. */
export const blank = (s: string) => !clean(s).replace(/[\s\u00AD\u200B-\u200D\u2060\u3164\uFEFF]/g, "");

export function buildPage(o: { title: string; body: string; date: string; canonical?: URL | null; question?: string; answer?: string; source?: string }): string {
  const title = clean(o.title).replace(/\s+/g, " ").trim();
  const paragraphs = clean(o.body).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  // 내 답을 적었을 때만 고른 질문이 파일에 들어간다.
  const answer = o.question && o.answer && !blank(o.answer) ? clean(o.answer).replace(/\s+/g, " ").trim() : "";
  const description = [...(answer || paragraphs.join(" ").replace(/\s+/g, " "))].slice(0, 150).join("");
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${o.canonical ? `<meta property="og:url" content="${esc(o.canonical.href)}">\n` : ""}<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "BlogPosting", headline: title, description, datePublished: o.date, inLanguage: "ko", ...(o.canonical && { mainEntityOfPage: o.canonical.href }) }).replace(/</g, "\\u003c")}</script>
${o.canonical ? `<link rel="canonical" href="${esc(o.canonical.href)}">\n` : ""}<style>body{max-width:40em;margin:0 auto;padding:16px;font:17px/1.7 system-ui,sans-serif;word-break:keep-all;overflow-wrap:anywhere}</style>
</head>
<body>
<article>
<h1>${esc(title)}</h1>
<p><time datetime="${esc(o.date)}">${esc(o.date.replace(/^(\d{4})-0?(\d+)-0?(\d+)$/, "$1년 $2월 $3일"))}</time></p>
${answer ? `<h2>${esc(o.question!)}</h2>\n<p>${esc(answer)}</p>\n${o.source ? `<p><small>질문 출처: <a href="${esc(o.source)}">GenRank.com</a></small></p>\n` : ""}` : ""}${paragraphs.map((p) => `<p>${esc(p).replace(/\n/g, "<br>\n")}</p>`).join("\n")}
</article>
</body>
</html>
`;
}

/** 검색용 봇 네 곳. 이 묶음을 따로 두면 그 봇은 * 묶음을 읽지 않으므로 막아 둔 경로는 함께 옮겨 적어야 한다. */
export const ROBOTS_LINES = ["User-agent: OAI-SearchBot", "User-agent: Claude-SearchBot", "User-agent: Googlebot", "User-agent: Yeti", "Allow: /"].join("\n");

export const sitemapLine = (u: URL, date: string) => `<url><loc>${esc(u.href)}</loc><lastmod>${esc(date)}</lastmod></url>`;
