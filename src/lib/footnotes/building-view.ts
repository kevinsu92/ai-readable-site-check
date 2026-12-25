// 건물 화면에 넘기는 작은 모양. 창 하나는 [도메인, 비트, 근거 번호] 이고 비트 0~3 은 VISITORS 순서로 닫힘, 16 은 판정 못 함, 32 는 앞 주에도 있던 주소다.
import { VISITORS, type Building, type Shut } from "./building.ts";

export const UNKNOWN_BIT = 16;
export const PREV_BIT = 32;
export interface View { week: string; readOn: string; floors: { name: string; windows: [string, number, number][] }[]; details: (Shut & { floor: string; floorKey: string })[] }

export function view(b: Building): View {
  const details: View["details"] = [];
  const floors = b.floors.map((f) => ({
    name: f.name,
    windows: f.windows.map((w): [string, number, number] => {
      let bits = VISITORS.reduce((n, v, i) => (w.doors[v] === "shut" ? n | (1 << i) : n), 0);
      if (VISITORS.some((v) => w.doors[v] === "unknown")) bits |= UNKNOWN_BIT;
      if (w.prev) bits |= PREV_BIT;
      return [w.domain, bits, w.shut ? details.push({ ...w.shut, floor: f.name, floorKey: f.key }) - 1 : -1];
    }),
  }));
  return { week: b.week, readOn: b.readOn, floors, details };
}

export const COLS = 36;
const PX = 9.7, PY = 10, LEFT = 5.6, ROOF = 34, GAP = 3, DOOR = 30;

/** 층마다 새 줄에서 시작한다. 창의 왼쪽 위 좌표와 건물 높이를 돌려준다. */
export function layout(v: View) {
  let y = ROOF + 4;
  const floors = v.floors.map((f) => {
    const top = y;
    const at = f.windows.map((_, i): [number, number] => [LEFT + (i % COLS) * PX, top + Math.floor(i / COLS) * PY]);
    y = top + Math.ceil(f.windows.length / COLS) * PY + GAP;
    return { at, line: y - GAP / 2 - 0.5 };
  });
  return { floors, roof: ROOF, height: y + DOOR, door: y };
}
