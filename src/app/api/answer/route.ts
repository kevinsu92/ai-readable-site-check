import { NextResponse, type NextRequest } from "next/server";
import { allow, clientIp } from "@/lib/rate-limit";
import { safeGet } from "@/lib/safe-fetch";
import { cleanUrl, isShareLink, judgeLinks, MAX_LINKS } from "@/lib/answer";

// 주소를 받아 그 사이트의 robots.txt 만 읽는다. 저장하지 않고 글 쪽은 요청하지 않는다.
export const dynamic = "force-dynamic";
export const maxDuration = 40;

const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });

export async function POST(req: NextRequest) {
  if (!allow(`answer:${clientIp(req.headers)}`, 6)) return json({ message: "요청이 많아요. 1분 뒤에 다시 시도해 주세요." }, 429);
  const body = await req.json().catch(() => null) as { urls?: unknown } | null;
  const raw = Array.isArray(body?.urls) ? body.urls.filter((u): u is string => typeof u === "string" && u.length < 2000).slice(0, MAX_LINKS) : [];
  const urls = [...new Set(raw.map(cleanUrl).filter((u): u is string => !!u && !isShareLink(u)))];
  if (!urls.length) return json({ message: "읽을 수 있는 주소가 없어요." }, 400);
  const items = await judgeLinks(urls, (host, scheme) => safeGet(host, "/robots.txt", { scheme, maxBytes: 512 * 1024, anyCharset: true }));
  return json({ items });
}
