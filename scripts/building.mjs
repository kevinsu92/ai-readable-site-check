// 저장해 둔 답변 원문과 robots.txt 원문(data/raw, git 에 넣지 않음)으로 각주 건물과 주간 유지율을 다시 계산한다.
// 새 요청은 보내지 않는다. 먼저 scripts/footnotes.mjs 로 원문을 받아 둔다. 실행: node scripts/building.mjs
import fs from "node:fs";
import { building, retention } from "../src/lib/footnotes/building.ts";

const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const RAW = "data/raw/footnotes";
const current = read(`${RAW}/questions.json`);
// 지난 2주의 원문 파일을 오래된 순서로 읽는다.
const past = fs.readdirSync(RAW).filter((f) => /^week-\d{4}-\d{2}-\d{2}\.json$/.test(f) && f < `week-${current[0].data.week_start}`).sort().slice(-2);
const weeks = [...past.map((f) => read(`${RAW}/${f}`)), current];
const names = new Map(read("data/derived/building.json").floors.map((f) => [f.key, f.name]));
const out = building(weeks, read(`${RAW}/robots.json`), names, read("data/derived/footnotes.json").robotsReadOn);
const kept = retention(weeks.at(-2), weeks.at(-1));
fs.writeFileSync("data/derived/building.json", JSON.stringify({ ...out, retention: kept }));
console.log({ week: out.week, total: out.total, shut: out.shut, openAll: out.openAll, shutAll: out.shutAll, unknown: out.unknown, anyShut: out.anyShut, topThree: out.topThree, floors: out.floors.length, kept });
