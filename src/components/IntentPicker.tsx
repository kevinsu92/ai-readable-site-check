"use client";
import { useId } from "react";
import { INTENTS, type Intent } from "@/lib/generate";

/** 의도 선택(검색에는 노출·학습에는 반대 / 전부 허용 / 전부 차단) + Content-Signal 포함 여부 */
export default function IntentPicker({ intent, onIntent, signal, onSignal }: { intent: Intent | null; onIntent: (i: Intent) => void; signal: boolean; onSignal: (v: boolean) => void }) {
  const name = useId();
  return (
    <fieldset className="intent" data-testid="intent-picker">
      <legend>어떤 AI를 들일까요? (의도를 고르면 robots.txt 가 채워집니다)</legend>
      {INTENTS.map((i) => (
        <label key={i.key} className="check">
          <input type="radio" name={name} checked={intent === i.key} onChange={() => onIntent(i.key)} data-testid={`intent-${i.key}`} />
          <span><strong>{i.label}</strong> <small>{i.desc}</small></span>
        </label>
      ))}
      <label className="check">
        <input type="checkbox" checked={signal} onChange={(e) => onSignal(e.target.checked)} data-testid="intent-signal" />
        <span><strong>‘AI 이용 선호 표시’ 줄 넣기</strong> <small>robots.txt에 “검색은 허용, AI 학습은 반대” 같은 선호를 적어 두는 줄(Content-Signal)이에요. 법적 강제력은 없고 접근을 막지도 않아요.</small></span>
      </label>
    </fieldset>
  );
}
