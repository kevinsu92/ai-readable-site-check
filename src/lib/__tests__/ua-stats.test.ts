import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { uaProbeView } from "../stats.ts";

test("UA 실측 통계는 stats.json 에서 읽고 구조가 맞는다(데이터가 있을 때)", () => {
  const v = uaProbeView();
  if (!v) return;
  assert.ok(v.domains > 0 && v.scopes.length >= 2);
  for (const s of v.scopes) {
    assert.ok(s.blockActualAllow.k <= s.blockActualAllow.n && s.allowActualBlock.k <= s.allowActualBlock.n, s.label);
    assert.ok(Math.abs(s.blockActualAllow.rate - s.blockActualAllow.k / s.blockActualAllow.n) < 0.002, `${s.label} rate`);
  }
  assert.ok(v.limitations.length >= 3, "한계 문구가 데이터에서 와야 한다");
  if (v.differs.all) assert.ok(v.differs.all.k <= v.differs.all.n);
});
test("화면 코드에 UA 실측 수치를 하드코딩하지 않는다(데이터 파일에서만 읽음)", () => {
  const files = ["src/app/page.tsx", "src/app/crawlers/page.tsx", "src/app/about/page.tsx", "src/components/UaCross.tsx"];
  const v = uaProbeView();
  if (!v) return;
  const nums = [v.differs.all ? String(Math.round(v.differs.all.rate * 1000) / 10) : "", String(v.domains), ...v.scopes.map((s) => String(s.blockActualAllow.k))].filter((n) => n.length >= 3);
  for (const f of files) {
    const src = fs.readFileSync(f, "utf8");
    for (const n of nums) assert.ok(!src.includes(n), `${f} 에 ${n} 이(가) 하드코딩되어 있다`);
  }
});
test("도메인 실명은 화면용 코드에 나열하지 않는다(ua-probe.json 의 도메인을 코드가 읽지 않는다)", () => {
  for (const f of ["src/components/UaCross.tsx", "src/lib/stats.ts"]) assert.ok(!fs.readFileSync(f, "utf8").includes("ua-probe.json'"), f);
});
