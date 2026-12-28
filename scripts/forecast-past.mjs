// README 의 '지난 세 번'을 저장소만으로 다시 센다. 바깥 요청은 없다: node scripts/forecast-past.mjs
import fs from "node:fs";

const { weeks } = JSON.parse(fs.readFileSync(new URL("../data/derived/forecast-past.json", import.meta.url), "utf8"));
const w = Object.keys(weeks).sort();
for (let i = 1; i < w.length; i++) {
  const now = new Set(weeks[w[i]]);
  const kept = weeks[w[i - 1]].filter((k) => now.has(k)).length;
  console.log(`${w[i - 1]} → ${w[i]}: ${kept}/${weeks[w[i - 1]].length} = ${Math.round((100 * kept) / weeks[w[i - 1]].length)}%`);
}
