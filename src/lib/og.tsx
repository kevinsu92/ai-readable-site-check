import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";

export const ogSize = { width: 1200, height: 630 };
let font: Buffer | null = null;
const loadFont = () => (font ??= fs.readFileSync(path.join(process.cwd(), "src", "fonts", "Pretendard-Bold.otf")));

const INK = "#1B1A17", MUTE = "#5A5448", RULE = "#D9D2C3", STAMP = "#B42318", PAPER = "#F6F2EA", CARD = "#FFFDF8";

/** 장서 카드 규격(DESIGN.md §6): 종이 바탕 위 카드 한 장, 윗줄 청구기호, 도장 찍힌 큰 숫자, 하단 출처. 바깥 여백 48px */
export function ogImage(opts: { kicker: string; title: string; big?: string; note?: string; stamps?: string }): ImageResponse {
  const long = opts.title.length > 14;
  const node: ReactNode = (
    <div style={{ width: "100%", height: "100%", display: "flex", padding: 48, background: PAPER, fontFamily: "Pretendard", color: INK }}>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, background: CARD, border: `3px solid ${INK}`, borderRadius: 10, position: "relative", overflow: "hidden" }}>
        <div style={{ display: "flex", position: "absolute", top: 0, left: 56, width: 120, height: 16, background: STAMP, borderBottomLeftRadius: 8, borderBottomRightRadius: 8 }} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "40px 56px 18px", borderBottom: `3px solid ${INK}`, fontSize: 26, color: MUTE }}>
          <span style={{ display: "flex" }}>{opts.kicker}</span>
          <span style={{ display: "flex", fontSize: 22, letterSpacing: 2 }}>GENRANK × AI-READABLE</span>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between", padding: "0 56px" }}>
          <div style={{ display: "flex", flexDirection: "column", maxWidth: opts.big ? 620 : 700 }}>
            <div style={{ display: "flex", fontSize: long ? 58 : opts.big ? 76 : 60, lineHeight: 1.2, letterSpacing: -2 }}>{opts.title}</div>
            {opts.note && <div style={{ display: "flex", fontSize: 30, color: MUTE, marginTop: 22, lineHeight: 1.4 }}>{opts.note}</div>}
          </div>
          {!opts.big && (
            <div style={{ display: "flex", gap: 14, transform: "rotate(-6deg)" }}>
              {[0, 1, 2].map((i) => {
                const c = i < 2 ? "#1F6B4A" : STAMP;
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "center", position: "relative", width: 104, height: 104, borderRadius: 52, border: `8px solid ${c}` }}>
                    {i < 2 ? (
                      <div style={{ display: "flex", width: 26, height: 52, borderRight: `9px solid ${c}`, borderBottom: `9px solid ${c}`, transform: "rotate(45deg) translate(-4px, -4px)" }} />
                    ) : (
                      <div style={{ display: "flex", position: "relative", width: 56, height: 56 }}>
                        <div style={{ display: "flex", position: "absolute", left: 0, top: 24, width: 56, height: 9, background: c, transform: "rotate(45deg)" }} />
                        <div style={{ display: "flex", position: "absolute", left: 0, top: 24, width: 56, height: 9, background: c, transform: "rotate(-45deg)" }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {opts.big && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", border: `8px solid ${STAMP}`, borderRadius: 24, padding: "10px 36px 14px", color: STAMP, transform: "rotate(-5deg)", background: CARD }}>
              <div style={{ display: "flex", fontSize: 190, lineHeight: 1, letterSpacing: -8 }}>{opts.big}</div>
              {opts.stamps && <div style={{ display: "flex", fontSize: 28, borderTop: `3px solid ${STAMP}`, paddingTop: 6, marginTop: 2 }}>{opts.stamps}</div>}
            </div>
          )}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 56px 30px", borderTop: `1px solid ${RULE}`, fontSize: 26 }}>
          <span style={{ display: "flex", color: INK }}>AI에게 읽히는 사이트인가</span>
          <span style={{ display: "flex", color: MUTE }}>출처 GenRank.com</span>
        </div>
      </div>
    </div>
  );
  return new ImageResponse(node, { ...ogSize, fonts: [{ name: "Pretendard", data: loadFont(), weight: 700, style: "normal" }] });
}

/** 홈의 문과 쪽지를 1200×630 에 옮긴 것(design-v4). 왼쪽 문, 오른쪽 쪽지. */
export function doorOg(opts: { say: string; small: string; title: string; lines: string[]; seal?: string }): ImageResponse {
  const node: ReactNode = (
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "flex-end", background: PAPER, fontFamily: "Pretendard", color: INK, padding: "36px 48px 0" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 560, height: 594, background: INK, color: PAPER, border: "4px solid #4A463C", borderTopLeftRadius: 280, borderTopRightRadius: 280, padding: "90px 36px 0", textAlign: "center" }}>
        <div style={{ display: "flex", fontSize: 58, color: "#FF8F7A", letterSpacing: -2 }}>“들어오지 마세요”</div>
        <div style={{ display: "flex", fontSize: 40, lineHeight: 1.4, marginTop: 18, letterSpacing: -1 }}>{opts.say}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, marginLeft: -40, marginBottom: 96, background: CARD, border: `3px solid ${INK}`, padding: "34px 40px", transform: "rotate(-1.6deg)", position: "relative" }}>
        <div style={{ display: "flex", fontSize: 25, color: MUTE }}>{opts.small}</div>
        <div style={{ display: "flex", fontSize: 40, marginTop: 10, lineHeight: 1.3 }}>{opts.title}</div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 20, background: PAPER, padding: "16px 20px", fontSize: 30, lineHeight: 1.5 }}>
          {opts.lines.map((l) => <div key={l} style={{ display: "flex" }}>{l}</div>)}
        </div>
        {opts.seal && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", position: "absolute", right: -14, top: -76, width: 132, height: 132, borderRadius: 66, border: `3px solid ${STAMP}`, background: CARD, color: STAMP, transform: "rotate(9deg)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 112, height: 112, borderRadius: 56, border: `3px solid ${STAMP}`, fontSize: 28 }}>{opts.seal}</div>
          </div>
        )}
      </div>
    </div>
  );
  return new ImageResponse(node, { ...ogSize, fonts: [{ name: "Pretendard", data: loadFont(), weight: 700, style: "normal" }] });
}
