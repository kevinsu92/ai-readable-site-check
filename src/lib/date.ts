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

/** "YYYY-MM-DD" 에 달력 기준 1개월을 더한다(31일 → 다음 달 말일로 보정). 30일을 더하는 방식이 아니다. */
export function addOneMonth(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return `${ny}-${String(nm).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}
/** "YYYY-MM-DD" 의 다음 날 */
export function addOneDay(ymd: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
}

/** "2026-12-21 ~ 2026-12-21" 처럼 양끝이 같은 범위는 하루로 줄이고, GenRank reading 날짜는 UTC 기준임을 붙인다 */
export function fmtReadRange(s: string | null | undefined): string {
  if (!s) return "";
  const m = s.match(/^(\S+)\s*~\s*(\S+)$/);
  const v = m ? (m[1] === m[2] ? m[1] : `${m[1]}~${m[2]}`) : s;
  return `${v}(UTC)`;
}
