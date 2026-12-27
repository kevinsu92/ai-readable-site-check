// 홈 화면 제목, 메타, 공유 그림, llms.txt 가 같은 수를 쓰도록 저장한 건물 자료에서 만든다. 손으로 적으면 새 주에 낡는다.
import raw from "../../data/derived/building.json" with { type: "json" };

export const HOME = {
  week: `${Number(raw.week.slice(5, 7))}월 ${Number(raw.week.slice(8, 10))}일`,
  total: raw.total,
  shut: raw.anyShut,
  by: raw.shut,
};
// 제목은 발견 한 문장이다. 수치는 바로 아랫줄(BuildingTitle)과 설명문에 자료에서 읽어 적는다.
export const homeHeadline = "AI가 자기 봇에게 오지 말라고 적은 글을 각주로 달았어요";
