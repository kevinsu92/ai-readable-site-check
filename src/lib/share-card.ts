// 검표나 점검 결과를 그림 한 장(1080×1350)으로 그린다. 브라우저 안에서만 그리고 어디에도 보내지 않는다.
export type WindowState = "shut" | "open" | "unknown" | "skip";

export interface ShareCard {
  kicker: string;
  title: string;
  rows: { label: string; mark: string; alert?: boolean }[];
  /** 있으면 네 문을 나란히 그리고 아래에 한 문장을 크게 적는다 */
  doors?: { label: string; mark: string; shut: boolean }[];
  sentence?: string;
  /** 출처 하나가 창 하나. 닫아 둔 글의 창에는 덧문 */
  windows?: WindowState[];
  foot: string[];
}

const W = 1080, H = 1350, INK = "#1B1A17", MUTE = "#5A5448", STAMP = "#B42318", OPEN = "#1F6B4A", PAPER = "#F6F2EA", CARD = "#FFFDF8";

/** 낱말 단위로 줄을 나눈다. 낱말 하나가 너비를 넘으면 글자 단위로 자른다. */
export function wrapText(text: string, max: number, measure: (s: string) => number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= max) { line = next; continue; }
    if (line) out.push(line);
    line = word;
    while (measure(line) > max && line.length > 1) {
      let i = line.length - 1;
      while (i > 1 && measure(line.slice(0, i)) > max) i--;
      out.push(line.slice(0, i));
      line = line.slice(i);
    }
  }
  if (line) out.push(line);
  return out;
}

export function drawCard(canvas: HTMLCanvasElement, card: ShareCard, family: string): void {
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  const font = (size: number, weight = 700) => { c.font = `${weight} ${size}px ${family}`; };
  const block = (text: string, x: number, y: number, size: number, max: number, color = INK, weight = 700) => {
    font(size, weight);
    c.fillStyle = color;
    for (const l of wrapText(text, max, (s) => c.measureText(s).width)) { c.fillText(l, x, y); y += size * 1.35; }
    return y;
  };
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  c.fillStyle = CARD; c.fillRect(48, 48, W - 96, H - 96);
  c.strokeStyle = INK; c.lineWidth = 4; c.strokeRect(48, 48, W - 96, H - 96);
  c.fillStyle = STAMP; c.fillRect(112, 48, 150, 20);
  c.textBaseline = "top";
  let y = block(card.kicker, 104, 120, 34, W - 208, MUTE);
  y = block(card.title, 104, y + 20, 64, W - 208) + 30;
  for (const row of card.rows) {
    c.strokeStyle = "#D9D2C3"; c.lineWidth = 2; c.beginPath(); c.moveTo(104, y); c.lineTo(W - 104, y); c.stroke();
    block(row.label, 104, y + 42, 38, 520);
    const color = row.alert ? STAMP : OPEN;
    font(36);
    const w = c.measureText(row.mark).width + 56;
    c.save();
    c.translate(W - 104 - w / 2, y + 62);
    c.rotate(-0.05);
    c.strokeStyle = color; c.lineWidth = 6; c.strokeRect(-w / 2, -38, w, 76);
    c.fillStyle = color; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(row.mark, 0, 2);
    c.restore();
    y += 128;
  }
  if (card.doors) {
    const gap = 24, dw = (W - 208 - gap * 3) / 4, dh = 420;
    card.doors.forEach((d, i) => {
      const x = 104 + i * (dw + gap);
      c.beginPath(); c.moveTo(x, y + dh); c.lineTo(x, y + dw / 2); c.arc(x + dw / 2, y + dw / 2, dw / 2, Math.PI, 0); c.lineTo(x + dw, y + dh); c.closePath();
      c.fillStyle = d.shut ? INK : CARD; c.fill();
      c.strokeStyle = INK; c.lineWidth = 4; c.stroke();
      c.fillStyle = d.shut ? PAPER : INK; c.textAlign = "center";
      font(34); c.fillText(d.label, x + dw / 2, y + 100);
      font(46, 800); c.fillText(d.mark, x + dw / 2, y + dh - 100);
      c.textAlign = "left";
    });
    y += dh + 56;
  }
  if (card.windows) {
    const per = Math.min(Math.max(card.windows.length, 4), 7), gap = 20, ww = (W - 208 - gap * (per - 1)) / per, wh = [460, 240, 170][Math.ceil(card.windows.length / per) - 1] ?? 130;
    card.windows.forEach((s, i) => {
      const x = 104 + (i % per) * (ww + gap), top = y + Math.floor(i / per) * (wh + gap);
      c.fillStyle = s === "shut" ? STAMP : s === "open" ? "#E8B84A" : CARD;
      c.fillRect(x, top, ww, wh);
      if (s === "shut") { c.fillStyle = INK; for (let l = 26; l < wh; l += 26) c.fillRect(x, top + l, ww, 4); }
      c.strokeStyle = INK; c.lineWidth = 4;
      c.setLineDash(s === "unknown" ? [12, 10] : []);
      c.strokeRect(x, top, ww, wh);
      c.setLineDash([]);
    });
    y += Math.ceil(card.windows.length / per) * (wh + gap) + 36;
  }
  if (card.sentence) y = block(card.sentence, 104, y, 46, W - 208);
  let fy = H - 110 - card.foot.length * 44;
  for (const f of card.foot) fy = block(f, 104, fy, 30, W - 208, MUTE, 500);
}
