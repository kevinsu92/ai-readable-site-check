import type { Stamps, StampState } from "@/lib/readiness";

const LABEL: Record<StampState, string> = { ok: "열림", partial: "일부", denied: "차단", blank: "없음", unknown: "미확인" };
const NAME = { robots: "robots", sitemap: "sitemap", llms: "llms.txt" } as const;

/** 창 한 칸: 켜진 창(창살) / 반 덧문 / 덧문(✕) / 빈 틀 / 점선(?). 색을 빼도 모양과 글자로 구분된다 */
function Mark({ state }: { state: StampState }) {
  const slats = (to: number) => Array.from({ length: Math.floor((to - 3) / 3.5) }, (_, i) => `M5 ${6.5 + i * 3.5}h14`).join("");
  return (
    <svg className={`pmark pm-${state}`} viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      {(state === "ok" || state === "partial") && <path className="pm-glass" d="M5 3h14v18H5z" />}
      {(state === "denied" || state === "partial") && (<><path className="pm-lid" d={state === "denied" ? "M5 3h14v18H5z" : "M5 3h14v9H5z"} /><path className="pm-line" d={slats(state === "denied" ? 21 : 12)} /></>)}
      <path className="pm-frame" d="M5 3h14v18H5zM3 22h18" />
      {state === "ok" && <path className="pm-mullion" d="M12 3v18M5 11h14" />}
      {state === "denied" && <path className="pm-sign pm-on-shut" d="M8.5 8.5l7 7M15.5 8.5l-7 7" />}
      {state === "unknown" && <path className="pm-sign" d="M9.8 9.5a2.3 2.3 0 1 1 3.3 2.1c-.7.3-1.1.8-1.1 1.6M12 16.4v.1" />}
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
