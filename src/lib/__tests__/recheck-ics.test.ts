import { test } from "node:test";
import assert from "node:assert/strict";
import { recheckIcs } from "../recheck-ics.ts";

const base = { host: "shop.example.com", origin: "https://site.test", monthly: false, today: "2026-12-31" };
const plain = (ics: string) => ics.replace(/\r\n /g, "").replace(/\\([,;])/g, "$1");

test("실린 곳은 제목과 본문에 지난 값과 볼 것을 적는다", () => {
  const s = plain(recheckIcs({ ...base, last: { when: "12월 27일 주", hits: 40, pages: 32 } }));
  assert.match(s, /SUMMARY:shop\.example\.com: AI 각주 창 32개가 남았는지 보기/);
  assert.match(s, /DESCRIPTION:12월 27일 주에는 AI 답의 각주에 40번 실렸고 창은 32개였어요\./);
  assert.match(s, /출처: GenRank\.com/);
  assert.match(s, /DTSTART;VALUE=DATE:20270131/);
  assert.doesNotMatch(s, /RRULE/);
});

test("0번이면 고른 질문을 적는다", () => {
  const s = plain(recheckIcs({ ...base, monthly: true, last: { when: "12월 27일 주", hits: 0, pages: 0, question: { slug: "q-1", text: "첫 명품백으로 많이 사는 브랜드 추천해 줘" } } }));
  assert.match(s, /SUMMARY:shop\.example\.com: 고른 질문의 각주에 내 글이 생겼는지 보기/);
  assert.match(s, /12월 27일 주에는 0번이었어요\./);
  assert.match(s, /고른 질문: 첫 명품백으로 많이 사는 브랜드 추천해 줘/);
  assert.match(s, /genrank\.com\/ko-kr\/q\/q-1/);
  assert.match(s, /RRULE:FREQ=MONTHLY/);
});

test("지난 값이 없으면 점검만 권하고 숫자를 지어내지 않는다", () => {
  const s = plain(recheckIcs(base));
  assert.match(s, /SUMMARY:AI 크롤러 재점검: shop\.example\.com/);
  assert.doesNotMatch(s, /번|창/);
});

test("한 줄은 75바이트를 넘지 않는다", () => {
  for (const line of recheckIcs({ ...base, last: { when: "12월 27일 주", hits: 0, pages: 0, question: { slug: "q", text: "가".repeat(80) } } }).split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
});
