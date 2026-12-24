import Link from "next/link";
import { selfCheck } from "@/lib/self";
import { SITE_URL } from "@/lib/genrank";
import { Stamp3 } from "./Stamp";
import { gradeOf, permitName } from "@/lib/report";
import { crawlerCounts } from "@/lib/readiness";

/** 홈 첫 화면의 예시 허가증. 남의 브랜드가 아니라 이 서비스 자신의 점검 결과로 보여 준다. */
export default async function ExamplePermit() {
  const s = await selfCheck();
  const host = SITE_URL.replace(/^https?:\/\//, "");
  const blocked = crawlerCounts(s.reading).closed > 0;
  const name = permitName(gradeOf(s.score, false, blocked).grade, blocked);
  return (
    <aside data-testid="example-permit" aria-label="예시 허가증" style={{ border: "1.5px solid var(--ink)", borderRadius: "var(--r)", background: "var(--card)", padding: "var(--s2) var(--s3)", margin: "var(--s3) 0", maxWidth: 420 }}>
      <p style={{ margin: 0, fontSize: "var(--t-small)", color: "var(--mute)", overflowWrap: "anywhere" }}>예시, 이 사이트 <Link href={`/check?domain=${encodeURIComponent(host)}`}>{host}</Link></p>
      <p style={{ margin: "var(--s1) 0", display: "flex", alignItems: "center", gap: "var(--s3)" }}>
        <b style={{ fontSize: 34, lineHeight: 1.1, color: "var(--stamp)", border: "2px solid var(--stamp)", borderRadius: "var(--r)", padding: "0 var(--s2)" }}>{s.score}</b>
        <b style={{ fontSize: 18 }}>{name}</b>
      </p>
      <Stamp3 stamps={s.stamps} labels />
      <p style={{ margin: "var(--s1) 0 0", fontSize: "var(--t-small)", color: "var(--mute)" }}>이 앱이 직접 읽어 계산한 점수예요. GenRank 순위에 없는 사이트라 원문은 없어요.</p>
    </aside>
  );
}
