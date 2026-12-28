import { ogImage, ogSize } from "@/lib/og";
import { HOME } from "@/lib/home-headline";

export const alt = `AI 답 각주 ${HOME.total}쪽 중 검색 봇에게 문을 닫은 ${HOME.shut}쪽`;
export const size = ogSize;
export const contentType = "image/png";
export default function Image() {
  return ogImage({
    kicker: `${HOME.week} 주 AI 답의 각주 ${HOME.total}쪽`,
    title: "문을 닫은 각주",
    big: String(HOME.shut),
    stamps: `${HOME.total}쪽 중`,
    note: `봇별로 구글 ${HOME.by.google}, 네이버 ${HOME.by.naver}, GPT ${HOME.by.gpt}, Claude ${HOME.by.claude}쪽. 구글, 네이버, 유튜브, 레딧 글 제외`,
  });
}
