import { ogImage, ogSize } from "@/lib/og";
import { getFootnotes } from "@/lib/footnotes/data";
import { summarize } from "@/lib/footnotes/summary";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "들어오지 마세요라고 적힌 글이 AI의 각주에 있었어요";

export default function Image() {
  const s = summarize(getFootnotes().sheets);
  return ogImage({
    kicker: "AI 출입 명부",
    title: "막아 둔 글이 AI 각주에 있었어요",
    note: `AI 답변 ${s.answers}개의 각주를 robots.txt와 대조했어요`,
    big: String(s.shutPages),
    stamps: "막았는데 실림",
  });
}
