import test from "node:test";
import assert from "node:assert/strict";
import { selfHost } from "../self-host.ts";

test("배포 도메인만 예시로 쓰고 로컬·자리표시자는 빈 문자열", () => {
  assert.equal(selfHost("https://ai-readable-site-check.vercel.app"), "ai-readable-site-check.vercel.app");
  assert.equal(selfHost("http://localhost:3000"), "");
  assert.equal(selfHost("https://example.com"), "");
  assert.equal(selfHost("not a url"), "");
});
