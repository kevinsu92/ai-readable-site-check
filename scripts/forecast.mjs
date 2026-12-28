// 새 측정 주가 예보한 주이면 실제 값을 적는다. refresh.yml 이 각주를 받은 뒤 부른다. 바깥 요청은 없다.
// 처음 적을 때만: node scripts/forecast.mjs --freeze
import fs from "node:fs";
import { comparable, forecastKeys, forecastScope, fromRaw, scoreForecast } from "../src/lib/footnotes/forecast.ts";

const read = (n) => JSON.parse(fs.readFileSync(`data/derived/${n}.json`, "utf8"));
const write = (n, v) => fs.writeFileSync(`data/derived/${n}.json`, JSON.stringify(v) + "\n");
const notes = read("footnotes");

if (process.argv.includes("--freeze")) {
  const keys = forecastKeys(notes);
  write("forecast-keys", { base: notes.weekStart, ...forecastScope(notes), keys });
  write("forecast", { base: notes.weekStart, target: "2027-01-03", low: 28, high: 34, total: keys.length, actual: null });
} else {
  const f = read("forecast");
  if (f.actual === null && !f.missed) {
    // 새 주가 예보한 주를 이미 지났으면 footnotes.mjs 가 받아 둔 그 주 원문으로 채점한다.
    const raw = `data/raw/footnotes/week-${f.target}.json`;
    const next = notes.weekStart === f.target ? notes : fs.existsSync(raw) ? fromRaw(JSON.parse(fs.readFileSync(raw, "utf8"))) : null;
    const base = read("forecast-keys");
    if (next && comparable(base, next)) {
      const { kept, pct } = scoreForecast(base.keys, next);
      write("forecast", { ...f, actual: { kept, pct } });
      console.log(`예보 채점: ${f.low}~${f.high}% 예보, 실제 ${pct}%`);
    } else if (next || notes.weekStart > f.target) {
      write("forecast", { ...f, missed: next ? "changed" : "nodata" });
      console.log(`::warning::예보를 채점하지 못했습니다(${next ? "질문이나 AI 가 바뀜" : "그 주 자료 없음"})`);
    }
  }
}
