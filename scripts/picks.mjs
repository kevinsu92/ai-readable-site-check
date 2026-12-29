// 저장해 둔 GenRank 응답(data/raw/footnotes)으로 1위 두 표를 만든다. API 를 부르지 않는다. 주간 갱신에서는 footnotes.mjs 가 같은 함수를 쓴다.
// 실행: node scripts/picks.mjs [원자료 폴더]
import fs from "node:fs";
import { firsts, same } from "../src/lib/footnotes/picks.ts";

const dir = process.argv[2] ?? "data/raw/footnotes";
const files = fs.readdirSync(dir).filter((f) => /^week-[\d-]+\.json$/.test(f)).sort();
const lists = [...files, "questions.json"].map((f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"))).slice(-4);
fs.writeFileSync("data/derived/same.json", JSON.stringify(same(lists.at(-1))) + "\n");
fs.writeFileSync("data/derived/firsts.json", JSON.stringify(firsts(lists)) + "\n");
