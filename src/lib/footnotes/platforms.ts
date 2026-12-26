// 글을 빌려 올리는 곳. robots.txt 를 글쓴이가 고칠 수 없으므로 점검 결과에서 따로 안내한다.
export const PLATFORMS = {
  naverblog: { name: "네이버 블로그", sample: "blog.naver.com", test: (h: string) => h === "blog.naver.com" || h === "m.blog.naver.com" },
  tistory: { name: "티스토리", sample: "notice.tistory.com", test: (h: string) => h === "tistory.com" || h.endsWith(".tistory.com") },
  brunch: { name: "브런치", sample: "brunch.co.kr", test: (h: string) => h === "brunch.co.kr" },
  youtube: { name: "유튜브", sample: "youtube.com", test: (h: string) => h === "youtube.com" || h === "m.youtube.com" || h === "youtu.be" },
} as const;

export type Platform = keyof typeof PLATFORMS;

export function platformOf(host: string): Platform | null {
  const h = host.toLowerCase().replace(/^www\./, "");
  return (Object.keys(PLATFORMS) as Platform[]).find((k) => PLATFORMS[k].test(h)) ?? null;
}
