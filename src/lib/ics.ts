// 달력 파일(RFC 5545)의 글자 규칙. 서버(구독)와 브라우저(내려받기)가 같이 쓴다.
export const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** 한 줄은 75바이트까지. 글자 중간에서 자르지 않고 접는다. */
export function fold(line: string): string {
  const bytes = new TextEncoder();
  const out: string[] = [];
  let cur = "", n = 0;
  for (const c of line) {
    const b = bytes.encode(c).length;
    if (n + b > 75) { out.push(cur); cur = " "; n = 1; }
    cur += c; n += b;
  }
  return [...out, cur].join("\r\n");
}
