import type { ReactNode } from "react";
import { EMPTY, type EmptyId } from "@/lib/empty-states";

/** 빈 결과 안내. 보조 기술이 읽을 수 있게 role=status 로 알린다. */
export default function EmptyState({ id, q, children }: { id: EmptyId; q?: string; children?: ReactNode }) {
  return (
    <div className="empty-note" role="status" data-testid="empty-state" data-empty={id}>
      <p>{EMPTY[id](q)}</p>
      {children}
    </div>
  );
}
