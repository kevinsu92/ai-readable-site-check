import { ogImage, ogSize } from "@/lib/og";
export const alt = "AI에게 읽히는 사이트인가: AI 추천 순위와 크롤러 준비도";
export const size = ogSize;
export const contentType = "image/png";
export default function Image() {
  return ogImage({ kicker: "AI 추천 순위와 사이트의 크롤러 준비도", title: "AI에게 읽히는 사이트인가", note: "내 사이트를 점검하고 robots.txt와 llms.txt를 만들어 보세요" });
}
