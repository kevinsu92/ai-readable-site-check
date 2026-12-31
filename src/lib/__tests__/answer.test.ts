import { test } from "node:test";
import assert from "node:assert/strict";
import { droppedLinks, extractLinks, guessFamily, isShareLink, judgeLinks } from "../answer.ts";

test("답 검문: 글에서 주소를 뽑고 꼬리표와 끝 문장부호를 떼며 한 번씩만", () => {
  const t = "가방은 [여기](https://a.kr/x?utm_source=chatgpt.com) 참고. 또 https://a.kr/x. 그리고 https://b.kr/y#top, http://localhost:3000/ javascript:alert(1)";
  assert.deepEqual(extractLinks(t), ["https://a.kr/x", "https://b.kr/y"]);
  assert.equal(guessFamily(t), "gpt");
  assert.equal(guessFamily("https://a.kr/x"), null);
});

test("답 검문: 사이트마다 robots.txt 를 한 번만 읽고, 못 읽으면 모름, 없으면 열림", async () => {
  const asked: string[] = [];
  const got = await judgeLinks(["https://a.kr/news/1", "https://a.kr/open", "https://b.kr/", "https://c.kr/"], async (host) => {
    asked.push(host);
    if (host === "b.kr") return { status: 404, text: "" };
    if (host === "c.kr") throw new Error("down");
    return { status: 200, text: "User-agent: Claude-SearchBot\nDisallow: /news" };
  });
  assert.deepEqual(asked.sort(), ["a.kr", "b.kr", "c.kr"]);
  assert.deepEqual(got.map((v) => [v.doors.claude, v.doors.gpt]), [["shut", "open"], ["open", "open"], ["open", "open"], ["unknown", "unknown"]]);
});

test("답 검문: 대화 공유 링크는 세지 않고, https 없이 적은 줄도 주소로 읽는다", () => {
  assert.equal(isShareLink("https://chatgpt.com/share/abc"), true);
  assert.equal(isShareLink("https://chatgpt.com/g/abc"), false);
  assert.deepEqual(extractLinks("https://claude.ai/share/x\nwww.a.kr/news/1\nb.co.kr\n값은 3.5배예요."), ["https://www.a.kr/news/1", "https://b.co.kr/"]);
});

test("답 검문: 악의적인 robots.txt 와 긴 주소 스무 개도 몇 초 안에 끝낸다", async () => {
  const rule = `Disallow: /*${"a".repeat(1000)}b\n`;
  const robots = `User-agent: *\n${rule.repeat(490)}`;
  const urls = Array.from({ length: 20 }, (_, i) => `https://s${i}.example.com/${"a".repeat(1900)}`);
  const t = Date.now();
  const got = await judgeLinks(urls, async () => ({ status: 200, text: robots }));
  assert.equal(got.length, 20);
  assert.ok(Date.now() - t < 5000, `${Date.now() - t}ms`);
});

test("상한을 넘는 주소는 몇 개를 버렸는지 안다", () => {
  const many = Array.from({ length: 60 }, (_, i) => `https://a${i}.kr/x`).join("\n");
  assert.equal(extractLinks(many).length, 20);
  assert.equal(droppedLinks(many), 40);
  assert.equal(droppedLinks("https://a.kr/x"), 0);
});
