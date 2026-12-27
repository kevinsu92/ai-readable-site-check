// 홈 화면 제목, 메타, 공유 그림, llms.txt 가 같은 수를 쓰도록 저장한 건물 자료에서 만든다. 손으로 적으면 새 주에 낡는다.
import raw from "../../data/derived/building.json" with { type: "json" };

export const HOME = {
  week: `${Number(raw.week.slice(5, 7))}월 ${Number(raw.week.slice(8, 10))}일`,
  total: raw.total,
  shut: raw.anyShut,
  by: raw.shut,
};
export const homeHeadline = `AI가 각주로 든 ${HOME.total}쪽 중 ${HOME.shut}쪽은 검색 봇에게 문을 닫았어요`;
