import fs from "node:fs";
import path from "node:path";
import { watchCalendar, watchHost } from "@/lib/footnotes/calendar";
import { getFootnotes } from "@/lib/footnotes/data";
import type { Week } from "@/lib/footnotes/weekly";
import { SITE_URL } from "@/lib/genrank";

/** 달력 구독 주소. 예: webcal://…/watch/daangn.com */
export async function GET(_req: Request, { params }: { params: Promise<{ domain: string }> }) {
  const host = watchHost((await params).domain);
  const d = getFootnotes();
  if (!host || !d.weekStart) return new Response("구독할 수 있는 사이트 주소가 아니거나 각주 자료가 없어요.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  let weeks: Week[] = [];
  try { weeks = (JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "derived", "door-weeks.json"), "utf8")) as { weeks: Week[] }).weeks; } catch { /* 지난 주 자료가 없으면 이번 주만 */ }
  return new Response(watchCalendar(d, weeks, host, SITE_URL), {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `inline; filename="${host}.ics"`, "cache-control": "public, max-age=3600" },
  });
}
