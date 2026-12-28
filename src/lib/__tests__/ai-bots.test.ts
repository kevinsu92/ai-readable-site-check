import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseRobots, pathAllowed } from "../robots-parse.ts";
import { FAMILIES } from "../footnotes/doors.ts";

// 복사해 쓰는 한 파일(examples/ai-bots.mjs)이 앱의 판정과 어긋나지 않게 한다.
const file = new URL("../../../examples/ai-bots.mjs", import.meta.url);
const { BOTS, blockedBy } = await import(file.href);

const SAMPLES = [
  "",
  "User-agent: *\nDisallow: /",
  "User-agent: *\nDisallow:\n",
  "User-agent: *\nAllow: /blog\nDisallow: /",
  "User-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin",
  "User-agent: Claude-SearchBot\nSitemap: https://a.example/s.xml\nUser-agent: Yeti\nDisallow: /blog/*.html$",
  "User-agent: *\nCrawl-delay: 3\nUser-agent: OAI-SearchBot\nDisallow: /blog # 메모",
  "\uFEFFuser-agent: googlebot\r\ndisallow: /blog\r\nallow: /blog\r\n",
  "User-agent: *\nDisallow: /*?id=\nDisallow: /a$\nAllow: /a/b",
  "Disallow: /\nUser-agent: *\nDisallow: /private",
];
const PATHS = ["/", "/blog", "/blog/a.html", "/blog/a.html?x=1", "/admin/x", "/a", "/a/b", "/x?id=3", "/private"];

test("한 파일 판정은 앱의 robots 판정과 같다", () => {
  for (const s of SAMPLES) for (const p of PATHS) for (const [bot] of BOTS) {
    assert.equal(blockedBy(s, bot, p) === null, pathAllowed(parseRobots(s).groups, bot, p), `${JSON.stringify(s)} ${bot} ${p}`);
  }
});

test("출입 명부가 보는 봇을 모두 본다", () => {
  const mine = BOTS.map((b: string[]) => b[0]);
  for (const f of Object.values(FAMILIES)) for (const b of [...f.search, ...(f.training ? [f.training] : [])]) assert.ok(mine.includes(b), b);
});

test("파일을 주면 닫힌 검색 봇이 있을 때 1로 끝난다", () => {
  const dir = mkdtempSync(join(tmpdir(), "ai-bots-"));
  try {
    const f = join(dir, "robots.txt");
    writeFileSync(f, "User-agent: GPTBot\nDisallow: /\n");
    assert.match(execFileSync(process.execPath, [fileURLToPath(file), f], { encoding: "utf8" }), /닫힘 {2}GPTBot/); // 학습 봇만 막으면 0
    writeFileSync(f, "User-agent: Yeti\nDisallow: /\n");
    const r = spawnSync(process.execPath, [fileURLToPath(file), f], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /검색 봇 1곳이 닫혀 있습니다/);
    assert.equal(spawnSync(process.execPath, [fileURLToPath(file), join(dir, "no", "robots")], { encoding: "utf8" }).status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
