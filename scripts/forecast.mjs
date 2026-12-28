// 새 측정 주가 예보한 주이면 실제 값을 적는다. refresh.yml 이 각주를 받은 뒤 부른다. 바깥 요청은 없다.
// 처음 적을 때만: node scripts/forecast.mjs --freeze
import fs from "node:fs";
import { forecastKeys, scoreForecast } from "../src/lib/footnotes/forecast.ts";

const read = (n) => JSON.parse(fs.readFileSync(`data/derived/${n}.json`, "utf8"));
const write = (n, v) => fs.writeFileSync(`data/derived/${n}.json`, JSON.stringify(v) + "\n");
const notes = read("footnotes");

if (process.argv.includes("--freeze")) {
  const keys = forecastKeys(notes);
  write("forecast-keys", { base: notes.weekStart, keys });
  write("forecast", { base: notes.weekStart, target: "2027-01-03", low: 28, high: 34, total: keys.length, actual: null });
} else {
  const f = read("forecast");
  if (f.actual === null && notes.weekStart === f.target) {
    const { kept, pct } = scoreForecast(read("forecast-keys").keys, notes);
    write("forecast", { ...f, actual: { kept, pct } });
    console.log(`예보 채점: ${f.low}~${f.high}% 예보, 실제 ${pct}%`);
  }
}
