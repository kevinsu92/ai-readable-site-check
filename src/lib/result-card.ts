import { FAMILIES, type Doors, type Family } from "./footnotes/doors.ts";
import type { Mine } from "./footnotes/mine.ts";
import type { ShareCard } from "./share-card.ts";

const MARK = { open: "열림", shut: "닫힘", unknown: "확인 못 함" } as const;

/** 점검 결과를 나누는 그림. 평가하는 말 없이 읽은 값만 적는다. */
export function resultCard(host: string, doors: Doors, mine?: Mine): ShareCard {
  return {
    kicker: "AI 출입 검표",
    title: mine?.answers ? `${host}, 이번 주 AI 답 각주에 ${mine.hits.length}번` : host,
    rows: (Object.keys(FAMILIES) as Family[]).map((f) => ({ label: `${FAMILIES[f].label} 검색 봇`, mark: MARK[doors[f]], alert: doors[f] === "shut" })),
    foot: ["robots.txt의 첫 화면 규칙을 읽은 값이에요.", mine?.week ? `${mine.week} 주 표본, 출처 GenRank.com` : "출처 GenRank.com"],
  };
}
