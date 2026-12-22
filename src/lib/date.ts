// 화면에 나오는 모든 날짜는 한국 표준시(Asia/Seoul, KST) 기준으로 만든다. 데이터의 ISO 시각은 UTC 라
// 그대로 앞 10자리를 자르면 하루 어긋날 수 있다(예: 2026-12-21T16:02Z = 2026-12-22 01:02 KST).
const TZ = "Asia/Seoul";
const dateFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });

/** ISO 시각(또는 Date) → "YYYY-MM-DD" (KST). 시각이 없는 날짜 문자열("2026-12-20")은 그대로 돌려준다. */
export function kstDate(v: string | Date | undefined | null): string {
  if (!v) return "";
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const d = typeof v === "string" ? new Date(v) : v;
  return Number.isNaN(d.getTime()) ? "" : dateFmt.format(d);
}
export function kstDateTime(v: string | Date): string {
  const d = typeof v === "string" ? new Date(v) : v;
  return Number.isNaN(d.getTime()) ? "" : `${dateFmt.format(d)} ${timeFmt.format(d)} KST`;
}
export const kstLabel = (v: string | Date | undefined | null) => (kstDate(v) ? `${kstDate(v)} KST` : "");
