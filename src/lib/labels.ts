// 사용자에게 보이는 이름 매핑(클라이언트·서버 공용). 내부 키·영어 분류값은 화면에 쓰지 않고, 모르는 값은 안전한 한글 기본값으로 바꾼다.
export const TYPE_LABEL: Record<string, string> = { portal: "포털", directory: "리뷰와 디렉터리", other: "기타", social: "소셜", shopping: "쇼핑", community: "커뮤니티", public: "공공", media: "언론", reference: "백과와 참고 자료" };
export const typeLabel = (t: string | undefined | null) => (t && TYPE_LABEL[t]) || "기타";

/** 카테고리 이름: 알려 준 한글 이름 → 저장해 둔 이름 → 안전한 기본값(내부 키는 URL 에만 쓴다) */
export const FALLBACK_CATEGORY = "다른 분류";
export const categoryLabel = (...names: (string | undefined | null)[]) => names.find((n) => n && n.trim() && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n.trim())) ?? FALLBACK_CATEGORY;
