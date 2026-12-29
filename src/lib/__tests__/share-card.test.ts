import { test } from "node:test";
import assert from "node:assert/strict";
import { drawCard, wrapText } from "../share-card.ts";
import { gateShare } from "../gate-share.ts";

test("공유 그림: 낱말에서 줄을 나누고, 너비를 넘는 낱말만 글자에서 자른다", () => {
  const n = (s: string) => s.length;
  assert.deepEqual(wrapText("가나 다라 마바", 5, n), ["가나 다라", "마바"]);
  assert.deepEqual(wrapText("abcdefgh ij", 3, n), ["abc", "def", "gh", "ij"]);
});

test("공유 그림: 출처 하나에 창 하나이고 스무 개도 안내 글 위에서 끝난다", () => {
  for (const count of [1, 7, 8, 20]) {
    const windows: [number, number, number, number][] = [];
    const texts: number[] = [];
    const ctx = new Proxy({ measureText: (s: string) => ({ width: s.length * 30 }) } as Record<string, unknown>, {
      get: (o, k: string) => o[k] ?? (k === "strokeRect" ? (...a: [number, number, number, number]) => windows.push(a) : k === "fillText" ? (_t: string, _x: number, y: number) => texts.push(y) : () => {}),
      set: () => true,
    });
    const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
    const { card } = gateShare({ states: Array(count).fill("shut"), ai: "Claude", week: "12월 27일", origin: "https://x.kr" });
    drawCard(canvas, card, "sans-serif");
    const drawn = windows.slice(1); // 첫 테두리는 카드 바깥 선
    assert.equal(drawn.length, count);
    const footTop = 1350 - 110 - card.foot.length * 44;
    assert.ok(Math.max(...drawn.map(([, y, , h]) => y + h)) < footTop, `창 ${count}개`);
  }
});
