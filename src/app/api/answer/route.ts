import { NextResponse, type NextRequest } from "next/server";
import { allow, clientIp } from "@/lib/rate-limit";
import { safeGet } from "@/lib/safe-fetch";
import { siteCap } from "@/lib/outbound-cap";
import { cleanUrl, isShareLink, judgeLinks, MAX_LINKS } from "@/lib/answer";

// 주소를 받아 그 사이트의 robots.txt 만 읽는다. 저장하지 않고 글 쪽은 요청하지 않는다.
export const dynamic = "force-dynamic";
export const maxDuration = 40;

const MAX_BODY = 64 * 1024;
const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: NextRequest) {
  if (!allow(`answer:${clientIp(req.headers)}`, 6)) return json({ message: "요청이 많아요. 1분 뒤에 다시 시도해 주세요." }, 429);
  // json 이 아니면 받지 않는다: 남의 페이지가 방문자 몰래 보내는 단순 요청을 막는다
  if (!req.headers.get("content-type")?.startsWith("application/json")) return json({ message: "보내는 형식이 달라요." }, 415);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return json({ message: "너무 길어요." }, 413);
  const text = await req.text();
  if (text.length > MAX_BODY) return json({ message: "너무 길어요." }, 413);
  let body: { urls?: unknown } | null = null;
  try { body = JSON.parse(text); } catch { /* 아래에서 400 */ }
  const raw = Array.isArray(body?.urls) ? body.urls.filter((u): u is string => typeof u === "string" && u.length < 2000).slice(0, MAX_LINKS) : [];
  const urls = [...new Set(raw.map(cleanUrl).filter((u): u is string => !!u && !isShareLink(u)))];
  if (!urls.length) return json({ message: "읽을 수 있는 주소가 없어요." }, 400);
  // 하위 도메인과 리다이렉트를 합쳐 한 등록 도메인에 요청 하나당 8번, 1분에 30번까지. 넘으면 모름.
  const beforeHop = siteCap();
  const items = await judgeLinks(urls, (host, scheme) =>
    // 같은 사이트를 여러 사람이 몰아 묻는 것도 1분에 10번까지. 넘으면 모름.
    allow(`answer-host:${host}`, 10) ? safeGet(host, "/robots.txt", { scheme, maxBytes: 512 * 1024, anyCharset: true, beforeHop }) : Promise.resolve({ status: 429, text: "" }));
  return json({ items });
}
