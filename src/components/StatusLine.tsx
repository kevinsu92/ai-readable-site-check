import type { DataStatus } from "@/lib/live";
import { kstDateTime } from "@/lib/date";
import { formatWeek } from "@/lib/genrank";

/** 화면 수치가 'GenRank API 에서 방금 읽은 값'인지 '저장본'인지, 왜 저장본인지를 보여 준다 */
export function StatusLine({ s, every, href, what }: { s: DataStatus; every: string; href: string; what: string }) {
  return (
    <p className={`source status status-${s.source}`} role="status">
      {s.source === "live" ? (
        <>
          <b>GenRank.com에서 읽음</b> · {what} · {s.fetchedAt ? kstDateTime(s.fetchedAt) : ""}{s.week ? ` · 측정 ${formatWeek(s.week)}` : ""} · {every}마다 새로 읽어요 · <a href={href} rel="noopener">GenRank 원문</a>
        </>
      ) : (
        <>
          <b>저장해 둔 값</b> · {what}{s.week ? ` · 측정 ${formatWeek(s.week)}` : ""}{s.why ? ` · ${s.why}` : ""} · <a href={href} rel="noopener">GenRank 원문</a>
        </>
      )}
    </p>
  );
}
