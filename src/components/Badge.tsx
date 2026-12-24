import { grade, scoreLabel } from "@/lib/readiness";
import type { Reading } from "@/lib/types";

export function Badge({ score, reading }: { score: number | null; reading: Reading | null }) {
  const g = grade(score);
  return (
    <span className={`badge badge-${g}`}>
      {score === null ? "—" : score} <span className="badge-l">{scoreLabel(score, reading)}</span>
    </span>
  );
}
