// 새 측정 주가 예보한 주이면 채점해 장부(forecast-ledger.json)에 남기고, 같은 실행에서 그다음 주 예보를 적는다.
// 그다음 주 자료가 나오기 전에 적는 셈이고 적은 때는 커밋 날짜로 남는다. refresh.yml 이 각주를 받은 뒤 부른다. 바깥 요청은 없다.
import fs from "node:fs";
import { comparable, forecastKeys, forecastScope, fromRaw, nextRange, scoreForecast, weekAfter } from "../src/lib/footnotes/forecast.ts";

const read = (n) => JSON.parse(fs.readFileSync(`data/derived/${n}.json`, "utf8"));
const write = (n, v) => fs.writeFileSync(`data/derived/${n}.json`, JSON.stringify(v) + "\n");
const notes = read("footnotes");
const f = read("forecast");
let closed = f.actual || f.missed ? f : null;

if (!closed) {
  // 새 주가 예보한 주를 이미 지났으면 footnotes.mjs 가 받아 둔 그 주 원문으로 채점한다.
  const raw = `data/raw/footnotes/week-${f.target}.json`;
  const next = notes.weekStart === f.target ? notes : fs.existsSync(raw) ? fromRaw(JSON.parse(fs.readFileSync(raw, "utf8"))) : null;
  if (next && comparable(read("forecast-keys"), next)) {
    const { kept, pct } = scoreForecast(read("forecast-keys").keys, next);
    closed = { ...f, actual: { kept, pct } };
    console.log(`예보 채점: ${f.low}~${f.high}% 예보, 실제 ${pct}%`);
  } else if (next || notes.weekStart > f.target) {
    closed = { ...f, missed: next ? "changed" : "nodata" };
    console.log(`::warning::예보를 채점하지 못했습니다(${next ? "질문이나 AI 가 바뀜" : "그 주 자료 없음"})`);
  }
}

if (closed) {
  const ledger = [...read("forecast-ledger"), closed];
  const keys = forecastKeys(notes);
  const { low, high } = nextRange(ledger);
  const target = weekAfter(notes.weekStart);
  write("forecast-ledger", ledger);
  write("forecast-keys", { base: notes.weekStart, ...forecastScope(notes), keys });
  write("forecast", { base: notes.weekStart, target, low, high, total: keys.length, actual: null });
  console.log(`다음 예보: ${target} 주 ${low}~${high}%`);
}
