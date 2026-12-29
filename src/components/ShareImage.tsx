"use client";
import { useState } from "react";
import { drawCard, type ShareCard } from "@/lib/share-card";

/** 그림 한 장으로 공유. 파일 공유가 되는 기기에서는 공유 창을 열고 아니면 내려받는다. */
export default function ShareImage({ card, name, label = "그림으로 공유" }: { card: ShareCard; name: string; label?: string }) {
  const [msg, setMsg] = useState("");
  async function share() {
    const canvas = document.createElement("canvas");
    const family = getComputedStyle(document.body).fontFamily;
    // 화면에 아직 안 쓴 글자 조각까지 받은 뒤에 그린다
    await document.fonts.load(`700 40px ${family}`, [card.kicker, card.title, card.sentence ?? "", ...card.rows.flatMap((r) => [r.label, r.mark]), ...(card.doors?.flatMap((d) => [d.label, d.mark]) ?? []), ...card.foot].join("")).catch(() => {});
    drawCard(canvas, card, family);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
    if (!blob) return setMsg("그림을 만들지 못했어요.");
    const file = new File([blob], `${name}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("그림을 저장했어요.");
  }
  return (
    <>
      <button type="button" className="ghost needs-js" data-testid="share-image" onClick={share}>{label}</button>
      <span className="hint" role="status">{msg}</span>
    </>
  );
}
