import type { Stamps, StampState } from "@/lib/readiness";

const LABEL: Record<StampState, string> = { ok: "열림", partial: "일부", denied: "차단", blank: "없음", unknown: "미확인" };
const NAME = { robots: "robots", sitemap: "sitemap", llms: "llms.txt" } as const;

/** 도장 한 칸: 색뿐 아니라 모양(✓ / 반원 / ✕ / 빈 원 / 점선 ?)과 글자로 구분 */
function Mark({ state }: { state: StampState }) {
  const c = { stroke: "currentColor", strokeWidth: 1.8, fill: "none", strokeLinecap: "round" as const };
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      {state === "ok" && (<><circle cx="12" cy="12" r="11" fill="none" stroke="currentColor" strokeWidth="1" /><circle cx="12" cy="12" r="8.6" fill="currentColor" stroke="none" /><path d="M8 12.5l2.8 2.8L16.4 9.4" {...c} stroke="var(--paper)" strokeWidth="2.2" /></>)}
      {state === "partial" && (<><circle cx="12" cy="12" r="10" {...c} /><path d="M12 2a10 10 0 0 1 0 20z" fill="currentColor" /></>)}
      {state === "denied" && (<><circle cx="12" cy="12" r="10" {...c} /><path d="M8 8l8 8M16 8l-8 8" {...c} /></>)}
      {state === "blank" && <circle cx="12" cy="12" r="10" {...c} />}
      {state === "unknown" && (<><circle cx="12" cy="12" r="10" {...c} strokeDasharray="3 3" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.8M12 17v.1" {...c} /></>)}
    </svg>
  );
}

const TONE: Record<StampState, string> = { ok: "ok", partial: "warn", denied: "stamp", blank: "mute", unknown: "mute" };

export function Stamp3({ stamps, labels = false }: { stamps: Stamps; labels?: boolean }) {
  const items = (["robots", "sitemap", "llms"] as const).map((k) => ({ k, s: stamps[k] }));
  const text = items.map((i) => `${NAME[i.k]} ${LABEL[i.s]}`).join(", ");
  return (
    <span className="stamps" role="img" aria-label={text}>
      {items.map(({ k, s }) => (
        <span key={k} className={`stamp stamp-${TONE[s]}`} title={`${NAME[k]} ${LABEL[s]}`}>
          <Mark state={s} />
          {labels && <small>{NAME[k]} {LABEL[s]}</small>}
        </span>
      ))}
    </span>
  );
}
