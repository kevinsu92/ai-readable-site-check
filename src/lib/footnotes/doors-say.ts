import type { Doors, Family } from "./doors.ts";

const NAMES: [Family, string][] = [["claude", "Claude"], ["gpt", "GPT"], ["google", "구글"], ["naver", "네이버"]];

/** 네 문 위에 붙이는 뜻 한 줄. 문 판정은 첫 화면(/)과 검색 봇 기준이라 그 범위만 말한다. */
export function doorsSay(doors: Doors): string {
  const shut = NAMES.filter(([f]) => doors[f] === "shut").map(([, name]) => name);
  if (shut.length) return `robots.txt에 ${shut.join(", ")}의 검색 봇은 첫 화면에 들어오지 말라고 적혀 있다는 뜻이에요.`;
  if (NAMES.some(([f]) => doors[f] === "unknown")) return "robots.txt를 읽지 못해 네 문이 열렸는지는 몰라요.";
  return "robots.txt에 네 회사의 검색 봇을 첫 화면에서 막는 줄이 없다는 뜻이에요.";
}
