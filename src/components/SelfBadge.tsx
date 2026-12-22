import Link from "next/link";
import { selfCheck } from "@/lib/self";
import { Stamp3 } from "./Stamp";
import { Badge } from "./Badge";

/** 우리 사이트 자체의 AI 준비도 — 빌드 때 같은 점검 로직으로 계산한 정적 배지 */
export default async function SelfBadge() {
  const s = await selfCheck();
  return (
    <p className="selfbadge">
      <Link href="/about#self">이 사이트의 AI 준비도</Link> <Badge score={s.score} /> <Stamp3 stamps={s.stamps} />
    </p>
  );
}
