import { doorOg, ogSize } from "@/lib/og";
import { getFootnotes } from "@/lib/footnotes/data";
import { summarize } from "@/lib/footnotes/summary";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "AI 출입 명부, 들어오지 마세요라고 적힌 글이 AI의 각주에 있었어요";

export default function Image() {
  const d = getFootnotes();
  const s = summarize(d.sheets);
  return doorOg({ say: "라고 적힌 글이 AI의 각주에", small: "AI 출입 명부", title: `막았는데 실린 글 ${s.shutPages}쪽`, lines: [`AI 답 ${s.answers}개 중 ${s.answersWithShut}개`, `${d.weekStart} 주 답변`], seal: "실림" });
}
