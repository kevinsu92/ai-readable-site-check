// 각주의 수명: 한 주에 달려 있던 각주(질문, AI, 주소의 짝)가 그 뒤 주마다 빠지지 않고 몇 개 남았는지 센다.
// 한 번 빠졌다 돌아온 각주는 남은 것으로 세지 않는다. 자료는 forecast-past.json 의 짧은 값이다.
export interface Step { week: string; left: number; /** 처음 100개로 놓았을 때 */ of100: number; /** 바로 앞 주에 남아 있던 것 가운데 남은 비율 */ keep: number }
export interface Survival { from: string; total: number; steps: Step[] }

export function survive(weeks: Record<string, string[]>, from: string): Survival {
  const order = Object.keys(weeks).sort().filter((w) => w >= from);
  let left = new Set(weeks[from]);
  const total = left.size;
  const steps: Step[] = [];
  for (const week of order.slice(1)) {
    const now = new Set(weeks[week]);
    const next = new Set([...left].filter((k) => now.has(k)));
    steps.push({ week, left: next.size, of100: Math.round((next.size / total) * 100), keep: Math.round((next.size / left.size) * 100) });
    left = next;
  }
  return { from, total, steps };
}

/** 가장 최근 네 주를 쓴다. 주가 늘어도 그림의 칸은 넷이다. */
export function lastFour(weeks: Record<string, string[]>) {
  const w = Object.keys(weeks).sort().slice(-4);
  const cut = Object.fromEntries(w.map((k) => [k, weeks[k]]));
  return { main: survive(cut, w[0]), second: survive(cut, w[1]) };
}
