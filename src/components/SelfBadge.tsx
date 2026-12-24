import Link from "next/link";
import { selfCheck } from "@/lib/self";
import { SITE_URL } from "@/lib/genrank";
import { kstDate } from "@/lib/date";
import { Stamp3 } from "./Stamp";
import { Badge } from "./Badge";

/**
 * 이 서비스 자신의 점검 결과(브랜드 점수가 아님). 빌드 때 /check 와 같은 로직으로 계산한다.
 * https 항목은 배포 주소(https)에서만 의미가 있어, 로컬(http) 빌드에서는 점수를 내세우지 않는다.
 */
export default async function SelfBadge() {
  const s = await selfCheck();
  const deployed = SITE_URL.startsWith("https://");
  return (
    <p className="selfbadge">
      <Link href="/about#self">이 서비스 자체 점검</Link>{" "}
      {deployed ? (
        <>
          <Badge score={s.score} reading={s.reading} /> <Stamp3 stamps={s.stamps} labels /> <small>배포 주소를 {kstDate(new Date())}(KST)에 점검한 값이라 위 브랜드 점수와는 별개예요</small>
        </>
      ) : (
        <small>로컬 빌드라 점수를 표시하지 않습니다(배포 주소의 https 에서 측정).</small>
      )}
    </p>
  );
}
