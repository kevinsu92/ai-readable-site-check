import { doorOg, ogImage, ogSize } from "@/lib/og";
import { getFootnotes } from "@/lib/footnotes/data";
import { homeCase } from "@/lib/footnotes/ledger";

export const alt = "들어오지 마세요라고 적힌 글이 AI의 각주에 있었어요";
export const size = ogSize;
export const contentType = "image/png";
export default function Image() {
  const c = homeCase(getFootnotes());
  if (!c) return ogImage({ kicker: "AI 추천 순위와 사이트의 크롤러 준비도", title: "AI에게 읽히는 사이트인가", note: "내 사이트의 문은 누구에게 열려 있는지 확인해 보세요" });
  return doorOg({ say: "라고 적힌 글이 AI의 각주에", small: `${c.who} 답의 각주${c.allowed.length ? `. ${c.allowed[0]} 등은 따로 허용` : ""}`, title: c.label, lines: c.rule.split("\n"), seal: "실림" });
}
