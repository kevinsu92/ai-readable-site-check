// "이 도메인이 GenRank 브랜드인가"의 단일 판정. 점검 결과 화면의 모든 문구는 이 값 하나만 읽는다
// (실시간 GenRank 조회 결과 → 저장본 → 판단 불가 순). 같은 사이트에 'GenRank 브랜드가 아니다'와 '22위'가 함께 나오지 않게 한다.
export interface VerdictCategory { key: string; name: string; rank: number; total: number }
export interface Verdict {
  state: "found" | "not_found" | "unknown";
  source: "live" | "saved" | null; // found 일 때 어디서 알았는지
  name?: string;
  slug?: string;
  url?: string;
  id?: string;
  categories: VerdictCategory[]; // 범위가 좁은(전체 수가 작은) 카테고리 순
  citedAnswers?: number | null;
  message?: string; // unknown 일 때 사람 말 이유
}

export interface LiveLike {
  state: "found" | "not_found" | "unavailable";
  message?: string;
  entity?: { id: string; slug: string; name: string; citedAnswers: number | null };
  categories?: VerdictCategory[];
}
export interface SavedBrandLike { id: string; slug: string; name: string; categories: VerdictCategory[] }

const narrow = (c: VerdictCategory[]) => [...c].sort((a, b) => a.total - b.total);

export function decideVerdict(live: LiveLike, saved: SavedBrandLike | null, url: (slug: string) => string): Verdict {
  if (live.state === "found" && live.entity) {
    return { state: "found", source: "live", id: live.entity.id, name: live.entity.name, slug: live.entity.slug, url: url(live.entity.slug), categories: narrow(live.categories ?? []), citedAnswers: live.entity.citedAnswers };
  }
  if (saved) return { state: "found", source: "saved", id: saved.id, name: saved.name, slug: saved.slug, url: url(saved.slug), categories: narrow(saved.categories) };
  if (live.state === "not_found") return { state: "not_found", source: null, categories: [] };
  return { state: "unknown", source: null, categories: [], message: live.message ?? "GenRank 조회를 하지 못했습니다." };
}
