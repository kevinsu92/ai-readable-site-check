// 4주 개근 각주: 12-06, 13, 20, 27 주에 같은 질문의 같은 AI 답에 모두 달린 주소. 저장한 data/derived 만 읽고 바깥 요청은 없다.
// 한 번 만든 기록은 바꾸지 않는다(나눠 준 주소가 깨지지 않게). 실행: node scripts/kept.mjs
import fs from "node:fs";
import { createHash } from "node:crypto";

const read = (n) => JSON.parse(fs.readFileSync(`data/derived/${n}.json`, "utf8"));
const WEEKS = ["2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27"];
const notes = read("footnotes"), past = read("forecast-past").weeks;
if (notes.weekStart !== WEEKS[3]) throw new Error(`각주 자료가 ${notes.weekStart} 주라 다시 만들지 않습니다`);
const sets = WEEKS.map((w) => new Set(past[w]));
const seen = new Set(), items = [];
for (const s of notes.sheets) for (const a of s.answers) for (const f of a.footnotes) {
  const id = createHash("sha1").update(`${s.slug}|${a.modelId}|${f.url}`).digest("hex").slice(0, 12);
  if (seen.has(id) || !sets.every((x) => x.has(id))) continue;
  seen.add(id);
  items.push({ id, slug: s.slug, question: s.text, ai: notes.models[a.modelId], url: f.url, domain: f.domain });
}
const domains = {};
for (const i of items) domains[i.domain] = (domains[i.domain] ?? 0) + 1;
fs.writeFileSync("data/derived/kept.json", JSON.stringify({ weeks: WEEKS, total: new Set(past[WEEKS[3]]).size, items }) + "\n");
fs.writeFileSync("data/derived/kept-domains.json", JSON.stringify(domains) + "\n");
console.log(`개근 ${items.length}개, 사이트 ${Object.keys(domains).length}곳`);
