import { FAMILIES, type Doors, type Family } from "./footnotes/doors.ts";
import type { Mine } from "./footnotes/mine.ts";
import type { ShareCard } from "./share-card.ts";

const MARK = { open: "열림", shut: "닫힘", unknown: "모름" } as const;

/** 점검 결과를 나누는 그림. 네 문과 한 문장이며 평가하는 말 없이 읽은 값만 적는다. */
export function resultCard(host: string, doors: Doors, mine?: Mine): ShareCard {
  const families = Object.keys(FAMILIES) as Family[];
  const shut = families.filter((f) => doors[f] === "shut").length;
  const open = families.filter((f) => doors[f] === "open").length;
  const sentence = shut ? `검색 봇 네 곳 중 ${shut}곳에는 문이 닫혀 있어요.` : open === families.length ? "네 곳의 검색 봇에게 문이 모두 열려 있어요." : "일부 문은 확인하지 못했어요.";
  return {
    kicker: "AI 출입 검표",
    title: host,
    rows: [],
    doors: families.map((f) => ({ label: FAMILIES[f].label, mark: MARK[doors[f]], shut: doors[f] === "shut" })),
    sentence: mine?.answers ? `${sentence} 이번 주 AI 답의 각주에는 ${mine.hits.length}번 실렸어요.` : sentence,
    foot: ["robots.txt의 첫 화면 규칙을 읽은 값이에요.", mine?.week ? `${mine.week} 주 표본, 출처 GenRank.com` : "출처 GenRank.com"],
  };
}
