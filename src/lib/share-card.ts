// 검표나 점검 결과를 그림 한 장(1080×1350)으로 그린다. 브라우저 안에서만 그리고 어디에도 보내지 않는다.
export interface ShareCard {
  kicker: string;
  title: string;
  rows: { label: string; mark: string; alert?: boolean }[];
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
  let fy = H - 110 - card.foot.length * 44;
  for (const f of card.foot) fy = block(f, 104, fy, 30, W - 208, MUTE, 500);
}
