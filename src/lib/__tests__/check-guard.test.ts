import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseHome } from "../llms-draft.ts";
import { allowCheck, checkGet, AWAY_PER_MINUTE, CHECKS_PER_MINUTE, HOST_PER_MINUTE } from "../outbound-cap.ts";

const fill = (u: string, n: number) => u.repeat(Math.ceil(n / u.length)).slice(0, n);
const block = (u: string) => fill(fill(u, 7900) + ">", 200_000);

test("같은 말만 되풀이한 홈에서도 초안 읽기가 멈추지 않는다", () => {
  for (const u of ['<a href="x" ', '<meta name="description" ', '<meta content="0123456789" ', '<meta property="og:description" ']) {
    const t = performance.now();
    parseHome(block(u), "a.com");
    assert.ok(performance.now() - t < 1000, u);
  }
});

test("속성 순서가 달라도 소개, 이름, 링크를 그대로 읽는다", () => {
  const h = parseHome('<title>가게</title><meta content="동네 빵집을 소개합니다" name="description"><meta property="og:site_name" content="빵집"><a class="x" href="/menu">메뉴 보기</a><a href="/logo"><img></a>', "a.com");
  assert.equal(h.description, "동네 빵집을 소개합니다");
  assert.equal(h.siteName, "빵집");
  assert.deepEqual(h.links, [{ text: "메뉴 보기", href: "/menu" }]);
});

test("한 등록 도메인의 점검은 하위 도메인을 바꿔도 1분에 정해진 수까지", () => {
  let ok = 0;
  for (let i = 0; i < CHECKS_PER_MINUTE + 10; i++) if (allowCheck(`s${i}.flood.example`)) ok++;
  assert.equal(ok, CHECKS_PER_MINUTE);
  assert.ok(allowCheck("other.example"));
});

test("같은 호스트의 점검은 1분에 정해진 수까지이고, 거절된 요청은 등록 도메인 몫을 쓰지 않는다", () => {
  let ok = 0;
  for (let i = 0; i < 40; i++) if (allowCheck("one.repeat.example")) ok++;
  assert.equal(ok, HOST_PER_MINUTE);
  for (let i = 0; i < CHECKS_PER_MINUTE - HOST_PER_MINUTE; i++) assert.ok(allowCheck(`t${i}.repeat.example`));
  assert.equal(allowCheck("last.repeat.example"), false);
});

test("다른 곳으로 넘기는 리다이렉트는 도착하는 쪽 몫으로 센다", async () => {
  const hop = async (from: string, to: string) => {
    let ok = false;
    await checkGet(from, async (_h, _p, o) => { ok = (await o!.beforeHop!(new URL(`https://${to}/robots.txt`))); return { status: 200, text: "", finalHost: to, truncated: false, contentType: "" }; })(from, "/robots.txt");
    return ok;
  };
  let ok = 0;
  for (let i = 0; i < AWAY_PER_MINUTE + 10; i++) if (await hop(`a${i}.example`, "victim.example")) ok++;
  assert.equal(ok, AWAY_PER_MINUTE);
  assert.ok(await hop("victim.example", "www.victim.example"), "같은 사이트 안의 이동은 세지 않는다");
});

test("점검을 여는 네 곳이 모두 등록 도메인 상한을 묻는다", () => {
  for (const f of ["app/api/check/route.ts", "app/api/badge/route.ts", "app/api/og/route.tsx", "lib/check-page.ts"])
    assert.match(readFileSync(new URL(`../../${f}`, import.meta.url), "utf8"), /allowCheck\(host\)/, f);
});
