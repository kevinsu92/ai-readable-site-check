import test from "node:test";
import assert from "node:assert/strict";
import { allow, clientIp } from "../rate-limit.ts";

test("한도까지 허용하고 넘으면 거절", () => {
  const k = `t-${Math.random()}`;
  for (let i = 0; i < 3; i++) assert.equal(allow(k, 3), true);
  assert.equal(allow(k, 3), false);
});
test("키별로 독립", () => {
  const a = `a-${Math.random()}`, b = `b-${Math.random()}`;
  assert.equal(allow(a, 1), true);
  assert.equal(allow(a, 1), false);
  assert.equal(allow(b, 1), true);
});
test("창이 지나면 다시 허용", async () => {
  const k = `w-${Math.random()}`;
  assert.equal(allow(k, 1, 50), true);
  assert.equal(allow(k, 1, 50), false);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(allow(k, 1, 50), true);
});

test("요청 주소는 x-forwarded-for 의 첫 값을 쓰고 없으면 unknown", () => {
  assert.equal(clientIp(new Headers({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1" })), "203.0.113.7");
  assert.equal(clientIp(new Headers()), "unknown");
});
