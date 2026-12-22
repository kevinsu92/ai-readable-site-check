import { GRADE_LABEL, grade } from "@/lib/readiness";

export function Badge({ score }: { score: number | null }) {
  const g = grade(score);
  return (
    <span className={`badge badge-${g}`}>
      {score === null ? "—" : score} <span className="badge-l">{GRADE_LABEL[g]}</span>
    </span>
  );
}
