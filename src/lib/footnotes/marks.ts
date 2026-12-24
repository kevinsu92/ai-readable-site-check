// AI 한 곳의 문 도장 상태. 막음(closed)과 열림(free)은 이번 표본에서 인용이 없는 사이트를 첫 화면(/) 기준으로 본 것이다.
export type MarkState = "shut" | "open" | "closed" | "free" | "unknown" | "excluded" | "none";
export interface Mark { id: string; state: MarkState }
