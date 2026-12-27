// /write: 블로그에 올리기 전의 글을 홈페이지에 둘 HTML 한 벌로 만든다. 브라우저 안에서만 돈다.
import fs from "node:fs";
import path from "node:path";

export type WriteTitle = { title: string; url: string; host: string; n: number };
export type WriteData = { from: string; week: string; footnotes: number; rented: number; questions: { slug: string; text: string; n: number; rented: number; titles: WriteTitle[] }[] };

export function getWriteData(): WriteData {
  return JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "derived", "write.json"), "utf8")) as WriteData;
}
