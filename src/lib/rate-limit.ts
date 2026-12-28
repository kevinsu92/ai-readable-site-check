// 서버리스 인스턴스 단위(메모리) 제한. 베스트에포트이며 결과는 저장하지 않는다.
const hits = new Map<string, number[]>();
export function allow(key: string, limit: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= limit) {
    hits.set(key, arr);
    return false;
  }
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}

/** 요청한 쪽의 주소. 배포 환경(Vercel)은 x-forwarded-for 를 직접 채워 넣는다. */
export const clientIp = (h: { get(name: string): string | null }) => (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
