// /write: 블로그에 올리기 전의 글을 홈페이지에 둘 HTML 한 벌로 만든다. 브라우저 안에서만 돈다.
import fs from "node:fs";
import path from "node:path";
import past from "../../data/derived/forecast-past.json" with { type: "json" };
import { citeKey } from "./footnotes/sheet-extra.ts";

export type WriteTitle = { title: string; url: string; host: string; n: number; /** 12월 6일부터 27일 주까지 가운데 이 질문의 Claude, GPT 답에 달린 주의 수 */ weeks?: number };
export type WriteData = { from: string; week: string; footnotes: number; rented: number; questions: { slug: string; text: string; n: number; rented: number; titles: WriteTitle[] }[] };

const WEEKS = Object.values(past.weeks as Record<string, string[]>).map((k) => new Set(k));
const MODELS = ["anthropic/claude-haiku-5.5", "openai/gpt-6-luna"];

export function getWriteData(): WriteData {
  const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "derived", "write.json"), "utf8")) as WriteData;
  for (const q of data.questions) for (const t of q.titles) {
    const keys = MODELS.map((m) => citeKey(q.slug, m, t.url));
    t.weeks = WEEKS.filter((w) => keys.some((k) => w.has(k))).length;
  }
  return data;
}
