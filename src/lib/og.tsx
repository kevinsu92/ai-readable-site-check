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
