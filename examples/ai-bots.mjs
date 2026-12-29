#!/usr/bin/env node
// robots.txt 가 AI 검색 봇에게 문을 열었는지 봅니다. 이 파일 하나만 복사해 쓰면 됩니다. (MIT, Node 18 이상, 설치와 API 키 없음)
//
//   node ai-bots.mjs example.com              첫 화면을 봅니다
//   node ai-bots.mjs example.com/blog/post    글 하나를 봅니다
//   node ai-bots.mjs public/robots.txt /blog  배포 전에 파일을 봅니다
//
// 끝난 값: 0 = 검색 봇에게 모두 열림, 1 = 닫힌 검색 봇이 있음, 2 = 읽지 못함. CI 에 한 줄로 넣을 수 있습니다.
// 요청은 그 사이트의 /robots.txt 만 보냅니다. 규칙에 적힌 것을 판정할 뿐 봇이 실제로 지키는지는 알 수 없습니다.
// 원본: https://github.com/kevinsu92/ai-readable-site-check
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const BOTS = [
  ["Claude-SearchBot", "검색"], ["OAI-SearchBot", "검색"], ["PerplexityBot", "검색"], ["Googlebot", "검색"], ["Yeti", "검색"],
  ["Claude-User", "사용자 요청"], ["ChatGPT-User", "사용자 요청"],
  ["ClaudeBot", "학습"], ["GPTBot", "학습"], ["Google-Extended", "학습"],
];

function parse(text) {
  const groups = [];
  let cur = null, lastWasAgent = false;
  for (const raw of text.split(/\r\n|\r|\n/)) {
    const m = raw.replace(/#.*$/, "").trim().match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase(), value = m[2].trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) groups.push((cur = { agents: [], rules: [] }));
      cur.agents.push(value.toLowerCase());
    } else if (cur && (key === "allow" || key === "disallow") && value && value.length <= 4096) {
      cur.rules.push({ allow: key === "allow", path: value, line: raw.trim() });
    }
    if (key !== "sitemap") lastWasAgent = key === "user-agent";
  }
  return groups;
}

// '*' 는 아무 글자, 끝의 '$' 는 경로 끝. 정규식을 쓰지 않아 긴 규칙에도 멈추지 않습니다.
function match(pattern, path) {
  const p = pattern.endsWith("$") ? pattern.slice(0, -1) : pattern + "*";
  let i = 0, j = 0, star = -1, mark = 0;
  while (i < path.length) {
    if (j < p.length && p[j] === "*") { star = j++; mark = i; }
    else if (j < p.length && p[j] === path[i]) { i++; j++; }
    else if (star >= 0) { j = star + 1; i = ++mark; }
    else return false;
  }
  while (p[j] === "*") j++;
  return j === p.length;
}

/** 막는 규칙이 있으면 그 줄을, 열려 있으면 null. 가장 긴 규칙이 이기고 길이가 같으면 허용입니다(RFC 9309). */
export function blockedBy(robots, bot, path) {
  const groups = parse(robots);
  let mine = groups.filter((g) => g.agents.includes(bot.toLowerCase()));
  if (!mine.length) mine = groups.filter((g) => g.agents.includes("*"));
  let best = null;
  for (const r of mine.flatMap((g) => g.rules)) {
    if (!match(r.path, path)) continue;
    if (!best || r.path.length > best.path.length || (r.path.length === best.path.length && r.allow)) best = r;
  }
  return best && !best.allow ? best.line : null;
}

const pathOf = (p) => { const u = new URL(p.startsWith("/") ? p : `/${p}`, "https://x.invalid"); return u.pathname + u.search; };
const cut = (text) => new TextDecoder().decode(new TextEncoder().encode(text).slice(0, 500 * 1024));

/** robots.txt 를 읽습니다. 4xx 와 HTML 응답은 규칙 없음, 429 와 5xx 와 연결 실패는 모름(null)입니다. */
export async function readRobots(origin) {
  try {
    const res = await fetch(new URL("/robots.txt", origin), {
      headers: { "user-agent": "ai-bots-check/1.0 (+https://github.com/kevinsu92/ai-readable-site-check)" },
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 429 || res.status >= 500) return { text: null, note: `HTTP ${res.status}` };
    if (!res.ok) return { text: "", note: `robots.txt 없음 (HTTP ${res.status})` };
    const text = cut(await res.text());
    return /<html[\s>]/i.test(text.slice(0, 500)) ? { text: "", note: "robots.txt 자리에 HTML 이 와서 규칙 없음으로 봄" } : { text, note: "robots.txt 읽음" };
  } catch (e) {
    return { text: null, note: e.name === "TimeoutError" ? "8초 안에 응답 없음" : "연결 실패" };
  }
}

async function main([target, sub]) {
  if (!target) {
    console.log("쓰는 법: node ai-bots.mjs <도메인 또는 robots.txt 파일> [경로]");
    return 2;
  }
  let robots, path, label;
  if (existsSync(target)) {
    robots = { text: cut(readFileSync(target, "utf8")), note: "파일 읽음" };
    path = pathOf(sub ?? "/");
    label = target;
  } else {
    let url;
    try { url = new URL(/^https?:\/\//i.test(target) ? target : `https://${target}`); } catch { url = null; }
    if (!url || !url.hostname.includes(".") || url.hostname === "robots.txt") {
      console.log(`파일도 주소도 아닙니다: ${target}`);
      return 2;
    }
    robots = await readRobots(url.origin);
    path = sub ? pathOf(sub) : url.pathname === "/robots.txt" ? "/" : url.pathname + url.search;
    label = url.host;
  }
  console.log(`${label}  경로 ${path}  (${robots.note})`);
  if (robots.text === null) {
    console.log("읽지 못해 열렸는지 모릅니다. 잠시 뒤에 다시 해 주세요.");
    return 2;
  }
  let shut = 0;
  for (const [bot, kind] of BOTS) {
    const rule = blockedBy(robots.text, bot, path);
    if (rule && kind === "검색") shut++;
    console.log(`  ${rule ? "닫힘" : "열림"}  ${bot.padEnd(18)}${kind}${rule ? `  ← ${rule}` : ""}`);
  }
  console.log(shut ? `검색 봇 ${shut}곳이 닫혀 있습니다.` : "검색 봇에게는 모두 열려 있습니다.");
  return shut ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  process.exitCode = await main(process.argv.slice(2));
}
