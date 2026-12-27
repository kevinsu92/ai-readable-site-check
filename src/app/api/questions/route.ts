import data from "../../../../data/derived/question-weeks.json";

// 질문마다의 바뀐 각주. 홈에는 첫 질문만 싣고 나머지는 고를 때 받는다. 저장본만 쓰며 빌드 때 만들어진다.
export const dynamic = "force-static";
export const GET = () => Response.json(data);
