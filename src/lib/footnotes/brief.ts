// 첫 화면에 옮기는 질문의 길이를 묶는다. 새 주의 질문이 길어도 홈 길이 검사(test:meta)를 넘지 않는다. 전문은 원문 링크에 있다.
export function brief(text: string, max = 12): string {
  const words = text.split(" ");
  return words.length > max ? `${words.slice(0, max).join(" ")}…` : text;
}
